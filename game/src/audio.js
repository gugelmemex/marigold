// A tiny WebAudio synth for the garden's small sounds: the pop of a seed going in, the
// splash of the watering can, the chime of a harvest, and the clink of coins at the stall.
// No audio files; every sound is two or three oscillators told when to stop.

export function createAudio() {
  let context = null;
  const ensure = () => {
    if (context === null) {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  };

  const tone = (frequency, seconds, type, volume, slideTo) => {
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + seconds);
  };

  const noise = (seconds, volume) => {
    const ctx = ensure();
    if (!ctx) return;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start();
  };

  return {
    unlock: ensure,
    plant() {
      tone(240, 0.09, 'triangle', 0.16, 130);
    },
    water() {
      noise(0.28, 0.1);
      tone(620, 0.18, 'sine', 0.04, 340);
    },
    harvest() {
      tone(660, 0.1, 'sine', 0.12);
      setTimeout(() => tone(880, 0.14, 'sine', 0.12), 70);
    },
    coin() {
      tone(1180, 0.07, 'square', 0.06);
      setTimeout(() => tone(1560, 0.12, 'square', 0.06), 60);
    },
    deny() {
      tone(160, 0.12, 'sawtooth', 0.07, 120);
    },
    newDay() {
      tone(523, 0.1, 'sine', 0.07);
      setTimeout(() => tone(784, 0.16, 'sine', 0.07), 90);
    },
  };
}
