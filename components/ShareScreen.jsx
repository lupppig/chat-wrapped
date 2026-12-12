'use client';
import { useEffect, useRef, useState } from 'react';
import { drawCard, canvasToFile, cardTitle } from '@/lib/share/card';

export default function ShareScreen({ theme, stats, me, chatName, onReplay, onStartOver }) {
  const [spicy, setSpicy] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [canShareFiles, setCanShareFiles] = useState(false);
  const [note, setNote] = useState('');
  const canvas = useRef(null);

  // Draw the card ahead of time. iOS only allows navigator.share() straight from a tap,
  // so the file must be ready before the user presses Share.
  useEffect(() => {
    let alive = true;
    let url;
    (async () => {
      const c = canvas.current ?? document.createElement('canvas');
      canvas.current = c;
      await drawCard(c, { stats, theme, title: cardTitle(stats, me, chatName), spicy, host: window.location.host });
      const f = await canvasToFile(c, `chat-wrapped-${stats.period.year ?? 'all-time'}.png`);
      if (!alive || !f) return;
      url = URL.createObjectURL(f);
      setFile(f);
      setPreview(url);
      setCanShareFiles(!!navigator.canShare?.({ files: [f] }));
    })();
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [stats, me, theme, chatName, spicy]);

  const download = () => {
    if (!preview) return;
    const a = document.createElement('a');
    a.href = preview;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setNote('Saved. Open WhatsApp → Updates → add to your Status.');
  };

  const share = async () => {
    if (!file) return;
    if (!canShareFiles) { download(); return; }
    try {
      await navigator.share({ files: [file] });
      setNote('');
    } catch (err) {
      if (err?.name !== 'AbortError') download();
    }
  };

  const invite = () => {
    const text = `I just wrapped our chat and I'm screaming 😂 Do yours (it never leaves your phone): ${window.location.origin}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  return (
    <div className="col">
      <div className="top-bar">
        <button className="back" onClick={onReplay}>↺ Watch again</button>
        <span className="badge">{theme.emoji} {theme.label}</span>
      </div>

      <h1 className="display mid center">Your card is ready</h1>

      <div className="card-preview">
        {preview ? <img src={preview} alt="Your Chat Wrapped story card" /> : <div style={{ display: 'grid', placeItems: 'center', height: '100%' }}><div className="spinner" /></div>}
      </div>

      <div className="seg" role="group" aria-label="Card style">
        <button aria-pressed={!spicy} onClick={() => setSpicy(false)}>😇 Safe</button>
        <button aria-pressed={spicy} onClick={() => setSpicy(true)}>🌶️ Spicy</button>
      </div>
      <p className="small muted center" style={{ marginTop: -6 }}>
        {spicy ? 'Spicy adds your secret word' + (theme.showLove ? ' and "I love you" count.' : '.') : 'Safe shows only fun numbers. Nothing private.'}
      </p>

      <button className="btn block" disabled={!file} onClick={share}>
        {canShareFiles ? '📲 Share to Status / Stories' : '⬇️ Save image'}
      </button>
      {canShareFiles && <button className="btn ghost block" disabled={!file} onClick={download}>⬇️ Save image</button>}
      {note && <p className="small center" role="status">{note}</p>}
      <p className="small muted center">Tip: in the share menu pick <b>WhatsApp → My Status</b>, or <b>Instagram → Story</b>.</p>

      <div className="card center" style={{ marginTop: 8 }}>
        <p className="lead" style={{ fontSize: 17 }}>Get your friends and family on it 👇</p>
        <button className="btn ghost block" style={{ marginTop: 12 }} onClick={invite}>💬 Invite on WhatsApp</button>
      </div>

      <button className="back" style={{ alignSelf: 'center' }} onClick={onStartOver}>Wrap another chat (this one is forgotten)</button>
    </div>
  );
}
