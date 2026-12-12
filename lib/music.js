// lib/music.js
// An original soundtrack, generated live with the Web Audio API: no audio files, no licences.
// Each mode has its own key, tempo, chords and groove. The same engine plays through the
// speakers during the story, or into a MediaStream when we record the story video.
//
//   const m = createMusic('couples');
//   m.start();            // call from a tap (browsers only allow sound after a user gesture)
//   m.setMuted(true);
//   m.stop();

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

const _ = 0;
// Each style: tempo, a 4-bar chord loop, bass line, drum patterns (16 steps a bar), instrument choices
// and an optional lead melody (16 steps a bar, midi note or 0 for rest).
const STYLES = {
  // Slow R&B love song in F: Fmaj7 – Em7 – Dm7 – Bbmaj7. Electric piano, soft strings,
  // a breathy lead melody, finger snaps drowned in reverb. No hats, no rush.
  couples: {
    bpm: 72,
    chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [53, 57, 58, 62]],
    bass: [41, 40, 38, 34],
    bassType: 'round', bassSteps: 'x.........x.....',
    pad: 'strings', padCutoff: 1400, padLevel: 0.045,
    keys: 'rhodes', keysSteps: 'x.....x...x.....',
    arp: null,
    kick: 'x.........x.....', clap: '................', snap: '....x.......x...', hat: '................', shaker: '................', rim: '................',
    lead: [
      [72, _, _, _, 69, _, _, _, 67, _, 69, _, _, _, _, _],
      [_, _, 67, _, 71, _, _, _, 69, _, 67, _, 64, _, _, _],
      [65, _, _, _, 69, _, 72, _, _, _, 74, _, 72, _, _, _],
      [70, _, _, _, 69, _, _, _, 65, _, _, _, _, _, _, _],
    ],
    leadType: 'breath', swing: 0.12, reverb: 0.45,
  },
  // Feel-good pop in C: C – G – Am – F. Bright plucks, bouncy bass, claps, a whistle hook.
  besties: {
    bpm: 112,
    chords: [[48, 52, 55, 60], [47, 50, 55, 59], [45, 48, 52, 57], [45, 48, 53, 57]],
    bass: [36, 43, 45, 41],
    bassType: 'pop', bassSteps: 'x.x...x.x.x...x.',
    pad: 'saw', padCutoff: 1800, padLevel: 0.035,
    keys: null, keysSteps: '',
    arp: [0, 1, 2, 3, 2, 1, 2, 3], arpEvery: 2, arpType: 'bright',
    kick: 'x.....x.x.......', clap: '....x.......x...', snap: '................', hat: '..x...x...x...x.', shaker: '................', rim: '................',
    lead: [
      [_, _, _, _, 76, _, 76, _, 79, _, _, _, 76, _, _, _],
      [74, _, _, _, _, _, _, _, 74, _, 76, _, 74, _, _, _],
      [72, _, _, _, 72, _, 74, _, 76, _, _, _, _, _, _, _],
      [77, _, _, _, 76, _, _, _, 74, _, _, _, 72, _, _, _],
    ],
    leadType: 'whistle', swing: 0.03, reverb: 0.28,
  },
  // Afrobeats party in A minor: Am – F – C – G. Log drum bass, marimba, shaker 16ths, rim clave.
  squad: {
    bpm: 104,
    chords: [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]],
    bass: [45, 41, 48, 43],
    bassType: 'log', bassSteps: 'x..x..x...x.x...',
    pad: 'saw', padCutoff: 1100, padLevel: 0.028,
    keys: 'marimba', keysSteps: 'x..x..x.x..x.x..',
    arp: null,
    kick: 'x...x...x...x...', clap: '....x.......x...', snap: '................', hat: '................', shaker: 'xxxxxxxxxxxxxxxx', rim: '..x..x....x..x..',
    lead: null, swing: 0.1, reverb: 0.25,
  },
  // Warm highlife / gospel in G: G – Em – C – D. Organ, palm-wine guitar plucks, tambourine, soft claps.
  family: {
    bpm: 88,
    chords: [[55, 59, 62, 67], [52, 55, 59, 64], [48, 52, 55, 60], [50, 54, 57, 62]],
    bass: [43, 40, 36, 38],
    bassType: 'round', bassSteps: 'x.....x.x.......',
    pad: 'organ', padCutoff: 1600, padLevel: 0.04,
    keys: null, keysSteps: '',
    arp: [0, 2, 1, 3, 2, 1, 3, 1], arpEvery: 2, arpType: 'guitar',
    kick: 'x.......x.......', clap: '....x.......x...', snap: '................', hat: '................', shaker: '..x...x...x...x.', rim: '................',
    lead: [
      [74, _, _, _, 71, _, 74, _, 76, _, _, _, 74, _, _, _],
      [71, _, _, _, 67, _, _, _, 71, _, _, _, _, _, _, _],
      [72, _, _, _, 76, _, _, _, 74, _, 72, _, 71, _, _, _],
      [69, _, _, _, 66, _, 69, _, 74, _, _, _, _, _, _, _],
    ],
    leadType: 'bell', softClap: true, tambourine: true, swing: 0.06, reverb: 0.35,
  },
};

