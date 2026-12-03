import { describe, expect, it } from 'vitest';
import {
  ALLY_NEXUS_POS,
  BURST_COST,
  CRITICAL_SMITE_WINDOW_MS,
  FIXED_STEP_MS,
  LANE_CLASH_RANGE,
  MATCH_DURATION_MS,
  MAX_ACTIVE_WARDS,
  MAX_STAMINA,
  NEXUS_VISION_RADIUS,
  OUTER_SMITE_WINDOW_MS,
  RANK_THRESHOLDS,
  RIVER_SPIRE_POS,
  RIVAL_NEXUS_POS,
  WARD_COST,
  WARD_RADIUS,
  buildBroadcastCard,
  computeArenaRank,
  computeWardCoveragePercent,
  createInitialState,
  evaluateAiCoach,
  fnv1a32,
  getDefaultWardSpot,
  getLanePoint,
  getLanePressure,
  getRaiderPosition,
  getUnitPosition,
  getVisionCircles,
  isPointInCircle,
  isPositionRevealed,
  mulberry32Step,
  replayMatch,
  stepSimulation,
  type CommandLogEntry,
} from '../shared/blitzEngine';

describe('PRNG and seed determinism', () => {
  it('hashes identical seeds to identical 32-bit integers', () => {
    expect(fnv1a32('C9-BLITZ-2026')).toBe(fnv1a32('C9-BLITZ-2026'));
  });

  it('hashes distinct seeds to distinct integers', () => {
    expect(fnv1a32('C9-BLITZ-2026')).not.toBe(fnv1a32('C9-BLITZ-2027'));
  });

  it('never returns 0 from fnv1a32', () => {
    expect(fnv1a32('')).not.toBe(0);
    expect(fnv1a32('0')).not.toBe(0);
  });

  it('produces uniform values in [0, 1) from mulberry32Step', () => {
    let s = fnv1a32('SEED-A');
    for (let i = 0; i < 25; i += 1) {
      const step = mulberry32Step(s);
      expect(step.value).toBeGreaterThanOrEqual(0);
      expect(step.value).toBeLessThan(1);
      s = step.nextState;
    }
  });

  it('replays identical seed and command log to bit-identical final state', () => {
    const cmds: CommandLogEntry[] = [
      { tick: 5, cmd: { type: 'focus_lane', lane: 0 } },
      { tick: 12, cmd: { type: 'ward_sweep' } },
      { tick: 40, cmd: { type: 'focus_lane', lane: 2 } },
      { tick: 150, cmd: { type: 'burst_capture' } },
      { tick: 210, cmd: { type: 'ward_sweep', x: 480, y: 280, lane: 1 } },
    ];
    const runA = replayMatch('TEST-SEED-42', 400, FIXED_STEP_MS, cmds);
    const runB = replayMatch('TEST-SEED-42', 400, FIXED_STEP_MS, cmds);
    expect(runA.score).toBe(runB.score);
    expect(runA.rngState).toBe(runB.rngState);
    expect(runA.units).toEqual(runB.units);
    expect(runA.aiCoach.strategy).toBe(runB.aiCoach.strategy);
  });

  it('diverges cleanly when seed differs under same commands', () => {
    const cmds: CommandLogEntry[] = [
      { tick: 10, cmd: { type: 'focus_lane', lane: 0 } },
      { tick: 100, cmd: { type: 'ward_sweep' } },
    ];
    const runA = replayMatch('ALPHA-1', 600, FIXED_STEP_MS, cmds);
    const runB = replayMatch('BETA-2', 600, FIXED_STEP_MS, cmds);
    expect(runA.rngState).not.toBe(runB.rngState);
  });
});

describe('Arena topology and lane geometry', () => {
  it('starts every lane at Ally Nexus when progress is 0', () => {
    for (const lane of [0, 1, 2] as const) {
      expect(getLanePoint(lane, 0)).toEqual(ALLY_NEXUS_POS);
    }
  });

  it('ends every lane at Rival Nexus when progress is 1', () => {
    for (const lane of [0, 1, 2] as const) {
      expect(getLanePoint(lane, 1)).toEqual(RIVAL_NEXUS_POS);
    }
  });

  it('places Mid Conduit midpoint directly on River Spire', () => {
    expect(getLanePoint(1, 0.5)).toEqual(RIVER_SPIRE_POS);
  });

  it('clamps out-of-range progress cleanly', () => {
    expect(getLanePoint(0, -1)).toEqual(ALLY_NEXUS_POS);
    expect(getLanePoint(2, 5)).toEqual(RIVAL_NEXUS_POS);
  });

  it('returns distinct strategic ward spots per lane', () => {
    const s0 = getDefaultWardSpot(0);
    const s1 = getDefaultWardSpot(1);
    const s2 = getDefaultWardSpot(2);
    expect(s0).not.toEqual(s1);
    expect(s1).not.toEqual(s2);
  });
});

