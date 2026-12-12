'use client';
// The story, beat by beat. A beat only appears when the chat has enough data for it.
import { num, pct, shortDate, longDate, hourLabel, duration, who, whoLower, wordsAsBooks, weekday, monthName, shortName } from '@/lib/format';
import { archetype, vibeScore, awards, quiz, vibeMeters } from '@/lib/stats/insights';
import { titleFor } from './PackRip';
import { slideFor } from '@/lib/share/slides';
import { Counter, SplitBar, Clock, Calendar, Quiz } from './bits';

const d = (s) => ({ '--d': `${s}s` });

export function buildBeats({ stats, me, theme, chatName }) {
  const beats = stats.isGroup || stats.people.length > 2
    ? squadBeats({ stats, me, theme, chatName })
    : duoBeats({ stats, me, theme, chatName });
  // Each beat also gets a shareable slide (same content, real names, drawn on a canvas).
  return beats.map((b) => ({ ...b, slide: slideFor(b.id, { stats, theme, chatName }) }));
}

// ---------- shared beats ----------
function introBeat(stats, me, theme, chatName, subtitle) {
  const { period } = stats;
  return {
    id: 'intro', ms: 4500,
    render: () => (
      <div className="center">
        <div className="pop" style={{ fontSize: 72 }}>{theme.emoji}</div>
        <div className="kicker r" style={d(0.2)}>{period.year ? `${period.year} wrapped` : 'All-time wrapped'}</div>
        <h1 className="display big r" style={{ ...d(0.35), marginTop: 10 }}>{titleFor(stats, me, chatName)}</h1>
        <p className="lead r" style={{ ...d(0.6), marginTop: 14 }}>{subtitle}</p>
        <p className="small muted r" style={{ ...d(0.8), marginTop: 10 }}>{shortDate(period.first, true)} → {shortDate(period.last, true)}</p>
      </div>
    ),
  };
}

function totalBeat(stats, label) {
  const t = stats.totals;
  const perDay = t.messages / Math.max(1, stats.period.spanDays);
  return {
    id: 'total',
    render: () => (
      <div>
        <div className="kicker r">{label}</div>
        <div className="display huge accent r" style={d(0.15)}><Counter value={t.messages} /></div>
        <p className="lead r" style={d(0.4)}>messages. That&apos;s about <b>{num(Math.max(1, perDay))} a day</b>.</p>
        <p className="lead r muted" style={{ ...d(0.9), marginTop: 18 }}>{num(t.words)} words. {wordsAsBooks(t.words)}</p>
      </div>
    ),
  };
}

function clockBeat(stats, series, colors, line) {
  if (stats.peakHour == null) return null;
  return {
    id: 'clock',
    render: () => (
      <div>
        <div className="kicker r">Your clock</div>
        <h2 className="display big r" style={{ ...d(0.1), margin: '10px 0 18px' }}>
          Prime time: <span className="accent">{hourLabel(stats.peakHour)}</span>
        </h2>
        <Clock series={series} colors={colors} />
        <p className="lead r" style={{ ...d(0.8), marginTop: 18 }}>{line}</p>
      </div>
    ),
  };
}

function busiestBeat(stats, line) {
  if (!stats.busiestDay || stats.busiestDay.count < 10) return null;
  return {
    id: 'busiest',
    render: () => (
      <div>
        <div className="kicker r">Your biggest day</div>
        <h2 className="display big r" style={{ ...d(0.15), marginTop: 10 }}>{longDate(stats.busiestDay.date)}</h2>
        <div className="display huge accent2 pop" style={d(0.5)}><Counter value={stats.busiestDay.count} /></div>
        <p className="lead r" style={d(0.8)}>messages in one day. {line}</p>
      </div>
    ),
  };
}

function calendarBeat(stats, theme, line) {
  const s = stats.longestStreak;
  if (!stats.period.first) return null;
  return {
    id: 'calendar', ms: 7500,
    render: () => (
      <div>
        <div className="kicker r">Showing up</div>
        <h2 className="display big r" style={{ ...d(0.1), margin: '10px 0 16px' }}>
          <span className="accent"><Counter value={stats.totals.activeDays} /></span> days talking
        </h2>
        <Calendar calendar={stats.calendar} first={stats.period.first} last={stats.period.last} color={theme.accent} />
        {s.days >= 2 && (
          <p className="lead r" style={{ ...d(1), marginTop: 18 }}>
            Longest streak: <b>{s.days} days in a row</b> ({shortDate(s.from)} – {shortDate(s.to)}). {line}
          </p>
        )}
      </div>
    ),
  };
}

