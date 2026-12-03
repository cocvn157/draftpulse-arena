import { useCallback, useEffect, useRef, useState } from 'react';
import { Radar, RotateCcw, Zap } from 'lucide-react';
import {
  BURST_COST,
  FIXED_STEP_MS,
  LANE_LABELS,
  WARD_COST,
  buildBroadcastCard,
  computeArenaRank,
  createInitialState,
  stepSimulation,
  type BlitzCommand,
  type BlitzState,
} from '../shared/blitzEngine';
import { soundEngine } from './audio';
import { ArenaCanvas } from './components/ArenaCanvas';
import { BroadcastCardModal } from './components/BroadcastCardModal';
import { TelemetrySidebar } from './components/TelemetrySidebar';
import { TopBar } from './components/TopBar';
import { loadRecords, saveMatchRecord, type StoredRecords } from './storage';

const SEED_POOL = [
  'C9-BLITZ-2026',
  'SKY-SPIRE-04',
  'RIDGE-TEMPO-9',
  'NEXUS-SWEEP-7',
  'APEX-MACRO-26',
];

export function App() {
  const [seed, setSeed] = useState<string>('C9-BLITZ-2026');
  const [state, setState] = useState<BlitzState>(() => createInitialState('C9-BLITZ-2026', false));
  const [records, setRecords] = useState<StoredRecords>(() => loadRecords());
  const [muted, setMuted] = useState<boolean>(false);
  const [wardPlacementMode, setWardPlacementMode] = useState<boolean>(false);
  const [showCardModal, setShowCardModal] = useState<boolean>(false);
  const [isNewBest, setIsNewBest] = useState<boolean>(false);

  const pendingCmdsRef = useRef<BlitzCommand[]>([]);
  const finishedHandledRef = useRef<boolean>(false);

  const playCueFromEvents = useCallback((nextState: BlitzState) => {
    for (const ev of nextState.lastEvents) {
      if (ev.type === 'critical_smite') soundEngine.play('critical');
      else if (ev.type === 'secure_smite') soundEngine.play('capture');
      else if (ev.type === 'smite_whiff') soundEngine.play('whiff');
      else if (ev.type === 'ward_swept' || ev.type === 'raider_intercepted') soundEngine.play('sweep');
      else if (ev.type === 'ward_deployed') soundEngine.play('ward');
      else if (ev.type === 'nexus_breach' || ev.type === 'raider_ambush') soundEngine.play('breach');
      else if (ev.type === 'match_end') soundEngine.play('finish');
    }
  }, []);

  const startNewMatch = useCallback((nextSeed: string) => {
    pendingCmdsRef.current = [];
    finishedHandledRef.current = false;
    setShowCardModal(false);
    setWardPlacementMode(false);
    setIsNewBest(false);
    setState(createInitialState(nextSeed, true));
  }, []);

  const resetToReadyOrStart = useCallback(() => {
    startNewMatch(seed);
  }, [seed, startNewMatch]);

  const handleRandomSeed = useCallback(() => {
    const idx = Math.floor(Math.random() * SEED_POOL.length);
    const suffix = Math.floor(10 + Math.random() * 89);
    const nextSeed = `${SEED_POOL[idx].slice(0, 9)}-${suffix}`;
    setSeed(nextSeed);
    setState(createInitialState(nextSeed, false));
  }, []);

  const enqueueCommand = useCallback((cmd: BlitzCommand) => {
    pendingCmdsRef.current.push(cmd);
  }, []);

  // Fixed-step simulation loop while match is playing
  useEffect(() => {
    if (state.phase !== 'playing') return;

    let rafId = 0;
    let lastTs = performance.now();
    let accumulator = 0;

    const frame = (now: number) => {
      const delta = Math.min(100, Math.max(0, now - lastTs));
      lastTs = now;
      accumulator += delta;

      let stepped = false;
      setState((prev) => {
        if (prev.phase !== 'playing') return prev;
        let current = prev;
        while (accumulator >= FIXED_STEP_MS && current.phase === 'playing') {
          const cmd = pendingCmdsRef.current.shift() ?? { type: 'noop' };
          current = stepSimulation(current, FIXED_STEP_MS, cmd);
          playCueFromEvents(current);
          accumulator -= FIXED_STEP_MS;
          stepped = true;
        }
        return stepped ? current : prev;
      });

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [state.phase, playCueFromEvents]);

  // Persist record & show Broadcast Match Card when match finishes
  useEffect(() => {
    if (state.phase === 'finished' && !finishedHandledRef.current) {
      finishedHandledRef.current = true;
      const rank = computeArenaRank(state.score, state.nexusHp);
      const saved = saveMatchRecord(state.score, rank, state.seed);
      setRecords(saved.records);
      setIsNewBest(saved.isNewBest);
      setShowCardModal(true);
    }
  }, [state.phase, state.score, state.nexusHp, state.seed]);

  // Keyboard shortcuts: 1/2/3 lane focus, W ward sweep, Space burst/smite, R reset
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      const key = event.key.toLowerCase();
      if (key === 'r') {
        event.preventDefault();
        resetToReadyOrStart();
        return;
      }

      if (state.phase !== 'playing') {
        if (key === ' ' || key === 'enter') {
          event.preventDefault();
          startNewMatch(seed);
        }
        return;
      }

      if (key === '1') {
        enqueueCommand({ type: 'focus_lane', lane: 0 });
        soundEngine.play('focus');
      } else if (key === '2') {
        enqueueCommand({ type: 'focus_lane', lane: 1 });
        soundEngine.play('focus');
      } else if (key === '3') {
        enqueueCommand({ type: 'focus_lane', lane: 2 });
        soundEngine.play('focus');
      } else if (key === 'w') {
        event.preventDefault();
        enqueueCommand({ type: 'ward_sweep' });
      } else if (key === ' ') {
        event.preventDefault();
        enqueueCommand({ type: 'burst_capture' });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.phase, seed, enqueueCommand, resetToReadyOrStart, startNewMatch]);

  const isCriticalSpire =
    state.spire.phase === 'charging' &&
    Math.abs(state.spire.windowOffsetMs) <= state.spire.criticalWindowMs;

  const canWard =
    state.phase === 'playing' && state.wardCooldownMs <= 0 && state.stamina >= WARD_COST;
  const canBurst =
    state.phase === 'playing' && state.burstCooldownMs <= 0 && state.stamina >= BURST_COST;

  const broadcastCard = buildBroadcastCard(state);

  return (
    <div className="app-shell">
      <TopBar
        phase={state.phase}
        remainingMs={state.remainingMs}
        score={state.score}
        combo={state.combo}
        nexusHp={state.nexusHp}
        seed={seed}
        records={records}
        muted={muted}
        onSeedChange={(next) => {
          setSeed(next);
          if (state.phase !== 'playing') {
            setState(createInitialState(next, false));
          }
        }}
        onRandomSeed={handleRandomSeed}
        onStartOrReset={resetToReadyOrStart}
        onToggleMute={() => {
          const next = !muted;
          setMuted(next);
          soundEngine.setMuted(next);
        }}
      />

      <main className="workspace-grid">
        <div className="arena-column">
          <ArenaCanvas
            state={state}
            wardPlacementMode={wardPlacementMode}
            onStartMatch={() => startNewMatch(seed)}
            onFocusLane={(lane) => {
              enqueueCommand({ type: 'focus_lane', lane });
              soundEngine.play('focus');
            }}
            onDeployWardAt={(x, y, lane) => {
              enqueueCommand({ type: 'ward_sweep', x, y, lane });
              setWardPlacementMode(false);
            }}
            onBurstCapture={() => enqueueCommand({ type: 'burst_capture' })}
          />

          <div className="command-deck" role="toolbar" aria-label="Tactical Command Controls">
            <div className="deck-group">
              {([0, 1, 2] as const).map((lane) => (
                <button
                  key={lane}
                  type="button"
                  className={`btn ${state.focusedLane === lane ? 'btn-lane-active' : ''}`}
                  onClick={() => {
                    enqueueCommand({ type: 'focus_lane', lane });
                    soundEngine.play('focus');
                  }}
                >
                  <span className="keycap">{lane + 1}</span>
                  <span>{LANE_LABELS[lane]}</span>
                </button>
              ))}
            </div>

            <div className="deck-group">
              <button
                type="button"
                className={`btn ${wardPlacementMode ? 'btn-accent' : ''}`}
                disabled={!canWard}
                onClick={() => {
                  enqueueCommand({ type: 'ward_sweep' });
                }}
                title="Deploy Pulse Ward at focused river choke (or Shift+Click map)"
              >
                <span className="keycap">W</span>
                <Radar size={16} strokeWidth={1.5} />
                <span>
                  {state.wardCooldownMs > 0
                    ? `Ward ${(state.wardCooldownMs / 1000).toFixed(1)}s`
                    : 'Ward Sweep'}
                </span>
              </button>

              <button
                type="button"
                className={`btn ${isCriticalSpire ? 'btn-amber' : 'btn-accent'}`}
                disabled={!canBurst}
                onClick={() => enqueueCommand({ type: 'burst_capture' })}
              >
                <span className="keycap">Space</span>
                <Zap size={16} strokeWidth={1.5} />
                <span>{isCriticalSpire ? 'Smite Spire' : 'Burst / Smite'}</span>
              </button>

              <button
                type="button"
                className="btn"
                onClick={resetToReadyOrStart}
                title="Reset match"
              >
                <span className="keycap">R</span>
                <RotateCcw size={16} strokeWidth={1.5} />
              </button>
            </div>

            <div className="stamina-wrap" aria-label="Squad Stamina">
              <span className="hud-label">Stamina</span>
              <div className="stamina-track">
                <div
                  className="stamina-fill"
                  style={{ width: `${Math.round((state.stamina / state.maxStamina) * 100)}%` }}
                />
              </div>
              <span className="mono" style={{ fontSize: 12, minWidth: 28, textAlign: 'right' }}>
                {Math.round(state.stamina)}
              </span>
            </div>
          </div>
        </div>

        <TelemetrySidebar state={state} />
      </main>

      {showCardModal && (
        <BroadcastCardModal
          card={broadcastCard}
          isNewBest={isNewBest}
          onClose={() => setShowCardModal(false)}
          onReplaySameSeed={() => startNewMatch(seed)}
          onPlayNewSeed={() => {
            const nextSeed = `C9-BLITZ-${Math.floor(100 + Math.random() * 899)}`;
            setSeed(nextSeed);
            startNewMatch(nextSeed);
          }}
        />
      )}
    </div>
  );
}
