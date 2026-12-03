export type LaneIndex = 0 | 1 | 2;

export type MatchPhase = 'ready' | 'playing' | 'finished';

export type ArenaRank = 'Gold' | 'Silver' | 'Bronze';

export type CounterStrategy =
  | 'balanced_probe'
  | 'split_pressure'
  | 'fog_ambush'
  | 'spire_contest'
  | 'lane_overwhelm';

export type SpirePhase = 'dormant' | 'charging';

export interface Point {
  x: number;
  y: number;
}

export interface VisionCircle {
  x: number;
  y: number;
  radius: number;
  source: 'nexus' | 'ward' | 'wave';
}

export interface WaveUnit {
  id: number;
  team: 'ally' | 'enemy';
  lane: LaneIndex;
  progress: number;
  hp: number;
  maxHp: number;
  power: number;
  speed: number;
  isVanguard: boolean;
  clashing: boolean;
}

export interface PulseWard {
  id: number;
  x: number;
  y: number;
  radius: number;
  remainingMs: number;
  maxMs: number;
  lane: LaneIndex;
}

export interface ShadowWard {
  id: number;
  x: number;
  y: number;
  lane: LaneIndex;
  remainingMs: number;
}

export interface PhantomRaider {
  id: number;
  lane: LaneIndex;
  path: Point[];
  progress: number;
  speed: number;
  hp: number;
  maxHp: number;
  revealed: boolean;
  stealth: boolean;
  etaMs: number;
}

export interface SpireState {
  phase: SpirePhase;
  cooldownMs: number;
  windowOffsetMs: number;
  criticalWindowMs: number;
  outerWindowMs: number;
  lockoutMs: number;
  capturesWon: number;
  criticalHits: number;
  misses: number;
}

export interface AiTelemetryEntry {
  timeMs: number;
  strategy: CounterStrategy;
  message: string;
  confidencePct: number;
}

export interface AiCoachState {
  strategy: CounterStrategy;
  predictabilityPct: number;
  tempoShiftPct: number;
  dominantLane: LaneIndex;
  wardCoveragePct: number;
  adaptationCount: number;
  evalCooldownMs: number;
  lastDirective: string;
  telemetryLog: AiTelemetryEntry[];
}

export interface BlitzEvent {
  type:
    | 'focus_shift'
    | 'ward_deployed'
    | 'ward_swept'
    | 'raider_spotted'
    | 'raider_intercepted'
    | 'raider_ambush'
    | 'critical_smite'
    | 'secure_smite'
    | 'smite_whiff'
    | 'lane_burst'
    | 'wave_siege'
    | 'nexus_breach'
    | 'ai_adapt'
    | 'match_end';
  x: number;
  y: number;
  lane?: LaneIndex;
  label?: string;
  points?: number;
}

export type BlitzCommand =
  | { type: 'focus_lane'; lane: LaneIndex }
  | { type: 'ward_sweep'; x?: number; y?: number; lane?: LaneIndex }
  | { type: 'burst_capture' }
  | { type: 'noop' };

export interface CommandLogEntry {
  tick: number;
  cmd: BlitzCommand;
}

export interface MatchStats {
  wavesCleared: number;
  siegesLanded: number;
  wardsDeployed: number;
  wardsSwept: number;
  raidersIntercepted: number;
  ambushesSuffered: number;
  criticalSmites: number;
  secureSmites: number;
  whiffedSmites: number;
  laneFocusCounts: [number, number, number];
  maxCombo: number;
}

export interface BlitzState {
  seed: string;
  rngState: number;
  phase: MatchPhase;
  tick: number;
  elapsedMs: number;
  remainingMs: number;
  score: number;
  combo: number;
  nexusHp: number;
  maxNexusHp: number;
  rivalBastionHp: number;
  maxRivalBastionHp: number;
  stamina: number;
  maxStamina: number;
  focusedLane: LaneIndex;
  wardCooldownMs: number;
  burstCooldownMs: number;
  waveSpawnCooldownMs: number;
  enemySpawnCooldownMs: number;
  raiderCooldownMs: number;
  nextEntityId: number;
  units: WaveUnit[];
  wards: PulseWard[];
  shadowWards: ShadowWard[];
  raiders: PhantomRaider[];
  spire: SpireState;
  aiCoach: AiCoachState;
  recentFocusWindow: LaneIndex[];
  stats: MatchStats;
  lastEvents: BlitzEvent[];
}

export interface BroadcastSummaryCard {
  seed: string;
  score: number;
  rank: ArenaRank;
  nexusHpPct: number;
  criticalSmites: number;
  totalSmites: number;
  wardsSwept: number;
  raidersIntercepted: number;
  aiPredictabilityPct: number;
  aiAdaptations: number;
  maxCombo: number;
  shareText: string;
}

export const ARENA_WIDTH = 960;
export const ARENA_HEIGHT = 560;
export const MATCH_DURATION_MS = 60_000;
export const FIXED_STEP_MS = 20;

export const CRITICAL_SMITE_WINDOW_MS = 180;
export const OUTER_SMITE_WINDOW_MS = 420;
export const SPIRE_CHARGE_LEAD_MS = 2200;

export const MAX_STAMINA = 100;
export const STAMINA_REGEN_PER_SEC = 13.5;
export const WARD_COST = 20;
export const BURST_COST = 16;
export const WARD_RADIUS = 165;
export const WARD_DURATION_MS = 12_000;
export const MAX_ACTIVE_WARDS = 3;
export const WARD_COOLDOWN_MS = 1600;
export const BURST_COOLDOWN_MS = 700;

