import { rand } from '../world/utils.js';
import { TRACKS } from './tracks.js';

/* =====================================================================
   BACKGROUND MUSIC — original ambient pieces generated live with Web Audio.
   Each place on J-320 has its own MOOD (chords, scale, tempo, instrument):
   the planet outside, and one per building. Moving between them crossfades.
   If a recorded track is listed for a mood in tracks.js (e.g. made with Suno),
   it plays instead of the generated piece for that mood.
   ===================================================================== */

// MIDI notes. n: chord voicing, b: bass note.
const MOODS = {
  // the planet outside: soft, open, a little wistful (the original piece)
  planet: {
    chords: [
      { n: [53, 57, 60, 64, 67], b: 41 },   // Fmaj9
      { n: [48, 55, 60, 62, 64], b: 36 },   // Cadd9
      { n: [57, 60, 64, 67, 71], b: 45 },   // Am9
      { n: [55, 59, 62, 64, 69], b: 43 }    // G6/9
    ],
    scale: [69, 72, 74, 76, 79, 81, 84, 86, 88],
    step: 0.5, bar: 16, density: 0.5, voice: 'pluck', pad: 'sawtooth', padLevel: 0.018, filter: 1000, bass: 0.13, echo: 1.5
  },
  // Projects, the hobbit studio: warm D major, a gently strummed folk guitar by the fire
  projects: {
    chords: [
      { n: [62, 66, 69, 73], b: 38 },       // Dmaj7
      { n: [59, 62, 66, 69], b: 35 },       // Bm7
      { n: [55, 59, 62, 66], b: 43 },       // Gmaj7
      { n: [57, 62, 64, 67], b: 45 }        // A7sus4
    ],
    scale: [66, 69, 71, 74, 76, 78, 81, 83],
    step: 0.4, bar: 16, density: 0.62, voice: 'guitar', pad: 'triangle', padLevel: 0.022, filter: 1500, bass: 0.15, echo: 1, strum: true
  },
  // Research, the observatory: slow, vast, Lydian bells under the dome
  research: {
    chords: [
      { n: [60, 64, 67, 71, 74], b: 36 },   // Cmaj9
      { n: [62, 66, 69, 74], b: 38 },       // D/C colour (Lydian)
      { n: [57, 60, 64, 71], b: 45 },       // Am(add9)
      { n: [55, 60, 62, 67], b: 43 }        // Gsus2
    ],
    scale: [72, 74, 76, 78, 79, 83, 86, 88, 91],
    step: 0.75, bar: 16, density: 0.38, voice: 'bell', pad: 'sine', padLevel: 0.03, filter: 750, bass: 0.1, echo: 2
  },
  // Notes, the book of cards: a music-box waltz in A minor, a little magical
  notes: {
    chords: [
      { n: [57, 60, 64], b: 45 },           // Am
      { n: [53, 57, 60, 65], b: 41 },       // F
      { n: [50, 57, 62, 65], b: 38 },       // Dm
      { n: [52, 56, 59, 62], b: 40 }        // E7
    ],
    scale: [69, 71, 72, 76, 77, 80, 81, 84, 88],
    step: 0.34, bar: 12, density: 0.7, voice: 'musicbox', pad: 'sine', padLevel: 0.02, filter: 1200, bass: 0.09, echo: 1.5, waltz: true
  },
  // Experience, the lamplighter's hall: G Dorian, a soft wooden flute at dusk
  experience: {
    chords: [
      { n: [55, 58, 62, 65, 69], b: 43 },   // Gm9
      { n: [60, 64, 67, 70, 74], b: 36 },   // C9
      { n: [63, 67, 70, 74], b: 39 },       // Ebmaj7
      { n: [57, 60, 62, 65], b: 38 }        // Dm7
    ],
    scale: [67, 70, 72, 74, 77, 79, 82, 84],
    step: 0.6, bar: 16, density: 0.42, voice: 'flute', pad: 'sawtooth', padLevel: 0.016, filter: 850, bass: 0.14, echo: 1.5
  },
  // Christmas on the planet (outside, in the Christmas season): sleigh bells, celesta and warm C major
  christmas: {
    chords: [
      { n: [60, 64, 67, 71], b: 36 },       // Cmaj7
      { n: [57, 60, 64, 67], b: 45 },       // Am7
      { n: [53, 57, 60, 65, 69], b: 41 },   // F(add9)
      { n: [55, 59, 62, 65], b: 43 }        // G7
    ],
    scale: [72, 74, 76, 79, 81, 84, 86, 88],
    step: 0.3, bar: 16, density: 0.55, voice: 'musicbox', pad: 'triangle', padLevel: 0.02, filter: 1600, bass: 0.15, echo: 2, jingle: true
  },
  // Events, the stargazing hill: bright E major shimmer, twinkling high stars
  events: {
    chords: [
      { n: [64, 68, 71, 75, 78], b: 40 },   // Emaj9
      { n: [61, 64, 68, 71], b: 37 },       // C#m7
      { n: [57, 61, 64, 68], b: 45 },       // Amaj7
      { n: [59, 63, 66, 71], b: 47 }        // B
    ],
    scale: [76, 78, 80, 83, 85, 88, 90, 92, 95],
    step: 0.3, bar: 24, density: 0.45, voice: 'twinkle', pad: 'sine', padLevel: 0.026, filter: 1300, bass: 0.1, echo: 2
  }
};