describe('Initial state and match lifecycle', () => {
  it('initializes with 60s clock, full stamina, full Nexus HP, and symmetric opening waves', () => {
    const state = createInitialState('C9-INIT', false);
    expect(state.phase).toBe('ready');
    expect(state.remainingMs).toBe(MATCH_DURATION_MS);
    expect(state.stamina).toBe(MAX_STAMINA);
    expect(state.nexusHp).toBe(100);
    expect(state.units.length).toBe(6);
    expect(state.shadowWards.length).toBe(2);
  });

  it('does not advance clock while phase is ready', () => {
    const s0 = createInitialState('C9-READY', false);
    const s1 = stepSimulation(s0, 100, { type: 'noop' });
    expect(s1.elapsedMs).toBe(0);
    expect(s1.remainingMs).toBe(MATCH_DURATION_MS);
  });

  it('allows lane focus preview while phase is ready', () => {
    const s0 = createInitialState('C9-READY', false);
    const s1 = stepSimulation(s0, 20, { type: 'focus_lane', lane: 0 });
    expect(s1.focusedLane).toBe(0);
  });

  it('finishes match cleanly on Nexus breach when left completely idle', () => {
    const finalState = replayMatch('C9-IDLE-END', 3000, FIXED_STEP_MS, []);
    expect(finalState.phase).toBe('finished');
    expect(finalState.nexusHp).toBe(0);
  });

  it('finishes match cleanly at remainingMs === 0 when player defends for full 60,000ms', () => {
    const cmds: CommandLogEntry[] = [];
    for (let t = 10; t < 3000; t += 100) {
      const lane = (Math.floor(t / 100) % 3) as 0 | 1 | 2;
      cmds.push({ tick: t, cmd: { type: 'focus_lane', lane } });
      cmds.push({ tick: t + 25, cmd: { type: 'ward_sweep' } });
      cmds.push({ tick: t + 50, cmd: { type: 'burst_capture' } });
    }
    const finalState = replayMatch('C9-FULL-60S', 3000, FIXED_STEP_MS, cmds);
    expect(finalState.phase).toBe('finished');
    expect(finalState.remainingMs).toBe(0);
    expect(finalState.nexusHp).toBeGreaterThan(0);
  });

  it('ends early if Core Nexus HP reaches 0', () => {
    const s0 = createInitialState('C9-BREACH', true);
    s0.nexusHp = 10;
    s0.units = [
      {
        id: 99,
        team: 'enemy',
        lane: 1,
        progress: 0.041,
        hp: 80,
        maxHp: 80,
        power: 15,
        speed: 0.2,
        isVanguard: false,
        clashing: false,
      },
    ];
    const s1 = stepSimulation(s0, 100, { type: 'noop' });
    expect(s1.nexusHp).toBe(0);
    expect(s1.phase).toBe('finished');
  });

  it('awards victory bonus if Rival Bastion HP hits 0', () => {
    const s0 = createInitialState('C9-WIN', true);
    s0.rivalBastionHp = 5;
    s0.units = [
      {
        id: 88,
        team: 'ally',
        lane: 1,
        progress: 0.959,
        hp: 90,
        maxHp: 90,
        power: 20,
        speed: 0.2,
        isVanguard: false,
        clashing: false,
      },
    ];
    const s1 = stepSimulation(s0, 100, { type: 'noop' });
    expect(s1.rivalBastionHp).toBe(0);
    expect(s1.phase).toBe('finished');
    expect(s1.score).toBeGreaterThanOrEqual(1200);
  });
});