export const LANE_CLASH_RANGE = 0.068;
export const NEXUS_VISION_RADIUS = 175;
export const WAVE_VISION_RADIUS = 85;

export const ALLY_NEXUS_POS: Point = { x: 100, y: 468 };
export const RIVAL_NEXUS_POS: Point = { x: 860, y: 92 };
export const RIVER_SPIRE_POS: Point = { x: 480, y: 280 };

export const LANE_LABELS: readonly [string, string, string] = [
  'Top Ridge',
  'Mid Conduit',
  'Bot Basin',
];

export const RANK_THRESHOLDS = {
  gold: 4500,
  silver: 2400,
} as const;

const LANE_ELBOWS: readonly [Point, Point, Point] = [
  { x: 108, y: 92 },
  { x: 480, y: 280 },
  { x: 852, y: 468 },
];

const DEFAULT_WARD_SPOTS: readonly [Point, Point, Point] = [
  { x: 215, y: 112 },
  { x: 480, y: 280 },
  { x: 745, y: 448 },
];

const VISION_SAMPLE_GRID: readonly Point[] = [
  { x: 200, y: 110 },
  { x: 340, y: 195 },
  { x: 480, y: 280 },
  { x: 620, y: 365 },
  { x: 760, y: 450 },
  { x: 290, y: 92 },
  { x: 640, y: 92 },
  { x: 320, y: 468 },
  { x: 670, y: 468 },
  { x: 480, y: 180 },
];

export function fnv1a32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0 || 1;
}

export function mulberry32Step(state: number): { value: number; nextState: number } {
  const nextState = (state + 0x6d2b79f5) >>> 0;
  let t = Math.imul(nextState ^ (nextState >>> 15), 1 | nextState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState };
}

