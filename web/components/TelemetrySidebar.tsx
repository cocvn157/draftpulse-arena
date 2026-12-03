import { Activity, Cpu, Eye, Flag } from 'lucide-react';
import {
  LANE_LABELS,
  getLanePressure,
  type BlitzState,
  type CounterStrategy,
} from '../../shared/blitzEngine';

const STRATEGY_LABELS: Record<CounterStrategy, string> = {
  balanced_probe: 'Balanced Probe',
  split_pressure: 'Split Pressure',
  fog_ambush: 'Fog Ambush',
  spire_contest: 'Spire Contest',
  lane_overwhelm: 'Lane Overwhelm',
};

interface TelemetrySidebarProps {
  state: BlitzState;
}

export function TelemetrySidebar({ state }: TelemetrySidebarProps) {
  const { aiCoach, spire } = state;
  const isCritical =
    spire.phase === 'charging' && Math.abs(spire.windowOffsetMs) <= spire.criticalWindowMs;

  return (
    <aside className="sidebar">
      <section className="panel" aria-label="Adaptive Opponent AI Coach">
        <div className="panel-header">
          <h2 className="panel-title">
            <Cpu size={16} strokeWidth={1.5} />
            <span>Adaptive AI Coach</span>
          </h2>
          <span
            className={`status-tag mono ${
              aiCoach.strategy === 'fog_ambush' || aiCoach.strategy === 'split_pressure'
                ? 'status-tag-amber'
                : ''
            }`}
            data-testid="ai-strategy"
          >
            {STRATEGY_LABELS[aiCoach.strategy]}
          </span>
        </div>

        <div className="metric-row">
          <div className="metric-line">
            <span>Pattern Predictability</span>
            <span className="mono">{aiCoach.predictabilityPct}%</span>
          </div>
          <div className="bar-track">
            <div
              className={aiCoach.predictabilityPct >= 58 ? 'bar-fill-amber' : 'bar-fill-cyan'}
              style={{ width: `${aiCoach.predictabilityPct}%` }}
            />
          </div>
        </div>

        <div className="metric-row">
          <div className="metric-line">
            <span>Tempo Shift Entropy</span>
            <span className="mono">{aiCoach.tempoShiftPct}%</span>
          </div>
          <div className="bar-track">
            <div className="bar-fill-good" style={{ width: `${aiCoach.tempoShiftPct}%` }} />
          </div>
        </div>

        <div className="metric-row">
          <div className="metric-line">
            <span>River Vision Coverage</span>
            <span className="mono">{aiCoach.wardCoveragePct}%</span>
          </div>
          <div className="bar-track">
            <div
              className={aiCoach.wardCoveragePct < 30 ? 'bar-fill-amber' : 'bar-fill-cyan'}
              style={{ width: `${aiCoach.wardCoveragePct}%` }}
            />
          </div>
        </div>

        <div className="ai-feed">
          {aiCoach.telemetryLog.slice(0, 3).map((entry, idx) => (
            <div className="ai-feed-item" key={`${entry.timeMs}-${idx}`}>
              <div className="ai-feed-meta mono">
                <span>{(entry.timeMs / 1000).toFixed(1)}s</span>
                <span>{entry.confidencePct}% conf</span>
              </div>
              <span>{entry.message}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="panel" aria-label="Lane Pressure and Spire">
        <div className="panel-header">
          <h2 className="panel-title">
            <Activity size={16} strokeWidth={1.5} />
            <span>Lane & Spire Control</span>
          </h2>
          <span className={`status-tag mono ${isCritical ? 'status-tag-amber' : ''}`}>
            {spire.phase === 'charging'
              ? isCritical
                ? 'SMITE WINDOW'
                : `${Math.round(spire.windowOffsetMs)}ms`
              : `Spire ${(spire.cooldownMs / 1000).toFixed(1)}s`}
          </span>
        </div>

        {([0, 1, 2] as const).map((lane) => {
          const pressure = getLanePressure(state, lane);
          const focused = state.focusedLane === lane;
          return (
            <div className="metric-row" key={lane}>
              <div className="metric-line">
                <span style={{ color: focused ? 'var(--accent-cyan)' : 'var(--text-secondary)' }}>
                  {lane + 1} · {LANE_LABELS[lane]}
                </span>
                <span className="mono">{pressure}%</span>
              </div>
              <div className="bar-track">
                <div
                  className={focused ? 'bar-fill-cyan' : 'bar-fill-good'}
                  style={{ width: `${pressure}%` }}
                />
              </div>
            </div>
          );
        })}

        <div className="metric-line" style={{ paddingTop: 4, borderTop: '1px solid var(--border-hairline)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Eye size={16} strokeWidth={1.5} />
            <span>Wards Swept: <strong className="mono">{state.stats.wardsSwept}</strong></span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Flag size={16} strokeWidth={1.5} />
            <span>Smites: <strong className="mono">{state.stats.criticalSmites}</strong></span>
          </span>
        </div>
      </section>
    </aside>
  );
}