function vibeBeat(stats, theme) {
  const v = vibeMeters(stats, theme.id);
  if (!v) return null;
  const [c0, c1, c2] = v.aura.colors;
  return {
    id: 'vibe', ms: 8500,
    render: () => (
      <div>
        <div className="kicker r">The vibe check</div>
        <div className="aura-row r" style={d(0.2)}>
          <div className="aura" style={{ '--a': c0, '--b': c1, '--c': c2 }} aria-hidden="true"><i /></div>
          <div>
            <div className="small muted">Your chat&apos;s aura</div>
            <h2 className="display" style={{ fontSize: 38, lineHeight: 1 }}>{v.aura.name}</h2>
            <div className="chem">Chemistry <b><Counter value={v.chemistry} ms={1600} /></b>/100</div>
          </div>
        </div>
        <div className="meters">
          {v.meters.map((m, k) => (
            <div key={m.id} className="meter r" style={d(0.6 + k * 0.35)}>
              <div className="meter-top"><span>{m.emoji} {m.label}</span><b><Counter value={m.score} ms={1300} /><i>/100</i></b></div>
              <div className="meter-track"><span style={{ '--w': `${m.score}%`, '--d': `${0.8 + k * 0.35}s`, background: `linear-gradient(90deg, ${c0}, ${c1}, ${c2})` }} /></div>
              <div className="meter-line">{m.line}</div>
            </div>
          ))}
        </div>
        {v.lead && <p className="lead r" style={{ ...d(1.9), marginTop: 14 }}><b>{who(v.lead)}</b> brings most of the {v.top.label.toLowerCase()} energy. {v.top.emoji}</p>}
      </div>
    ),
  };
}

function signatureBeat(stats, title) {
  const words = stats.signatureWords.slice(0, 5);
  if (!words.length) return null;
  const sizes = [58, 44, 36, 30, 26];
  return {
    id: 'words',
    render: () => (
      <div>
        <div className="kicker r">{title}</div>
        <div className="words" style={{ marginTop: 20 }}>
          {words.map((w, k) => (
            <div key={w.word} className="pop" style={{ ...d(0.25 + k * 0.3), fontSize: sizes[k] }}>
              <span style={{ fontFamily: 'inherit', fontSize: 'inherit', opacity: 1, fontWeight: 800 }} className={k === 0 ? 'accent' : ''}>&ldquo;{w.word}&rdquo;</span>
              <span>{num(w.count)}×</span>
            </div>
          ))}
        </div>
        <p className="small muted r" style={{ ...d(1.8), marginTop: 22 }}>Only you can see this. It&apos;s not on the share card unless you turn on Spicy.</p>
      </div>
    ),
  };
}

function naijaBeat(stats) {
  const w = stats.naijaWord;
  if (!w || w.count < 5) return null;
  return {
    id: 'naija', ms: 5000,
    render: () => (
      <div className="center">
        <div className="kicker r">Certified Naija chat 🇳🇬</div>
        <div className="display huge accent pop" style={{ ...d(0.2), marginTop: 10 }}>&ldquo;{w.key}&rdquo;</div>
        <p className="lead r" style={d(0.6)}>showed up <b>{num(w.count)} times</b>. No wahala.</p>
      </div>
    ),
  };
}

function archetypeBeat(stats, extra) {
  const a = archetype(stats);
  return {
    id: 'archetype', ms: 7500,
    render: () => (
      <div className="center">
        <div className="kicker r">{stats.isGroup ? 'Your group is' : 'You two are'}</div>
        <div className="pop" style={{ ...d(0.3), fontSize: 96, marginTop: 6 }}>{a.emoji}</div>
        <h2 className="display big accent r" style={d(0.6)}>{a.title}</h2>
        <p className="lead r" style={{ ...d(0.9), marginTop: 12 }}>{a.line}</p>
        {extra}
      </div>
    ),
  };
}

