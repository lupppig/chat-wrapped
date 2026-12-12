'use client';
// Home-page stage: demo story slides playing like a real Status story.
// With no `mode` it cycles through all four modes; with one, it loops that mode's slides.
// Drawn with the same slide renderer as the real story, from a made-up chat.
import { useEffect, useRef, useState } from 'react';
import { MODES } from '@/lib/themes';
import { demoStats } from '@/lib/demo';
import { buildBeats } from './beats';
import { drawSlide } from '@/lib/share/slides';
import { W, H, fontsFor } from '@/lib/share/card';

const PER_SLIDE = 2600;
const PICK = { duo: ['intro', 'total', 'balance', 'vibe', 'reply', 'archetype'], group: ['intro', 'leaderboard', 'vibe', 'archetype'] };
const ORDER = ['couples', 'squad', 'besties', 'family'];

export default function IntroPreview({ mode, onShow, onOpen }) {
  const wrap = useRef(null);
  const canvas = useRef(null);
  const bars = useRef(null);
  const modeRef = useRef(mode);
  const showRef = useRef(onShow);
  const [count, setCount] = useState(PICK.duo.length);
  const [shownId, setShownId] = useState('couples');
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { showRef.current = onShow; }, [onShow]);

  // Keep the canvas at 9:16, as big as its box allows.
  useEffect(() => {
    const box = wrap.current, el = canvas.current;
    const fit = () => {
      const cw = box.clientWidth, ch = box.clientHeight;
      const w = Math.max(160, Math.floor(ch ? Math.min(cw, (ch * W) / H) : cw));
      const h = Math.round((w * H) / W);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      el.style.width = `${w}px`; el.style.height = `${h}px`;
      el.width = Math.round(w * dpr); el.height = Math.round(h * dpr);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let raf, alive = true, visible = true;
    const el = canvas.current;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(el);

    const timer = setTimeout(async () => {
      const fonts = await fontsFor();
      const duo = demoStats(false);
      const group = demoStats(true);
      const reels = {};
      for (const id of ORDER) {
        const theme = MODES[id];
        const d = id === 'couples' || id === 'besties' ? duo : group;
        const want = d.stats.isGroup ? PICK.group : PICK.duo;
        const beats = buildBeats({ stats: d.stats, me: d.me, theme, chatName: d.chatName });
        reels[id] = beats.filter((b) => b.slide && want.includes(b.id)).map((b) => ({ slide: b.slide, theme, bg: b.bg }));
      }
      if (!alive) return;

      let seg = modeRef.current ?? ORDER[0], k = 0, start = performance.now(), hiddenAt = 0;
      const enter = (id) => {
        seg = id; k = 0;
        setCount(reels[id].length); setShownId(id);
        showRef.current?.(id);
      };
      enter(seg);

      const frame = (now) => {
        if (!alive) return;
        if (!visible || document.hidden) { if (!hiddenAt) hiddenAt = now; raf = requestAnimationFrame(frame); return; }
        if (hiddenAt) { start += now - hiddenAt; hiddenAt = 0; }

        const want = modeRef.current;
        if (want && want !== seg) { enter(want); start = now; }
        if (now - start > PER_SLIDE) {
          start = now; k += 1;
          if (k >= reels[seg].length) {
            if (want) k = 0;
            else enter(ORDER[(ORDER.indexOf(seg) + 1) % ORDER.length]);
          }
        }
        const local = (now - start) / PER_SLIDE;
        const r = reels[seg][k];
        const ctx = el.getContext('2d');
        ctx.setTransform(el.width / W, 0, 0, el.height / H, 0, 0);
        drawSlide(ctx, r.slide, { theme: r.theme, fonts, t: Math.min(1, local * 1.8), host: '', bgIndex: r.bg ?? k });

        const fills = bars.current?.children;
        if (fills) for (let i = 0; i < fills.length; i++) {
          fills[i].firstChild.style.width = i < k ? '100%' : i === k ? `${Math.min(100, local * 100)}%` : '0%';
        }
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }, 60);

    return () => { alive = false; clearTimeout(timer); cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  const theme = MODES[shownId];
  return (
    <div className="stage-screen" ref={wrap} style={{ '--glow': theme.glow[0] }}>
      <button className="stage-story" onClick={() => onOpen?.(shownId)} aria-label={`Watch the full ${theme.label} demo story, with sound`}>
        <canvas ref={canvas} aria-hidden="true" />
        <span className="stage-bars" ref={bars} aria-hidden="true">
          {Array.from({ length: count }, (_, i) => <i key={i}><b /></i>)}
        </span>
        <span className="stage-tap" aria-hidden="true">▶ Tap to watch</span>
      </button>
    </div>
  );
}