// iPhones send Web Audio through the ringer, so the silent switch mutes it.
// Asking for the 'playback' audio session (Safari 16.4+) plays it like a video
// instead; older iPhones get the same effect from a silent looping <audio>.
let silentEl = null;
function useMediaChannel() {
  if (navigator.audioSession) { try { navigator.audioSession.type = 'playback'; } catch (e) { /* ignore */ } return; }
  if (!/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) || !('ontouchend' in document)) return;
  if (!silentEl) {
    const n = 4000, b = new DataView(new ArrayBuffer(44 + n)); // 0.5 s of 8 kHz 8-bit silence
    const str = (o, t) => [...t].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    str(0, 'RIFF'); b.setUint32(4, 36 + n, true); str(8, 'WAVEfmt '); b.setUint32(16, 16, true);
    b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true);
    b.setUint16(32, 1, true); b.setUint16(34, 8, true); str(36, 'data'); b.setUint32(40, n, true);
    for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
    silentEl = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
    silentEl.loop = true; silentEl.setAttribute('playsinline', '');
  }
  silentEl.play().catch(() => {});
}

// a phone or tablet: touch only, no mouse to hover with
const SMALL_SPEAKER = matchMedia('(pointer: coarse) and (hover: none)').matches;
const PHONE_GAIN = 1.8;

