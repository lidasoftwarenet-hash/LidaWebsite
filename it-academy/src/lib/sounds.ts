let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new AudioContext();
  }
  return audioContext;
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType,
  peakGain: number,
  startTime: number,
): void {
  const ctx = getAudioContext();
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();
  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startTime);
  gainNode.gain.setValueAtTime(0, startTime);
  gainNode.gain.linearRampToValueAtTime(peakGain, startTime + 0.01);
  gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.01);
}

export function playXPGainSound(): void {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    playTone(880, 0.12, 'sine', 0.08, now);
    playTone(1100, 0.12, 'sine', 0.06, now + 0.07);
  } catch {
    // Web Audio not available
  }
}

export function playAchievementSound(): void {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    playTone(440, 0.25, 'sine', 0.10, now);
    playTone(554, 0.25, 'sine', 0.09, now + 0.10);
    playTone(659, 0.35, 'sine', 0.09, now + 0.20);
  } catch {
    // Web Audio not available
  }
}

export function playLevelUpSound(): void {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    playTone(262, 0.18, 'sine', 0.12, now);
    playTone(330, 0.18, 'sine', 0.12, now + 0.14);
    playTone(392, 0.18, 'sine', 0.12, now + 0.28);
    playTone(523, 0.45, 'sine', 0.15, now + 0.42);
  } catch {
    // Web Audio not available
  }
}