describe('Wave and minion collision physics', () => {
  it('advances non-clashing allied waves forward and enemy waves backward', () => {
    const s0 = createInitialState('C9-MOVE', true);
    s0.units = [
      {
        id: 1,
        team: 'ally',
        lane: 0,
        progress: 0.2,
        hp: 80,
        maxHp: 80,
        power: 14,
        speed: 0.1,
        isVanguard: false,
        clashing: false,
      },
      {
        id: 2,
        team: 'enemy',
        lane: 2,
        progress: 0.8,
        hp: 80,
        maxHp: 80,
        power: 14,
        speed: 0.1,
        isVanguard: false,
        clashing: false,
      },
    ];
    const s1 = stepSimulation(s0, 200, { type: 'noop' });
    const ally = s1.units.find((u) => u.id === 1)!;
    const enemy = s1.units.find((u) => u.id === 2)!;
    expect(ally.progress).toBeGreaterThan(0.2);
    expect(enemy.progress).toBeLessThan(0.8);
  });

  it('gives focused lane allied wave faster movement speed', () => {
    const base = createInitialState('C9-RALLY', true);
    base.units = [
      {
        id: 1,
        team: 'ally',
        lane: 0,
        progress: 0.2,
        hp: 80,
        maxHp: 80,
        power: 14,
        speed: 0.1,
        isVanguard: false,
        clashing: false,
      },
      {
        id: 2,
        team: 'ally',
        lane: 2,
        progress: 0.2,
        hp: 80,
        maxHp: 80,
        power: 14,
        speed: 0.1,
        isVanguard: false,
        clashing: false,
      },
    ];
    base.focusedLane = 0;
    const next = stepSimulation(base, 200, { type: 'noop' });
    const topAlly = next.units.find((u) => u.id === 1)!;
    const botAlly = next.units.find((u) => u.id === 2)!;
    expect(topAlly.progress).toBeGreaterThan(botAlly.progress);
  });

  it('engages opposing units within LANE_CLASH_RANGE and trades HP', () => {
    const s0 = createInitialState('C9-CLASH', true);
    s0.units = [
      {
        id: 1,
        team: 'ally',
        lane: 1,
        progress: 0.5,
        hp: 100,
        maxHp: 100,
        power: 20,
        speed: 0.05,
        isVanguard: false,
        clashing: false,
      },
      {
        id: 2,
        team: 'enemy',
        lane: 1,
        progress: 0.5 + LANE_CLASH_RANGE * 0.5,
        hp: 100,
        maxHp: 100,
        power: 20,
        speed: 0.05,
        isVanguard: false,
        clashing: false,
      },
    ];
    const s1 = stepSimulation(s0, 200, { type: 'noop' });
    const ally = s1.units.find((u) => u.id === 1)!;
    const enemy = s1.units.find((u) => u.id === 2)!;
    expect(ally.clashing).toBe(true);
    expect(enemy.clashing).toBe(true);
    expect(ally.hp).toBeLessThan(100);
    expect(enemy.hp).toBeLessThan(100);
  });

  it('applies focused lane DPS advantage during clash', () => {
    const s0 = createInitialState('C9-DPS', true);
    s0.focusedLane = 1;
    s0.units = [
      {
        id: 1,
        team: 'ally',
        lane: 1,
        progress: 0.5,
        hp: 100,
        maxHp: 100,
        power: 20,
        speed: 0.05,
        isVanguard: false,
        clashing: false,
      },
      {
        id: 2,
        team: 'enemy',
        lane: 1,
        progress: 0.52,
        hp: 100,
        maxHp: 100,
        power: 20,
        speed: 0.05,
        isVanguard: false,
        clashing: false,
      },
    ];
    const s1 = stepSimulation(s0, 200, { type: 'noop' });
    const ally = s1.units.find((u) => u.id === 1)!;
    const enemy = s1.units.find((u) => u.id === 2)!;
    expect(enemy.hp).toBeLessThan(ally.hp);
  });

  it('awards wavesCleared and points when enemy minion HP drops to 0', () => {
    const s0 = createInitialState('C9-KILL', true);
    s0.units = [
      {
        id: 1,
        team: 'ally',
        lane: 1,
        progress: 0.5,
        hp: 100,
        maxHp: 100,
        power: 100,
        speed: 0.05,
        isVanguard: false,
        clashing: false,
      },
      {
        id: 2,
        team: 'enemy',
        lane: 1,
        progress: 0.52,
        hp: 5,
        maxHp: 80,
        power: 10,
        speed: 0.05,
        isVanguard: false,
        clashing: false,
      },
    ];
    const s1 = stepSimulation(s0, 200, { type: 'noop' });
    expect(s1.stats.wavesCleared).toBe(1);
    expect(s1.score).toBeGreaterThan(0);
  });

  it('computes lane pressure ratio bounded in [0, 100]', () => {
    const s0 = createInitialState('C9-PRES', true);
    expect(getLanePressure(s0, 0)).toBeGreaterThanOrEqual(0);
    expect(getLanePressure(s0, 0)).toBeLessThanOrEqual(100);
    s0.units = [];
    expect(getLanePressure(s0, 0)).toBe(50);
  });

  it('maps unit coordinates smoothly via getUnitPosition', () => {
    const p = getUnitPosition({ lane: 1, progress: 0.5 });
    expect(p).toEqual(RIVER_SPIRE_POS);
  });
});

