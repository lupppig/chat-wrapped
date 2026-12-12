'use client';
import { useEffect, useRef, useState } from 'react';

const GUIDES = {
  ios: [
    <>Open the chat in <b>WhatsApp</b> and tap the <b>name</b> at the top.</>,
    <>Scroll down and tap <b>Export Chat</b>.</>,
    <>Choose <b>Without Media</b>. It&apos;s faster and we don&apos;t need photos.</>,
    <>Tap <b>Save to Files</b>, then <b>Save</b>.</>,
    <>Come back here, tap <b>Choose chat file</b> and pick the <b>.zip</b>.</>,
  ],
  android: [
    <>Open the chat in <b>WhatsApp</b> and tap <b>⋮</b> (top right).</>,
    <>Tap <b>More</b>, then <b>Export chat</b>.</>,
    <>Choose <b>Without media</b>.</>,
    <>Save it to <b>Files</b> / <b>Downloads</b> (or Google Drive).</>,
    <>Come back here, tap <b>Choose chat file</b> and pick the <b>.txt</b> or <b>.zip</b>.</>,
  ],
};

function detectPlatform() {
  if (typeof navigator === 'undefined') return 'ios';
  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return 'android';
  return 'ios';
}

export default function Upload({ theme, error, onFile, onBack }) {
  const [platform, setPlatform] = useState('ios');
  const [over, setOver] = useState(false);
  const input = useRef(null);

  useEffect(() => { setPlatform(detectPlatform()); }, []);

  const pick = (files) => { const f = files?.[0]; if (f) onFile(f); };

  return (
    <div className="col">
      <div className="top-bar">
        <button className="back" onClick={onBack}>← Back</button>
        <span className="badge">{theme.emoji} {theme.label}</span>
      </div>

      <h1 className="display big r">Bring your chat</h1>
      <p className="lead r" style={{ '--d': '.05s' }}>
        {theme.id === 'squad' || theme.id === 'family'
          ? 'Export your group chat from WhatsApp. Here\'s how:'
          : 'Export your chat with them from WhatsApp. Here\'s how:'}
      </p>

      <div className="tabs" role="tablist" aria-label="Your phone">
        <button role="tab" aria-selected={platform === 'ios'} onClick={() => setPlatform('ios')}>iPhone</button>
        <button role="tab" aria-selected={platform === 'android'} onClick={() => setPlatform('android')}>Android</button>
      </div>

      <div className="card">
        <ol className="steps">{GUIDES[platform].map((s, i) => <li key={`${platform}-${i}`}>{s}</li>)}</ol>
      </div>

      {error && <div className="error" role="alert">{error}</div>}

      <div className={`drop${over ? ' over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files); }}>
        <span style={{ fontSize: 34 }} aria-hidden="true">📂</span>
        <button className="btn block" onClick={() => input.current?.click()}>Choose chat file</button>
        <span className="small muted">.zip or .txt from WhatsApp</span>
        <input ref={input} type="file" hidden accept=".zip,.txt,text/plain,application/zip,application/x-zip-compressed"
          onChange={(e) => { pick(e.target.files); e.target.value = ''; }} />
      </div>

      <p className="small muted center">🔒 Your chat is read on this phone and never uploaded. Close the page and it&apos;s gone.</p>
    </div>
  );
}
