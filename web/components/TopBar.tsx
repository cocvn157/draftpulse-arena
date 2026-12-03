import { Play, RotateCcw, Shuffle, Volume2, VolumeX } from 'lucide-react';
import type { MatchPhase } from '../../shared/blitzEngine';
import type { StoredRecords } from '../storage';

interface TopBarProps {
  phase: MatchPhase;
  remainingMs: number;
  score: number;
  combo: number;
  nexusHp: number;
  seed: string;
  records: StoredRecords;
  muted: boolean;
  onSeedChange: (seed: string) => void;
  onRandomSeed: () => void;
  onStartOrReset: () => void;
  onToggleMute: () => void;
}

export function TopBar({
  phase,
  remainingMs,
  score,
  combo,
  nexusHp,
  seed,
  records,
  muted,
  onSeedChange,
  onRandomSeed,
  onStartOrReset,
  onToggleMute,
}: TopBarProps) {
  const secondsText = (remainingMs / 1000).toFixed(1);
  const nexusColor =
    nexusHp > 50 ? 'var(--semantic-good)' : nexusHp > 25 ? 'var(--accent-amber)' : 'var(--semantic-bad)';

  return (
    <header className="topbar">
      <div className="brand-group">
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <rect x="2" y="2" width="20" height="20" rx="5" stroke="#38BDF8" strokeWidth="1.5" />
          <path d="M6 12H9.5L11.5 7.5L14 16.5L15.8 12H18" stroke="#F59E0B" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div>
          <h1 className="brand-title">DraftPulse Blitz</h1>
          <div className="brand-sub">Shotcaller Tactical Command</div>
        </div>
      </div>

      <div className="hud-strip">
        <div className="hud-metric">
          <span className="hud-label">Clock</span>
          <span className="hud-value mono" data-testid="hud-clock">
            {secondsText}s
          </span>
        </div>
        <div className="hud-metric">
          <span className="hud-label">Score</span>
          <span className="hud-value mono" data-testid="hud-score">
            {score.toLocaleString('en-US')}
          </span>
        </div>
        <div className="hud-metric">
          <span className="hud-label">Combo</span>
          <span className="hud-value mono" style={{ color: combo >= 2 ? 'var(--accent-amber)' : 'var(--text-primary)' }}>
            {combo.toFixed(2)}x
          </span>
        </div>
        <div className="hud-metric">
          <span className="hud-label">Core Nexus</span>
          <span className="hud-value mono" style={{ color: nexusColor }}>
            {Math.round(nexusHp)}%
          </span>
        </div>
        <div className="hud-metric">
          <span className="hud-label">Best</span>
          <span className="hud-value mono" style={{ color: 'var(--text-secondary)' }}>
            {records.bestScore.toLocaleString('en-US')}
          </span>
        </div>
      </div>

      <div className="topbar-controls">
        <input
          type="text"
          className="seed-input"
          value={seed}
          onChange={(e) => onSeedChange(e.target.value)}
          aria-label="Match Replay Seed"
          disabled={phase === 'playing'}
          maxLength={24}
        />
        <button
          type="button"
          className="btn btn-icon"
          onClick={onRandomSeed}
          disabled={phase === 'playing'}
          title="Generate new seed"
          aria-label="Generate new seed"
        >
          <Shuffle size={16} strokeWidth={1.5} />
        </button>
        <button
          type="button"
          className="btn btn-icon"
          onClick={onToggleMute}
          title={muted ? 'Unmute audio' : 'Mute audio'}
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        >
          {muted ? <VolumeX size={16} strokeWidth={1.5} /> : <Volume2 size={16} strokeWidth={1.5} />}
        </button>
        <button
          type="button"
          className={phase === 'playing' ? 'btn' : 'btn btn-primary'}
          onClick={onStartOrReset}
        >
          {phase === 'playing' ? (
            <>
              <RotateCcw size={16} strokeWidth={1.5} />
              <span>Reset</span>
            </>
          ) : (
            <>
              <Play size={16} strokeWidth={1.5} />
              <span>{phase === 'ready' ? 'Start Match' : 'Play Again'}</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