function impulse(ctx, seconds = 2.4, decay = 2.6) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

function noiseBuffer(ctx) {
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

/**
 * @param {'couples'|'besties'|'squad'|'family'} styleId
 * @param {{ record?: boolean, volume?: number }} opts  record: send to a MediaStream (opts.stream) instead of the speakers
 */
export function createMusic(styleId, { record = false, volume = 0.55 } = {}) {
  const S = STYLES[styleId] ?? STYLES.couples;
  let ctx = null, out = null, master = null, bus = null, revSend = null, delaySend = null, noise = null;
  let timer = null, step = 0, nextTime = 0, muted = false, running = false;
  let streamDest = null;
  const stepDur = 60 / S.bpm / 4;

  function init(given) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = given ?? new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.ratio.value = 3;
    master.connect(comp);
    if (given) {
      comp.connect(ctx.destination);
    } else if (record) {
      streamDest = ctx.createMediaStreamDestination();
      comp.connect(streamDest);
    } else {
      comp.connect(ctx.destination);
    }
    bus = ctx.createGain();
    bus.connect(master);
    const rev = ctx.createConvolver();
    rev.buffer = impulse(ctx, styleId === 'couples' ? 3.2 : 2.4);
    revSend = ctx.createGain(); revSend.gain.value = S.reverb ?? 0.32;
    revSend.connect(rev); rev.connect(master);
    const delay = ctx.createDelay(1);
    delay.delayTime.value = stepDur * 3;
    const fb = ctx.createGain(); fb.gain.value = 0.32;
    const dl = ctx.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2400;
    delaySend = ctx.createGain(); delaySend.gain.value = 0.35;
    delaySend.connect(delay); delay.connect(dl); dl.connect(fb); fb.connect(delay); dl.connect(master);
    noise = noiseBuffer(ctx);
    out = bus;
  }

  const env = (g, t, peak, a, d, s = 0.0001, hold = 0) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    if (hold) g.gain.setValueAtTime(peak, t + a + hold);
    g.gain.exponentialRampToValueAtTime(Math.max(s, 0.0001), t + a + hold + d);
  };

  const voice = (type, freq, t, end, dest, detune = 0) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; o.detune.value = detune;
    o.connect(dest); o.start(t); o.stop(end);
    return o;
  };

  function pad(notes, t, dur) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = S.padCutoff; f.Q.value = 0.5;
    const g = ctx.createGain();
    f.connect(g); g.connect(out); g.connect(revSend);
    const slow = S.pad === 'strings';
    env(g, t, S.padLevel, slow ? 1.2 : 0.5, slow ? 1.4 : 0.9, 0.0001, Math.max(0, dur - (slow ? 1.8 : 1.2)));
    for (const n of notes) {
      if (S.pad === 'organ') {
        voice('sine', midi(n), t, t + dur + 0.3, f);
        voice('sine', midi(n + 12), t, t + dur + 0.3, f);
        voice('triangle', midi(n), t, t + dur + 0.3, f, 4);
      } else if (slow) {
        // soft string ensemble: detuned triangles + saw, with gentle vibrato
        const lfo = ctx.createOscillator(); lfo.frequency.value = 5; const lg = ctx.createGain(); lg.gain.value = 6; lfo.connect(lg);
        for (const det of [-9, 0, 9]) { const o = voice(det ? 'triangle' : 'sawtooth', midi(n), t, t + dur + 0.4, f, det); lg.connect(o.detune); }
        lfo.start(t); lfo.stop(t + dur + 0.4);
      } else {
        for (const det of [-7, 7]) voice('sawtooth', midi(n), t, t + dur + 0.2, f, det);
      }
    }
  }

  function bass(n, t, dur) {
    const g = ctx.createGain(); g.connect(out);
    if (S.bassType === 'log') {
      // Afrobeats log drum: a sine that drops into the note, short and woody
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(midi(n + 5), t); o.frequency.exponentialRampToValueAtTime(midi(n), t + 0.06);
      const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = midi(n + 12);
      const g2 = ctx.createGain(); g2.gain.value = 0.25; o2.connect(g2); g2.connect(g);
      o.connect(g); env(g, t, 0.3, 0.004, 0.32);
      o.start(t); o2.start(t); o.stop(t + 0.4); o2.stop(t + 0.4);
      return;
    }
    const o = ctx.createOscillator(); o.type = S.bassType === 'pop' ? 'square' : 'triangle'; o.frequency.value = midi(n);
    const s2 = ctx.createOscillator(); s2.type = 'sine'; s2.frequency.value = midi(n);
    if (S.bassType === 'pop') { const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600; o.connect(lp); lp.connect(g); } else o.connect(g);
    s2.connect(g);
    env(g, t, S.bassType === 'pop' ? 0.12 : 0.16, 0.02, dur * 0.9);
    o.start(t); s2.start(t); o.stop(t + dur); s2.stop(t + dur);
  }

  // Electric piano (couples): sine body + a quick bell partial + tremolo.
  function rhodes(notes, t) {
    for (const n of notes) {
      const g = ctx.createGain(); g.connect(out); g.connect(revSend);
      env(g, t, 0.035, 0.008, 1.6);
      voice('sine', midi(n + 12), t, t + 1.8, g);
      const bell = ctx.createGain(); bell.connect(g); env(bell, t, 0.5, 0.003, 0.25);
      voice('sine', midi(n + 12) * 4, t, t + 0.4, bell);
    }
  }

  // Marimba (squad): short sine with a hollow 4th partial.
  function marimba(n, t) {
    const g = ctx.createGain(); g.connect(out); g.connect(delaySend);
    env(g, t, 0.09, 0.002, 0.22);
    voice('sine', midi(n + 12), t, t + 0.3, g);
    const h = ctx.createGain(); h.gain.value = 0.18; h.connect(g);
    voice('sine', midi(n + 12) * 4, t, t + 0.1, h);
  }

  function pluck(n, t) {
    const g = ctx.createGain();
    g.connect(out); g.connect(delaySend); g.connect(revSend);
    if (S.arpType === 'guitar') {
      // palm-wine guitar: bright triangle through a closing filter
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(3500, t); f.frequency.exponentialRampToValueAtTime(700, t + 0.25);
      f.connect(g); env(g, t, 0.07, 0.003, 0.3);
      voice('sawtooth', midi(n), t, t + 0.4, f);
      return;
    }
    env(g, t, S.arpType === 'bright' ? 0.05 : 0.06, 0.005, 0.3);
    voice(S.arpType === 'bright' ? 'square' : 'triangle', midi(n), t, t + 0.4, g);
  }

  // Lead melody voices.
  function lead(n, t, len) {
    const g = ctx.createGain(); g.connect(out); g.connect(revSend); g.connect(delaySend);
    const dur = len * stepDur;
    if (S.leadType === 'bell') {
      env(g, t, 0.045, 0.004, 1.2);
      voice('sine', midi(n), t, t + 1.3, g);
      const p = ctx.createGain(); p.gain.value = 0.3; p.connect(g); voice('sine', midi(n) * 3, t, t + 0.5, p);
      return;
    }
    // breath (couples) / whistle (besties): sine with delayed vibrato and a soft attack
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = midi(n);
    const lfo = ctx.createOscillator(); lfo.frequency.value = S.leadType === 'whistle' ? 6 : 4.5;
    const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(S.leadType === 'whistle' ? 12 : 18, t + 0.35);
    lfo.connect(lg); lg.connect(o.detune);
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = S.leadType === 'whistle' ? 4000 : 2200;
    o.connect(f); f.connect(g);
    if (S.leadType === 'breath') { const tri = ctx.createOscillator(); tri.type = 'triangle'; tri.frequency.value = midi(n); const tg = ctx.createGain(); tg.gain.value = 0.35; tri.connect(tg); tg.connect(f); tri.start(t); tri.stop(t + dur + 0.6); }
    env(g, t, S.leadType === 'whistle' ? 0.05 : 0.06, S.leadType === 'whistle' ? 0.03 : 0.12, 0.45, 0.0001, Math.max(0, dur - 0.2));
    o.start(t); lfo.start(t); o.stop(t + dur + 0.6); lfo.stop(t + dur + 0.6);
  }

  function kick(t) {
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    const g = ctx.createGain(); o.connect(g); g.connect(out);
    env(g, t, 0.55, 0.003, 0.3);
    o.start(t); o.stop(t + 0.35);
  }

  function hiss(t, { type = 'highpass', freq = 7000, peak = 0.04, decay = 0.05, rev = 0 } = {}) {
    const src = ctx.createBufferSource(); src.buffer = noise;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
    const g = ctx.createGain();
    src.connect(f); f.connect(g); g.connect(out);
    if (rev) { const r = ctx.createGain(); r.gain.value = rev; g.connect(r); r.connect(revSend); }
    env(g, t, peak, 0.002, decay);
    src.start(t, Math.random() * 0.5); src.stop(t + decay + 0.05);
  }

  function playStep(i, t) {
    const s = i % 16;
    const barN = Math.floor(i / 16);
    const bar = barN % S.chords.length;
    const chord = S.chords[bar];
    const barDur = stepDur * 16;
    if (s === 0) pad(chord, t, barDur);
    if (S.bassSteps[s] === 'x') bass(S.bass[bar] + (S.bassType === 'log' && s >= 8 ? 7 : 0), t, stepDur * 4);
    if (S.keys === 'rhodes' && S.keysSteps[s] === 'x') rhodes(chord, t);
    if (S.keys === 'marimba' && S.keysSteps[s] === 'x') marimba(chord[(s >> 1) % chord.length], t);
    if (S.arp && s % S.arpEvery === 0) {
      const k = S.arp[(s / S.arpEvery) % S.arp.length] % chord.length;
      pluck(chord[k] + 12, t);
    }
    // The melody comes in after the first loop, so the intro breathes.
    if (S.lead && barN >= S.chords.length) {
      const row = S.lead[bar]; const n = row[s];
      if (n) { let len = 1; while (s + len < 16 && !row[s + len]) len++; lead(n, t, Math.min(len, 8)); }
    }
    if (S.kick[s] === 'x') kick(t);
    if (S.clap[s] === 'x') hiss(t, S.softClap ? { type: 'bandpass', freq: 2200, peak: 0.06, decay: 0.05, rev: 0.3 } : { type: 'bandpass', freq: 1500, peak: 0.14, decay: 0.14, rev: 0.4 });
    if (S.snap[s] === 'x') hiss(t, { type: 'bandpass', freq: 2600, peak: 0.09, decay: 0.03, rev: 1.2 });
    if (S.hat[s] === 'x') hiss(t, { peak: 0.035, decay: 0.04 });
    if (S.rim[s] === 'x') hiss(t, { type: 'bandpass', freq: 3200, peak: 0.08, decay: 0.025 });
    if (S.shaker[s] === 'x') hiss(t, S.tambourine ? { freq: 8000, peak: 0.03, decay: 0.12 } : { freq: 5500, peak: s % 4 === 2 ? 0.035 : 0.016, decay: 0.05 });
  }

  function schedule() {
    while (nextTime < ctx.currentTime + 0.15) {
      const swing = step % 2 === 1 ? S.swing * stepDur : 0;
      playStep(step, nextTime + swing);
      nextTime += stepDur;
      step++;
    }
  }

  const target = () => (muted ? 0.0001 : volume);

  return {
    /** Start (or resume). Must first be called from a tap. */
    start() {
      if (!ctx) init();
      if (ctx.state === 'suspended') ctx.resume();
      if (running) return;
      running = true;
      step = 0;
      nextTime = ctx.currentTime + 0.06;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(target(), ctx.currentTime + 1.2);
      schedule();
      timer = setInterval(schedule, 25);
    },
    /** Fade out and stop. */
    stop(fade = 0.8) {
      if (!ctx || !running) return;
      running = false;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
      master.gain.exponentialRampToValueAtTime(0.0001, now + fade);
      setTimeout(() => { if (!running) { clearInterval(timer); timer = null; } }, fade * 1000 + 50);
    },
    pause() { if (ctx && ctx.state === 'running') ctx.suspend(); },
    resume() { if (ctx && running && ctx.state === 'suspended') ctx.resume(); },
    setMuted(m) {
      muted = m;
      if (!ctx || !running) return;
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), now);
      master.gain.exponentialRampToValueAtTime(target(), now + 0.3);
    },
    get muted() { return muted; },
    get running() { return running; },
    /** For recording: the audio as a MediaStream (only when created with record: true). */
    get stream() { if (!ctx) init(); return streamDest?.stream ?? null; },
    close() { clearInterval(timer); running = false; if (ctx && ctx.close) ctx.close().catch(() => {}); ctx = null; },
    /** Render `seconds` of music without playing it (for the video). Resolves to an AudioBuffer. */
    async renderOffline(seconds, sampleRate = 44100) {
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      const off = new OAC(2, Math.ceil(seconds * sampleRate), sampleRate);
      init(off);
      master.gain.setValueAtTime(0.0001, 0);
      master.gain.exponentialRampToValueAtTime(volume, 0.8);
      master.gain.setValueAtTime(volume, Math.max(0.9, seconds - 1.2));
      master.gain.exponentialRampToValueAtTime(0.0001, seconds);
      step = 0; nextTime = 0.02;
      while (nextTime < seconds) {
        const swing = step % 2 === 1 ? S.swing * stepDur : 0;
        playStep(step, nextTime + swing);
        nextTime += stepDur; step++;
      }
      const buf = await off.startRendering();
      ctx = null;
      return buf;
    },
  };
}