function nextRand(state: BlitzState): number {
  const step = mulberry32Step(state.rngState);
  state.rngState = step.nextState;
  return step.value;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function getDefaultWardSpot(lane: LaneIndex): Point {
  return { ...DEFAULT_WARD_SPOTS[lane] };
}

export function getLanePoint(lane: LaneIndex, progress: number): Point {
  const t = clamp(progress, 0, 1);
  const elbow = LANE_ELBOWS[lane];
  if (t <= 0.5) {
    const localT = t * 2;
    return {
      x: ALLY_NEXUS_POS.x + (elbow.x - ALLY_NEXUS_POS.x) * localT,
      y: ALLY_NEXUS_POS.y + (elbow.y - ALLY_NEXUS_POS.y) * localT,
    };
  }
  const localT = (t - 0.5) * 2;
  return {
    x: elbow.x + (RIVAL_NEXUS_POS.x - elbow.x) * localT,
    y: elbow.y + (RIVAL_NEXUS_POS.y - elbow.y) * localT,
  };
}

export function getUnitPosition(unit: Pick<WaveUnit, 'lane' | 'progress'>): Point {
  return getLanePoint(unit.lane, unit.progress);
}

export function getRaiderPosition(raider: Pick<PhantomRaider, 'path' | 'progress'>): Point {
  const p = clamp(raider.progress, 0, 1);
  const [start, mid, end] = raider.path;
  if (p <= 0.5) {
    const t = p * 2;
    return {
      x: start.x + (mid.x - start.x) * t,
      y: start.y + (mid.y - start.y) * t,
    };
  }
  const t = (p - 0.5) * 2;
  return {
    x: mid.x + (end.x - mid.x) * t,
    y: mid.y + (end.y - mid.y) * t,
  };
}

export function getVisionCircles(state: Pick<BlitzState, 'wards' | 'units'>): VisionCircle[] {
  const circles: VisionCircle[] = [
    {
      x: ALLY_NEXUS_POS.x,
      y: ALLY_NEXUS_POS.y,
      radius: NEXUS_VISION_RADIUS,
      source: 'nexus',
    },
  ];

  for (const ward of state.wards) {
    circles.push({
      x: ward.x,
      y: ward.y,
      radius: ward.radius,
      source: 'ward',
    });
  }

  for (const unit of state.units) {
    if (unit.team === 'ally' && unit.hp > 0) {
      const pos = getUnitPosition(unit);
      circles.push({
        x: pos.x,
        y: pos.y,
        radius: WAVE_VISION_RADIUS,
        source: 'wave',
      });
    }
  }

  return circles;
}

export function isPointInCircle(point: Point, center: Point, radius: number): boolean {
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  return dx * dx + dy * dy <= radius * radius;
}

export function isPositionRevealed(
  state: Pick<BlitzState, 'wards' | 'units'>,
  pos: Point
): boolean {
  const circles = getVisionCircles(state);
  for (const circle of circles) {
    if (isPointInCircle(pos, circle, circle.radius)) {
      return true;
    }
  }
  return false;
}

export function computeWardCoveragePercent(
  state: Pick<BlitzState, 'wards' | 'units'>
): number {
  let lit = 0;
  for (const sample of VISION_SAMPLE_GRID) {
    if (isPositionRevealed(state, sample)) {
      lit += 1;
    }
  }
  return Math.round((lit / VISION_SAMPLE_GRID.length) * 100);
}

export function computeArenaRank(score: number, nexusHp: number): ArenaRank {
  if (nexusHp <= 0) {
    return 'Bronze';
  }
  if (score >= RANK_THRESHOLDS.gold) {
    return 'Gold';
  }
  if (score >= RANK_THRESHOLDS.silver) {
    return 'Silver';
  }
  return 'Bronze';
}

export function getLanePressure(state: BlitzState, lane: LaneIndex): number {
  let allyPower = 0;
  let enemyPower = 0;
  for (const unit of state.units) {
    if (unit.lane !== lane || unit.hp <= 0) continue;
    if (unit.team === 'ally') {
      allyPower += unit.hp * (0.6 + unit.progress * 0.6);
    } else {
      enemyPower += unit.hp * (0.6 + (1 - unit.progress) * 0.6);
    }
  }
  const total = allyPower + enemyPower;
  if (total <= 0) return 50;
  return Math.round((allyPower / total) * 100);
}

function buildRaiderPath(lane: LaneIndex, state: BlitzState): Point[] {
  const laneIntercept = getLanePoint(lane, 0.34);
  const startRoll = nextRand(state);
  const riverStart: Point =
    startRoll < 0.5
      ? { x: RIVER_SPIRE_POS.x, y: RIVER_SPIRE_POS.y }
      : { x: 640, y: 180 };
  const midChoke = DEFAULT_WARD_SPOTS[lane];
  return [riverStart, midChoke, laneIntercept];
}

function spawnWaveUnit(
  state: BlitzState,
  team: 'ally' | 'enemy',
  lane: LaneIndex,
  isVanguard = false
): WaveUnit {
  const id = state.nextEntityId++;
  const baseHp = isVanguard ? 155 : team === 'ally' ? 86 : 84;
  const basePower = isVanguard ? 28 : 14;
  const baseSpeed = isVanguard ? 0.068 : 0.052;

  const unit: WaveUnit = {
    id,
    team,
    lane,
    progress: team === 'ally' ? 0.06 : 0.94,
    hp: baseHp,
    maxHp: baseHp,
    power: basePower,
    speed: baseSpeed,
    isVanguard,
    clashing: false,
  };
  state.units.push(unit);
  return unit;
}

function spawnShadowWard(state: BlitzState, lane: LaneIndex): ShadowWard {
  const spot = DEFAULT_WARD_SPOTS[lane];
  const jitterX = (nextRand(state) - 0.5) * 44;
  const jitterY = (nextRand(state) - 0.5) * 44;
  const sw: ShadowWard = {
    id: state.nextEntityId++,
    x: clamp(spot.x + jitterX, 140, ARENA_WIDTH - 140),
    y: clamp(spot.y + jitterY, 70, ARENA_HEIGHT - 70),
    lane,
    remainingMs: 14_000,
  };
  state.shadowWards.push(sw);
  return sw;
}

function spawnPhantomRaider(state: BlitzState, lane: LaneIndex): PhantomRaider {
  const path = buildRaiderPath(lane, state);
  const speed = state.aiCoach.strategy === 'fog_ambush' ? 0.24 : 0.19;
  const raider: PhantomRaider = {
    id: state.nextEntityId++,
    lane,
    path,
    progress: 0,
    speed,
    hp: 95,
    maxHp: 95,
    revealed: false,
    stealth: true,
    etaMs: Math.round((1 / speed) * 1000),
  };
  state.raiders.push(raider);
  return raider;
}

export function createInitialState(
  seed = 'C9-BLITZ-2026',
  startPlaying = false
): BlitzState {
  const cleanSeed = seed.trim() || 'C9-BLITZ-2026';
  const rngState = fnv1a32(cleanSeed);

  const state: BlitzState = {
    seed: cleanSeed,
    rngState,
    phase: startPlaying ? 'playing' : 'ready',
    tick: 0,
    elapsedMs: 0,
    remainingMs: MATCH_DURATION_MS,
    score: 0,
    combo: 1.0,
    nexusHp: 100,
    maxNexusHp: 100,
    rivalBastionHp: 100,
    maxRivalBastionHp: 100,
    stamina: MAX_STAMINA,
    maxStamina: MAX_STAMINA,
    focusedLane: 1,
    wardCooldownMs: 0,
    burstCooldownMs: 0,
    waveSpawnCooldownMs: 2600,
    enemySpawnCooldownMs: 2900,
    raiderCooldownMs: 5200,
    nextEntityId: 1,
    units: [],
    wards: [],
    shadowWards: [],
    raiders: [],
    spire: {
      phase: 'dormant',
      cooldownMs: 5200,
      windowOffsetMs: -SPIRE_CHARGE_LEAD_MS,
      criticalWindowMs: CRITICAL_SMITE_WINDOW_MS,
      outerWindowMs: OUTER_SMITE_WINDOW_MS,
      lockoutMs: 0,
      capturesWon: 0,
      criticalHits: 0,
      misses: 0,
    },
    aiCoach: {
      strategy: 'balanced_probe',
      predictabilityPct: 33,
      tempoShiftPct: 50,
      dominantLane: 1,
      wardCoveragePct: 20,
      adaptationCount: 0,
      evalCooldownMs: 2500,
      lastDirective: 'Balanced lane probe active — reading opening macro.',
      telemetryLog: [
        {
          timeMs: 0,
          strategy: 'balanced_probe',
          message: 'Balanced lane probe active — reading opening macro.',
          confidencePct: 54,
        },
      ],
    },
    recentFocusWindow: [1],
    stats: {
      wavesCleared: 0,
      siegesLanded: 0,
      wardsDeployed: 0,
      wardsSwept: 0,
      raidersIntercepted: 0,
      ambushesSuffered: 0,
      criticalSmites: 0,
      secureSmites: 0,
      whiffedSmites: 0,
      laneFocusCounts: [0, 1, 0],
      maxCombo: 1.0,
    },
    lastEvents: [],
  };

  // Seed opening symmetric waves across all 3 lanes and 2 river shadow wards
  for (const lane of [0, 1, 2] as const) {
    const ally = spawnWaveUnit(state, 'ally', lane, false);
    ally.progress = 0.24;
    const enemy = spawnWaveUnit(state, 'enemy', lane, false);
    enemy.progress = 0.76;
  }
  spawnShadowWard(state, 0);
  spawnShadowWard(state, 2);
  state.aiCoach.wardCoveragePct = computeWardCoveragePercent(state);

  return state;
}

function cloneState(state: BlitzState): BlitzState {
  return {
    ...state,
    units: state.units.map((u) => ({ ...u })),
    wards: state.wards.map((w) => ({ ...w })),
    shadowWards: state.shadowWards.map((sw) => ({ ...sw })),
    raiders: state.raiders.map((r) => ({
      ...r,
      path: r.path.map((p) => ({ ...p })),
    })),
    spire: { ...state.spire },
    aiCoach: {
      ...state.aiCoach,
      telemetryLog: state.aiCoach.telemetryLog.map((t) => ({ ...t })),
    },
    recentFocusWindow: [...state.recentFocusWindow],
    stats: {
      ...state.stats,
      laneFocusCounts: [...state.stats.laneFocusCounts] as [number, number, number],
    },
    lastEvents: [],
  };
}

function addScore(state: BlitzState, basePoints: number): number {
  const awarded = Math.round(basePoints * state.combo);
  state.score += awarded;
  return awarded;
}

function raiseCombo(state: BlitzState, delta: number): void {
  state.combo = Math.min(4.0, Math.round((state.combo + delta) * 100) / 100);
  if (state.combo > state.stats.maxCombo) {
    state.stats.maxCombo = state.combo;
  }
}

function lowerCombo(state: BlitzState, delta: number): void {
  state.combo = Math.max(1.0, Math.round((state.combo - delta) * 100) / 100);
}

function recordFocusWindow(state: BlitzState, lane: LaneIndex): void {
  state.recentFocusWindow.push(lane);
  if (state.recentFocusWindow.length > 12) {
    state.recentFocusWindow.shift();
  }
}

function handleWardSweep(
  state: BlitzState,
  targetX?: number,
  targetY?: number,
  targetLane?: LaneIndex
): void {
  if (state.wardCooldownMs > 0 || state.stamina < WARD_COST) {
    return;
  }

  const lane = targetLane ?? state.focusedLane;
  const fallbackSpot = getDefaultWardSpot(lane);
  const x = clamp(targetX ?? fallbackSpot.x, 80, ARENA_WIDTH - 80);
  const y = clamp(targetY ?? fallbackSpot.y, 60, ARENA_HEIGHT - 60);

  state.stamina -= WARD_COST;
  state.wardCooldownMs = WARD_COOLDOWN_MS;
  state.stats.wardsDeployed += 1;

  if (state.wards.length >= MAX_ACTIVE_WARDS) {
    state.wards.shift();
  }

  const ward: PulseWard = {
    id: state.nextEntityId++,
    x,
    y,
    radius: WARD_RADIUS,
    remainingMs: WARD_DURATION_MS,
    maxMs: WARD_DURATION_MS,
    lane,
  };
  state.wards.push(ward);
  state.lastEvents.push({
    type: 'ward_deployed',
    x,
    y,
    lane,
    label: `Ward ${LANE_LABELS[lane]}`,
  });

  // Check if any enemy Shadow Wards are revealed & swept
  const remainingShadows: ShadowWard[] = [];
  for (const sw of state.shadowWards) {
    if (isPointInCircle(sw, ward, ward.radius)) {
      state.stats.wardsSwept += 1;
      raiseCombo(state, 0.25);
      const pts = addScore(state, 85);
      state.lastEvents.push({
        type: 'ward_swept',
        x: sw.x,
        y: sw.y,
        lane: sw.lane,
        points: pts,
        label: `Swept +${pts}`,
      });
    } else {
      remainingShadows.push(sw);
    }
  }
  state.shadowWards = remainingShadows;

  // Reveal stealthed raiders caught inside the new ward radius
  for (const raider of state.raiders) {
    const pos = getRaiderPosition(raider);
    if (isPointInCircle(pos, ward, ward.radius) && !raider.revealed) {
      raider.revealed = true;
      raider.stealth = false;
      const pts = addScore(state, 65);
      state.lastEvents.push({
        type: 'raider_spotted',
        x: pos.x,
        y: pos.y,
        lane: raider.lane,
        points: pts,
        label: `Gank Spotted +${pts}`,
      });
    }
  }
}

function handleBurstCapture(state: BlitzState): void {
  if (state.burstCooldownMs > 0 || state.stamina < BURST_COST) {
    return;
  }

  // Case A: River Spire is actively charging -> Smite / Capture attempt
  if (state.spire.phase === 'charging' && state.spire.lockoutMs <= 0) {
    state.stamina -= BURST_COST;
    state.burstCooldownMs = BURST_COOLDOWN_MS;
    const offset = Math.abs(state.spire.windowOffsetMs);

    if (offset <= state.spire.criticalWindowMs) {
      state.spire.criticalHits += 1;
      state.spire.capturesWon += 1;
      state.stats.criticalSmites += 1;
      raiseCombo(state, 0.5);
      const pts = addScore(state, 450);
      state.nexusHp = Math.min(state.maxNexusHp, state.nexusHp + 8);
      state.spire.phase = 'dormant';
      state.spire.cooldownMs = 9000;
      state.spire.windowOffsetMs = -SPIRE_CHARGE_LEAD_MS;
      spawnWaveUnit(state, 'ally', state.focusedLane, true);
      state.lastEvents.push({
        type: 'critical_smite',
        x: RIVER_SPIRE_POS.x,
        y: RIVER_SPIRE_POS.y,
        lane: state.focusedLane,
        points: pts,
        label: `Critical Smite +${pts}`,
      });
      return;
    }

    if (offset <= state.spire.outerWindowMs) {
      state.spire.capturesWon += 1;
      state.stats.secureSmites += 1;
      raiseCombo(state, 0.25);
      const pts = addScore(state, 220);
      state.spire.phase = 'dormant';
      state.spire.cooldownMs = 9500;
      state.spire.windowOffsetMs = -SPIRE_CHARGE_LEAD_MS;
      spawnWaveUnit(state, 'ally', state.focusedLane, false);
      state.lastEvents.push({
        type: 'secure_smite',
        x: RIVER_SPIRE_POS.x,
        y: RIVER_SPIRE_POS.y,
        lane: state.focusedLane,
        points: pts,
        label: `Spire Capture +${pts}`,
      });
      return;
    }

    // Whiffed early smite
    state.spire.misses += 1;
    state.stats.whiffedSmites += 1;
    state.spire.lockoutMs = 1200;
    lowerCombo(state, 0.5);
    state.lastEvents.push({
      type: 'smite_whiff',
      x: RIVER_SPIRE_POS.x,
      y: RIVER_SPIRE_POS.y,
      label: 'Smite Early — Locked',
    });
    return;
  }

  // Case B: Lane Burst Strike along the focused lane (intercepts raiders + damages front enemy wave)
  state.stamina -= BURST_COST;
  state.burstCooldownMs = BURST_COOLDOWN_MS;
  let hits = 0;

  for (const raider of state.raiders) {
    if (raider.lane === state.focusedLane && raider.hp > 0) {
      raider.hp -= 100;
      raider.revealed = true;
      hits += 1;
      if (raider.hp <= 0) {
        state.stats.raidersIntercepted += 1;
        raiseCombo(state, 0.3);
        const pts = addScore(state, 180);
        const pos = getRaiderPosition(raider);
        state.lastEvents.push({
          type: 'raider_intercepted',
          x: pos.x,
          y: pos.y,
          lane: raider.lane,
          points: pts,
          label: `Gank Stopped +${pts}`,
        });
      }
    }
  }

  // Hit the most advanced enemy unit in the focused lane
  let frontEnemy: WaveUnit | null = null;
  for (const unit of state.units) {
    if (unit.team === 'enemy' && unit.lane === state.focusedLane && unit.hp > 0) {
      if (!frontEnemy || unit.progress < frontEnemy.progress) {
        frontEnemy = unit;
      }
    }
  }
  if (frontEnemy) {
    frontEnemy.hp -= 54;
    hits += 1;
    const pts = addScore(state, 45);
    const pos = getUnitPosition(frontEnemy);
    state.lastEvents.push({
      type: 'lane_burst',
      x: pos.x,
      y: pos.y,
      lane: state.focusedLane,
      points: pts,
      label: `Wave Burst +${pts}`,
    });
  } else if (hits === 0) {
    const laneMid = getLanePoint(state.focusedLane, 0.5);
    state.lastEvents.push({
      type: 'lane_burst',
      x: laneMid.x,
      y: laneMid.y,
      lane: state.focusedLane,
      label: 'Tempo Pulse',
    });
  }
}

export function evaluateAiCoach(state: BlitzState): void {
  const counts: [number, number, number] = [0, 0, 0];
  let switches = 0;
  const win = state.recentFocusWindow;

  for (let i = 0; i < win.length; i += 1) {
    counts[win[i]] += 1;
    if (i > 0 && win[i] !== win[i - 1]) {
      switches += 1;
    }
  }

  const total = Math.max(1, win.length);
  let dominantLane: LaneIndex = 0;
  if (counts[1] > counts[dominantLane]) dominantLane = 1;
  if (counts[2] > counts[dominantLane]) dominantLane = 2;

  const maxConcentration = counts[dominantLane] / total;
  const switchRate = win.length > 1 ? switches / (win.length - 1) : 0.4;
  const predictabilityPct = Math.round(
    clamp(maxConcentration * 78 + (1 - switchRate) * 28, 15, 98)
  );
  const tempoShiftPct = Math.round(clamp(switchRate * 100, 8, 96));
  const wardCoveragePct = computeWardCoveragePercent(state);

  state.aiCoach.dominantLane = dominantLane;
  state.aiCoach.predictabilityPct = predictabilityPct;
  state.aiCoach.tempoShiftPct = tempoShiftPct;
  state.aiCoach.wardCoveragePct = wardCoveragePct;

  let nextStrategy: CounterStrategy = 'balanced_probe';
  let directive = 'Balanced lane probe — mirroring wave cadence.';
  let confidencePct = 62;

  if (wardCoveragePct < 30) {
    nextStrategy = 'fog_ambush';
    directive = `Low river vision (${wardCoveragePct}%) — dispatching stealth flank & shadow ward.`;
    confidencePct = 88;
  } else if (predictabilityPct >= 58) {
    nextStrategy = 'split_pressure';
    const weakLane = ((dominantLane + 1) % 3) as LaneIndex;
    directive = `Player tunneling ${LANE_LABELS[dominantLane]} (${predictabilityPct}%) — splitting ${LANE_LABELS[weakLane]}.`;
    confidencePct = Math.min(96, predictabilityPct + 14);
  } else if (state.spire.criticalHits >= 2) {
    nextStrategy = 'spire_contest';
    directive = 'High Smite accuracy detected — reinforcing Mid Conduit ahead of Spire lock.';
    confidencePct = 81;
  } else if (tempoShiftPct >= 55) {
    nextStrategy = 'lane_overwhelm';
    directive = 'Rapid lane rotations detected — heavy multi-lane wave pressure.';
    confidencePct = 74;
  }

  if (nextStrategy !== state.aiCoach.strategy) {
    state.aiCoach.strategy = nextStrategy;
    state.aiCoach.adaptationCount += 1;
    state.aiCoach.lastDirective = directive;
    state.aiCoach.telemetryLog.unshift({
      timeMs: state.elapsedMs,
      strategy: nextStrategy,
      message: directive,
      confidencePct,
    });
    if (state.aiCoach.telemetryLog.length > 6) {
      state.aiCoach.telemetryLog.pop();
    }
    state.lastEvents.push({
      type: 'ai_adapt',
      x: RIVAL_NEXUS_POS.x,
      y: RIVAL_NEXUS_POS.y,
      label: `AI Adapt: ${nextStrategy}`,
    });

    // Immediate tactical counter spawn on strategy shift
    if (nextStrategy === 'fog_ambush' && state.shadowWards.length < 3) {
      const darkLane = (nextRand(state) < 0.5 ? 0 : 2) as LaneIndex;
      spawnShadowWard(state, darkLane);
    } else if (nextStrategy === 'split_pressure') {
      const counterLane = ((dominantLane + 1) % 3) as LaneIndex;
      spawnWaveUnit(state, 'enemy', counterLane, false);
    }
  } else {
    state.aiCoach.lastDirective = directive;
  }
}

function stepWavePhysicsAndClashes(state: BlitzState, dtSec: number): void {
  // Determine clashes per lane
  for (const u of state.units) {
    u.clashing = false;
  }

  for (let i = 0; i < state.units.length; i += 1) {
    const a = state.units[i];
    if (a.hp <= 0) continue;
    for (let j = i + 1; j < state.units.length; j += 1) {
      const b = state.units[j];
      if (b.hp <= 0 || a.lane !== b.lane || a.team === b.team) continue;
      if (Math.abs(a.progress - b.progress) <= LANE_CLASH_RANGE) {
        a.clashing = true;
        b.clashing = true;
        const aFocusBoost =
          a.team === 'ally' && a.lane === state.focusedLane && state.stamina > 2 ? 1.38 : 1.0;
        const bFocusBoost =
          b.team === 'ally' && b.lane === state.focusedLane && state.stamina > 2 ? 1.38 : 1.0;

        b.hp -= a.power * aFocusBoost * dtSec;
        a.hp -= b.power * bFocusBoost * dtSec;
      }
    }
  }

  const survivors: WaveUnit[] = [];
  for (const unit of state.units) {
    if (unit.hp <= 0) {
      if (unit.team === 'enemy') {
        state.stats.wavesCleared += 1;
        const pts = addScore(state, 55);
        const pos = getUnitPosition(unit);
        state.lastEvents.push({
          type: 'lane_burst',
          x: pos.x,
          y: pos.y,
          lane: unit.lane,
          points: pts,
        });
      }
      continue;
    }

    if (!unit.clashing) {
      const tempoBoost =
        unit.team === 'ally' && unit.lane === state.focusedLane && state.stamina > 2 ? 1.45 : 1.0;
      const dir = unit.team === 'ally' ? 1 : -1;
      unit.progress += dir * unit.speed * tempoBoost * dtSec;
    }

    if (unit.team === 'ally' && unit.progress >= 0.96) {
      const siegeDamage = unit.isVanguard ? 16 : 9;
      state.rivalBastionHp = Math.max(0, state.rivalBastionHp - siegeDamage);
      raiseCombo(state, 0.15);
      const pts = addScore(state, unit.isVanguard ? 190 : 120);
      state.stats.siegesLanded += 1;
      state.lastEvents.push({
        type: 'wave_siege',
        x: RIVAL_NEXUS_POS.x,
        y: RIVAL_NEXUS_POS.y,
        lane: unit.lane,
        points: pts,
        label: `Bastion Siege +${pts}`,
      });
      continue;
    }

    if (unit.team === 'enemy' && unit.progress <= 0.04) {
      state.nexusHp = Math.max(0, state.nexusHp - 12);
      lowerCombo(state, 0.35);
      state.lastEvents.push({
        type: 'nexus_breach',
        x: ALLY_NEXUS_POS.x,
        y: ALLY_NEXUS_POS.y,
        lane: unit.lane,
        label: 'Nexus Breach -12 HP',
      });
      continue;
    }

    survivors.push(unit);
  }

  state.units = survivors;
}

function stepRaiders(state: BlitzState, dtMs: number, dtSec: number): void {
  const remainingRaiders: PhantomRaider[] = [];
  for (const raider of state.raiders) {
    if (raider.hp <= 0) continue;

    raider.progress += raider.speed * dtSec;
    raider.etaMs = Math.max(0, Math.round(((1 - raider.progress) / raider.speed) * 1000));

    const pos = getRaiderPosition(raider);
    if (!raider.revealed && isPositionRevealed(state, pos)) {
      raider.revealed = true;
      raider.stealth = false;
      state.lastEvents.push({
        type: 'raider_spotted',
        x: pos.x,
        y: pos.y,
        lane: raider.lane,
        label: `Gank Detected (${LANE_LABELS[raider.lane]})`,
      });
    }

    if (raider.progress >= 1) {
      const ambushDamage = raider.stealth ? 10 : 5;
      state.nexusHp = Math.max(0, state.nexusHp - ambushDamage);
      state.stats.ambushesSuffered += 1;
      lowerCombo(state, raider.stealth ? 0.45 : 0.2);
      const hitPos = raider.path[raider.path.length - 1];
      state.lastEvents.push({
        type: 'raider_ambush',
        x: hitPos.x,
        y: hitPos.y,
        lane: raider.lane,
        label: raider.stealth ? 'Blind Ambush -10 HP' : 'Gank Graze -5 HP',
      });
      continue;
    }

    // Shadow wards don't block raiders; only time ticks them down elsewhere
    void dtMs;
    remainingRaiders.push(raider);
  }
  state.raiders = remainingRaiders;
}

export function stepSimulation(
  prevState: BlitzState,
  dtMs: number,
  cmd: BlitzCommand = { type: 'noop' }
): BlitzState {
  const state = cloneState(prevState);

  if (state.phase !== 'playing') {
    if (cmd.type === 'focus_lane') {
      state.focusedLane = cmd.lane;
    }
    return state;
  }

  const clampedDtMs = Math.max(0, Math.min(dtMs, 250));
  const dtSec = clampedDtMs / 1000;

  // Apply player tactical command
  if (cmd.type === 'focus_lane') {
    if (state.focusedLane !== cmd.lane) {
      state.focusedLane = cmd.lane;
      state.stats.laneFocusCounts[cmd.lane] += 1;
      recordFocusWindow(state, cmd.lane);
      const focusPt = getLanePoint(cmd.lane, 0.45);
      state.lastEvents.push({
        type: 'focus_shift',
        x: focusPt.x,
        y: focusPt.y,
        lane: cmd.lane,
      });
    }
  } else if (cmd.type === 'ward_sweep') {
    handleWardSweep(state, cmd.x, cmd.y, cmd.lane);
  } else if (cmd.type === 'burst_capture') {
    handleBurstCapture(state);
  }

  // Advance clocks & cooldowns
  state.tick += 1;
  state.elapsedMs = Math.min(MATCH_DURATION_MS, state.elapsedMs + clampedDtMs);
  state.remainingMs = Math.max(0, MATCH_DURATION_MS - state.elapsedMs);

  state.wardCooldownMs = Math.max(0, state.wardCooldownMs - clampedDtMs);
  state.burstCooldownMs = Math.max(0, state.burstCooldownMs - clampedDtMs);
  state.spire.lockoutMs = Math.max(0, state.spire.lockoutMs - clampedDtMs);

  // Stamina regeneration (slight drain when rallying a focused lane with allies)
  const hasFocusedAllies = state.units.some(
    (u) => u.team === 'ally' && u.lane === state.focusedLane
  );
  const netRegen = hasFocusedAllies ? STAMINA_REGEN_PER_SEC - 3.5 : STAMINA_REGEN_PER_SEC;
  state.stamina = clamp(state.stamina + netRegen * dtSec, 0, state.maxStamina);

  // Expire wards & shadow wards
  state.wards = state.wards
    .map((w) => ({ ...w, remainingMs: w.remainingMs - clampedDtMs }))
    .filter((w) => w.remainingMs > 0);

  state.shadowWards = state.shadowWards
    .map((sw) => ({ ...sw, remainingMs: sw.remainingMs - clampedDtMs }))
    .filter((sw) => sw.remainingMs > 0);

  // Allied wave spawns
  state.waveSpawnCooldownMs -= clampedDtMs;
  if (state.waveSpawnCooldownMs <= 0) {
    state.waveSpawnCooldownMs = 4600;
    spawnWaveUnit(state, 'ally', state.focusedLane, false);
    const secondaryLane = ((state.focusedLane + 1 + Math.floor(nextRand(state) * 2)) % 3) as LaneIndex;
    spawnWaveUnit(state, 'ally', secondaryLane, false);
  }

  // Adaptive enemy wave spawns
  state.enemySpawnCooldownMs -= clampedDtMs;
  if (state.enemySpawnCooldownMs <= 0) {
    const strat = state.aiCoach.strategy;
    state.enemySpawnCooldownMs = strat === 'lane_overwhelm' ? 3900 : 4500;

    if (strat === 'split_pressure') {
      const splitLane = ((state.aiCoach.dominantLane + 1) % 3) as LaneIndex;
      const altLane = ((state.aiCoach.dominantLane + 2) % 3) as LaneIndex;
      spawnWaveUnit(state, 'enemy', splitLane, false);
      spawnWaveUnit(state, 'enemy', altLane, false);
    } else if (strat === 'spire_contest') {
      spawnWaveUnit(state, 'enemy', 1, false);
      const flank = (nextRand(state) < 0.5 ? 0 : 2) as LaneIndex;
      spawnWaveUnit(state, 'enemy', flank, false);
    } else {
      const laneA = Math.floor(nextRand(state) * 3) as LaneIndex;
      const laneB = ((laneA + 1) % 3) as LaneIndex;
      spawnWaveUnit(state, 'enemy', laneA, false);
      spawnWaveUnit(state, 'enemy', laneB, false);
    }
  }

  // Jungle Phantom Raider spawns
  state.raiderCooldownMs -= clampedDtMs;
  if (state.raiderCooldownMs <= 0) {
    const strat = state.aiCoach.strategy;
    state.raiderCooldownMs = strat === 'fog_ambush' ? 7600 : 9400;
    const targetLane =
      strat === 'split_pressure'
        ? state.aiCoach.dominantLane
        : (Math.floor(nextRand(state) * 3) as LaneIndex);
    spawnPhantomRaider(state, targetLane);
  }

  // River Spire cycle
  if (state.spire.phase === 'dormant') {
    state.spire.cooldownMs -= clampedDtMs;
    if (state.spire.cooldownMs <= 0) {
      state.spire.phase = 'charging';
      state.spire.windowOffsetMs = -SPIRE_CHARGE_LEAD_MS;
    }
  } else {
    state.spire.windowOffsetMs += clampedDtMs;
    if (state.spire.windowOffsetMs > state.spire.outerWindowMs) {
      // Missed Spire window: opponent claims tempo pulse
      state.spire.phase = 'dormant';
      state.spire.cooldownMs = 8800;
      state.spire.windowOffsetMs = -SPIRE_CHARGE_LEAD_MS;
      state.spire.misses += 1;
      lowerCombo(state, 0.25);
      spawnWaveUnit(state, 'enemy', 1, false);
      state.lastEvents.push({
        type: 'smite_whiff',
        x: RIVER_SPIRE_POS.x,
        y: RIVER_SPIRE_POS.y,
        label: 'Spire Expired',
      });
    }
  }

  // Step waves & raiders
  stepWavePhysicsAndClashes(state, dtSec);
  stepRaiders(state, clampedDtMs, dtSec);

  // Periodic AI Coach evaluation
  state.aiCoach.evalCooldownMs -= clampedDtMs;
  if (state.aiCoach.evalCooldownMs <= 0) {
    state.aiCoach.evalCooldownMs = 2500;
    evaluateAiCoach(state);
  } else {
    state.aiCoach.wardCoveragePct = computeWardCoveragePercent(state);
  }

  // Match finish checks
  if (state.remainingMs <= 0 || state.nexusHp <= 0 || state.rivalBastionHp <= 0) {
    if (state.rivalBastionHp <= 0) {
      state.score += 1200;
    } else if (state.nexusHp > 0 && state.remainingMs <= 0) {
      state.score += state.nexusHp * 6;
    }
    state.phase = 'finished';
    state.lastEvents.push({
      type: 'match_end',
      x: RIVER_SPIRE_POS.x,
      y: RIVER_SPIRE_POS.y,
      label: state.nexusHp > 0 ? 'Broadcast Complete' : 'Core Breached',
    });
  }

  return state;
}

export function buildBroadcastCard(state: BlitzState): BroadcastSummaryCard {
  const rank = computeArenaRank(state.score, state.nexusHp);
  const totalSmites =
    state.stats.criticalSmites + state.stats.secureSmites + state.stats.whiffedSmites;
  const nexusHpPct = Math.round((state.nexusHp / state.maxNexusHp) * 100);
  const shareText = [
    `DraftPulse Blitz — Broadcast Match Card`,
    `Seed: ${state.seed} | Rank: ${rank} | Score: ${state.score.toLocaleString('en-US')}`,
    `Critical Smites: ${state.stats.criticalSmites}/${Math.max(1, totalSmites)} | Wards Swept: ${state.stats.wardsSwept} | Ganks Stopped: ${state.stats.raidersIntercepted}`,
    `AI Coach Read: ${state.aiCoach.predictabilityPct}% predictability (${state.aiCoach.adaptationCount} adaptations) | Max Combo: ${state.stats.maxCombo.toFixed(2)}x`,
  ].join('\n');

  return {
    seed: state.seed,
    score: state.score,
    rank,
    nexusHpPct,
    criticalSmites: state.stats.criticalSmites,
    totalSmites,
    wardsSwept: state.stats.wardsSwept,
    raidersIntercepted: state.stats.raidersIntercepted,
    aiPredictabilityPct: state.aiCoach.predictabilityPct,
    aiAdaptations: state.aiCoach.adaptationCount,
    maxCombo: state.stats.maxCombo,
    shareText,
  };
}

export function replayMatch(
  seed: string,
  totalTicks: number,
  dtMs: number,
  commands: CommandLogEntry[]
): BlitzState {
  let state = createInitialState(seed, true);
  const cmdMap = new Map<number, BlitzCommand>();
  for (const entry of commands) {
    cmdMap.set(entry.tick, entry.cmd);
  }
  for (let tick = 0; tick < totalTicks; tick += 1) {
    if (state.phase === 'finished') break;
    const cmd = cmdMap.get(tick) ?? { type: 'noop' };
    state = stepSimulation(state, dtMs, cmd);
  }
  return state;
}
