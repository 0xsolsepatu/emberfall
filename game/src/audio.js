// Every sound is synthesised with WebAudio: no audio files, nothing to load.
// A catch plucks higher the longer the chain runs; a cinder thuds low.
const CATCH_SCALE = [523.25, 587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5];
const MUSIC_NOTES = [220.0, 261.63, 329.63, 392.0, 329.63, 261.63, 196.0, 246.94];

export function createAudio() {
  let context = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, seconds, type, gainValue, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.05);
  }

  function noise(seconds, gainValue) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = gainValue;
    source.buffer = buffer;
    source.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    catchEmber(chain) {
      const note = CATCH_SCALE[Math.min(chain, CATCH_SCALE.length) - 1] || 523.25;
      tone(note, 0.22, 'sine', 0.22);
      tone(note * 2, 0.12, 'triangle', 0.07);
    },
    catchFlare() {
      tone(1046.5, 0.18, 'sine', 0.2);
      tone(1318.5, 0.2, 'sine', 0.18, 0.07);
      tone(1568.0, 0.3, 'sine', 0.16, 0.14);
    },
    catchWisp() {
      tone(880.0, 0.3, 'sine', 0.14);
      tone(1174.7, 0.35, 'sine', 0.1, 0.08);
    },
    cinderHit() {
      tone(110, 0.3, 'sawtooth', 0.25);
      noise(0.25, 0.2);
    },
    chainLost() {
      tone(330, 0.18, 'triangle', 0.12);
      tone(247, 0.25, 'triangle', 0.12, 0.1);
    },
    waveStart() {
      tone(523.25, 0.15, 'sine', 0.14);
      tone(784.0, 0.25, 'sine', 0.14, 0.1);
    },
    gameOver() {
      tone(392.0, 0.3, 'triangle', 0.16);
      tone(311.13, 0.3, 'triangle', 0.16, 0.25);
      tone(233.08, 0.6, 'triangle', 0.16, 0.5);
    },
    startMusic() {
      if (musicTimer !== null) return;
      musicTimer = window.setInterval(() => {
        if (muted) return;
        const note = MUSIC_NOTES[musicStep % MUSIC_NOTES.length];
        musicStep += 1;
        tone(note, 1.6, 'sine', 0.045);
        tone(note / 2, 1.6, 'sine', 0.03);
      }, 600);
    },
  };
}
