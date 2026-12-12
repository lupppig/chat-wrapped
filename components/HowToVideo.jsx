'use client';
// An animated phone that walks through exporting a chat, step by step, on loop.
// Drawn in our own style: it shows where to tap, it is not a copy of WhatsApp's screens.
import { useEffect, useState } from 'react';

const STEP_MS = 2600;

const IOS = [
  { screen: 'list', tap: [50, 31], cap: 'Open the chat in WhatsApp' },
  { screen: 'chat', tap: [50, 9], cap: 'Tap the name at the top' },
  { screen: 'info', tap: [50, 57], cap: 'Scroll down, tap Export Chat' },
  { screen: 'sheet', tap: [50, 82], cap: 'Choose Without Media' },
  { screen: 'share', tap: [25, 76], cap: 'Tap Save to Files, then Save' },
  { screen: 'app', tap: [50, 62], cap: 'Come back here and pick the file' },
  { screen: 'done', tap: null, cap: 'Tear open your story 🎁' },
];

const ANDROID = [
  { screen: 'list', tap: [50, 31], cap: 'Open the chat in WhatsApp' },
  { screen: 'chat', tap: [90, 9], cap: 'Tap ⋮ at the top right' },
  { screen: 'menu', tap: [70, 49], cap: 'Tap More' },
  { screen: 'menu2', tap: [70, 33], cap: 'Tap Export chat' },
  { screen: 'sheet', tap: [50, 82], cap: 'Choose Without media' },
  { screen: 'share', tap: [25, 76], cap: 'Save it to Files or Downloads' },
  { screen: 'app', tap: [50, 62], cap: 'Come back here and pick the file' },
  { screen: 'done', tap: null, cap: 'Tear open your story 🎁' },
];

function Chats() {
  const rows = [['💞', 'Jenny', 'good night 😘'], ['🏠', 'Family ❤️', 'Mum: voice note'], ['👯', 'The Owambe Squad', 'Chi: lol 😂'], ['🤝', 'Bayo', 'abeg call me']];
  return (
    <div className="m-screen">
      <div className="m-head"><b>Chats</b></div>
      {rows.map(([e, n, l], i) => (
        <div key={n} className={`m-row${i === 0 ? ' hot' : ''}`}><span className="m-av">{e}</span><span><b>{n}</b><i>{l}</i></span></div>
      ))}
    </div>
  );
}

function Chat({ android }) {
  return (
    <div className="m-screen">
      <div className="m-head"><span className="m-av sm">💞</span><b className={android ? '' : 'hot-text'}>Jenny</b>{android && <span className="m-dots hot-text">⋮</span>}</div>
      <div className="m-bubbles">
        <span className="b in">good morning babe ☀️</span>
        <span className="b out">gm my love 🥰</span>
        <span className="b in">jollof tonight?</span>
        <span className="b out">jollof!!! 🍛</span>
        <span className="b in">lol 😂😂</span>
      </div>
    </div>
  );
}

function Info() {
  return (
    <div className="m-screen">
      <div className="m-profile"><span className="m-av lg">💞</span><b>Jenny</b></div>
      {['Media, links and docs', 'Starred', 'Chat theme', 'Export Chat', 'Clear Chat'].map((x) => (
        <div key={x} className={`m-item${x === 'Export Chat' ? ' hot' : ''}`}>{x}</div>
      ))}
    </div>
  );
}

function Menu({ second }) {
  const items = second ? ['Report', 'Block', 'Clear chat', 'Export chat', 'Add shortcut'] : ['View contact', 'Search', 'Mute notifications', 'Wallpaper', 'More  ›'];
  const hot = second ? 'Export chat' : 'More  ›';
  return (
    <div className="m-screen">
      <Chat android />
      <div className="m-menu">{items.map((x) => <div key={x} className={x === hot ? 'hot' : ''}>{x}</div>)}</div>
    </div>
  );
}

function Sheet() {
  return (
    <div className="m-screen">
      <Chat />
      <div className="m-dim" />
      <div className="m-sheet">
        <div className="m-sheet-t">Export chat</div>
        <div>Attach Media</div>
        <div className="hot">Without Media</div>
      </div>
    </div>
  );
}

function Share() {
  return (
    <div className="m-screen">
      <Chat />
      <div className="m-dim" />
      <div className="m-sheet">
        <div className="m-sheet-t">Share “Chat with Jenny”</div>
        <div className="m-share">
          <span className="hot"><i>📁</i>Save to Files</span><span><i>☁️</i>Drive</span><span><i>✉️</i>Mail</span><span><i>⋯</i>More</span>
        </div>
      </div>
    </div>
  );
}

function App({ done }) {
  return (
    <div className="m-screen m-app">
      {done ? (
        <div className="m-done"><span>🎁</span><b>Your story is ready!</b><i>You &amp; Jenny · 2026</i></div>
      ) : (
        <>
          <b className="m-app-t">Bring your chat</b>
          <div className="m-drop"><span>📂</span><div className="m-btn hot">Choose chat file</div><i>WhatsApp Chat - Jenny.zip</i></div>
        </>
      )}
    </div>
  );
}

const SCREENS = {
  list: () => <Chats />,
  chat: (a) => <Chat android={a} />,
  info: () => <Info />,
  menu: () => <Menu />,
  menu2: () => <Menu second />,
  sheet: () => <Sheet />,
  share: () => <Share />,
  app: () => <App />,
  done: () => <App done />,
};

export default function HowToVideo({ platform }) {
  const steps = platform === 'android' ? ANDROID : IOS;
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => { setI(0); }, [platform]);
  useEffect(() => {
    if (!playing) return undefined;
    const t = setInterval(() => setI((k) => (k + 1) % steps.length), STEP_MS);
    return () => clearInterval(t);
  }, [playing, steps.length]);

  const s = steps[i];
  return (
    <div className="howto">
      <button className="phone sm" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Pause the how-to' : 'Play the how-to'}>
        <div key={`${platform}-${i}`} className="phone-screen m-wrap">
          {SCREENS[s.screen](platform === 'android')}
          {s.tap && <span className="m-tap" style={{ left: `${s.tap[0]}%`, top: `${s.tap[1]}%` }} aria-hidden="true" />}
        </div>
        <span className="phone-notch" aria-hidden="true" />
      </button>
      <div className="howto-side">
        <div className="kicker">Step {i + 1} of {steps.length}</div>
        <p key={i} className="lead r" style={{ fontSize: 19, fontWeight: 600 }}>{s.cap}</p>
        <div className="howto-dots" aria-hidden="true">{steps.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</div>
        <span className="small muted">{playing ? 'Tap the phone to pause' : 'Paused. Tap to play'}</span>
      </div>
    </div>
  );
}
