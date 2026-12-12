'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MODES, themeBg } from '@/lib/themes';
import { createAnalyzer } from '@/lib/worker/client';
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

// home -> upload -> (dateOrder) -> setup -> analyzing -> pack -> story -> share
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

  const theme = MODES[modeId];
  const style = useMemo(() => ({ '--accent': theme.accent, '--accent2': theme.accent2, color: theme.fg }), [theme]);

  useEffect(() => () => analyzer.current?.terminate(), []);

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
      const order = res.format.dateOrder;
      if (order === 'DMY' || order === 'MDY') await runScan(order);
      else setStep('dateOrder');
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

  const startOver = () => {
    analyzer.current?.forget();
    setLoaded(null); setScan(null); setStats(null); setMe(null); setError(null);
    setStep('home');
  };

  const beats = useMemo(() => (stats ? buildBeats({ stats, me, theme, chatName: loaded?.chatName }) : []), [stats, me, theme, loaded]);
  const bg = themeBg(theme, 0);

  if (step === 'home') {
    return <Home onPick={(id) => { setModeId(id); setStep('upload'); }} />;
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

      {step === 'dateOrder' && loaded && (
        <div className="col" style={{ flex: 1, justifyContent: 'center' }}>
          <h2 className="display big">Quick one</h2>
          <p className="lead">How does your phone write dates? Your chat starts like this:</p>
          <div className="card" style={{ fontFamily: 'ui-monospace, monospace', fontSize: 15 }}>
            {loaded.samples.map((s, i) => <div key={i}>{s}…</div>)}
          </div>
          <button className="btn block" onClick={() => runScan('DMY')}>Day first (31/12)</button>
          <button className="btn ghost block" onClick={() => runScan('MDY')}>Month first (12/31)</button>
        </div>
      )}

      {step === 'setup' && scan && (
        <Setup theme={theme} scan={scan} chatName={loaded?.chatName} error={error} onWrap={onWrap} onBack={() => setStep('upload')} />
      )}

      {step === 'pack' && stats && (
        <PackRip theme={theme} stats={stats} me={me} chatName={loaded?.chatName} onOpen={() => setStep('story')} />
      )}

      {step === 'story' && (
        <Story beats={beats} theme={theme} onDone={() => setStep('share')} onClose={() => setStep('share')} />
      )}

      {step === 'share' && stats && (
        <ShareScreen theme={theme} stats={stats} me={me} chatName={loaded?.chatName}
          onReplay={() => setStep('story')} onStartOver={startOver} />
      )}
    </main>
  );
}
