'use client';
import { useEffect, useState } from 'react';
import { num, duration } from '@/lib/format';

/** Counts up from 0 on mount. */
export function Counter({ value, ms = 1400 }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { setV(value); return undefined; }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / ms);
      setV(value * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return <>{num(v)}</>;
}

export function SplitBar({ left, right, colors }) {
  const [go, setGo] = useState(false);
  useEffect(() => { const t = setTimeout(() => setGo(true), 150); return () => clearTimeout(t); }, []);
  const l = Math.max(0.04, left.share);
  const r = Math.max(0.04, right.share);
  return (
    <div className="r" style={{ '--d': '.2s' }}>
      <div className="split">
        <div style={{ flexGrow: go ? l : 1, background: colors[0] }}>{Math.round(left.share * 100)}%</div>
        <div style={{ flexGrow: go ? r : 1, background: colors[1], justifyContent: 'flex-end' }}>{Math.round(right.share * 100)}%</div>
      </div>
      <div className="legend" style={{ marginTop: 8 }}><span>{left.label}</span><span>{right.label}</span></div>
    </div>
  );
}

/** 24 bars; with two series they stack. */
export function Clock({ series, colors, names }) {
  const max = Math.max(1, ...series[0].map((_, h) => series.reduce((a, s) => a + s[h], 0)));
  return (
    <div className="r" style={{ '--d': '.15s' }}>
      <div className="clock" aria-hidden="true">
        {series[0].map((_, h) => (
          <div key={h}>
            {series.map((s, k) => (
              <i key={k} style={{ height: `${(s[h] / max) * 100}%`, background: colors[k], animationDelay: `${h * 0.025}s` }} />
            ))}
          </div>
        ))}
      </div>
      <div className="clock-axis"><span>midnight</span><span>6am</span><span>noon</span><span>6pm</span><span>11pm</span></div>
      {names && names.length > 1 && (
        <div className="clock-key">{names.map((n, k) => <span key={n}><i style={{ background: colors[k] }} />{n}</span>)}</div>
      )}
    </div>
  );
}

/** Every day of the period as a dot; brighter = more messages. */
export function Calendar({ calendar, first, last, color }) {
  const days = [];
  const start = Date.parse(`${first}T00:00:00Z`);
  const end = Date.parse(`${last}T00:00:00Z`);
  const max = Math.max(1, ...Object.values(calendar));
  const step = 86400000;
  const total = Math.round((end - start) / step) + 1;
  const stride = total > 731 ? Math.ceil(total / 731) : 1; // keep it to ~2 years of dots
  for (let t = start, k = 0; t <= end; t += step * stride, k++) {
    const iso = new Date(t).toISOString().slice(0, 10);
    const c = calendar[iso] || 0;
    days.push(<i key={iso} style={{ background: c ? color : undefined, opacity: c ? 0.35 + 0.65 * Math.sqrt(c / max) : 1, animationDelay: `${Math.min(1.2, k * 0.003)}s` }} />);
  }
  return <div className="cal" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${total > 200 ? 21 : 14}, 1fr)` }}>{days}</div>;
}

/** Tap a name, see if you were right. Calls onDone after the last question. */
export function Quiz({ items, names, keys, onDone }) {
  const [q, setQ] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const item = items[q];
  if (!item) {
    return (
      <div className="center" data-control>
        <div className="kicker">Quiz done</div>
        <div className="display big pop" style={{ marginTop: 10 }}>{score}/{items.length}</div>
        <p className="lead" style={{ marginTop: 10 }}>{score === items.length ? 'You know this chat by heart. 🏆' : score === 0 ? 'Did you two even read this chat? 😅' : 'Not bad. Not bad at all.'}</p>
        <button className="btn" style={{ marginTop: 22 }} onClick={onDone}>Keep going →</button>
      </div>
    );
  }
  const answerIdx = keys.indexOf(item.answer);
  const show = (v) => (item.fmt === 'sec' ? duration(v) : num(v));
  return (
    <div data-control>
      <div className="kicker">Quick quiz · {q + 1}/{items.length}</div>
      <h2 className="display mid" style={{ margin: '12px 0 22px' }}>{item.q}</h2>
      <div className="quiz-opts">
        {names.map((n, k) => (
          <button key={k} disabled={picked !== null}
            className={picked === null ? '' : k === answerIdx ? 'right' : 'wrong'}
            onClick={() => { setPicked(k); if (k === answerIdx) setScore((s) => s + 1); }}>
            {n}
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className="r" style={{ marginTop: 18 }}>
          <p className="lead">{picked === answerIdx ? 'Correct! ' : 'Nope! '}It&apos;s {names[answerIdx]}: {show(answerIdx === 0 ? item.a : item.b)} vs {show(answerIdx === 0 ? item.b : item.a)}.</p>
          <button className="btn" style={{ marginTop: 16 }} onClick={() => { setQ(q + 1); setPicked(null); }}>Next →</button>
        </div>
      )}
    </div>
  );
}
