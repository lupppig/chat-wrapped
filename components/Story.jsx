'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { themeBg } from '@/lib/themes';
import { slideToFile } from '@/lib/share/slides';
import { shareFiles } from '@/lib/share/share';

const DEFAULT_MS = 6500;
const HOLD_MS = 220;

// Full-screen story. Tap right = next, tap left = back, hold = pause, swipe left/right, arrow keys.
// beats: [{ id, render: () => JSX, ms?, interactive? }]. Interactive beats wait for a tap on "Next".
export default function Story({ beats, theme, muted, onToggleMute, onDone, onClose }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const press = useRef(null);
  const [slideFile, setSlideFile] = useState(null); // { id, file } for the current beat
  const [toast, setToast] = useState('');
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

  // Draw the current slide as an image in the background, so Share works instantly
  // (iOS only allows the share sheet straight from a tap, not after waiting on a render).
  useEffect(() => {
    const b = beats[i];
    if (!b?.slide) return undefined;
    let alive = true;
    setSlideFile(null);
    const t = setTimeout(async () => {
      const file = await slideToFile(b.slide, { theme, host: window.location.host, bgIndex: b.bg ?? i, name: `chat-wrapped-${b.id}.png` });
      if (alive && file) setSlideFile({ id: b.id, file });
    }, 150);
    return () => { alive = false; clearTimeout(t); };
  }, [i, beats, theme]);

  const shareSlide = async () => {
    if (!slideFile || slideFile.id !== beat.id) return;
    setPaused(true);
    const how = await shareFiles([slideFile.file]);
    if (how === 'downloaded') { setToast('Saved to your phone 📥'); setTimeout(() => setToast(''), 2200); }
    setPaused(false);
  };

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
          <span className="story-actions">
            {beat.slide && (
              <button aria-label="Share this slide" onClick={shareSlide} disabled={!slideFile || slideFile.id !== beat.id}>
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v13M7 8l5-5 5 5M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" /></svg>
              </button>
            )}
            <button aria-label={muted ? 'Turn sound on' : 'Mute'} onClick={onToggleMute}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                {muted ? <path d="m16 9 5 6M21 9l-5 6" /> : <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />}
              </svg>
            </button>
            <button aria-label={paused ? 'Play' : 'Pause'} onClick={() => setPaused((p) => !p)}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                {paused ? <path d="M7 4.5v15L19 12 7 4.5Z" /> : <path d="M8 5v14M16 5v14" />}
              </svg>
            </button>
            <button aria-label="Skip to sharing" onClick={onClose}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </button>
          </span>
        </div>
        <div key={beat.id} className="beat" aria-live="polite">
          {beat.render({ next })}
        </div>
        {toast ? <div className="paused-hint" role="status">{toast}</div> : paused && <div className="paused-hint">Paused</div>}
      </div>
    </div>
  );
}
