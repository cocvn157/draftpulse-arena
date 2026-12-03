import { useEffect, useRef } from 'react';
import { Crosshair, Play, Radar, Shield, Zap } from 'lucide-react';
import {
  ALLY_NEXUS_POS,
  ARENA_HEIGHT,
  ARENA_WIDTH,
  RIVER_SPIRE_POS,
  RIVAL_NEXUS_POS,
  getLanePoint,
  getRaiderPosition,
  getUnitPosition,
  getVisionCircles,
  isPositionRevealed,
  type BlitzEvent,
  type BlitzState,
  type LaneIndex,
} from '../../shared/blitzEngine';

interface VisualRipple {
  x: number;
  y: number;
  color: string;
  label?: string;
  ageMs: number;
  maxAgeMs: number;
}

interface ArenaCanvasProps {
  state: BlitzState;
  wardPlacementMode: boolean;
  onStartMatch: () => void;
  onFocusLane: (lane: LaneIndex) => void;
  onDeployWardAt: (x: number, y: number, lane: LaneIndex) => void;
  onBurstCapture: () => void;
}

function closestLaneToPoint(x: number, y: number): LaneIndex {
  let bestLane: LaneIndex = 1;
  let bestDistSq = Infinity;
  for (const lane of [0, 1, 2] as const) {
    for (let p = 0.15; p <= 0.85; p += 0.14) {
      const pt = getLanePoint(lane, p);
      const dx = x - pt.x;
      const dy = y - pt.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDistSq) {
        bestDistSq = d2;
        bestLane = lane;
      }
    }
  }
  return bestLane;
}

function mapEventColor(type: BlitzEvent['type']): string {
  switch (type) {
    case 'critical_smite':
      return '#F59E0B';
    case 'ward_swept':
    case 'raider_intercepted':
    case 'secure_smite':
      return '#34D399';
    case 'smite_whiff':
    case 'raider_ambush':
    case 'nexus_breach':
      return '#F87171';
    default:
      return '#38BDF8';
  }
}

