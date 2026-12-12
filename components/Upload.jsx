'use client';
import { useEffect, useRef, useState } from 'react';
import HowToVideo from './HowToVideo';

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
  // Laptops and anything we can't recognise: short steps that work on both phones.
  other: [
    <>On your phone, open the chat in <b>WhatsApp</b>.</>,
    <>Find <b>Export chat</b> (tap the chat name on iPhone, or <b>⋮ → More</b> on Android).</>,
    <>Choose <b>Without media</b> and save or send the file to this device.</>,
    <>Tap <b>Choose chat file</b> below and pick the <b>.zip</b> or <b>.txt</b>.</>,
  ],
};

// We only use this to show the right export steps. The app works the same everywhere.
export function detectPlatform() {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent || '';
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  return 'other';
}

export default function Upload({ theme, error, onFile, onBack }) {
  const [platform, setPlatform] = useState(null);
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

      {platform && <HowToVideo platform={platform} />}

      <div className="card" style={{ minHeight: 120 }}>
        {platform && <ol className="steps">{GUIDES[platform].map((s, i) => <li key={`${platform}-${i}`}><span>{s}</span></li>)}</ol>}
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