function finaleBeat(stats, theme, headline) {
  return {
    id: 'finale', ms: 9000,
    render: () => (
      <div>
        <div className="kicker r">{stats.period.year ? `That was ${stats.period.year}` : 'That was your story so far'}</div>
        <h2 className="display big r" style={{ ...d(0.2), marginTop: 12 }}>{headline}</h2>
        <p className="lead r" style={{ ...d(0.8), marginTop: 18 }}>{theme.finale}</p>
        <p className="small muted r" style={{ ...d(1.6), marginTop: 26 }}>Tap to get your card →</p>
      </div>
    ),
  };
}

// ---------- duo ----------
function duoBeats({ stats, me, theme, chatName }) {
  const [p0, p1] = stats.people;
  // Put "you" on the left when we know who you are.
  const [A, B] = p1 && p1.key === me ? [p1, p0] : [p0, p1];
  const colors = [theme.accent, theme.accent2];
  const v = (p, you, them) => (p.key === me ? you : them); // verb agreement for "You"
  const nA = who(A, me);
  const nB = B ? who(B, me) : '';
  const t = stats.totals;
  const beats = [];

  beats.push(introBeat(stats, me, theme, chatName, theme.id === 'couples' ? 'Your love story, in messages.' : 'Your year, in receipts.'));
  beats.push(totalBeat(stats, theme.id === 'couples' ? 'You sent each other' : 'Between you two'));

  if (B) {
    const diff = Math.abs(A.share - B.share);
    const top = A.share >= B.share ? A : B;
    beats.push({
      id: 'balance',
      render: () => (
        <div>
          <div className="kicker r">Who carried the chat?</div>
          <h2 className="display big r" style={{ ...d(0.1), margin: '10px 0 22px' }}>
            {diff < 0.06 ? 'Perfectly balanced.' : <><span className="accent">{who(top, me)}</span> did the heavy lifting.</>}
          </h2>
          <SplitBar left={{ share: A.share, label: `${nA} · ${num(A.msgs)}` }} right={{ share: B.share, label: `${nB} · ${num(B.msgs)}` }} colors={colors} />
          <p className="lead r" style={{ ...d(1), marginTop: 20 }}>
            {diff < 0.06 ? 'As all things should be. ⚖️' : diff > 0.3 ? `${who(top === A ? B : A, me)} ${v(top === A ? B : A, 'have', 'has')} some catching up to do. 😅` : 'Close, but not quite even.'}
          </p>
        </div>
      ),
    });

    if (t.sessions >= 4) {
      const starter = A.starts >= B.starts ? A : B;
      const close = Math.abs(A.startShare - B.startShare) < 0.12;
      beats.push({
        id: 'starter',
        render: () => (
          <div>
            <div className="kicker r">Who texts first?</div>
            <h2 className="display huge accent pop" style={{ ...d(0.25), marginTop: 10 }}>{who(starter, me)}</h2>
            <p className="lead r" style={d(0.6)}>started <b>{pct(starter.startShare)}</b> of your {num(t.sessions)} conversations.</p>
            <p className="lead r muted" style={{ ...d(1.1), marginTop: 14 }}>
              {close ? 'You both reach out. That\'s the dream. 🤝' : `${who(starter === A ? B : A, me)} ${v(starter === A ? B : A, 'wait', 'waits')} to be texted first. We see you. 👀`}
            </p>
          </div>
        ),
      });
    }

    if (A.replyMedianSec != null && B.replyMedianSec != null) {
      const fast = A.replyMedianSec <= B.replyMedianSec ? A : B;
      const slow = fast === A ? B : A;
      beats.push({
        id: 'reply',
        render: () => (
          <div>
            <div className="kicker r">Reply speed</div>
            <h2 className="display big r" style={{ ...d(0.1), margin: '10px 0 20px' }}>Usually answers in…</h2>
            <div className="vs">
              {[A, B].map((p, k) => (
                <div key={p.key} className="pop" style={d(0.35 + k * 0.25)}>
                  <div className="n">{who(p, me)}</div>
                  <div className="v" style={{ color: colors[k] }}>{duration(p.replyMedianSec)}</div>
                </div>
              ))}
            </div>
            <p className="lead r" style={{ ...d(1), marginTop: 20 }}>
              {slow.replyMedianSec / Math.max(1, fast.replyMedianSec) < 1.5
                ? 'Same energy. Love to see it.'
                : `${who(fast, me)} ${v(fast, 'reply', 'replies')} like the phone is glued to ${v(fast, 'your', 'their')} hand. ${who(slow, me)}… ${v(slow, 'take', 'takes')} ${v(slow, 'your', 'their')} time.`}
            </p>
          </div>
        ),
      });
    }
  }

  beats.push(clockBeat(stats, B ? [A.hours, B.hours] : [A.hours], colors,
    t.nightShare >= 0.1 ? `${pct(t.nightShare)} of your messages were sent between midnight and 5am. Go to sleep! 🦉`
      : stats.peakWeekday != null ? `${weekday(stats.peakWeekday)} is your day.` : ''));

  beats.push(busiestBeat(stats, 'What happened that day? 👀'));
  beats.push(calendarBeat(stats, theme, theme.id === 'couples' ? 'Can\'t keep away. 💞' : 'Real ones stay.'));

  if (stats.longestGap && stats.longestGap.days >= 3) {
    beats.push({
      id: 'gap', ms: 5500,
      render: () => (
        <div>
          <div className="kicker r">The quiet spell</div>
          <h2 className="display big r" style={{ ...d(0.1), marginTop: 10 }}><span className="accent2">{stats.longestGap.days} days</span> of silence</h2>
          <p className="lead r" style={d(0.5)}>{shortDate(stats.longestGap.from)} – {shortDate(stats.longestGap.to)}. Then you picked up right where you left off.</p>
        </div>
      ),
    });
  }

  if (B && (A.topEmojis.length || B.topEmojis.length)) {
    beats.push({
      id: 'emoji',
      render: () => (
        <div>
          <div className="kicker r">In emoji</div>
          <h2 className="display big r" style={{ ...d(0.1), margin: '10px 0 20px' }}>{num(t.emojis)} emoji sent</h2>
          <div className="vs">
            {[A, B].map((p, k) => (
              <div key={p.key} className="pop" style={d(0.4 + k * 0.3)}>
                <div className="n">{who(p, me)}</div>
                <div className="em">{p.topEmojis.map((e) => e.key).join('') || '🫥'}</div>
              </div>
            ))}
          </div>
        </div>
      ),
    });
  }

  // Love / friendship language
  if (B) {
    const tiles = [];
    const both = (k) => A[k] + B[k];
    if (both('gm') >= 3) tiles.push(['☀️', both('gm'), 'good mornings']);
    if (both('gn') >= 3) tiles.push(['🌙', both('gn'), 'good nights']);
    if (theme.showLove && both('love') >= 1) tiles.push(['❤️', both('love'), '"I love you"s']);
    if (both('miss') >= 1) tiles.push(['🥺', both('miss'), '"miss you"s']);
    if (theme.showLove && both('pet') >= 3) tiles.push(['🍯', both('pet'), 'pet names']);
    if (both('thanks') >= 3) tiles.push(['🙏', both('thanks'), 'thank yous']);
    if (both('sorry') >= 2) tiles.push(['🫶', both('sorry'), 'sorrys']);
    if (tiles.length >= 2) {
      const lover = theme.showLove && both('love') >= 2 ? (A.love >= B.love ? A : B) : null;
      beats.push({
        id: 'language',
        render: () => (
          <div>
            <div className="kicker r">{theme.showLove ? 'Your love language' : 'Your friendship language'}</div>
            <div className="tiles" style={{ marginTop: 16 }}>
              {tiles.slice(0, 4).map(([e, v, l], k) => (
                <div key={l} className="tile pop" style={d(0.2 + k * 0.2)}><div style={{ fontSize: 26 }}>{e}</div><b><Counter value={v} /></b><span>{l}</span></div>
              ))}
            </div>
            {lover && <p className="lead r" style={{ ...d(1.2), marginTop: 18 }}><b>{who(lover, me)}</b> said it first and said it most. 💌</p>}
          </div>
        ),
      });
    }
  }

  if (B && A.laughsCaused + B.laughsCaused >= 5) {
    const funny = A.laughsCaused >= B.laughsCaused ? A : B;
    const other = funny === A ? B : A;
    beats.push({
      id: 'laugh',
      render: () => (
        <div>
          <div className="kicker r">The laugh meter 😂</div>
          <h2 className="display big r" style={{ ...d(0.1), marginTop: 10 }}>
            <span className="accent">{who(funny, me)}</span> {funny.key === me ? 'are' : 'is'} the funny one.
          </h2>
          <p className="lead r" style={{ ...d(0.5), marginTop: 12 }}>
            {who(funny, me)} made {whoLower(other, me)} laugh <b>{num(funny.laughsCaused)} times</b>. {who(other, me)} got <b>{num(other.laughsCaused)}</b> back.
          </p>
          <p className="lead r muted" style={{ ...d(1), marginTop: 12 }}>{num(t.laughs)} &quot;lol&quot;s, &quot;haha&quot;s and 😂s in total.</p>
        </div>
      ),
    });
  }

  // Media & mysteries
  {
    const tiles = [];
    if (t.mediaTypesKnown) {
      if (t.voiceNotes) tiles.push(['🎙️', t.voiceNotes, 'voice notes']);
      if (t.images) tiles.push(['📸', t.images, 'photos']);
      if (t.stickers) tiles.push(['🧸', t.stickers, 'stickers']);
      if (t.videos) tiles.push(['🎬', t.videos, 'videos']);
    } else if (t.media) tiles.push(['📸', t.media, 'photos, videos & voice notes']);
    if (t.calls) tiles.push(['📞', t.calls, 'calls']);
    if (t.deleted) tiles.push(['🫣', t.deleted, 'deleted messages']);
    if (t.links) tiles.push(['🔗', t.links, 'links']);
    if (tiles.length >= 2) {
      beats.push({
        id: 'media',
        render: () => (
          <div>
            <div className="kicker r">More than words</div>
            <div className="tiles" style={{ marginTop: 16 }}>
              {tiles.slice(0, 4).map(([e, v, l], k) => (
                <div key={l} className="tile pop" style={d(0.2 + k * 0.2)}><div style={{ fontSize: 26 }}>{e}</div><b><Counter value={v} /></b><span>{l}</span></div>
              ))}
            </div>
            {t.deleted >= 3 && <p className="lead r" style={{ ...d(1.2), marginTop: 18 }}>{num(t.deleted)} messages deleted. We&apos;ll never know. 🤐</p>}
          </div>
        ),
      });
    }
  }

  beats.push(signatureBeat(stats, theme.id === 'couples' ? 'Your most used words' : 'Your chat\'s most used words'));
  beats.push(vibeBeat(stats, theme));
  beats.push(naijaBeat(stats));

  const qs = B ? quiz(stats, 3) : [];
  if (qs.length >= 2) {
    const ordered = stats.people.slice(0, 2);
    beats.push({
      id: 'quiz', interactive: true,
      render: ({ next }) => <Quiz items={qs} names={ordered.map((p) => who(p, me))} keys={ordered.map((p) => p.key)} onDone={next} />,
    });
  }

  const vibe = B ? vibeScore(stats) : null;
  beats.push(archetypeBeat(stats, vibe != null && (
    <div className="card r" style={{ ...d(1.3), marginTop: 22 }}>
      <div className="kicker">Vibe check (for fun)</div>
      <div className="display big accent2" style={{ marginTop: 6 }}>{vibe}%</div>
      <div className="small muted">Based on your shared hours, balance and reply speed.</div>
    </div>
  )));

  beats.push(finaleBeat(stats, theme, <>You showed up for each other on <span className="accent">{num(t.activeDays)} days</span>.</>));

  return beats.filter(Boolean).map((b, k) => ({ ...b, bg: k }));
}

