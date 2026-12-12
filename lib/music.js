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

const STYLES = {
  // Warm, slow, dreamy: maj7 chords, soft kick, no snare.
  couples: {
    bpm: 80,
    chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]],
    bass: [41, 40, 38, 36],
    kick: 'x.......x.......', clap: '................', hat: '....x.......x...', shaker: '................',
    arp: [0, 2, 1, 3, 2, 1, 3, 2], arpEvery: 2, padCutoff: 1100, swing: 0.08,
  },
  // Bright pop: I–V–vi–IV, claps on 2 and 4.
  besties: {
    bpm: 100,
    chords: [[48, 52, 55, 60], [47, 50, 55, 59], [45, 48, 52, 57], [45, 48, 53, 57]],
    bass: [36, 43, 45, 41],
    kick: 'x.....x.x.......', clap: '....x.......x...', hat: '..x...x...x...x.', shaker: '................',
    arp: [0, 1, 2, 3, 2, 1, 2, 3], arpEvery: 2, padCutoff: 1600, swing: 0.04,
  },
  // Afro-pop groove: minor loop, off-beat kick, busy shaker.
  squad: {
    bpm: 108,
    chords: [[57, 60, 64], [53, 57, 60], [55, 60, 64], [55, 59, 62]],
    bass: [33, 29, 36, 31],
    kick: 'x..x..x...x..x..', clap: '....x.......x...', hat: '................', shaker: 'xxxxxxxxxxxxxxxx',
    arp: [0, 2, 1, 2, 0, 2, 1, 2], arpEvery: 2, padCutoff: 1400, swing: 0.1,
  },
  // Gentle and hopeful: I–V–vi–IV in D, soft rim on 2 and 4.
  family: {
    bpm: 88,
    chords: [[50, 54, 57, 62], [49, 52, 57, 61], [50, 54, 59, 62], [50, 55, 59, 62]],
    bass: [38, 33, 35, 31],
    kick: 'x.......x.......', clap: '....x.......x...', hat: '..x...x...x...x.', shaker: '................',
    arp: [0, 1, 2, 3, 2, 1, 0, 1], arpEvery: 2, padCutoff: 1200, swing: 0.05, softClap: true,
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
    rev.buffer = impulse(ctx);
    revSend = ctx.createGain(); revSend.gain.value = 0.32;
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

  function pad(notes, t, dur) {
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = S.padCutoff; f.Q.value = 0.5;
    const g = ctx.createGain();
    f.connect(g); g.connect(out); g.connect(revSend);
    env(g, t, 0.05, 0.5, 0.9, 0.0001, Math.max(0, dur - 1.2));
    for (const n of notes) {
      for (const det of [-7, 7]) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth'; o.frequency.value = midi(n); o.detune.value = det;
        o.connect(f); o.start(t); o.stop(t + dur + 0.2);
      }
    }
  }

  function bass(n, t, dur) {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = midi(n);
    const s = ctx.createOscillator(); s.type = 'sine'; s.frequency.value = midi(n);
    const g = ctx.createGain();
    o.connect(g); s.connect(g); g.connect(out);
    env(g, t, 0.16, 0.02, dur * 0.9);
    o.start(t); s.start(t); o.stop(t + dur); s.stop(t + dur);
  }

  function pluck(n, t) {
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = midi(n);
    const g = ctx.createGain();
    o.connect(g); g.connect(out); g.connect(delaySend); g.connect(revSend);
    env(g, t, 0.06, 0.005, 0.35);
    o.start(t); o.stop(t + 0.45);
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
    const bar = Math.floor(i / 16) % S.chords.length;
    const chord = S.chords[bar];
    const barDur = stepDur * 16;
    if (s === 0) { pad(chord, t, barDur); bass(S.bass[bar], t, stepDur * 6); }
    if (s === 8) bass(S.bass[bar] + (styleId === 'squad' ? 7 : 0), t, stepDur * 6);
    if (s % S.arpEvery === 0) {
      const k = S.arp[(s / S.arpEvery) % S.arp.length] % chord.length;
      pluck(chord[k] + 12, t);
    }
    if (S.kick[s] === 'x') kick(t);
    if (S.clap[s] === 'x') hiss(t, S.softClap ? { type: 'bandpass', freq: 2200, peak: 0.06, decay: 0.05 } : { type: 'bandpass', freq: 1500, peak: 0.14, decay: 0.14, rev: 0.4 });
    if (S.hat[s] === 'x') hiss(t, { peak: 0.035, decay: 0.04 });
    if (S.shaker[s] === 'x') hiss(t, { freq: 5500, peak: s % 4 === 2 ? 0.035 : 0.016, decay: 0.05 });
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
