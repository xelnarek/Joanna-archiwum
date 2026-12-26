let audioCtx: AudioContext | null = null;

/**
 * Synthesizes a soft, tactile paper-turn rustle using Web Audio API.
 * Requires zero external MP3 assets.
 */
export function playPaperFlipSound(): void {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }

    const duration = 0.24;
    const sampleRate = audioCtx.sampleRate;
    const bufferSize = Math.floor(sampleRate * duration);
    const buffer = audioCtx.createBuffer(1, bufferSize, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      const t = i / bufferSize;
      // Soft swell envelope resembling paper sliding across paper
      const env = Math.sin(Math.PI * Math.pow(t, 0.72)) * (1 - t * 0.35);
      data[i] = (Math.random() * 2 - 1) * env * 0.18;
    }

    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1150, audioCtx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(2400, audioCtx.currentTime + duration * 0.65);
    filter.Q.value = 0.9;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.01, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.22, audioCtx.currentTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start();
    noise.stop(audioCtx.currentTime + duration);
  } catch {
    // Ignore audio errors silently (e.g. autoplay policies)
  }
}
