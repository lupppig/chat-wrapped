'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MODES, themeBg } from '@/lib/themes';
import { createAnalyzer } from '@/lib/worker/client';
import { createMusic } from '@/lib/music';
import { demoStats } from '@/lib/demo';
import { hasStoryLink, readStoryLink } from '@/lib/share/link';
import Home from './Home';
import Upload from './Upload';
import Setup from './Setup';
import PackRip from './PackRip';
import Story from './Story';
import ShareScreen from './ShareScreen';
import { buildBeats } from './beats';

const ERRORS = {
  NOT_A_CHAT: 'That file doesn\'t look like a WhatsApp chat export. Export the chat again and pick the .zip or .txt file.',
  NO_TXT_IN_ZIP: 'That zip has no chat inside. In WhatsApp, use Export chat, then choose Without media.',
};

// home -> upload -> setup -> analyzing -> pack -> story -> share
export default function App() {
  const [step, setStep] = useState('home');
  const [modeId, setModeId] = useState('couples');
  const [loaded, setLoaded] = useState(null);   // { format, samples, chatName }
  const [dateOrder, setDateOrder] = useState(null);
  const [scan, setScan] = useState(null);
  const [me, setMe] = useState(null);
  const [stats, setStats] = useState(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState(null);
  const analyzer = useRef(null);
  const music = useRef(null);
  const [muted, setMuted] = useState(false);

  const theme = MODES[modeId];
  const style = useMemo(() => ({ '--accent': theme.accent, '--accent2': theme.accent2, color: theme.fg }), [theme]);

  useEffect(() => () => { analyzer.current?.terminate(); music.current?.close(); }, []);
  useEffect(() => { setMuted(localStorage.getItem('cw-muted') === '1'); }, []);

  // Music: started by the first tap on the pack (browsers need a tap before playing sound).
  const startMusic = () => {
    if (music.current && music.current.style !== theme.id) { music.current.close(); music.current = null; }
    if (!music.current) { music.current = createMusic(theme.id); music.current.style = theme.id; }
    music.current.setMuted(muted);
    music.current.start();
  };
  const toggleMute = () => {
    const m = !muted;
    setMuted(m);
    localStorage.setItem('cw-muted', m ? '1' : '0');
    music.current?.setMuted(m);
  };
  useEffect(() => {
    const vis = () => (document.hidden ? music.current?.pause() : music.current?.resume());
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, []);

  const getAnalyzer = () => {
    if (!analyzer.current) {
      analyzer.current = createAnalyzer();
      analyzer.current.onProgress = (m) => setProgress(m.pct);
    }
    return analyzer.current;
  };

  const fail = (err, back = 'upload') => {
    setError(ERRORS[err.message] ?? 'Something went wrong reading that chat. Try exporting it again.');
    setStep(back);
  };

  const runScan = async (order) => {
    setStep('loading');
    setProgress(0);
    try {
      const res = await getAnalyzer().scan(order);
      setDateOrder(order);
      setScan(res.scan);
      setStep('setup');
    } catch (err) { fail(err); }
  };

  const onFile = async (file) => {
    setError(null);
    setStep('loading');
    setProgress(0);
    try {
      const res = await getAnalyzer().load(file);
      setLoaded(res);
      await runScan(res.dateOrder); // always decided automatically, never asked
    } catch (err) { fail(err); }
  };

  const onWrap = async ({ me: who, year, mode }) => {
    setMe(who);
    if (mode) setModeId(mode);
    setStep('analyzing');
    setProgress(0);
    try {
      const res = await getAnalyzer().analyze(dateOrder, year);
      setStats(res.stats);
      setStep('pack');
    } catch (err) { fail(err, 'setup'); }
  };

  // Demo: a made-up chat, straight to the pack, in whichever mode the home page was showing.
  const onDemo = (id = 'couples') => {
    const mode = id in MODES ? id : 'couples';
    const d = demoStats(mode === 'squad' || mode === 'family');
    setModeId(mode);
    setLoaded({ chatName: d.chatName, demo: true });
    setStats(d.stats);
    setMe(d.me);
    setStep('pack');
  };

  // Opened from a "send the story" link: play the sender's story straight away.
  useEffect(() => {
    if (!hasStoryLink(window.location.hash)) return;
    readStoryLink(window.location.hash).then((s) => {
      if (!s) { setError('That story link is broken or incomplete. Ask for it again, or make your own below.'); return; }
      const [a, b] = s.stats.people;
      // In a two-person chat the receiver is the other person, so the story can say "you" to them.
      const viewer = !s.stats.isGroup && s.from && a && b ? (a.key === s.from.k ? b.key : a.key) : null;
      setModeId(s.modeId in MODES ? s.modeId : 'couples');
      setLoaded({ chatName: s.chatName, shared: { from: s.from?.n ?? null, spicy: s.spicy } });
      setStats(s.stats);
      setMe(viewer);
      setStep('pack');
    });
  }, []);

  const startOver = () => {
    if (hasStoryLink(window.location.hash)) window.history.replaceState(null, '', window.location.pathname);
    music.current?.stop();
    analyzer.current?.forget();
    setLoaded(null); setScan(null); setStats(null); setMe(null); setError(null);
    setStep('home');
  };

  const beats = useMemo(() => {
    if (!stats) return [];
    const all = buildBeats({ stats, me, theme, chatName: loaded?.chatName });
    // A shared story without Spicy never shows the private screens.
    return loaded?.shared && !loaded.shared.spicy ? all.filter((b) => !b.slide?.private) : all;
  }, [stats, me, theme, loaded]);
  const bg = themeBg(theme, 0);

  if (step === 'home') {
    return <Home onPick={(id) => { setModeId(id); setStep('upload'); }} onDemo={onDemo} error={error} />;
  }

  return (
    <main className="screen" style={{ ...style, background: bg }}>
      {step === 'upload' && (
        <Upload theme={theme} error={error} onFile={onFile} onBack={() => setStep('home')} />
      )}

      {(step === 'loading' || step === 'analyzing') && (
        <div className="col" style={{ flex: 1, justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
          <div className="spinner" />
          <h2 className="display mid">{step === 'loading' ? 'Opening your chat…' : 'Wrapping it up…'}</h2>
          <div className="progress" style={{ width: '100%', maxWidth: 280 }}><div style={{ width: `${progress}%` }} /></div>
          <p className="muted small">This happens on your phone. Nothing is uploaded.</p>
        </div>
      )}

      {step === 'setup' && scan && (
        <Setup theme={theme} scan={scan} chatName={loaded?.chatName} error={error} onWrap={onWrap} onBack={() => setStep('upload')} />
      )}

      {step === 'pack' && stats && (
        <PackRip theme={theme} stats={stats} me={me} chatName={loaded?.chatName} from={loaded?.shared?.from} onOpen={() => setStep('story')} onFirstTap={startMusic} />
      )}

      {step === 'story' && (
        <Story beats={beats} theme={theme} muted={muted} onToggleMute={toggleMute}
          onDone={() => setStep('share')} onClose={() => setStep('share')} />
      )}

      {step === 'share' && stats && (
        <ShareScreen theme={theme} stats={stats} me={me} chatName={loaded?.chatName} beats={beats} shared={loaded?.shared}
          muted={muted} onToggleMute={toggleMute} music={music}
          onReplay={() => { startMusic(); setStep('story'); }} onStartOver={startOver} />
      )}
    </main>
  );
}
