'use client';
import { useEffect, useRef, useState } from 'react';
import { drawCard, canvasToFile, cardTitle } from '@/lib/share/card';
import { slideToFile, slideThumb } from '@/lib/share/slides';
import { recordStory, videoSupport, videoSlides, SECONDS_PER_SLIDE } from '@/lib/share/video';
import { shareFiles, canShareFiles, downloadFile } from '@/lib/share/share';
import { makeStoryLink } from '@/lib/share/link';
import { shortName } from '@/lib/format';

export default function ShareScreen({ theme, stats, me, chatName, beats, shared, muted, onToggleMute, music, onReplay, onStartOver }) {
  const [spicy, setSpicy] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [canShare, setCanShare] = useState(false);
  const [note, setNote] = useState('');
  const canvas = useRef(null);

  // Video
  const [mp4, setMp4] = useState(null);           // null until checked, false when unsupported
  const [video, setVideo] = useState(null);       // { file, url, full }
  const [recording, setRecording] = useState(false);
  const [progress, setProgress] = useState(0);

  // Slides
  const [slides, setSlides] = useState([]);       // [{ id, file, url }]

  const flash = (msg) => { setNote(msg); setTimeout(() => setNote(''), 3500); };

  // Draw the card ahead of time. iOS only allows navigator.share() straight from a tap,
  // so every file must be ready before the user presses Share.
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
      setCanShare(canShareFiles([f]));
    })();
    return () => { alive = false; if (url) URL.revokeObjectURL(url); };
  }, [stats, me, theme, chatName, spicy]);

  useEffect(() => { setMp4(!!videoSupport()); }, []);

  // The playable story as a link, made ahead of time so Share works straight from the tap on iPhone.
  const [link, setLink] = useState(null);
  useEffect(() => {
    let alive = true;
    setLink(null);
    makeStoryLink({ stats, modeId: theme.id, chatName, me, spicy, origin: window.location.origin })
      .then((l) => { if (alive) setLink(l); })
      .catch(() => {});
    return () => { alive = false; };
  }, [stats, theme, chatName, me, spicy]);

  const linkText = theme.id === 'couples' ? 'I wrapped our chat 😏 Watch our story:' : stats.isGroup ? 'I wrapped the group chat 😂 Watch our story:' : 'I wrapped our chat 😂 Watch our story:';
  const sendLink = async () => {
    if (!link) return;
    if (navigator.share) {
      try { await navigator.share({ text: `${linkText} ${link}` }); return; } catch (e) { if (e?.name === 'AbortError') return; }
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${linkText} ${link}`)}`, '_blank', 'noopener');
  };
  const copyLink = async () => {
    if (!link) return;
    try { await navigator.clipboard.writeText(link); flash('Link copied. Paste it in any chat.'); } catch { flash('Couldn\'t copy. Use Send instead.'); }
  };

  // Every slide as an image (private ones only in Spicy).
  useEffect(() => {
    let alive = true;
    const urls = [];
    (async () => {
      const out = [];
      for (const b of beats) {
        if (!b.slide || (b.slide.private && !spicy)) continue;
        const opts = { theme, host: window.location.host, bgIndex: b.bg ?? 0 };
        const f = await slideToFile(b.slide, { ...opts, name: `chat-wrapped-${String(out.length + 1).padStart(2, '0')}-${b.id}.png` });
        const t = f && await slideThumb(b.slide, opts);
        if (!alive) return;
        if (f) { const u = URL.createObjectURL(t ?? f); urls.push(u); out.push({ id: b.id, file: f, url: u }); setSlides([...out]); }
      }
    })();
    return () => { alive = false; urls.forEach((u) => URL.revokeObjectURL(u)); };
  }, [beats, theme, spicy]);

  useEffect(() => () => { if (video) URL.revokeObjectURL(video.url); }, [video]);
  // The video was made with the old Safe/Spicy setting: drop it so they make a fresh one.
  useEffect(() => { setVideo((v) => { if (v) URL.revokeObjectURL(v.url); return null; }); }, [spicy]);

  const done = (how) => { if (how === 'downloaded') flash('Saved to your phone. Open WhatsApp → Updates → add it to your Status.'); };

  const makeVideo = (full) => {
    if (recording) return;
    if (video) { URL.revokeObjectURL(video.url); setVideo(null); }
    setRecording(full ? 'full' : 'status');
    setProgress(0);
    const wasMuted = muted;
    music?.current?.setMuted(true); // the video has its own soundtrack
    recordStory({ beats, theme, host: window.location.host, onProgress: setProgress, full, spicy })
      .then((f) => setVideo({ file: f, url: URL.createObjectURL(f), full }))
      .catch(() => flash('Couldn\'t make a video on this phone. Share your story as photos instead.'))
      .finally(() => { setRecording(false); music?.current?.setMuted(wasMuted); });
  };

  const invite = () => {
    const text = `I just wrapped our chat and I'm screaming 😂 Do yours (it never leaves your phone): ${window.location.origin}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  };

  const shareLabel = canShare ? 'Share' : 'Save';
  const expected = beats.filter((x) => x.slide && (spicy || !x.slide.private)).length;
  const slidesReady = slides.length > 1 && slides.length >= expected;
  const secs = (full) => Math.round(videoSlides(beats, { full, spicy }).length * SECONDS_PER_SLIDE + 3);
  const fullSeconds = secs(true);
  const statusSeconds = secs(false);
  const hasCut = fullSeconds > statusSeconds;

  return (
    <div className="col">
      <div className="top-bar">
        <button className="back" onClick={onReplay}>↺ Watch again</button>
        <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="badge" onClick={onToggleMute} aria-label={muted ? 'Turn sound on' : 'Mute'}>{muted ? '🔇' : '🔊'}</button>
          <span className="badge">{theme.emoji} {theme.label}</span>
        </span>
      </div>

      <h1 className="display mid center">{shared ? 'That was your story' : 'Your story is ready'}</h1>

      {shared && (
        <section className="card center">
          <p className="lead" style={{ fontSize: 17 }}>{shared.from ? `${shortName(shared.from)} made this from your chat. ` : ''}Make one for your own chats. It never leaves your phone.</p>
          <button className="btn block" style={{ marginTop: 12 }} onClick={onStartOver}>🎁 Make my own</button>
        </section>
      )}

      <div className="seg" role="group" aria-label="What to share">
        <button aria-pressed={!spicy} onClick={() => setSpicy(false)}>😇 Safe</button>
        <button aria-pressed={spicy} onClick={() => setSpicy(true)}>🌶️ Spicy</button>
      </div>
      <p className="small muted center" style={{ marginTop: -6 }}>
        {spicy ? `Spicy adds your most used words${theme.id === 'couples' ? ', After dark and your "I love you" count' : ''} to everything you share.` : 'Safe shares only the fun numbers. Nothing private.'}
      </p>

      <section className="card">
        <h2 className="kicker" style={{ margin: 0 }}>💌 Send the story</h2>
        <p className="small muted" style={{ margin: '10px 0 14px' }}>
          A link that plays the whole story, with music, on their phone. Only the numbers travel in it, never your messages{spicy ? '' : ' or most used words'}. Nothing is saved online.
        </p>
        <button className="btn block" disabled={!link} onClick={sendLink}>{link ? '💌 Send the story to someone' : 'Preparing your link…'}</button>
        <button className="btn ghost block" style={{ marginTop: 10 }} disabled={!link} onClick={copyLink}>🔗 Copy link</button>
      </section>

      {/* ---------- Story video ---------- */}
      <section className="card">
        <h2 className="kicker" style={{ margin: 0 }}>🎬 Share your full story</h2>
        {mp4 === false && (
          <>
            <p className="small muted" style={{ marginTop: 10 }}>This browser can&apos;t make videos. Open the site in Safari (iPhone) or Chrome (Android), or share the whole story as photos:</p>
            {slides.length > 1 && <button className="btn block" style={{ marginTop: 10 }} onClick={async () => done(await shareFiles(slides.map((x) => x.file)))}>{canShare ? `🖼️ Share all ${slides.length} slides` : `⬇️ Save all ${slides.length} slides`}</button>}
          </>
        )}
        {mp4 && !video && !recording && (
          <>
            <p className="small muted" style={{ margin: '10px 0 14px' }}>Your whole story as one video with music. Post it to your Status or send it to the chat.</p>
            <button className="btn block" onClick={() => makeVideo(true)}>🎬 Make the full story video (~{fullSeconds}s)</button>
            {hasCut && <button className="btn ghost block" style={{ marginTop: 10 }} onClick={() => makeVideo(false)}>⚡ Make a short Status cut (~{statusSeconds}s)</button>}
            <button className="btn ghost block" style={{ marginTop: 10 }} disabled={!slidesReady} onClick={async () => done(await shareFiles(slides.map((x) => x.file)))}>
              {!slidesReady ? `Preparing photos… ${slides.length}/${expected}` : canShare ? `🖼️ Share the full story as ${slides.length} photos` : `⬇️ Save the full story as ${slides.length} photos`}
            </button>
            {!spicy && <p className="small muted" style={{ marginTop: 10 }}>Your most used words{theme.id === 'couples' ? ' and After dark are' : ' are'} left out. Turn on 🌶️ Spicy at the top to include them.</p>}
          </>
        )}
        {recording && (
          <div style={{ marginTop: 14 }}>
            <div className="progress"><div style={{ width: `${Math.round(progress * 100)}%` }} /></div>
            <p className="small muted" style={{ marginTop: 10 }}>Making your {recording === 'full' ? 'full story' : 'Status'} video… {Math.round(progress * 100)}%. Keep this screen open.</p>
          </div>
        )}
        {video && (
          <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <video src={video.url} controls playsInline className="video-preview" />
            <button className="btn block" onClick={async () => done(await shareFiles([video.file]))}>
              {canShareFiles([video.file]) ? '📲 Share video to Status or a chat' : '⬇️ Save video'}
            </button>
            <button className="btn ghost block" onClick={() => { URL.revokeObjectURL(video.url); setVideo(null); }}>↺ Make a different video</button>
            {canShareFiles([video.file]) && <button className="btn ghost block" onClick={() => { downloadFile(video.file); done('downloaded'); }}>⬇️ Save video</button>}
          </div>
        )}
      </section>

      <h2 className="kicker center" style={{ margin: '8px 0 0' }}>🪪 Or just the summary card</h2>

      <div className="card-preview">
        {preview ? <img src={preview} alt="Your Chat Wrapped story card" /> : <div style={{ display: 'grid', placeItems: 'center', height: '100%' }}><div className="spinner" /></div>}
      </div>



      <button className="btn block" disabled={!file} onClick={async () => done(await shareFiles([file]))}>
        {canShare ? '📲 Share card to Status or a chat' : '⬇️ Save card'}
      </button>
      {canShare && <button className="btn ghost block" disabled={!file} onClick={() => { downloadFile(file); done('downloaded'); }}>⬇️ Save card</button>}
      {note && <p className="small center" role="status">{note}</p>}
      <p className="small muted center">In the share menu pick <b>WhatsApp</b>, then <b>My Status</b> or any chat. Instagram Stories works too.</p>

      {/* ---------- Single slides ---------- */}
      <section className="card">
        <h2 className="kicker" style={{ margin: 0 }}>🖼️ Share any slide</h2>
        <p className="small muted" style={{ margin: '10px 0 14px' }}>Tap a slide to share just that one.</p>
        <div className="slide-grid">
          {slides.map((s) => (
            <button key={s.id} aria-label={`${shareLabel} slide ${s.id}`} onClick={async () => done(await shareFiles([s.file]))}>
              <img src={s.url} alt="" />
            </button>
          ))}
          {slides.length === 0 && <div className="spinner" style={{ margin: '10px auto', gridColumn: '1 / -1' }} />}
        </div>
        {slidesReady && (
          <button className="btn ghost block" style={{ marginTop: 14 }} onClick={async () => done(await shareFiles(slides.map((s) => s.file)))}>
            {canShare ? `📲 Share all ${slides.length} slides` : `⬇️ Save all ${slides.length} slides`}
          </button>
        )}
      </section>

      <div className="card center">
        <p className="lead" style={{ fontSize: 17 }}>Get your friends and family on it 👇</p>
        <button className="btn ghost block" style={{ marginTop: 12 }} onClick={invite}>💬 Invite on WhatsApp</button>
      </div>

      <button className="back" style={{ alignSelf: 'center' }} onClick={onStartOver}>Wrap another chat (this one is forgotten)</button>
    </div>
  );
}
