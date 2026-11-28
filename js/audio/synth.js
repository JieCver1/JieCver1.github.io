import { rand } from '../world/utils.js';

/* =====================================================================
   BACKGROUND MUSIC — an original ambient piece generated live with Web Audio
   ===================================================================== */
export const Music = (() => {
  let ctx, master, padBus, arpBus, timer = null, on = false, nextChord = 0, nextNote = 0, ci = 0, arpIdx = 3;
  const CH = [
    { n: [53, 57, 60, 64, 67], b: 41 },   // Fmaj9
    { n: [48, 55, 60, 62, 64], b: 36 },   // Cadd9
    { n: [57, 60, 64, 67, 71], b: 45 },   // Am9
    { n: [55, 59, 62, 64, 69], b: 43 }    // G6/9
  ];
  const ARP = [69, 72, 74, 76, 79, 81, 84, 86, 88];
  const BAR = 8, STEP = 0.5;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function impulse(sec, decay) {
    const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }
  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);
    const rev = ctx.createConvolver(); rev.buffer = impulse(5, 2.6);
    const revOut = ctx.createGain(); revOut.gain.value = 0.6; rev.connect(revOut).connect(master);
    padBus = ctx.createBiquadFilter(); padBus.type = 'lowpass'; padBus.frequency.value = 1000; padBus.Q.value = 0.5;
    padBus.connect(master); padBus.connect(rev);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.04;
    const lfoAmt = ctx.createGain(); lfoAmt.gain.value = 450; lfo.connect(lfoAmt).connect(padBus.frequency); lfo.start();
    const delay = ctx.createDelay(2); delay.delayTime.value = STEP * 1.5;
    const fb = ctx.createGain(); fb.gain.value = 0.4; delay.connect(fb).connect(delay);
    const delayOut = ctx.createGain(); delayOut.gain.value = 0.45; delay.connect(delayOut); delayOut.connect(master); delayOut.connect(rev);
    arpBus = ctx.createGain(); arpBus.connect(master); arpBus.connect(delay); arpBus.connect(rev);
  }
  function pad(t, chord) {
    chord.n.forEach((m) => [-7, 7].forEach((det) => {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = det;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.018, t + 2.5);
      g.gain.setValueAtTime(0.018, t + BAR - 0.5); g.gain.linearRampToValueAtTime(0, t + BAR + 2.5);
      o.connect(g).connect(padBus); o.start(t); o.stop(t + BAR + 2.6);
    }));
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(chord.b);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.13, t + 1.5);
    g.gain.setValueAtTime(0.13, t + BAR - 1); g.gain.linearRampToValueAtTime(0, t + BAR + 1);
    o.connect(g).connect(master); o.start(t); o.stop(t + BAR + 1.1);
  }
  function pluck(t, m, vel = 0.06) {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(m);
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = mtof(m + 12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    const g2 = ctx.createGain(); g2.gain.value = 0.35;
    o2.connect(g2).connect(g); o.connect(g).connect(arpBus);
    o.start(t); o2.start(t); o.stop(t + 1.9); o2.stop(t + 1.9);
  }
  function tick() {
    const ahead = ctx.currentTime + 0.4;
    while (nextChord < ahead) { pad(nextChord, CH[ci % CH.length]); ci++; nextChord += BAR; }
    while (nextNote < ahead) {
      if (Math.random() < 0.5) {
        arpIdx = Math.max(0, Math.min(ARP.length - 1, arpIdx + [-2, -1, 1, 2, 1, -1][Math.floor(Math.random() * 6)]));
        pluck(nextNote, ARP[arpIdx], rand(0.035, 0.065));
      }
      nextNote += STEP;
    }
  }
  return {
    get on() { return on; },
    start() {
      if (!ctx) init();
      ctx.resume();
      if (!timer) { nextChord = nextNote = ctx.currentTime + 0.1; timer = setInterval(tick, 120); }
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 3);
      on = true;
    },
    stop() {
      if (!ctx) return;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
      clearInterval(timer); timer = null;
      on = false;
    },
    chime() {
      if (!on) return;
      const t = ctx.currentTime;
      pluck(t, 88, 0.05); pluck(t + 0.09, 91, 0.04); pluck(t + 0.18, 96, 0.035);
    },
    suspend() { if (ctx) ctx.suspend(); },
    resume() { if (ctx && on) ctx.resume(); }
  };
})();

export function initMusicUI() {
  const btn = document.getElementById('music');
  const label = document.getElementById('musicLabel');
  const sync = () => {
    btn.classList.toggle('playing', Music.on);
    btn.setAttribute('aria-pressed', String(Music.on));
    label.textContent = Music.on ? 'Music on' : 'Music off';
  };
  btn.addEventListener('click', () => {
    if (Music.on) { Music.stop(); localStorage.setItem('music', 'off'); } else { Music.start(); localStorage.setItem('music', 'on'); }
    sync();
  });
  // browsers only allow sound after a user gesture: start on the first interaction
  const first = (e) => {
    removeEventListener('pointerdown', first); removeEventListener('keydown', first);
    if (btn.contains(e.target) || localStorage.getItem('music') === 'off') return;
    Music.start(); sync();
  };
  addEventListener('pointerdown', first); addEventListener('keydown', first);
  document.addEventListener('visibilitychange', () => document.hidden ? Music.suspend() : Music.resume());
  sync();
}
