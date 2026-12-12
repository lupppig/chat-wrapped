'use client';
import { MODE_LIST } from '@/lib/themes';
import { useEffect, useState } from 'react';
import IntroPreview from './IntroPreview';
import HowToVideo from './HowToVideo';
import { detectPlatform } from './Upload';

const HOME_BG = [
  'radial-gradient(60% 34% at 10% -4%, #ff4d8d77, transparent 70%)',
  'radial-gradient(60% 34% at 100% 10%, #7c5cff77, transparent 70%)',
  'radial-gradient(70% 40% at 0% 100%, #22e1ff44, transparent 70%)',
  'radial-gradient(60% 34% at 100% 100%, #ffb54755, transparent 70%)',
  '#120a1f',
].join(', ');

export default function Home({ onPick, onDemo, error }) {
  const [platform, setPlatform] = useState(null);
  useEffect(() => { setPlatform(detectPlatform()); }, []);
  return (
    <main className="screen" style={{ background: HOME_BG }}>
      <div className="col">
        <div className="top-bar">
          <div className="brand"><img src="/icon.svg" alt="" /> Chat Wrapped</div>
        </div>

        {error && <div className="error" role="alert">{error}</div>}

        <section className="hero r">
          <h1 className="display">Your chats,<br />wrapped.</h1>
          <p>Relive the year with your partner, your bestie, your squad or your family, then post it to your Status.</p>
        </section>

        <div className="badges r" style={{ '--d': '.1s' }}>
          <span className="badge">🔒 Never leaves your phone</span>
          <span className="badge">📱 iPhone &amp; Android</span>
          <span className="badge">✨ Made for Status &amp; Stories</span>
        </div>

        <IntroPreview onDemo={onDemo} />

        <h2 className="kicker" style={{ marginTop: 10 }}>Who are you wrapping?</h2>
        <div className="modes">
          {MODE_LIST.map((m, i) => (
            <button key={m.id} className="mode r" onClick={() => onPick(m.id)}
              style={{ '--d': `${0.15 + i * 0.06}s`, background: `linear-gradient(150deg, ${m.glow[0]}cc, ${m.glow[1]}99), ${m.base}`, color: '#fff' }}>
              <span className="e" aria-hidden="true">{m.emoji}</span>
              <span>
                <span className="l" style={{ display: 'block' }}>{m.label}</span>
                <span className="t" style={{ display: 'block' }}>{m.tagline}</span>
              </span>
            </button>
          ))}
        </div>

        <section className="card" style={{ marginTop: 6, '--accent': '#ff7aa8' }}>
          <h2 className="kicker" style={{ margin: '0 0 14px' }}>How to export your WhatsApp chat</h2>
          {platform && <HowToVideo platform={platform} />}
        </section>

        <section className="card">
          <h2 className="kicker" style={{ margin: '0 0 14px' }}>How it works</h2>
          <ol className="steps" style={{ '--accent': '#fff' }}>
            <li>Export a chat from WhatsApp. It takes about 20 seconds.</li>
            <li>Open it here. Your phone reads it. Nothing is uploaded, nothing is saved.</li>
            <li>Watch your story, then share it to your Status or the chat as a video or photos.</li>
          </ol>
        </section>

        <p className="small muted center" style={{ marginTop: 8 }}>
          Not affiliated with WhatsApp or Meta. Your chat is read on this device only and forgotten when you close the page.
        </p>
      </div>
    </main>
  );
}
