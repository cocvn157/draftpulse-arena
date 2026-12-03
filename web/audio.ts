export type SoundCue =
  | 'focus'
  | 'ward'
  | 'sweep'
  | 'critical'
  | 'capture'
  | 'whiff'
  | 'breach'
  | 'finish';

class BroadcastAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  public play(cue: SoundCue): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const playTone = (
      freq: number,
      duration: number,
      type: OscillatorType,
      gainPeak: number,
      delay = 0
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + delay + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + duration + 0.02);
    };

    switch (cue) {
      case 'focus':
        playTone(520, 0.07, 'triangle', 0.04);
        break;
      case 'ward':
        playTone(680, 0.11, 'sine', 0.05);
        playTone(940, 0.12, 'sine', 0.04, 0.05);
        break;
      case 'sweep':
        playTone(760, 0.1, 'triangle', 0.06);
        playTone(1140, 0.14, 'sine', 0.05, 0.06);
        break;
      case 'critical':
        playTone(587.33, 0.12, 'triangle', 0.08);
        playTone(880, 0.14, 'triangle', 0.08, 0.05);
        playTone(1174.66, 0.22, 'sine', 0.07, 0.11);
        break;
      case 'capture':
        playTone(523.25, 0.12, 'triangle', 0.06);
        playTone(783.99, 0.16, 'sine', 0.06, 0.06);
        break;
      case 'whiff':
        playTone(210, 0.15, 'sawtooth', 0.05);
        break;
      case 'breach':
        playTone(170, 0.18, 'sawtooth', 0.06);
        playTone(135, 0.2, 'triangle', 0.05, 0.08);
        break;
      case 'finish':
        playTone(440, 0.12, 'triangle', 0.06);
        playTone(554.37, 0.12, 'triangle', 0.06, 0.08);
        playTone(659.25, 0.24, 'sine', 0.07, 0.16);
        break;
    }
  }
}

export const soundEngine = new BroadcastAudio();
