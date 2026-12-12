'use client';
// A row of small demo slides, drawn only once the row scrolls into view.
import { useEffect, useRef } from 'react';
import { MODES } from '@/lib/themes';
import { demoStats } from '@/lib/demo';
import { buildBeats } from './beats';
import { drawSlide } from '@/lib/share/slides';
import { W, H, fontsFor } from '@/lib/share/card';

const IDS = ['total', 'balance', 'clock', 'vibe', 'reply', 'archetype'];
const TW = 108;

export default function SlideShelf() {
  const row = useRef(null);
  useEffect(() => {
    const el = row.current;
    let done = false;
    const io = new IntersectionObserver(async ([e]) => {
      if (!e.isIntersecting || done) return;
      done = true; io.disconnect();
      const fonts = await fontsFor();
      const d = demoStats(false);
      const beats = buildBeats({ stats: d.stats, me: d.me, theme: MODES.couples, chatName: d.chatName });
      const slides = IDS.map((id) => beats.find((b) => b.id === id && b.slide)).filter(Boolean);
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      [...el.querySelectorAll('canvas')].forEach((c, i) => {
        const b = slides[i];
        if (!b) { c.parentElement.hidden = true; return; }
        c.width = Math.round(TW * dpr); c.height = Math.round(((TW * H) / W) * dpr);
        const ctx = c.getContext('2d');
        ctx.setTransform(c.width / W, 0, 0, c.height / H, 0, 0);
        drawSlide(ctx, b.slide, { theme: MODES.couples, fonts, t: 1, host: '', bgIndex: b.bg ?? i });
      });
    }, { rootMargin: '200px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div className="shelf" ref={row} aria-hidden="true">
      {IDS.map((id) => <span key={id}><canvas /></span>)}
    </div>
  );
}
