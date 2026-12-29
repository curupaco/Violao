export interface GuitarString {
  number: 6 | 5 | 4 | 3 | 2 | 1;
  note: string;
  octave: number;
  label: string;
  ptName: string;
  frequency: number;
}

export const GUITAR_STRINGS: GuitarString[] = [
  { number: 6, note: 'E', octave: 2, label: 'E2', ptName: 'Mi grave', frequency: 82.41 },
  { number: 5, note: 'A', octave: 2, label: 'A2', ptName: 'Lá', frequency: 110.0 },
  { number: 4, note: 'D', octave: 3, label: 'D3', ptName: 'Ré', frequency: 146.83 },
  { number: 3, note: 'G', octave: 3, label: 'G3', ptName: 'Sol', frequency: 196.0 },
  { number: 2, note: 'B', octave: 3, label: 'B3', ptName: 'Si', frequency: 246.94 },
  { number: 1, note: 'E', octave: 4, label: 'E4', ptName: 'Mi aguda', frequency: 329.63 },
];

const CHROMATIC_NOTES = [
  { note: 'C', ptName: 'Dó' },
  { note: 'C#', ptName: 'Dó#' },
  { note: 'D', ptName: 'Ré' },
  { note: 'D#', ptName: 'Ré#' },
  { note: 'E', ptName: 'Mi' },
  { note: 'F', ptName: 'Fá' },
  { note: 'F#', ptName: 'Fá#' },
  { note: 'G', ptName: 'Sol' },
  { note: 'G#', ptName: 'Sol#' },
  { note: 'A', ptName: 'Lá' },
  { note: 'A#', ptName: 'Lá#' },
  { note: 'B', ptName: 'Si' },
];

export interface PitchResult {
  frequency: number;
  clarity: number;
}

export interface PitchDetectionOptions {
  minFreq?: number;
  maxFreq?: number;
  rmsThreshold?: number;
  probabilityThreshold?: number;
}

/**
 * Detecção de frequência fundamental via algoritmo YIN
 * (função de diferença + diferença normalizada cumulativa média + interpolação parabólica).
 */
export function detectPitchYin(
  buffer: Float32Array,
  sampleRate: number,
  options: PitchDetectionOptions = {},
): PitchResult | null {
  const {
    minFreq = 60,
    maxFreq = 1100,
    rmsThreshold = 0.012,
    probabilityThreshold = 0.15,
  } = options;

  const bufferSize = buffer.length;
  let rmsSum = 0;
  for (let i = 0; i < bufferSize; i++) {
    const val = buffer[i];
    rmsSum += val * val;
  }
  const rms = Math.sqrt(rmsSum / bufferSize);
  if (rms < rmsThreshold) {
    return null;
  }

  const minTau = Math.max(2, Math.floor(sampleRate / maxFreq));
  const maxTau = Math.min(Math.floor(bufferSize / 2), Math.floor(sampleRate / minFreq));
  if (maxTau <= minTau) {
    return null;
  }

  const yinBuffer = new Float32Array(maxTau + 1);
  yinBuffer[0] = 1;

  let runningSum = 0;
  for (let tau = 1; tau <= maxTau; tau++) {
    let diffSum = 0;
    const limit = bufferSize - tau;
    for (let i = 0; i < limit; i++) {
      const delta = buffer[i] - buffer[i + tau];
      diffSum += delta * delta;
    }
    yinBuffer[tau] = diffSum;
    runningSum += diffSum;
    yinBuffer[tau] = runningSum > 0 ? (diffSum * tau) / runningSum : 1;
  }

  let tauEstimate = -1;
  for (let tau = minTau; tau <= maxTau; tau++) {
    if (yinBuffer[tau] < probabilityThreshold) {
      while (tau + 1 <= maxTau && yinBuffer[tau + 1] < yinBuffer[tau]) {
        tau++;
      }
      tauEstimate = tau;
      break;
    }
  }

  // Fallback para o mínimo global caso nenhum ponto fique abaixo do limiar estrito
  if (tauEstimate === -1) {
    let minVal = Infinity;
    for (let tau = minTau; tau <= maxTau; tau++) {
      if (yinBuffer[tau] < minVal) {
        minVal = yinBuffer[tau];
        tauEstimate = tau;
      }
    }
    if (tauEstimate === -1 || minVal > 0.35) {
      return null;
    }
  }

  // Interpolação parabólica para precisão sub-amostra
  let betterTau = tauEstimate;
  if (tauEstimate > minTau && tauEstimate < maxTau) {
    const s0 = yinBuffer[tauEstimate - 1];
    const s1 = yinBuffer[tauEstimate];
    const s2 = yinBuffer[tauEstimate + 1];
    const denom = 2 * (2 * s1 - s2 - s0);
    if (Math.abs(denom) > 1e-6) {
      betterTau = tauEstimate + (s2 - s0) / denom;
    }
  }

  const frequency = sampleRate / betterTau;
  if (!Number.isFinite(frequency) || frequency < minFreq || frequency > maxFreq) {
    return null;
  }

  return {
    frequency,
    clarity: Math.max(0, Math.min(1, 1 - yinBuffer[tauEstimate])),
  };
}

export function centsBetween(frequency: number, targetFrequency: number): number {
  return Math.round(1200 * Math.log2(frequency / targetFrequency));
}

export interface NoteInfo {
  note: string;
  octave: number;
  label: string;
  ptName: string;
  targetFrequency: number;
  cents: number;
}

export function frequencyToNoteInfo(frequency: number): NoteInfo {
  const midiFloat = 69 + 12 * Math.log2(frequency / 440);
  const midi = Math.round(midiFloat);
  const noteIndex = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const entry = CHROMATIC_NOTES[noteIndex];
  const targetFrequency = 440 * Math.pow(2, (midi - 69) / 12);

  return {
    note: entry.note,
    octave,
    label: `${entry.note}${octave}`,
    ptName: entry.ptName,
    targetFrequency,
    cents: centsBetween(frequency, targetFrequency),
  };
}

export function findClosestGuitarString(frequency: number): {
  string: GuitarString;
  cents: number;
} {
  let bestString = GUITAR_STRINGS[0];
  let bestAbsCents = Infinity;
  let bestCents = 0;

  for (const str of GUITAR_STRINGS) {
    const c = centsBetween(frequency, str.frequency);
    const absC = Math.abs(c);
    if (absC < bestAbsCents) {
      bestAbsCents = absC;
      bestCents = c;
      bestString = str;
    }
  }

  return { string: bestString, cents: bestCents };
}

/**
 * Reproduz um tom de referência suave (parecido com corda dedilhada) via Web Audio API.
 */
export function playReferenceTone(
  frequency: number,
  existingCtx?: AudioContext | null,
): AudioContext {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;

  const ctx = existingCtx && existingCtx.state !== 'closed' ? existingCtx : new AudioCtx();
  if (ctx.state === 'suspended') {
    void ctx.resume();
  }

  const now = ctx.currentTime;
  const duration = 1.8;

  const osc1 = ctx.createOscillator();
  const osc2 = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(frequency, now);

  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(frequency * 2, now);

  const osc2Gain = ctx.createGain();
  osc2Gain.gain.setValueAtTime(0.22, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(3200, frequency * 6), now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(400, frequency * 2), now + duration);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.28, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

  osc1.connect(filter);
  osc2.connect(osc2Gain);
  osc2Gain.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + duration);
  osc2.stop(now + duration);

  return ctx;
}
