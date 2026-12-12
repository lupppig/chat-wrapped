'use client';
// Home-page intro: a phone that plays demo story slides on loop, cycling through the four modes.
// Drawn with the same slide renderer as the real story, from a made-up chat.
import { useEffect, useRef, useState } from 'react';
import { MODES } from '@/lib/themes';
import { demoStats } from '@/lib/demo';
import { buildBeats } from './beats';
import { drawSlide } from '@/lib/share/slides';
import { W, H, fontsFor } from '@/lib/share/card';

const PER_SLIDE = 2.3;
const PICK = { duo: ['intro', 'total', 'vibe', 'reply', 'archetype'], group: ['intro', 'leaderboard', 'vibe', 'archetype'] };
const ORDER = ['couples', 'squad', 'besties', 'family'];

export default function IntroPreview({ onDemo }) {
  const canvas = useRef(null);
  const [label, setLabel] = useState(MODES.couples);

  useEffect(() => {
    let raf, alive = true, visible = true;
    const el = canvas.current;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(el);

    const timer = setTimeout(async () => {
      const fonts = await fontsFor();
      const duo = demoStats(false);
      const group = demoStats(true);
      // Build the reel: a few slides per mode.
      const reel = [];
      for (const id of ORDER) {
        const theme = MODES[id];
        const d = id === 'couples' || id === 'besties' ? duo : group;
        const beats = buildBeats({ stats: d.stats, me: d.me, theme, chatName: d.chatName });
        const want = d.stats.isGroup ? PICK.group : PICK.duo;
        for (const b of beats) if (b.slide && want.includes(b.id)) reel.push({ slide: b.slide, theme, bg: b.bg });
      }
      if (!alive || !reel.length) return;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const cssW = el.clientWidth || 240;
      el.width = Math.round(cssW * dpr);
      el.height = Math.round(cssW * (H / W) * dpr);
      const ctx = el.getContext('2d');
      ctx.setTransform(el.width / W, 0, 0, el.height / H, 0, 0);

      let t0 = performance.now(), paused = 0, lastTheme = null;
      const frame = (now) => {
        if (!alive) return;
        if (!visible || document.hidden) { paused = now; raf = requestAnimationFrame(frame); return; }
        if (paused) { t0 += now - paused; paused = 0; }
        const elapsed = Math.max(0, (now - t0) / 1000);
        const k = Math.floor(elapsed / PER_SLIDE) % reel.length;
        const local = (elapsed % PER_SLIDE) / PER_SLIDE;
        const r = reel[k];
        drawSlide(ctx, r.slide, { theme: r.theme, fonts, t: Math.min(1, local * 1.8), host: '', bgIndex: r.bg ?? k });
        if (r.theme !== lastTheme) { lastTheme = r.theme; setLabel(r.theme); }
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }, 60);

    return () => { alive = false; clearTimeout(timer); cancelAnimationFrame(raf); io.disconnect(); };
  }, []);

  return (
    <section className="intro r" style={{ '--d': '.12s' }}>
      <div className="phone" style={{ '--glow': label.glow[0] }}>
        <canvas ref={canvas} className="phone-screen" aria-label="A preview of a Chat Wrapped story" role="img" />
        <span className="phone-notch" aria-hidden="true" />
      </div>
      <div className="intro-side">
        <span className="badge">{label.emoji} {label.label} edition</span>
        <p className="lead" style={{ fontSize: 17 }}>Who texts first, who replies fastest, your biggest day, your inside jokes, and the awards nobody asked for.</p>
        <button className="btn" style={{ whiteSpace: 'nowrap', paddingInline: 18, maxWidth: '100%' }} onClick={onDemo}>▶ Watch demo</button>
        <span className="small muted">Uses a made-up chat. With sound 🔊</span>
      </div>
    </section>
  );
}
