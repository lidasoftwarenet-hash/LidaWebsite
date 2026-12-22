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

export function playCorrectSound(): void {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    playTone(660, 0.1, 'sine', 0.09, now);
    playTone(880, 0.15, 'sine', 0.07, now + 0.08);
  } catch {
    // Web Audio not available
  }
}

export function playWrongSound(): void {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    playTone(220, 0.08, 'sawtooth', 0.08, now);
    playTone(180, 0.18, 'sawtooth', 0.06, now + 0.07);
  } catch {
    // Web Audio not available
  }
}

export function playComboSound(comboLevel: number): void {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    const baseFreq = 440 + comboLevel * 55;
    playTone(baseFreq, 0.1, 'sine', 0.07, now);
    playTone(baseFreq * 1.25, 0.1, 'sine', 0.06, now + 0.07);
    playTone(baseFreq * 1.5, 0.15, 'sine', 0.07, now + 0.14);
  } catch {
    // Web Audio not available
  }
}

export function playCountdownTickSound(): void {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    playTone(440, 0.08, 'sine', 0.07, now);
  } catch {
    // Web Audio not available
  }
}

export function playCountdownGoSound(): void {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    playTone(523, 0.1, 'sine', 0.1, now);
    playTone(659, 0.1, 'sine', 0.1, now + 0.1);
    playTone(784, 0.2, 'sine', 0.12, now + 0.2);
  } catch {
    // Web Audio not available
  }
}

export function playGameOverSound(): void {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    playTone(330, 0.2, 'sine', 0.1, now);
    playTone(277, 0.2, 'sine', 0.1, now + 0.18);
    playTone(220, 0.4, 'sine', 0.12, now + 0.36);
  } catch {
    // Web Audio not available
  }
}

export function playVictorySound(): void {
  try {
    const ctx = getAudioContext();
    const now = ctx.currentTime;
    playTone(523, 0.15, 'sine', 0.1, now);
    playTone(659, 0.15, 'sine', 0.1, now + 0.12);
    playTone(784, 0.15, 'sine', 0.1, now + 0.24);
    playTone(1047, 0.35, 'sine', 0.12, now + 0.36);
  } catch {
    // Web Audio not available
  }
}