// ---------- squad / family ----------
function squadBeats({ stats, me, theme, chatName }) {
  const t = stats.totals;
  const people = stats.people;
  const beats = [];
  const name = (p) => who(p, me);

  beats.push(introBeat(stats, me, theme, chatName, `${people.length} people. One chat. Let's see who really runs it.`));
  beats.push(totalBeat(stats, theme.id === 'family' ? 'The family sent' : 'The squad sent'));

  const top = people.slice(0, 8);
  const max = top[0]?.msgs || 1;
  beats.push({
    id: 'leaderboard', ms: 8000,
    render: () => (
      <div>
        <div className="kicker r">The leaderboard</div>
        <h2 className="display mid r" style={{ ...d(0.1), margin: '10px 0 18px' }}>Who talks the most?</h2>
        <div className="rank">
          {top.map((p, k) => (
            <div key={p.key} className="rank-row r" style={d(0.2 + k * 0.12)}>
              <span><b>{k + 1}.</b> {name(p)}</span><span className="muted">{num(p.msgs)}</span>
              <div className="bar"><i style={{ width: `${(p.msgs / max) * 100}%`, background: k === 0 ? theme.accent : theme.accent2, animationDelay: `${0.3 + k * 0.12}s` }} /></div>
            </div>
          ))}
        </div>
      </div>
    ),
  });

  beats.push(clockBeat(stats, [stats.hours], [theme.accent],
    t.nightShare >= 0.08 ? `${pct(t.nightShare)} of messages landed between midnight and 5am. Who's awake?! 🦉`
      : stats.peakWeekday != null ? `${weekday(stats.peakWeekday)}s are the loudest.` : ''));
  beats.push(busiestBeat(stats, 'Something big went down. 👀'));
  if (stats.busiestMonth) {
    beats.push({
      id: 'month', ms: 4500,
      render: () => (
        <div className="center">
          <div className="kicker r">Loudest month</div>
          <h2 className="display big accent pop" style={{ ...d(0.2), marginTop: 10 }}>{monthName(stats.busiestMonth.month)}</h2>
          <p className="lead r" style={d(0.5)}>{num(stats.busiestMonth.count)} messages.</p>
        </div>
      ),
    });
  }
  beats.push(calendarBeat(stats, theme, 'This group does not rest.'));

  // Awards: three per beat.
  const list = awards(stats);
  for (let k = 0; k < list.length; k += 3) {
    const chunk = list.slice(k, k + 3);
    beats.push({
      id: `awards-${k}`, ms: 7000,
      render: () => (
        <div>
          <div className="kicker r">🏆 The awards{k ? ' (continued)' : ''}</div>
          <div className="list" style={{ marginTop: 16, gap: 10 }}>
            {chunk.map((a, j) => (
              <div key={a.id} className="award pop" style={d(0.3 + j * 0.45)}>
                <span className="e">{a.emoji}</span>
                <span>
                  <div className="t">{a.title}</div>
                  <div className="n">{a.key === me ? 'You!' : shortName(a.name)}</div>
                  <div className="s">{awardDetail(a)}</div>
                </span>
              </div>
            ))}
          </div>
        </div>
      ),
    });
  }

  if (stats.bestDuo && stats.bestDuo.count >= 10) {
    const [a, b] = stats.bestDuo.keys.map((k) => people.find((p) => p.key === k));
    if (a && b) {
      beats.push({
        id: 'duo',
        render: () => (
          <div className="center">
            <div className="kicker r">The duo within the group</div>
            <div className="pop" style={{ ...d(0.2), fontSize: 64 }}>👯</div>
            <h2 className="display big accent r" style={d(0.4)}>{name(a)} &amp; {name(b)}</h2>
            <p className="lead r" style={{ ...d(0.7), marginTop: 12 }}>replied to each other <b>{num(stats.bestDuo.count)} times</b>. Get a room. Or a DM.</p>
          </div>
        ),
      });
    }
  }

  if (stats.topEmojis.length >= 3) {
    beats.push({
      id: 'emoji', ms: 5000,
      render: () => (
        <div className="center">
          <div className="kicker r">The group in emoji</div>
          <div className="pop" style={{ ...d(0.3), fontSize: 64, letterSpacing: 6, marginTop: 14 }}>{stats.topEmojis.map((e) => e.key).join('')}</div>
          <p className="lead r" style={{ ...d(0.8), marginTop: 14 }}>{num(t.emojis)} emoji in total.</p>
        </div>
      ),
    });
  }

  beats.push(signatureBeat(stats, 'The group\'s most used words'));
  beats.push(vibeBeat(stats, theme));
  beats.push(naijaBeat(stats));
  beats.push(archetypeBeat(stats, null));
  beats.push(finaleBeat(stats, theme, <><span className="accent">{num(t.activeDays)} days</span> of noise, together.</>));

  return beats.filter(Boolean).map((b, k) => ({ ...b, bg: k }));
}

export function awardDetail(a) {
  if (a.fmt === 'pct') return `${pct(a.value)} of messages after midnight`;
  if (a.fmt === 'secNeg') return `replies in ${duration(-a.value)}`;
  return `${num(a.value)} ${a.unit}`;
}
