'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { themeBg } from '@/lib/themes';

const DEFAULT_MS = 6500;
const HOLD_MS = 220;

// Full-screen story. Tap right = next, tap left = back, hold = pause, swipe left/right, arrow keys.
// beats: [{ id, render: () => JSX, ms?, interactive? }]. Interactive beats wait for a tap on "Next".
export default function Story({ beats, theme, onDone, onClose }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const press = useRef(null);
  const last = beats.length - 1;
  const beat = beats[i];
  const ms = beat?.ms ?? DEFAULT_MS;
  const auto = !beat?.interactive;

  const next = useCallback(() => { if (i < last) { setI(i + 1); setElapsed(0); } else onDone(); }, [i, last, onDone]);
  const prev = useCallback(() => { if (i > 0) { setI(i - 1); setElapsed(0); } else setElapsed(0); }, [i]);

  // Timer
  useEffect(() => {
    if (!auto || paused) return undefined;
    let raf;
    let start = performance.now() - elapsed;
    const tick = (now) => {
      const e = now - start;
      if (e >= ms) { next(); return; }
      setElapsed(e);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [i, paused, auto, ms, next]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pause when the tab is hidden
  useEffect(() => {
    const vis = () => setPaused(document.hidden);
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, []);

  useEffect(() => {
    const key = (e) => {
      if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.key === ' ') { e.preventDefault(); setPaused((p) => !p); }
      else if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [next, prev, onClose]);

  const isControl = (t) => t.closest?.('button, a, input, [data-control]');

  const onPointerDown = (e) => {
    if (isControl(e.target)) return;
    press.current = { x: e.clientX, y: e.clientY, t: performance.now(), held: false };
    press.current.timer = setTimeout(() => { if (press.current) { press.current.held = true; setPaused(true); } }, HOLD_MS);
  };
  const onPointerUp = (e) => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    clearTimeout(p.timer);
    if (p.held) { setPaused(false); return; }
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { if (dx < 0) next(); else prev(); return; }
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.clientX - rect.left < rect.width * 0.3) prev(); else next();
  };
  const onPointerCancel = () => { if (press.current) clearTimeout(press.current.timer); press.current = null; setPaused(false); };

  if (!beat) return null;
  const progress = auto ? Math.min(1, elapsed / ms) : 0;

  return (
    <div className="story" style={{ background: themeBg(theme, beat.bg ?? i) }}
      onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel}
      onContextMenu={(e) => e.preventDefault()}
      role="region" aria-roledescription="story" aria-label={`Part ${i + 1} of ${beats.length}`}>
      <div className="grain" />
      <div className="story-inner">
        <div className="bars" aria-hidden="true">
          {beats.map((b, k) => (
            <div key={b.id}><i style={{ width: k < i ? '100%' : k === i ? `${progress * 100}%` : '0%' }} /></div>
          ))}
        </div>
        <div className="story-top">
          <span className="muted">{theme.emoji} {theme.label}</span>
          <span>
            <button aria-label={paused ? 'Play' : 'Pause'} onClick={() => setPaused((p) => !p)}>{paused ? '▶' : '❚❚'}</button>
            <button aria-label="Skip to your card" onClick={onClose}>✕</button>
          </span>
        </div>
        <div key={beat.id} className="beat" aria-live="polite">
          {beat.render({ next })}
        </div>
        {paused && <div className="paused-hint">Paused</div>}
      </div>
    </div>
  );
}