export function ArenaCanvas({
  state,
  wardPlacementMode,
  onStartMatch,
  onFocusLane,
  onDeployWardAt,
  onBurstCapture,
}: ArenaCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ripplesRef = useRef<VisualRipple[]>([]);

  useEffect(() => {
    if (state.lastEvents.length === 0) return;
    for (const ev of state.lastEvents) {
      if (ev.type === 'focus_shift') continue;
      ripplesRef.current.push({
        x: ev.x,
        y: ev.y,
        color: mapEventColor(ev.type),
        label: ev.label,
        ageMs: 0,
        maxAgeMs: 950,
      });
    }
    if (ripplesRef.current.length > 16) {
      ripplesRef.current = ripplesRef.current.slice(-16);
    }
  }, [state.lastEvents]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = ARENA_WIDTH * dpr;
    const targetH = ARENA_HEIGHT * dpr;
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Base obsidian tactical grid
    ctx.fillStyle = '#070B12';
    ctx.fillRect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);

    ctx.strokeStyle = 'rgba(238, 242, 246, 0.04)';
    ctx.lineWidth = 1;
    for (let gx = 40; gx < ARENA_WIDTH; gx += 40) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, ARENA_HEIGHT);
      ctx.stroke();
    }
    for (let gy = 40; gy < ARENA_HEIGHT; gy += 40) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(ARENA_WIDTH, gy);
      ctx.stroke();
    }

    // 2. River Channel diagonal
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(155, 92);
    ctx.lineTo(805, 468);
    ctx.strokeStyle = 'rgba(2, 132, 199, 0.14)';
    ctx.lineWidth = 46;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(155, 92);
    ctx.lineTo(805, 468);
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.restore();

    // 3. Three Lanes
    for (const lane of [0, 1, 2] as const) {
      const focused = state.focusedLane === lane;
      ctx.beginPath();
      const start = getLanePoint(lane, 0);
      const mid = getLanePoint(lane, 0.5);
      const end = getLanePoint(lane, 1);
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(mid.x, mid.y);
      ctx.lineTo(end.x, end.y);
      ctx.strokeStyle = focused ? 'rgba(56, 189, 248, 0.42)' : 'rgba(156, 168, 184, 0.16)';
      ctx.lineWidth = focused ? 10 : 6;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.stroke();

      ctx.strokeStyle = focused ? '#38BDF8' : 'rgba(156, 168, 184, 0.35)';
      ctx.lineWidth = focused ? 2 : 1;
      ctx.stroke();
    }

    // 4. Fog of War mask (darken unrevealed space cleanly using evenodd clipping)
    const visionCircles = getVisionCircles(state);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, ARENA_WIDTH, ARENA_HEIGHT);
    for (const vc of visionCircles) {
      ctx.moveTo(vc.x + vc.radius, vc.y);
      ctx.arc(vc.x, vc.y, vc.radius, 0, Math.PI * 2, false);
    }
    ctx.fillStyle = 'rgba(4, 7, 13, 0.54)';
    ctx.fill('evenodd');
    ctx.restore();

    // Ward rings
    for (const ward of state.wards) {
      const lifeRatio = Math.max(0.1, ward.remainingMs / ward.maxMs);
      ctx.beginPath();
      ctx.arc(ward.x, ward.y, ward.radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.06)';
      ctx.fill();
      ctx.strokeStyle = `rgba(56, 189, 248, ${0.25 + lifeRatio * 0.4})`;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Ward beacon core
      ctx.beginPath();
      ctx.arc(ward.x, ward.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#38BDF8';
      ctx.fill();
    }

    // Revealed Shadow Wards
    for (const sw of state.shadowWards) {
      if (!isPositionRevealed(state, sw)) continue;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, 7, 0, Math.PI * 2);
      ctx.strokeStyle = '#F87171';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // 5. River Spire & ±180ms Smite Reticle
    const spire = state.spire;
    const isCritical =
      spire.phase === 'charging' && Math.abs(spire.windowOffsetMs) <= spire.criticalWindowMs;
    const isOuter =
      spire.phase === 'charging' && Math.abs(spire.windowOffsetMs) <= spire.outerWindowMs;

    ctx.beginPath();
    ctx.arc(RIVER_SPIRE_POS.x, RIVER_SPIRE_POS.y, 26, 0, Math.PI * 2);
    ctx.fillStyle = isCritical ? 'rgba(245, 158, 11, 0.18)' : 'rgba(19, 26, 38, 0.92)';
    ctx.fill();
    ctx.strokeStyle = isCritical ? '#F59E0B' : isOuter ? '#38BDF8' : 'rgba(238, 242, 246, 0.25)';
    ctx.lineWidth = isCritical ? 2.5 : 1.5;
    ctx.stroke();

    if (spire.phase === 'charging') {
      const progressRatio = Math.max(0, Math.min(1, (-spire.windowOffsetMs) / 2200));
      const contractRadius = 26 + progressRatio * 52;
      ctx.beginPath();
      ctx.arc(RIVER_SPIRE_POS.x, RIVER_SPIRE_POS.y, contractRadius, 0, Math.PI * 2);
      ctx.strokeStyle = isCritical ? '#F59E0B' : '#38BDF8';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = isCritical ? '#F59E0B' : '#EEF2F6';
      ctx.font = '600 12px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      const label = isCritical
        ? 'SMITE NOW'
        : `${spire.windowOffsetMs > 0 ? '+' : ''}${Math.round(spire.windowOffsetMs)}ms`;
      ctx.fillText(label, RIVER_SPIRE_POS.x, RIVER_SPIRE_POS.y - 34);
    } else {
      ctx.fillStyle = '#9CA8B8';
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`SPIRE ${(spire.cooldownMs / 1000).toFixed(1)}s`, RIVER_SPIRE_POS.x, RIVER_SPIRE_POS.y - 34);
    }

    // Spire center diamond
    ctx.beginPath();
    ctx.moveTo(RIVER_SPIRE_POS.x, RIVER_SPIRE_POS.y - 10);
    ctx.lineTo(RIVER_SPIRE_POS.x + 10, RIVER_SPIRE_POS.y);
    ctx.lineTo(RIVER_SPIRE_POS.x, RIVER_SPIRE_POS.y + 10);
    ctx.lineTo(RIVER_SPIRE_POS.x - 10, RIVER_SPIRE_POS.y);
    ctx.closePath();
    ctx.fillStyle = isCritical ? '#F59E0B' : '#38BDF8';
    ctx.fill();

    // 6. Allied & Rival Nexuses
    const drawNexus = (
      x: number,
      y: number,
      hp: number,
      maxHp: number,
      color: string,
      title: string
    ) => {
      ctx.beginPath();
      ctx.arc(x, y, 24, 0, Math.PI * 2);
      ctx.fillStyle = '#131A26';
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = '#EEF2F6';
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.round((hp / maxHp) * 100)}%`, x, y + 4);
      ctx.fillStyle = '#9CA8B8';
      ctx.fillText(title, x, y + 38);
    };

    drawNexus(ALLY_NEXUS_POS.x, ALLY_NEXUS_POS.y, state.nexusHp, state.maxNexusHp, '#38BDF8', 'CORE NEXUS');
    drawNexus(RIVAL_NEXUS_POS.x, RIVAL_NEXUS_POS.y, state.rivalBastionHp, state.maxRivalBastionHp, '#F87171', 'BASTION');

    // 7. Wave Units
    for (const unit of state.units) {
      if (unit.hp <= 0) continue;
      const pos = getUnitPosition(unit);
      if (unit.team === 'enemy' && !isPositionRevealed(state, pos)) {
        continue;
      }

      const size = unit.isVanguard ? 10 : 7;
      ctx.beginPath();
      if (unit.team === 'ally') {
        ctx.moveTo(pos.x + size, pos.y);
        ctx.lineTo(pos.x - size * 0.7, pos.y - size * 0.75);
        ctx.lineTo(pos.x - size * 0.7, pos.y + size * 0.75);
        ctx.closePath();
        ctx.fillStyle = unit.isVanguard ? '#F59E0B' : '#38BDF8';
      } else {
        ctx.moveTo(pos.x - size, pos.y);
        ctx.lineTo(pos.x + size * 0.7, pos.y - size * 0.75);
        ctx.lineTo(pos.x + size * 0.7, pos.y + size * 0.75);
        ctx.closePath();
        ctx.fillStyle = '#F87171';
      }
      ctx.fill();

      if (unit.hp < unit.maxHp) {
        const barW = 20;
        const hpRatio = Math.max(0, unit.hp / unit.maxHp);
        ctx.fillStyle = '#0B0F17';
        ctx.fillRect(pos.x - barW / 2, pos.y - size - 7, barW, 3);
        ctx.fillStyle = unit.team === 'ally' ? '#38BDF8' : '#F87171';
        ctx.fillRect(pos.x - barW / 2, pos.y - size - 7, barW * hpRatio, 3);
      }
    }

    // 8. Revealed Phantom Raiders & Gank Prediction Path
    for (const raider of state.raiders) {
      if (!raider.revealed || raider.hp <= 0) continue;
      const pos = getRaiderPosition(raider);
      const [p0, p1, p2] = raider.path;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(pos.x, pos.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#F59E0B';
      ctx.fill();
      ctx.strokeStyle = '#0B0F17';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#F59E0B';
      ctx.font = '600 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`GANK ${(raider.etaMs / 1000).toFixed(1)}s`, pos.x, pos.y - 14);
    }

    // 9. Lane tags
    const tagPoints: Array<{ lane: LaneIndex; label: string; x: number; y: number }> = [
      { lane: 0, label: '1 TOP RIDGE', x: 175, y: 66 },
      { lane: 1, label: '2 MID CONDUIT', x: 350, y: 318 },
      { lane: 2, label: '3 BOT BASIN', x: 740, y: 498 },
    ];
    for (const tag of tagPoints) {
      const active = state.focusedLane === tag.lane;
      ctx.fillStyle = active ? '#38BDF8' : '#718096';
      ctx.font = '500 11px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(tag.label, tag.x, tag.y);
    }

    // 10. Ripples from recent events
    const nextRipples: VisualRipple[] = [];
    for (const r of ripplesRef.current) {
      r.ageMs += 20;
      if (r.ageMs < r.maxAgeMs) {
        const t = r.ageMs / r.maxAgeMs;
        const radius = 10 + t * 38;
        ctx.save();
        ctx.globalAlpha = 1 - t;
        ctx.beginPath();
        ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = r.color;
        ctx.lineWidth = 2;
        ctx.stroke();
        if (r.label) {
          ctx.fillStyle = r.color;
          ctx.font = '600 11px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(r.label, r.x, r.y - 14 - t * 14);
        }
        ctx.restore();
        nextRipples.push(r);
      }
    }
    ripplesRef.current = nextRipples;

    ctx.restore();
  }, [state]);

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>) => {
    if (state.phase !== 'playing') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * ARENA_WIDTH;
    const y = ((event.clientY - rect.top) / rect.height) * ARENA_HEIGHT;
    const lane = closestLaneToPoint(x, y);

    if (wardPlacementMode || event.shiftKey) {
      onDeployWardAt(x, y, lane);
      return;
    }

    // Click near River Spire while charging triggers Smite directly
    const spireDist = Math.hypot(x - RIVER_SPIRE_POS.x, y - RIVER_SPIRE_POS.y);
    if (spireDist <= 64 && state.spire.phase === 'charging') {
      onBurstCapture();
      return;
    }

    onFocusLane(lane);
  };

  return (
    <div className="canvas-frame">
      <canvas
        ref={canvasRef}
        className="arena-canvas"
        onClick={handleCanvasClick}
        aria-label="DraftPulse Blitz Tactical Arena"
        style={{ cursor: wardPlacementMode ? 'crosshair' : 'pointer' }}
      />

      {state.phase === 'ready' && (
        <div className="canvas-overlay">
          <div className="overlay-card">
            <h2 className="overlay-title">Shotcaller Tactical Command</h2>
            <p className="overlay-copy">
              Direct wave pressure across three lanes, sweep enemy river vision, and time River Spire captures within the 180ms critical window while an adaptive opponent coach reads your macro habits.
            </p>
            <div className="overlay-rules">
              <div className="rule-chip">
                <Crosshair size={16} strokeWidth={1.5} />
                <span>Keys 1 / 2 / 3 focus lane tempo</span>
              </div>
              <div className="rule-chip">
                <Radar size={16} strokeWidth={1.5} />
                <span>Key W sweeps river fog</span>
              </div>
              <div className="rule-chip">
                <Zap size={16} strokeWidth={1.5} />
                <span>Space fires burst or Spire smite</span>
              </div>
              <div className="rule-chip">
                <Shield size={16} strokeWidth={1.5} />
                <span>Protect Core Nexus for 60s</span>
              </div>
            </div>
            <button type="button" className="btn btn-primary" onClick={onStartMatch}>
              <Play size={16} strokeWidth={1.5} />
              <span>Start 60s Blitz</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
