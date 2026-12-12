'use client';
import { useMemo, useState } from 'react';
import { num } from '@/lib/format';

const THIS_YEAR = String(new Date().getFullYear());

export default function Setup({ theme, scan, chatName, error, onWrap, onBack }) {
  const { senders, years } = scan;
  const isGroup = senders.length > 2;
  const oneToOneMode = theme.id === 'couples' || theme.id === 'besties';

  // In a 1:1 chat the file is named after the other person, so the user is the other one.
  const guess = useMemo(() => {
    if (senders.length !== 2 || !chatName) return null;
    const other = senders.find((s) => s.name.toLowerCase() === chatName.toLowerCase());
    return other ? senders.find((s) => s !== other).key : null;
  }, [senders, chatName]);

  const [me, setMe] = useState(guess);
  const defaultYear = years.find((y) => y.year === THIS_YEAR && y.count >= 50) ? THIS_YEAR : null;
  const [year, setYear] = useState(defaultYear);
  const shown = senders.slice(0, 30);

  const canGo = isGroup ? true : !!me;

  return (
    <div className="col">
      <div className="top-bar">
        <button className="back" onClick={onBack}>← Back</button>
        <span className="badge">{theme.emoji} {theme.label}</span>
      </div>

      {isGroup && oneToOneMode && (
        <div className="card">
          <p className="lead" style={{ fontSize: 16 }}>This looks like a group chat with {senders.length} people. Want the Squad version instead? It has awards. 🏆</p>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button className="btn" style={{ minHeight: 44, fontSize: 15 }} onClick={() => onWrap({ me, year, mode: 'squad' })}>Yes, Squad mode</button>
          </div>
        </div>
      )}

      <section>
        <h1 className="display mid r">{isGroup ? 'Are you in here?' : 'Which one is you?'}</h1>
        <p className="muted small" style={{ marginTop: 8 }}>So we can say &quot;you&quot; instead of your name.</p>
      </section>

      <div className="list" role="group" aria-label="Who are you">
        {shown.map((s) => (
          <button key={s.key} className="pick" aria-pressed={me === s.key} onClick={() => setMe(me === s.key ? null : s.key)}>
            <span>{s.name}</span>
            <span className="small" style={{ opacity: .7 }}>{num(s.count)} msgs</span>
          </button>
        ))}
        {isGroup && (
          <button className="pick" aria-pressed={me === null} onClick={() => setMe(null)}>
            <span>I&apos;m just watching 👀</span>
          </button>
        )}
      </div>

      <section>
        <h2 className="kicker" style={{ margin: '6px 0 10px' }}>Which period?</h2>
        <div className="chips">
          {years.slice(-4).map((y) => (
            <button key={y.year} className="chip" aria-pressed={year === y.year} onClick={() => setYear(y.year)}>
              {y.year} <span className="small" style={{ opacity: .7 }}>· {num(y.count)}</span>
            </button>
          ))}
          <button className="chip" aria-pressed={year === null} onClick={() => setYear(null)}>All time</button>
        </div>
        <p className="small muted" style={{ marginTop: 10 }}>WhatsApp only exports the most recent messages of very long chats, so &quot;all time&quot; may start later than you think.</p>
      </section>

      {error && <div className="error" role="alert">{error}</div>}

      <button className="btn block" disabled={!canGo} onClick={() => onWrap({ me, year })}>
        Wrap it 🎁
      </button>
      {!isGroup && senders.length < 2 && (
        <p className="small muted center">Only one person sent messages in this chat. It works, but it&apos;s more fun with two.</p>
      )}
    </div>
  );
}
