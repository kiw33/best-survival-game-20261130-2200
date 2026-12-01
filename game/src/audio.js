// Synthesised sound for Embervale. One job: every effect and the ambient bed is made
// with WebAudio oscillators and filtered noise — no audio files, no network.
export function createAudio() {
  const audio = {
    context: null,
    muted: false,
    fireNodes: null,
  };

  audio.ensure = function startAudio() {
    if (audio.context) {
      if (audio.context.state === 'suspended') audio.context.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audio.context = new Ctx();
    } catch {
      audio.context = null;
    }
  };

  function tone(freq, seconds, type, gainValue, slideTo) {
    if (!audio.context || audio.muted) return;
    const now = audio.context.currentTime;
    const osc = audio.context.createOscillator();
    const gain = audio.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(audio.context.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  function noiseBurst(seconds, filterFreq, gainValue) {
    if (!audio.context || audio.muted) return;
    const now = audio.context.currentTime;
    const length = Math.max(1, Math.floor(audio.context.sampleRate * seconds));
    const buffer = audio.context.createBuffer(1, length, audio.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = audio.context.createBufferSource();
    source.buffer = buffer;
    const filter = audio.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = audio.context.createGain();
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    source.connect(filter).connect(gain).connect(audio.context.destination);
    source.start(now);
  }

  audio.pickup = () => tone(660, 0.12, 'sine', 0.16, 990);
  audio.chop = () => { noiseBurst(0.09, 900, 0.25); tone(140, 0.08, 'triangle', 0.2, 90); };
  audio.craft = () => { tone(523, 0.1, 'triangle', 0.15); setTimeout(() => tone(784, 0.14, 'triangle', 0.15), 90); };
  audio.eat = () => { tone(392, 0.09, 'sine', 0.14, 520); setTimeout(() => tone(523, 0.1, 'sine', 0.12), 100); };
  audio.hurt = () => tone(180, 0.25, 'sawtooth', 0.2, 70);
  audio.wolfDie = () => tone(320, 0.3, 'square', 0.1, 60);
  audio.howl = () => tone(420, 0.9, 'sine', 0.07, 640);
  audio.dayChime = () => { tone(523, 0.2, 'sine', 0.12); setTimeout(() => tone(659, 0.25, 'sine', 0.12), 160); };
  audio.win = () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.14), i * 140)); };

  // A looping campfire crackle: quiet brown-ish noise that starts near a lit fire.
  audio.startFire = function beginFireCrackle() {
    if (!audio.context || audio.fireNodes) return;
    const length = audio.context.sampleRate * 2;
    const buffer = audio.context.createBuffer(1, length, audio.context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const source = audio.context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = audio.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 420;
    const gain = audio.context.createGain();
    gain.gain.value = 0.05;
    source.connect(filter).connect(gain).connect(audio.context.destination);
    source.start();
    audio.fireNodes = { source, gain };
  };

  audio.stopFire = function endFireCrackle() {
    if (!audio.fireNodes) return;
    try { audio.fireNodes.source.stop(); } catch { /* already stopped */ }
    audio.fireNodes = null;
  };

  return audio;
}