describe('Fog-of-war ward reveal geometry', () => {
  it('always reveals Ally Nexus vicinity within NEXUS_VISION_RADIUS', () => {
    const s0 = createInitialState('C9-VIS', true);
    s0.units = [];
    s0.wards = [];
    expect(isPositionRevealed(s0, ALLY_NEXUS_POS)).toBe(true);
    expect(
      isPositionRevealed(s0, {
        x: ALLY_NEXUS_POS.x + NEXUS_VISION_RADIUS - 2,
        y: ALLY_NEXUS_POS.y,
      })
    ).toBe(true);
    expect(isPositionRevealed(s0, RIVAL_NEXUS_POS)).toBe(false);
  });

  it('checks exact circle boundary inclusively with isPointInCircle', () => {
    expect(isPointInCircle({ x: 10, y: 0 }, { x: 0, y: 0 }, 10)).toBe(true);
    expect(isPointInCircle({ x: 11, y: 0 }, { x: 0, y: 0 }, 10)).toBe(false);
  });

  it('deploys a Pulse Ward on ward_sweep and deducts WARD_COST stamina', () => {
    const s0 = createInitialState('C9-WARD', true);
    const s1 = stepSimulation(s0, 20, { type: 'ward_sweep', x: 480, y: 280, lane: 1 });
    expect(s1.wards.length).toBe(1);
    expect(s1.wards[0].radius).toBe(WARD_RADIUS);
    expect(s1.stamina).toBeCloseTo(MAX_STAMINA - WARD_COST, 0);
    expect(isPositionRevealed(s1, RIVER_SPIRE_POS)).toBe(true);
  });

  it('enforces MAX_ACTIVE_WARDS cap by retiring oldest ward', () => {
    let s = createInitialState('C9-MAXW', true);
    for (let i = 0; i < MAX_ACTIVE_WARDS + 2; i += 1) {
      s.wardCooldownMs = 0;
      s.stamina = MAX_STAMINA;
      s = stepSimulation(s, 20, {
        type: 'ward_sweep',
        x: 200 + i * 110,
        y: 200,
        lane: 1,
      });
    }
    expect(s.wards.length).toBe(MAX_ACTIVE_WARDS);
  });

  it('sweeps enemy Shadow Wards inside Pulse Ward radius and increases combo & score', () => {
    const s0 = createInitialState('C9-SWEEP', true);
    s0.shadowWards = [{ id: 500, x: 480, y: 280, lane: 1, remainingMs: 10_000 }];
    const s1 = stepSimulation(s0, 20, { type: 'ward_sweep', x: 480, y: 280, lane: 1 });
    expect(s1.shadowWards.length).toBe(0);
    expect(s1.stats.wardsSwept).toBe(1);
    expect(s1.combo).toBeGreaterThan(1.0);
    expect(s1.score).toBeGreaterThanOrEqual(85);
  });

  it('reveals stealthed Phantom Raiders caught inside newly deployed ward vision', () => {
    const s0 = createInitialState('C9-SPOT', true);
    s0.raiders = [
      {
        id: 700,
        lane: 1,
        path: [RIVER_SPIRE_POS, RIVER_SPIRE_POS, getLanePoint(1, 0.34)],
        progress: 0.1,
        speed: 0.2,
        hp: 95,
        maxHp: 95,
        revealed: false,
        stealth: true,
        etaMs: 4000,
      },
    ];
    const s1 = stepSimulation(s0, 20, { type: 'ward_sweep', x: 480, y: 280, lane: 1 });
    expect(s1.raiders[0].revealed).toBe(true);
    expect(s1.raiders[0].stealth).toBe(false);
  });

  it('expires wards cleanly once remainingMs reaches zero', () => {
    const s0 = createInitialState('C9-EXPIRE', true);
    const s1 = stepSimulation(s0, 20, { type: 'ward_sweep', x: 480, y: 280, lane: 1 });
    s1.wards[0].remainingMs = 15;
    const s2 = stepSimulation(s1, 20, { type: 'noop' });
    expect(s2.wards.length).toBe(0);
  });

  it('prevents ward deployment while on cooldown or insufficient stamina', () => {
    const s0 = createInitialState('C9-NOCD', true);
    s0.stamina = WARD_COST - 5;
    const s1 = stepSimulation(s0, 20, { type: 'ward_sweep' });
    expect(s1.wards.length).toBe(0);

    s0.stamina = MAX_STAMINA;
    s0.wardCooldownMs = 500;
    const s2 = stepSimulation(s0, 20, { type: 'ward_sweep' });
    expect(s2.wards.length).toBe(0);
  });

  it('includes ward and wave vision circles in getVisionCircles and updates coverage %', () => {
    const s0 = createInitialState('C9-COV', true);
    const baseCov = computeWardCoveragePercent(s0);
    const s1 = stepSimulation(s0, 20, { type: 'ward_sweep', x: 480, y: 280, lane: 1 });
    const circles = getVisionCircles(s1);
    expect(circles.some((c) => c.source === 'ward')).toBe(true);
    expect(computeWardCoveragePercent(s1)).toBeGreaterThanOrEqual(baseCov);
  });
});

