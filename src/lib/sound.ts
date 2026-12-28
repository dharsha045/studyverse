/**
 * Lightweight Web Audio API synthesizer for HUD sound effects.
 * Zero external audio files required — works 100% offline.
 */
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType,
  volume: number,
  delay = 0,
  freqEnd?: number,
): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  if (freqEnd !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(freqEnd, now + duration);
  }
  const peak = Math.max(0.001, Math.min(0.4, volume * 0.28));
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export type SoundEffect = 'click' | 'complete' | 'timerDone' | 'levelUp' | 'achievement' | 'start' | 'warning';

export function playSound(effect: SoundEffect, enabled: boolean, volume = 0.45): void {
  if (!enabled || volume <= 0) return;
  try {
    switch (effect) {
      case 'click':
        playTone(620, 0.06, 'triangle', volume * 0.6, 0, 520);
        break;
      case 'start':
        playTone(392, 0.11, 'sine', volume, 0);
        playTone(587.33, 0.16, 'sine', volume, 0.08);
        break;
      case 'complete':
        playTone(523.25, 0.12, 'triangle', volume, 0);
        playTone(659.25, 0.14, 'triangle', volume, 0.07);
        playTone(783.99, 0.22, 'sine', volume, 0.14);
        break;
      case 'timerDone':
        playTone(587.33, 0.18, 'sine', volume, 0);
        playTone(880, 0.22, 'sine', volume, 0.14);
        playTone(587.33, 0.18, 'sine', volume, 0.34);
        playTone(1046.5, 0.36, 'triangle', volume, 0.48);
        break;
      case 'achievement':
        playTone(523.25, 0.14, 'triangle', volume, 0);
        playTone(659.25, 0.14, 'triangle', volume, 0.09);
        playTone(783.99, 0.16, 'triangle', volume, 0.18);
        playTone(1046.5, 0.34, 'sine', volume * 1.1, 0.28);
        break;
      case 'levelUp':
        playTone(440, 0.15, 'sawtooth', volume * 0.45, 0);
        playTone(554.37, 0.15, 'sawtooth', volume * 0.45, 0.1);
        playTone(659.25, 0.18, 'triangle', volume * 0.8, 0.2);
        playTone(880, 0.42, 'sine', volume * 1.1, 0.32);
        playTone(1108.73, 0.48, 'sine', volume * 0.7, 0.38);
        break;
      case 'warning':
        playTone(300, 0.14, 'sawtooth', volume * 0.5, 0, 220);
        break;
    }
  } catch {
    // Ignore audio context restriction failures
  }
}
