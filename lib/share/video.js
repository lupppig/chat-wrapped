// lib/share/video.js
// Makes the story video: a standard MP4 (H.264 video + AAC audio) that WhatsApp Status accepts.
//
// Best path (Chrome/Android, Safari 26+): WebCodecs. Every frame is drawn and encoded as fast as
// the phone can go, the music is rendered offline, and mp4-muxer writes a normal (not fragmented)
// MP4 with its duration up front.
// Fallback (older iOS Safari): play the slides in real time and record with MediaRecorder.

import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { drawSlide } from './slides.js';
import { W, H, fontsFor } from './card.js';
import { createMusic } from '../music.js';

const VW = 720, VH = 1280;
const FPS = 30;
export const SECONDS_PER_SLIDE = 2.4;
const OUTRO_SECONDS = 2.6;
export const MAX_SLIDES = 11;       // 11 x 2.4s + outro ≈ 29s: fits a single Status

const MP4_TYPES = [
  'video/mp4;codecs="avc1.42E01E,mp4a.40.2"',
  'video/mp4;codecs="avc1.640028,mp4a.40.2"',
  'video/mp4;codecs=avc1,mp4a',
  'video/mp4',
];
const VIDEO_CODECS = ['avc1.640028', 'avc1.4d0028', 'avc1.42002a'];

function recorderType() {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) return null;
  return MP4_TYPES.find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch { return false; } }) ?? null;
}

/** True when this browser can make the MP4 one way or the other. */
export function videoSupport() {
  if (typeof window === 'undefined') return false;
  return 'VideoEncoder' in window || !!recorderType();
}

async function webCodecsConfig() {
  if (!('VideoEncoder' in window) || !('AudioEncoder' in window) || !('AudioData' in window)) return null;
  let video = null;
  for (const codec of VIDEO_CODECS) {
    const cfg = { codec, width: VW, height: VH, bitrate: 3_000_000, framerate: FPS, avc: { format: 'avc' } };
    try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) { video = cfg; break; } } catch { /* try next */ }
  }
  if (!video) return null;
  // AAC is what phones expect. Opus (inside MP4) is the backup so the video still has sound.
  let audio = null;
  for (const a of [{ codec: 'mp4a.40.2', muxer: 'aac', sampleRate: 44100 }, { codec: 'opus', muxer: 'opus', sampleRate: 48000 }]) {
    const c = { codec: a.codec, sampleRate: a.sampleRate, numberOfChannels: 2, bitrate: 128_000 };
    try { if ((await AudioEncoder.isConfigSupported(c)).supported) { audio = { ...c, muxer: a.muxer }; break; } } catch { /* next */ }
  }
  return { video, audio };
}

/**
 * Pick the slides for the video, in story order.
 * full: every slide (the whole story). Otherwise a Status cut of at most MAX_SLIDES.
 * spicy: include the private slides (most used words, after dark).
 */
export function videoSlides(beats, { full = false, spicy = false } = {}) {
  const withSlides = beats.filter((b) => b.slide && (spicy || !b.slide.private));
  if (full || withSlides.length <= MAX_SLIDES) return withSlides;
  const keep = new Set(['intro', 'total', 'balance', 'starter', 'reply', 'vibe', 'clock', 'busiest', 'calendar', 'laugh', 'leaderboard', 'awards-0', 'archetype', 'finale']);
  const first = withSlides.filter((b) => keep.has(b.id));
  const rest = withSlides.filter((b) => !keep.has(b.id));
  const chosen = new Set([...first, ...rest].slice(0, MAX_SLIDES));
  return withSlides.filter((b) => chosen.has(b));
}

function makeTimeline(beats, theme, host, fonts, ctx, opts) {
  const list = videoSlides(beats, opts);
  const outro = { center: true, blocks: [
    { type: 'emoji', text: theme.emoji, size: 170 },
    { type: 'title', text: 'Chat Wrapped', size: 120 },
    { type: 'text', text: 'Your WhatsApp chat, wrapped.', size: 50 },
    { type: 'text', text: host ? `Make yours at ${host}` : 'Make yours', size: 56, bold: true, color: theme.accent },
  ] };
  const total = list.length * SECONDS_PER_SLIDE + OUTRO_SECONDS;
  const draw = (elapsed) => {
    const k = Math.floor(elapsed / SECONDS_PER_SLIDE);
    if (k < list.length) {
      const local = (elapsed - k * SECONDS_PER_SLIDE) / SECONDS_PER_SLIDE;
      drawSlide(ctx, list[k].slide, { theme, fonts, t: Math.min(1, local * 1.7), host, bgIndex: list[k].bg ?? k });
    } else {
      const local = (elapsed - list.length * SECONDS_PER_SLIDE) / OUTRO_SECONDS;
      drawSlide(ctx, outro, { theme, fonts, t: Math.min(1, local * 1.8), host: '', bgIndex: 0 });
    }
  };
  return { total, draw };
}

function makeCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = VW; canvas.height = VH;
  const ctx = canvas.getContext('2d');
  ctx.scale(VW / W, VH / H);
  return { canvas, ctx };
}