describe('River Spire critical smite timing windows', () => {
  it('registers Critical Smite inside +-180ms window with +450 base pts, +8 Nexus HP, and Vanguard spawn', () => {
    const s0 = createInitialState('C9-CRIT', true);
    s0.nexusHp = 80;
    s0.spire.phase = 'charging';
    s0.spire.windowOffsetMs = -CRITICAL_SMITE_WINDOW_MS + 30; // -150ms -> inside +-180ms after 20ms step
    const beforeUnits = s0.units.length;
    const s1 = stepSimulation(s0, 20, { type: 'burst_capture' });
    expect(s1.stats.criticalSmites).toBe(1);
    expect(s1.score).toBe(675); // 450 * 1.5x combo raised on critical hit
    expect(s1.nexusHp).toBe(88);
    expect(s1.spire.phase).toBe('dormant');
    expect(s1.units.length).toBe(beforeUnits + 1);
    expect(s1.units[s1.units.length - 1].isVanguard).toBe(true);
  });

  it('registers Critical Smite at exact +180ms upper boundary', () => {
    const s0 = createInitialState('C9-EDGE', true);
    s0.spire.phase = 'charging';
    s0.spire.windowOffsetMs = 160; // +20ms step => +180ms
    const s1 = stepSimulation(s0, 20, { type: 'burst_capture' });
    expect(s1.stats.criticalSmites).toBe(1);
  });

  it('registers Secure Capture (not Critical) between 181ms and 420ms', () => {
    const s0 = createInitialState('C9-SEC', true);
    s0.spire.phase = 'charging';
    s0.spire.windowOffsetMs = -(OUTER_SMITE_WINDOW_MS - 60); // -360ms -> -340ms after 20ms
    const s1 = stepSimulation(s0, 20, { type: 'burst_capture' });
    expect(s1.stats.criticalSmites).toBe(0);
    expect(s1.stats.secureSmites).toBe(1);
    expect(s1.score).toBe(275); // 220 * 1.25x combo raised on secure capture
  });

  it('whiffs and applies 1200ms lockout + combo drop when smiting too early', () => {
    const s0 = createInitialState('C9-WHIFF', true);
    s0.combo = 2.0;
    s0.spire.phase = 'charging';
    s0.spire.windowOffsetMs = -1100;
    const s1 = stepSimulation(s0, 20, { type: 'burst_capture' });
    expect(s1.stats.whiffedSmites).toBe(1);
    expect(s1.spire.lockoutMs).toBeGreaterThan(1000);
    expect(s1.combo).toBe(1.5);
  });

  it('expires Spire and spawns enemy mid wave if uncaptured past +420ms', () => {
    const s0 = createInitialState('C9-EXP-SPIRE', true);
    s0.spire.phase = 'charging';
    s0.spire.windowOffsetMs = OUTER_SMITE_WINDOW_MS - 5;
    const beforeEnemyCount = s0.units.filter((u) => u.team === 'enemy').length;
    const s1 = stepSimulation(s0, 20, { type: 'noop' });
    expect(s1.spire.phase).toBe('dormant');
    expect(s1.spire.misses).toBe(1);
    expect(s1.units.filter((u) => u.team === 'enemy').length).toBe(beforeEnemyCount + 1);
  });

  it('fires Lane Burst Strike when Spire is dormant, intercepting raiders on focused lane', () => {
    const s0 = createInitialState('C9-BURST', true);
    s0.focusedLane = 2;
    s0.raiders = [
      {
        id: 801,
        lane: 2,
        path: [RIVER_SPIRE_POS, getDefaultWardSpot(2), getLanePoint(2, 0.34)],
        progress: 0.4,
        speed: 0.2,
        hp: 95,
        maxHp: 95,
        revealed: true,
        stealth: false,
        etaMs: 2500,
      },
    ];
    const s1 = stepSimulation(s0, 20, { type: 'burst_capture' });
    expect(s1.stats.raidersIntercepted).toBe(1);
    expect(s1.score).toBeGreaterThanOrEqual(180);
    expect(s1.stamina).toBeLessThan(MAX_STAMINA - BURST_COST + 1);
  });

  it('tracks Raider path interpolation and reduces Nexus HP on blind ambush', () => {
    const s0 = createInitialState('C9-AMBUSH', true);
    s0.units = [];
    s0.raiders = [
      {
        id: 802,
        lane: 0,
        path: [RIVER_SPIRE_POS, getDefaultWardSpot(0), getLanePoint(0, 0.34)],
        progress: 0.99,
        speed: 0.2,
        hp: 95,
        maxHp: 95,
        revealed: false,
        stealth: true,
        etaMs: 50,
      },
    ];
    expect(getRaiderPosition({ path: s0.raiders[0].path, progress: 0.5 })).toEqual(
      getDefaultWardSpot(0)
    );
    const s1 = stepSimulation(s0, 100, { type: 'noop' });
    expect(s1.nexusHp).toBe(90);
    expect(s1.stats.ambushesSuffered).toBe(1);
  });
});

