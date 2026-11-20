/**
 * OmniAccess Audio Feedback System
 * Adapted from Think AI 4.0 (Arnav-GC) using Web Audio API synthesis
 */
let audioCtx = null;

function getContext() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (_) {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(freq1, freq2, duration = 0.25, type = 'sine', volume = 0.12) {
  const ctx = getContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq1, now);
    if (freq2 && freq2 > 1) {
      osc.frequency.exponentialRampToValueAtTime(freq2, now + duration * 0.7);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch (e) {
    console.warn('Audio tone error:', e);
  }
}

export const sound = {
  click: () => playTone(600, 420, 0.08, 'sine', 0.08),
  success: () => playTone(523, 784, 0.28, 'sine', 0.14),
  warning: () => playTone(440, 330, 0.25, 'triangle', 0.15),
  error: () => playTone(330, 220, 0.32, 'sawtooth', 0.16),
  agentStart: () => playTone(440, 880, 0.2, 'sine', 0.12),
  agentDone: () => playTone(660, 990, 0.25, 'sine', 0.15),
};