export const Music = (() => {
  let ctx, master, synthOut, padBus, arpBus, delay, timer = null, on = false;
  let mood = 'planet', place = 'planet', season = null, M = MOODS.planet, voice = null, track = null, noiseBuf = null;
  let nextChord = 0, nextNote = 0, ci = 0, arpIdx = 3, stepN = 0;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const XFADE = 2.5;

  function impulse(sec, decay) {
    const len = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay); }
    return b;
  }
  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
    if (SMALL_SPEAKER) {
      // Phone speakers can't play the low pads and bass that carry most of this
      // music, so on phones: drop the deep lows, lift the melody's range and
      // make the whole thing louder, with a limiter so it never distorts.
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 160; hp.Q.value = 0.6;
      const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 1800; mid.Q.value = 0.7; mid.gain.value = 5;
      comp.threshold.value = -32; comp.ratio.value = 4; comp.knee.value = 12; comp.attack.value = 0.01; comp.release.value = 0.3;
      const makeup = ctx.createGain(); makeup.gain.value = PHONE_GAIN;
      const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -3; limit.knee.value = 0; limit.ratio.value = 20; limit.attack.value = 0.002; limit.release.value = 0.1;
      master.connect(hp).connect(mid).connect(comp).connect(makeup).connect(limit).connect(ctx.destination);
    } else {
      master.connect(comp).connect(ctx.destination);
    }
    synthOut = ctx.createGain(); synthOut.connect(master);           // the generated music (muted when a track plays)
    const rev = ctx.createConvolver(); rev.buffer = impulse(5, 2.6);
    const revOut = ctx.createGain(); revOut.gain.value = 0.6; rev.connect(revOut).connect(synthOut);
    padBus = ctx.createBiquadFilter(); padBus.type = 'lowpass'; padBus.frequency.value = M.filter; padBus.Q.value = 0.5;
    padBus.connect(synthOut); padBus.connect(rev);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.04;
    const lfoAmt = ctx.createGain(); lfoAmt.gain.value = 450; lfo.connect(lfoAmt).connect(padBus.frequency); lfo.start();
    delay = ctx.createDelay(2); delay.delayTime.value = M.step * M.echo;
    const fb = ctx.createGain(); fb.gain.value = 0.4; delay.connect(fb).connect(delay);
    const delayOut = ctx.createGain(); delayOut.gain.value = 0.45; delay.connect(delayOut); delayOut.connect(synthOut); delayOut.connect(rev);
    arpBus = ctx.createGain(); arpBus.connect(synthOut); arpBus.connect(delay); arpBus.connect(rev);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    voice = makeVoice(1);
  }

  // One set of gains per mood: the old set fades out while the new one fades in.
  function makeVoice(level) {
    const v = { pad: ctx.createGain(), arp: ctx.createGain(), bass: ctx.createGain(), perc: ctx.createGain() };
    v.pad.connect(padBus); v.arp.connect(arpBus); v.bass.connect(synthOut); v.perc.connect(synthOut);
    for (const g of Object.values(v)) g.gain.value = level;
    return v;
  }
  function fadeVoice(v, to, sec) {
    const t = ctx.currentTime;
    for (const g of Object.values(v)) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(to, t + sec); }
  }

  function pad(t, chord) {
    const BAR = M.bar * M.step, lvl = M.padLevel, v = voice;
    chord.n.forEach((m, k) => [-7, 7].forEach((det) => {
      const o = ctx.createOscillator(); o.type = M.pad; o.frequency.value = mtof(m); o.detune.value = det;
      const g = ctx.createGain(), s = M.strum ? k * 0.06 : 0;
      g.gain.setValueAtTime(0, t + s); g.gain.linearRampToValueAtTime(lvl, t + s + 2.5);
      g.gain.setValueAtTime(lvl, t + BAR - 0.5); g.gain.linearRampToValueAtTime(0, t + BAR + 2.5);
      o.connect(g).connect(v.pad); o.start(t + s); o.stop(t + BAR + 2.6);
    }));
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(chord.b);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(M.bass, t + 1.5);
    g.gain.setValueAtTime(M.bass, t + BAR - 1); g.gain.linearRampToValueAtTime(0, t + BAR + 1);
    o.connect(g).connect(v.bass); o.start(t); o.stop(t + BAR + 1.1);
  }

  // The melody instruments. Each is a couple of oscillators and an envelope.
  const VOICES = {
    pluck:    { waves: [['triangle', 1, 1], ['sine', 2, 0.35]], attack: 0.01, decay: 1.8 },
    guitar:   { waves: [['triangle', 1, 1], ['sawtooth', 1, 0.12], ['sine', 2, 0.2]], attack: 0.004, decay: 1.2, bright: 2600 },
    bell:     { waves: [['sine', 1, 1], ['sine', 2.76, 0.4], ['sine', 5.4, 0.12]], attack: 0.005, decay: 3.6 },
    musicbox: { waves: [['sine', 1, 1], ['sine', 4, 0.25], ['triangle', 2, 0.15]], attack: 0.002, decay: 1.1 },
    flute:    { waves: [['sine', 1, 1], ['triangle', 2, 0.12]], attack: 0.09, decay: 1.6, vibrato: 5 },
    twinkle:  { waves: [['sine', 1, 1], ['sine', 3, 0.2]], attack: 0.003, decay: 2.2 }
  };
  function note(t, m, vel, kind = M.voice, out = voice.arp) {
    const V = VOICES[kind], dur = V.decay + 0.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + V.attack); g.gain.exponentialRampToValueAtTime(0.0001, t + V.decay);
    let dest = g;
    if (V.bright) { // a pick that softens as it rings
      const f = ctx.createBiquadFilter(); f.type = 'lowpass';
      f.frequency.setValueAtTime(V.bright, t); f.frequency.exponentialRampToValueAtTime(600, t + V.decay);
      f.connect(g); dest = f;
    }
    let vib = null;
    if (V.vibrato) {
      vib = ctx.createOscillator(); vib.frequency.value = V.vibrato;
      const va = ctx.createGain(); va.gain.setValueAtTime(0, t); va.gain.linearRampToValueAtTime(9, t + 0.5);
      vib.connect(va); vib._amt = va; vib.start(t); vib.stop(t + dur);
    }
    for (const [type, mult, amp] of V.waves) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = mtof(m) * mult;
      if (vib) vib._amt.connect(o.detune);
      const a = ctx.createGain(); a.gain.value = amp;
      o.connect(a).connect(dest); o.start(t); o.stop(t + dur);
    }
    g.connect(out);
  }

  // sleigh bells: a short shake of bright noise and a few tiny high bells
  function jingle(t, vel) {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    src.connect(hp).connect(g).connect(voice.perc); src.start(t, Math.random() * 0.1); src.stop(t + 0.18);
    for (const f of [2637, 3322, 4186]) {
      const o = ctx.createOscillator(); o.frequency.value = f * (1 + (Math.random() - 0.5) * 0.02);
      const bg = ctx.createGain();
      const s = t + Math.random() * 0.03;
      bg.gain.setValueAtTime(0, s); bg.gain.linearRampToValueAtTime(vel * 0.12, s + 0.004); bg.gain.exponentialRampToValueAtTime(0.0001, s + 0.12);
      o.connect(bg).connect(voice.perc); o.start(s); o.stop(s + 0.14);
    }
  }

  function tick() {
    const ahead = ctx.currentTime + 0.4;
    while (nextChord < ahead) { pad(nextChord, M.chords[ci % M.chords.length]); ci++; nextChord += M.bar * M.step; }
    while (nextNote < ahead) {
      const beat = M.waltz ? stepN % 3 === 0 : stepN % 4 === 0;
      if (Math.random() < M.density || (M.waltz && beat)) {
        arpIdx = Math.max(0, Math.min(M.scale.length - 1, arpIdx + [-2, -1, 1, 2, 1, -1][Math.floor(Math.random() * 6)]));
        note(nextNote, M.scale[arpIdx], rand(0.035, 0.065) * (beat ? 1.25 : 1));
      }
      if (M.jingle) { // bells on the off-beats, a stronger shake on beats two and four
        if (stepN % 4 === 2) jingle(nextNote, 0.07);
        else if (stepN % 2 === 1 && Math.random() < 0.6) jingle(nextNote, 0.025);
      }
      nextNote += M.step; stepN++;
    }
  }

  // A recorded track (see tracks.js), streamed through the same master volume.
  function playTrack(src) {
    const el = new Audio(src); el.loop = true; el.crossOrigin = 'anonymous';
    const g = ctx.createGain(); g.gain.value = 0;
    ctx.createMediaElementSource(el).connect(g).connect(master);
    el.play().catch(() => {});
    const t = ctx.currentTime; g.gain.linearRampToValueAtTime(0.9, t + XFADE);
    return { el, g, src };
  }
  function stopTrack(tr) {
    if (!tr) return;
    const t = ctx.currentTime;
    tr.g.gain.cancelScheduledValues(t); tr.g.gain.setValueAtTime(tr.g.gain.value, t); tr.g.gain.linearRampToValueAtTime(0, t + XFADE);
    setTimeout(() => { tr.el.pause(); tr.g.disconnect(); }, XFADE * 1000 + 100);
  }
  function applyMood() {
    const src = TRACKS[mood];
    if (src) { // a recorded track takes over: hush the generated music
      if (track?.src !== src) { stopTrack(track); track = playTrack(src); }
      fadeVoice(voice, 0, XFADE);
      return;
    }
    stopTrack(track); track = null;
    const t = ctx.currentTime;
    fadeVoice(voice, 0, XFADE);
    const old = voice; setTimeout(() => Object.values(old).forEach((g) => g.disconnect()), (XFADE + 12) * 1000);
    voice = makeVoice(0); fadeVoice(voice, 1, XFADE);
    padBus.frequency.cancelScheduledValues(t); padBus.frequency.setValueAtTime(padBus.frequency.value, t); padBus.frequency.linearRampToValueAtTime(M.filter, t + XFADE);
    delay.delayTime.setTargetAtTime(Math.min(1.9, M.step * M.echo), t, 0.5);
    nextChord = nextNote = t + 0.1; ci = 0; stepN = 0; arpIdx = Math.floor(M.scale.length / 2);
  }

  return {
    get on() { return on; },
    get mood() { return mood; },
    get running() { return !!ctx && ctx.state === 'running'; },
    start() {
      useMediaChannel();
      if (!ctx) init();
      const resumed = ctx.resume();
      if (!timer) { nextChord = nextNote = ctx.currentTime + 0.1; timer = setInterval(tick, 120); }
      if (TRACKS[mood] && !track) applyMood();
      if (track) track.el.play().catch(() => {});
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 3);
      on = true;
      return resumed;
    },
    stop() {
      if (!ctx) return;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
      clearInterval(timer); timer = null;
      if (track) setTimeout(() => !on && track?.el.pause(), 900);
      if (silentEl) silentEl.pause();
      on = false;
    },
    // switch to the music of a place: 'planet' or a section id; unknown places get the planet's
    setMood(name) {
      place = name;
      this._resolve();
    },
    // the planet's season: at Christmas the planet outside plays the Christmas piece
    setSeason(name) {
      season = name;
      this._resolve();
    },
    _resolve() {
      let next = MOODS[place] ? place : 'planet';
      if (next === 'planet' && season === 'christmas') next = 'christmas';
      if (next === mood) return;
      mood = next; M = MOODS[mood];
      if (ctx) applyMood();
    },
    chime() {
      if (!on) return;
      const t = ctx.currentTime;
      note(t, 88, 0.05, 'pluck'); note(t + 0.09, 91, 0.04, 'pluck'); note(t + 0.18, 96, 0.035, 'pluck');
    },
    suspend() { if (ctx) ctx.suspend(); if (silentEl) silentEl.pause(); },
    resume() { if (ctx && on) { useMediaChannel(); ctx.resume(); } }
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
    // "on" but still silent (the phone blocked the first try): this tap starts it
    if (Music.on && Music.running) { Music.stop(); localStorage.setItem('music', 'off'); } else { Music.start(); localStorage.setItem('music', 'on'); }
    sync();
  });
  // Browsers only allow sound after a user gesture, so start on the first one.
  // On phones a finger going *down* doesn't count: only lifting it does
  // (touchend / pointerup / click), so listen for those, and keep listening
  // until the sound has really started.
  const GESTURES = ['pointerup', 'touchend', 'click', 'keydown'];
  const done = () => GESTURES.forEach((g) => removeEventListener(g, first, true));
  const first = (e) => {
    if (btn.contains(e.target) || localStorage.getItem('music') === 'off') return done();
    if (Music.on && Music.running) return done();
    Promise.resolve(Music.start()).then(() => { if (Music.running) done(); sync(); }).catch(() => {});
    sync();
  };
  GESTURES.forEach((g) => addEventListener(g, first, true));
  document.addEventListener('visibilitychange', () => document.hidden ? Music.suspend() : Music.resume());
  sync();
}