describe('Adaptive Opponent AI Coach counter-selection', () => {
  it('selects fog_ambush when river vision coverage falls below 30%', () => {
    const s0 = createInitialState('C9-AI-FOG', true);
    s0.wards = [];
    s0.units = [];
    evaluateAiCoach(s0);
    expect(s0.aiCoach.wardCoveragePct).toBeLessThan(30);
    expect(s0.aiCoach.strategy).toBe('fog_ambush');
    expect(s0.aiCoach.adaptationCount).toBe(1);
  });

  it('selects split_pressure when player camps one lane predictably with adequate vision', () => {
    const s0 = createInitialState('C9-AI-SPLIT', true);
    s0.wards = [
      { id: 1, x: 240, y: 120, radius: 220, remainingMs: 9000, maxMs: 12000, lane: 0 },
      { id: 2, x: 520, y: 280, radius: 220, remainingMs: 9000, maxMs: 12000, lane: 1 },
      { id: 3, x: 740, y: 440, radius: 220, remainingMs: 9000, maxMs: 12000, lane: 2 },
    ];
    s0.recentFocusWindow = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    evaluateAiCoach(s0);
    expect(s0.aiCoach.predictabilityPct).toBeGreaterThanOrEqual(58);
    expect(s0.aiCoach.dominantLane).toBe(0);
    expect(s0.aiCoach.strategy).toBe('split_pressure');
  });

  it('selects spire_contest after 2+ critical smites when vision & lane entropy are balanced', () => {
    const s0 = createInitialState('C9-AI-SPIRE', true);
    s0.wards = [
      { id: 1, x: 240, y: 120, radius: 220, remainingMs: 9000, maxMs: 12000, lane: 0 },
      { id: 2, x: 520, y: 280, radius: 220, remainingMs: 9000, maxMs: 12000, lane: 1 },
      { id: 3, x: 740, y: 440, radius: 220, remainingMs: 9000, maxMs: 12000, lane: 2 },
    ];
    s0.recentFocusWindow = [0, 1, 2, 0, 1, 2, 0, 1, 2];
    s0.spire.criticalHits = 2;
    evaluateAiCoach(s0);
    expect(s0.aiCoach.strategy).toBe('spire_contest');
  });

  it('selects lane_overwhelm when tempo shift entropy is high and no spire streak', () => {
    const s0 = createInitialState('C9-AI-TEMPO', true);
    s0.wards = [
      { id: 1, x: 240, y: 120, radius: 220, remainingMs: 9000, maxMs: 12000, lane: 0 },
      { id: 2, x: 520, y: 280, radius: 220, remainingMs: 9000, maxMs: 12000, lane: 1 },
      { id: 3, x: 740, y: 440, radius: 220, remainingMs: 9000, maxMs: 12000, lane: 2 },
    ];
    s0.recentFocusWindow = [0, 1, 2, 0, 1, 2, 0, 1, 2];
    s0.spire.criticalHits = 0;
    evaluateAiCoach(s0);
    expect(s0.aiCoach.tempoShiftPct).toBeGreaterThanOrEqual(55);
    expect(s0.aiCoach.strategy).toBe('lane_overwhelm');
  });

  it('caps telemetryLog to at most 6 entries across multiple adaptations', () => {
    const s0 = createInitialState('C9-LOG', true);
    for (let i = 0; i < 10; i += 1) {
      s0.wards = i % 2 === 0 ? [] : [{ id: 1, x: 480, y: 280, radius: 400, remainingMs: 9000, maxMs: 12000, lane: 1 }];
      s0.recentFocusWindow = [0, 0, 0, 0, 0, 0];
      evaluateAiCoach(s0);
    }
    expect(s0.aiCoach.telemetryLog.length).toBeLessThanOrEqual(6);
  });
});

