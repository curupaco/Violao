export interface MetronomeTickInfo {
  stepIndex: number;
  beatInBar: number;
  subdivision: number;
  barCount: number;
}

interface MetronomeOptions {
  bpm: number;
  beatsPerBar: number;
  subdivisionsPerBeat?: 1 | 2;
  muted?: boolean;
  onTick?: (info: MetronomeTickInfo) => void;
}

/**
 * Motor de metrônomo com lookahead scheduler na Web Audio API
 * para manter estabilidade rítmica mesmo em dispositivos móveis.
 */
export class MetronomeEngine {
  private audioCtx: AudioContext | null = null;
  private timerId: number | null = null;
  private isRunning = false;
  private nextNoteTime = 0;
  private stepIndex = 0;
  private pendingTimeouts: number[] = [];

  private bpm: number;
  private beatsPerBar: number;
  private subdivisionsPerBeat: 1 | 2;
  private muted: boolean;
  private onTick?: (info: MetronomeTickInfo) => void;

  constructor(options: MetronomeOptions) {
    this.bpm = options.bpm;
    this.beatsPerBar = Math.max(1, options.beatsPerBar);
    this.subdivisionsPerBeat = options.subdivisionsPerBeat ?? 1;
    this.muted = Boolean(options.muted);
    this.onTick = options.onTick;
  }

  public updateConfig(partial: Partial<MetronomeOptions>): void {
    if (partial.bpm !== undefined) {
      this.bpm = Math.max(30, Math.min(240, partial.bpm));
    }
    if (partial.beatsPerBar !== undefined) {
      this.beatsPerBar = Math.max(1, partial.beatsPerBar);
    }
    if (partial.subdivisionsPerBeat !== undefined) {
      this.subdivisionsPerBeat = partial.subdivisionsPerBeat;
    }
    if (partial.muted !== undefined) {
      this.muted = partial.muted;
    }
    if (partial.onTick !== undefined) {
      this.onTick = partial.onTick;
    }
  }

  public start(): void {
    if (this.isRunning) return;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;

    if (!this.audioCtx || this.audioCtx.state === 'closed') {
      this.audioCtx = new AudioCtx();
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }

    this.isRunning = true;
    this.stepIndex = 0;
    this.nextNoteTime = this.audioCtx.currentTime + 0.05;

    this.timerId = window.setInterval(() => this.scheduler(), 25);
  }

  public stop(): void {
    this.isRunning = false;
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
    for (const tid of this.pendingTimeouts) {
      window.clearTimeout(tid);
    }
    this.pendingTimeouts = [];
  }

  public dispose(): void {
    this.stop();
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      void this.audioCtx.close();
      this.audioCtx = null;
    }
  }

  private scheduler(): void {
    if (!this.isRunning || !this.audioCtx) return;

    const scheduleAheadTime = 0.1;
    while (this.nextNoteTime < this.audioCtx.currentTime + scheduleAheadTime) {
      this.scheduleStep(this.stepIndex, this.nextNoteTime);
      const secondsPerSubdivision =
        60 / this.bpm / this.subdivisionsPerBeat;
      this.nextNoteTime += secondsPerSubdivision;
      this.stepIndex++;
    }
  }

  private scheduleStep(step: number, time: number): void {
    if (!this.audioCtx) return;

    const totalStepsPerBar = this.beatsPerBar * this.subdivisionsPerBeat;
    const stepInBar = step % totalStepsPerBar;
    const beatInBar = Math.floor(stepInBar / this.subdivisionsPerBeat);
    const subdivision = stepInBar % this.subdivisionsPerBeat;
    const barCount = Math.floor(step / totalStepsPerBar);

    if (!this.muted) {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      const isDownbeat = beatInBar === 0 && subdivision === 0;
      const isMainBeat = subdivision === 0;

      const freq = isDownbeat ? 1050 : isMainBeat ? 760 : 540;
      const peakGain = isDownbeat ? 0.35 : isMainBeat ? 0.22 : 0.11;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.001, time);
      gain.gain.linearRampToValueAtTime(peakGain, time + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.055);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start(time);
      osc.stop(time + 0.06);
    }

    if (this.onTick) {
      const delayMs = Math.max(
        0,
        (time - this.audioCtx.currentTime) * 1000,
      );
      const tid = window.setTimeout(() => {
        if (!this.isRunning) return;
        this.onTick?.({
          stepIndex: step,
          beatInBar,
          subdivision,
          barCount,
        });
      }, delayMs);
      this.pendingTimeouts.push(tid);
      if (this.pendingTimeouts.length > 32) {
        this.pendingTimeouts.shift();
      }
    }
  }
}

/**
 * Emite um aviso sonoro suave de 2 notas ao finalizar um bloco da sessão.
 */
export function playTransitionChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [523.25, 659.25];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.3);
    });

    window.setTimeout(() => {
      if (ctx.state !== 'closed') {
        void ctx.close();
      }
    }, 800);
  } catch {
    // Ignora caso áudio esteja indisponível
  }
}

/**
 * Arpejo alegre de vitória para o Modo Kids (C5 -> E5 -> G5 -> C6) via Web Audio API.
 */
export function playKidsVictoryArpeggio(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.1;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.2, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });

    window.setTimeout(() => {
      if (ctx.state !== 'closed') {
        void ctx.close();
      }
    }, 1100);
  } catch {
    // Ignora caso áudio esteja indisponível
  }
}
