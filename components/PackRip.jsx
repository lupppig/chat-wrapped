'use client';
import { useRef, useState } from 'react';
import { who, shortName } from '@/lib/format';

const RIPS = 3;

export function titleFor(stats, me, chatName) {
  if (stats.isGroup) return chatName || 'The Group Chat';
  const [a, b] = stats.people;
  if (!a) return chatName || 'Your chat';
  if (!b) return who(a, me);
  const you = stats.people.find((p) => p.key === me);
  const other = stats.people.find((p) => p.key !== me);
  return you ? `You & ${who(other, me)}` : `${who(a)} & ${who(b)}`;
}

export default function PackRip({ theme, stats, me, chatName, from, onOpen, onFirstTap }) {
  const [rips, setRips] = useState(0);
  const [shake, setShake] = useState(0);
  const [open, setOpen] = useState(false);
  const drag = useRef(null);

  const finish = () => {
    onFirstTap?.();
    setRips(RIPS);
    setOpen(true);
    if (navigator.vibrate) navigator.vibrate([20, 30, 40]);
    setTimeout(onOpen, 650);
  };

  const rip = () => {
    if (open) return;
    const n = rips + 1;
    if (n >= RIPS) { finish(); return; }
    onFirstTap?.(); // sound can only start from a tap, so the first rip starts the music
    setRips(n);
    setShake((k) => k + 1);
    if (navigator.vibrate) navigator.vibrate(15);
  };

  const onDown = (e) => { drag.current = e.clientX; };
  const onUp = (e) => {
    if (drag.current == null) return;
    const dx = Math.abs(e.clientX - drag.current);
    drag.current = null;
    if (open) return;
    if (dx > 80) finish(); else rip();
  };

  const capTurn = Math.min(1, rips / RIPS);
  const year = stats.period.year ?? 'All time';
  const prompt = rips === 0 ? 'Tap 3 times or swipe across to unwrap' : rips === 1 ? 'Keep going, 2 more' : 'One more!';

  return (
    <div className="col" style={{ flex: 1 }}>
      {from && <p className="center lead r" style={{ marginTop: 12 }}><b>{shortName(from)}</b> sent you your story 💌</p>}
      <div className="pack-wrap">
        <div role="button" tabIndex={0} aria-label="Unwrap your story"
          className={`pack${shake ? (shake % 2 ? ' shake' : ' shake2') : ''}${open ? ' open' : ''}`}
          onPointerDown={onDown} onPointerUp={onUp}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); rip(); } }}
          style={{ background: `linear-gradient(160deg, ${theme.glow[0]}, ${theme.glow[1]})`, color: '#111', cursor: 'grab' }}>
          <div className="pack-sheen" />
          <div className="pack-cap" style={{
            background: `linear-gradient(160deg, ${theme.glow[1]}, ${theme.glow[0]})`,
            transform: `rotate(${capTurn * -24}deg) translateY(${capTurn * -14}px)`,
            opacity: 1 - capTurn * 0.4,
          }} />
          <div className="pack-body">
            <span style={{ fontSize: 56 }}>{theme.emoji}</span>
            <span className="kicker" style={{ color: '#111', opacity: .75 }}>{year} · Wrapped</span>
            <span className="display" style={{ fontSize: 34 }}>{titleFor(stats, me, chatName)}</span>
            <span className="small" style={{ fontWeight: 600, opacity: .75 }}>{theme.label} edition</span>
          </div>
        </div>
      </div>
      <p className="center lead" aria-live="polite">{prompt}</p>
    </div>
  );
}