const yieldToBrowser = () => new Promise((r) => setTimeout(r, 0));

async function encodeWithWebCodecs({ beats, theme, host, onProgress, cfg, opts }) {
  const fonts = await fontsFor();
  const { canvas, ctx } = makeCanvas();
  const { total, draw } = makeTimeline(beats, theme, host, fonts, ctx, opts);

  const muxer = new Muxer({
    target: new ArrayBufferTarget(),
    video: { codec: 'avc', width: VW, height: VH, frameRate: FPS },
    ...(cfg.audio ? { audio: { codec: cfg.audio.muxer, numberOfChannels: 2, sampleRate: cfg.audio.sampleRate } } : {}),
    fastStart: 'in-memory',
    firstTimestampBehavior: 'offset',
  });

  let failure = null;
  const venc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { failure = e; } });
  venc.configure(cfg.video);

  // Audio first (fast): render the soundtrack offline and encode it.
  if (cfg.audio) {
    const rate = cfg.audio.sampleRate;
    const buffer = await createMusic(theme.id, { volume: 0.6 }).renderOffline(total, rate);
    const aenc = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: (e) => { failure = e; } });
    const { muxer: _m, ...audioCfg } = cfg.audio;
    aenc.configure(audioCfg);
    const L = buffer.getChannelData(0), R = buffer.getChannelData(1);
    const CH = 1024;
    for (let i = 0; i < buffer.length; i += CH) {
      const n = Math.min(CH, buffer.length - i);
      const data = new Float32Array(n * 2);
      data.set(L.subarray(i, i + n), 0);
      data.set(R.subarray(i, i + n), n);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: rate, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((i / rate) * 1e6), data });
      aenc.encode(ad);
      ad.close();
    }
    await aenc.flush();
    aenc.close();
  }
  onProgress(0.1);

  const frames = Math.round(total * FPS);
  for (let f = 0; f < frames; f++) {
    if (failure) throw failure;
    draw(f / FPS);
    const frame = new VideoFrame(canvas, { timestamp: Math.round((f * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
    venc.encode(frame, { keyFrame: f % (FPS * 2) === 0 });
    frame.close();
    if (venc.encodeQueueSize > 8 || f % 15 === 0) {
      onProgress(0.1 + 0.88 * (f / frames));
      while (venc.encodeQueueSize > 8) await yieldToBrowser();
      await yieldToBrowser();
    }
  }
  await venc.flush();
  venc.close();
  if (failure) throw failure;
  muxer.finalize();
  onProgress(1);
  return new File([muxer.target.buffer], `chat-wrapped-${theme.id}${opts?.full ? "-full-story" : ""}.mp4`, { type: 'video/mp4' });
}

function recordRealtime({ beats, theme, host, onProgress, music, opts }) {
  const mimeType = recorderType();
  return (async () => {
    const fonts = await fontsFor();
    const { canvas, ctx } = makeCanvas();
    const { total, draw } = makeTimeline(beats, theme, host, fonts, ctx, opts);
    draw(0);
    const stream = canvas.captureStream(FPS);
    music.stream?.getAudioTracks().forEach((tr) => stream.addTrack(tr));
    const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 3_500_000, audioBitsPerSecond: 128_000 });
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
    const stopped = new Promise((resolve) => { rec.onstop = resolve; });
    rec.start(500);
    await new Promise((resolve) => {
      const t0 = performance.now();
      const frame = () => {
        const elapsed = (performance.now() - t0) / 1000;
        if (elapsed >= total) { resolve(); return; }
        draw(elapsed);
        onProgress(elapsed / total);
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
    music.stop(0.4);
    await new Promise((r) => setTimeout(r, 450));
    rec.stop();
    await stopped;
    stream.getTracks().forEach((tr) => tr.stop());
    onProgress(1);
    return new File(chunks, `chat-wrapped-${theme.id}${opts?.full ? "-full-story" : ""}.mp4`, { type: 'video/mp4' });
  })().finally(() => music.close());
}

/**
 * Make the video. Call it straight from a tap: if we fall back to real-time recording,
 * its sound can only start inside a user gesture.
 * @returns {Promise<File>}
 */
export function recordStory({ beats, theme, host, onProgress = () => {}, full = false, spicy = false }) {
  const opts = { full, spicy };
  // Prepare the real-time fallback's audio synchronously, inside the tap, just in case.
  const fallbackType = recorderType();
  const music = fallbackType ? createMusic(theme.id, { record: true, volume: 0.6 }) : null;
  if (music) music.stream; // creates the AudioContext now, while we still have the tap

  return (async () => {
    const cfg = await webCodecsConfig();
    if (cfg) {
      try {
        const file = await encodeWithWebCodecs({ beats, theme, host, onProgress, cfg, opts });
        music?.close();
        return file;
      } catch (err) {
        console.warn('Fast video encoder failed, recording in real time instead:', err);
        if (!music) throw err;
      }
    }
    if (!music) throw new Error('NO_MP4');
    music.start();
    return recordRealtime({ beats, theme, host, onProgress, music, opts });
  })();
}
