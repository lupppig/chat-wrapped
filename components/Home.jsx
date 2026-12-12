'use client';
// Home: the page opens on a demo story that is already playing.
// Mode pills switch the story (and, with sound on, the music) live; one button starts the real thing.
import { MODES, MODE_LIST } from '@/lib/themes';
import { useCallback, useEffect, useRef, useState } from 'react';
import IntroPreview from './IntroPreview';
import HowToVideo from './HowToVideo';
import SlideShelf from './SlideShelf';
import { detectPlatform } from './Upload';
import { createMusic } from '@/lib/music';

const HOME_BG = [
  'radial-gradient(60% 34% at 10% -4%, #ff4d8d77, transparent 70%)',
  'radial-gradient(60% 34% at 100% 10%, #7c5cff77, transparent 70%)',
  'radial-gradient(70% 40% at 0% 100%, #22e1ff44, transparent 70%)',
  'radial-gradient(60% 34% at 100% 100%, #ffb54755, transparent 70%)',
  '#120a1f',
].join(', ');

const CTA = {
  couples: 'Wrap me and bae',
  besties: 'Wrap me and my bestie',
  squad: 'Wrap the group chat',
  family: 'Wrap the family chat',
};

// In January and February people are still wrapping last year.
const wrapYear = () => { const d = new Date(); return d.getMonth() < 2 ? d.getFullYear() - 1 : d.getFullYear(); };

export default function Home({ onPick, onDemo, error }) {
  const [platform, setPlatform] = useState(null);
  const [picked, setPicked] = useState(null);
  const [shown, setShown] = useState('couples');
  const [sound, setSound] = useState(false);
  const music = useRef(null);
  const active = picked ?? shown;
  const theme = MODES[active];

  useEffect(() => { setPlatform(detectPlatform()); }, []);
  useEffect(() => {
    const vis = () => (document.hidden ? music.current?.pause() : music.current?.resume());
    document.addEventListener('visibilitychange', vis);
    return () => { document.removeEventListener('visibilitychange', vis); music.current?.close(); };
  }, []);

  // Music only ever starts from a tap (browsers need one), so it lives in the handlers.
  const playStyle = (id) => {
    if (music.current?.style === id) return;
    music.current?.close();
    const m = createMusic(id);
    m.style = id;
    m.start();
    music.current = m;
  };
  const pick = (id) => {
    setPicked(id);
    if (sound) playStyle(id);
  };
  const toggleSound = () => {
    if (sound) { music.current?.close(); music.current = null; setSound(false); return; }
    setSound(true);
    setPicked(active); // stop cycling, so the music and the story stay together
    playStyle(active);
  };
  const leave = (fn) => { music.current?.close(); music.current = null; fn(); };
  const onShow = useCallback((id) => setShown(id), []);

  return (
    <main className="home" style={{ background: HOME_BG }}>
      <section className="stage">
        <div className="stage-top">
          <div className="brand"><img src="/icon.svg" alt="" /> Chat Wrapped</div>
          <button className="sound-btn" onClick={toggleSound} aria-pressed={sound} aria-label={sound ? 'Turn music off' : 'Turn music on'}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M11 5 6 9H3v6h3l5 4V5Z" />
              {sound ? <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /> : <path d="m16 9 5 6M21 9l-5 6" />}
            </svg>
            <span>{sound ? 'Music on' : 'Music'}</span>
          </button>
        </div>

        <IntroPreview mode={picked} onShow={onShow} onOpen={(id) => leave(() => onDemo(id))} />

        <div className="stage-panel">
          {error && <div className="error" role="alert">{error}</div>}
          <h1 className="display">
            <span suppressHydrationWarning>{wrapYear()}</span> don wrap.<br />Who carry the chat?
          </h1>
          <p className="stage-sub">Your chat with bae, your bestie, the squad or the family, turned into a story you go post for Status.</p>
          <div className="modepick" role="group" aria-label="Who are you wrapping?">
            {MODE_LIST.map((m) => (
              <button key={m.id} aria-pressed={active === m.id} onClick={() => pick(m.id)}
                style={active === m.id ? { background: m.accent } : undefined}>
                <span className="e" aria-hidden="true">{m.emoji}</span>
                <span className="txt"><span className="l">{m.label}</span><span className="t">{m.tagline}</span></span>
              </button>
            ))}
          </div>
          <button className="btn block stage-cta" style={{ '--accent': theme.accent }} onClick={() => leave(() => onPick(active))}>
            {CTA[active]} →
          </button>
        </div>
      </section>

      <section className="more">
        <div className="strip">
          <article className="card">
            <h2 className="kicker">🔒 E no dey leave your phone</h2>
            <p>Your phone reads the chat by itself. Nothing gets uploaded, nothing gets saved, and everything is forgotten once you close the page.</p>
          </article>

          <article className="card">
            <h2 className="kicker">📲 How to export am</h2>
            {platform && <HowToVideo platform={platform} />}
          </article>

          <article className="card">
            <h2 className="kicker">👀 Wetin you go see</h2>
            <SlideShelf />
            <p>Who texts first, who replies fastest, your biggest day, your inside jokes, and the awards nobody asked for.</p>
          </article>

          <article className="card">
            <h2 className="kicker">🎬 Post am for Status</h2>
            <p>Share the whole story as a video with music, as photos, one slide at a time, or as a link your person can open and watch.</p>
          </article>
        </div>

        <p className="small muted center foot">
          Not affiliated with WhatsApp or Meta. Your chat is read on this device only and forgotten when you close the page.
        </p>
        <p className="dedication center">Inspired by my lovely girlfriend, <b>Jenny</b> 💞</p>
      </section>
    </main>
  );
}
