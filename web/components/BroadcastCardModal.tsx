import { useState } from 'react';
import { Award, Check, Copy, Play, RotateCcw } from 'lucide-react';
import type { BroadcastSummaryCard } from '../../shared/blitzEngine';

interface BroadcastCardModalProps {
  card: BroadcastSummaryCard;
  isNewBest: boolean;
  onClose: () => void;
  onReplaySameSeed: () => void;
  onPlayNewSeed: () => void;
}

export function BroadcastCardModal({
  card,
  isNewBest,
  onClose,
  onReplaySameSeed,
  onPlayNewSeed,
}: BroadcastCardModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(card.shareText);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Broadcast Match Card">
      <div className="modal-card">
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Award size={18} strokeWidth={1.5} style={{ color: 'var(--accent-amber)' }} />
            <h2 className="overlay-title" style={{ fontSize: 18 }}>
              Broadcast Match Card
            </h2>
          </div>
          <span className={`status-tag mono ${card.rank === 'Gold' ? 'status-tag-amber' : ''}`}>
            {card.rank} Rank{isNewBest ? ' · New Best' : ''}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <div>
            <div className="hud-label">Final Score</div>
            <div className="mono" style={{ fontSize: 30, fontWeight: 600 }}>
              {card.score.toLocaleString('en-US')}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="hud-label">Seed</div>
            <div className="mono" style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
              {card.seed}
            </div>
          </div>
        </div>

        <div className="stat-grid">
          <div className="stat-box">
            <span className="stat-box-label">Critical Smites</span>
            <span className="stat-box-value mono">
              {card.criticalSmites}/{Math.max(1, card.totalSmites)}
            </span>
          </div>
          <div className="stat-box">
            <span className="stat-box-label">Wards Swept / Ganks Stopped</span>
            <span className="stat-box-value mono">
              {card.wardsSwept} / {card.raidersIntercepted}
            </span>
          </div>
          <div className="stat-box">
            <span className="stat-box-label">AI Coach Adaptations</span>
            <span className="stat-box-value mono">{card.aiAdaptations}</span>
          </div>
          <div className="stat-box">
            <span className="stat-box-label">Max Combo / Nexus</span>
            <span className="stat-box-value mono">
              {card.maxCombo.toFixed(2)}x · {card.nexusHpPct}%
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button type="button" className="btn" onClick={handleCopy}>
            {copied ? <Check size={16} strokeWidth={1.5} /> : <Copy size={16} strokeWidth={1.5} />}
            <span>{copied ? 'Copied Card' : 'Copy Broadcast Card'}</span>
          </button>
          <button type="button" className="btn" onClick={onReplaySameSeed}>
            <RotateCcw size={16} strokeWidth={1.5} />
            <span>Replay Seed</span>
          </button>
          <button type="button" className="btn btn-primary" onClick={onPlayNewSeed}>
            <Play size={16} strokeWidth={1.5} />
            <span>New Match</span>
          </button>
          <button type="button" className="btn" onClick={onClose}>
            <span>Close</span>
          </button>
        </div>
      </div>
    </div>
  );
}