describe('Scoring invariants, ranks, and Broadcast Match Card', () => {
  it('computes Gold, Silver, and Bronze ranks accurately', () => {
    expect(computeArenaRank(RANK_THRESHOLDS.gold, 80)).toBe('Gold');
    expect(computeArenaRank(RANK_THRESHOLDS.silver, 60)).toBe('Silver');
    expect(computeArenaRank(RANK_THRESHOLDS.silver - 1, 100)).toBe('Bronze');
    expect(computeArenaRank(9999, 0)).toBe('Bronze');
  });

  it('clamps combo multiplier between 1.0x and 4.0x', () => {
    const s0 = createInitialState('C9-COMBO', true);
    s0.combo = 3.9;
    s0.spire.phase = 'charging';
    s0.spire.windowOffsetMs = 0;
    const s1 = stepSimulation(s0, 20, { type: 'burst_capture' });
    expect(s1.combo).toBe(4.0);

    s1.combo = 1.0;
    s1.spire.phase = 'charging';
    s1.spire.windowOffsetMs = -1500;
    s1.spire.lockoutMs = 0;
    s1.burstCooldownMs = 0;
    const s2 = stepSimulation(s1, 20, { type: 'burst_capture' });
    expect(s2.combo).toBe(1.0);
  });

  it('never allows stamina to go negative or exceed MAX_STAMINA', () => {
    let s = createInitialState('C9-STAM', true);
    for (let i = 0; i < 50; i += 1) {
      s = stepSimulation(s, 100, { type: 'noop' });
      expect(s.stamina).toBeGreaterThanOrEqual(0);
      expect(s.stamina).toBeLessThanOrEqual(MAX_STAMINA);
    }
  });

  it('builds shareable Broadcast Match Card containing seed, rank, score, and AI metrics', () => {
    const s0 = createInitialState('CARD-SEED-99', true);
    s0.score = 4850;
    s0.stats.criticalSmites = 3;
    s0.stats.wardsSwept = 4;
    s0.stats.raidersIntercepted = 2;
    const card = buildBroadcastCard(s0);
    expect(card.rank).toBe('Gold');
    expect(card.shareText).toContain('CARD-SEED-99');
    expect(card.shareText).toContain('Gold');
    expect(card.shareText).toContain('4,850');
  });
});
