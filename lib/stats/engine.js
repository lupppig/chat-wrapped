// lib/stats/engine.js
// Streaming stats for one chat (1:1 or group). Pure JS: runs in a Web Worker or in Node tests.
//
//   const s = createStats({ year: '2026' });     // or year: null for all time
//   parser = createParser({ dateOrder, onRecord: s.push });
//   ...feed lines...
//   const result = s.result();                    // counts only, no message text
//
// PRIVACY: message text is looked at inside push() and then dropped. The result holds counts,
// dates, emoji and a handful of frequent single words (the "signature words"). Nothing else.

import {
  LAUGH, LAUGH_EMOJI, PET_NAMES, FLIRTY, FLIRTY_EMOJI, CHEERFUL, CHEERFUL_EMOJI, SPICY, SPICY_EMOJI, GOOD_MORNING, GOOD_NIGHT, LOVE, MISS, SORRY, THANKS, LINK, CALL,
  EMOJI, STOPWORDS, NAIJA_WORDS, GREETING_MAX_WORDS, countMatches,
} from './keywords.js';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
export const SESSION_GAP_MS = 6 * HOUR;   // silence that starts a new conversation
export const DOUBLE_TEXT_GAP_MS = 15 * MIN; // same person again after this long, no reply = double text
const LAUGH_WINDOW_MS = 10 * MIN;
const PAIR_WINDOW_MS = 10 * MIN;
const BUCKET_MS = 10_000;                  // reply-time histogram: 10 s buckets up to 6 h
const BUCKETS = SESSION_GAP_MS / BUCKET_MS;
const WORD_MAP_LIMIT = 150_000;

const NAIJA_SINGLE = new Set(NAIJA_WORDS.filter((w) => !w.includes(' ')));

function newPerson(key, name) {
  return {
    key, name, msgs: 0, texts: 0, words: 0, media: 0, mediaTypes: {}, deleted: 0, edited: 0,
    links: 0, questions: 0, long: 0, oneWord: 0, emojiCount: 0, emojis: new Map(),
    laughs: 0, laughsCaused: 0, pet: 0, gm: 0, gn: 0, love: 0, miss: 0, sorry: 0, thanks: 0, flirty: 0, cheerful: 0, spicy: 0,
    starts: 0, doubles: 0, replies: 0, replyHist: new Uint32Array(BUCKETS), night: 0, calls: 0,
    hours: new Array(24).fill(0),
  };
}

const weekdayOf = (date) => new Date(`${date}T00:00:00Z`).getUTCDay();
const dayNumber = (date) => Math.round(Date.parse(`${date}T00:00:00Z`) / DAY);

function topN(map, n) {
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([key, count]) => ({ key, count }));
}

function medianFromHist(hist, total) {
  if (total < 5) return null;
  const half = total / 2;
  let acc = 0;
  for (let i = 0; i < hist.length; i++) {
    acc += hist[i];
    if (acc >= half) return i * (BUCKET_MS / 1000) + 5;
  }
  return null;
}

function argMax(arr) {
  let best = -1, bestV = 0;
  arr.forEach((v, i) => { if (v > bestV) { bestV = v; best = i; } });
  return best === -1 ? null : best;
}

export function createStats({ year = null } = {}) {
  const people = new Map();
  const days = new Map();
  const months = new Map();
  const hours = new Array(24).fill(0);
  const weekdays = new Array(7).fill(0);
  const emojis = new Map();
  const words = new Map();
  const naija = new Map();
  const pairs = new Map();
  let first = null, last = null;
  let recent = []; // last two messages: { key, ts }
  let session = null;
  let longestSession = null;
  let longestGap = null;
  let sessions = 0;
  let calls = 0;

  const person = (r) => {
    let p = people.get(r.senderKey);
    if (!p) { p = newPerson(r.senderKey, r.sender); people.set(r.senderKey, p); }
    return p;
  };

  const closeSession = () => {
    if (!session) return;
    const minutes = Math.round((session.endTs - session.startTs) / MIN);
    if (!longestSession || session.count > longestSession.msgs) {
      longestSession = { msgs: session.count, minutes, date: session.date };
    }
  };

  function analyseText(p, text) {
    p.texts++;
    const tokens = text.split(/\s+/).filter(Boolean);
    const n = tokens.length;
    p.words += n;
    if (n >= 40) p.long++;
    if (n === 1) p.oneWord++;
    if (text.includes('?')) p.questions++;
    if (LINK.test(text)) p.links++;

    EMOJI.lastIndex = 0;
    let m;
    while ((m = EMOJI.exec(text))) {
      p.emojiCount++;
      p.emojis.set(m[0], (p.emojis.get(m[0]) || 0) + 1);
      emojis.set(m[0], (emojis.get(m[0]) || 0) + 1);
    }

    const laughed = LAUGH.test(text) || LAUGH_EMOJI.test(text);
    if (laughed) p.laughs++;
    p.pet += countMatches(PET_NAMES, text);
    if (n <= GREETING_MAX_WORDS) {
      if (GOOD_MORNING.test(text)) p.gm++;
      if (GOOD_NIGHT.test(text)) p.gn++;
    }
    p.love += countMatches(LOVE, text);
    p.miss += countMatches(MISS, text);
    if (FLIRTY.test(text) || FLIRTY_EMOJI.test(text)) p.flirty++;
    if (laughed || CHEERFUL.test(text) || CHEERFUL_EMOJI.test(text)) p.cheerful++;
    if (SPICY.test(text) || SPICY_EMOJI.test(text)) p.spicy++;
    if (SORRY.test(text)) p.sorry++;
    if (THANKS.test(text)) p.thanks++;

    const lower = text.toLowerCase();
    if (lower.includes('na wa')) naija.set('na wa', (naija.get('na wa') || 0) + 1);
    for (const raw of lower.match(/[\p{L}']+/gu) || []) {
      const w = raw.replace(/^'+|'+$/g, '');
      if (NAIJA_SINGLE.has(w)) naija.set(w, (naija.get(w) || 0) + 1);
      if (w.length < 3 || STOPWORDS.has(w)) continue;
      words.set(w, (words.get(w) || 0) + 1);
    }
    if (words.size > WORD_MAP_LIMIT) {
      for (const [k, v] of words) if (v <= 1) words.delete(k);
    }
    return laughed;
  }

  function push(r) {
    if (r.type !== 'message') return; // system lines (joins, renames) are not part of the story
    if (year && r.date.slice(0, 4) !== String(year)) return;

    const p = person(r);
    const isCall = r.kind === 'text' && CALL.test(r.text);
    if (isCall) { p.calls++; calls++; }

    // Conversation flow
    const prev = recent[recent.length - 1];
    if (!prev || r.ts - prev.ts >= SESSION_GAP_MS) {
      if (prev) {
        const gap = r.ts - prev.ts;
        if (!longestGap || gap > longestGap.ms) longestGap = { ms: gap, from: prev.date, to: r.date };
      }
      closeSession();
      sessions++;
      session = { startTs: r.ts, endTs: r.ts, count: 0, date: r.date };
      p.starts++;
    } else if (prev.key !== r.senderKey) {
      const gap = Math.max(0, r.ts - prev.ts);
      p.replyHist[Math.min(BUCKETS - 1, Math.floor(gap / BUCKET_MS))]++;
      p.replies++;
      if (gap <= PAIR_WINDOW_MS) {
        const pk = [prev.key, r.senderKey].sort().join('\u0000');
        pairs.set(pk, (pairs.get(pk) || 0) + 1);
      }
    } else if (r.ts - prev.ts >= DOUBLE_TEXT_GAP_MS) {
      p.doubles++;
    }
    session.count++;
    session.endTs = Math.max(session.endTs, r.ts);

    // Counts
    p.msgs++;
    p.hours[r.hour]++;
    if (r.hour < 5) p.night++;
    if (r.edited) p.edited++;
    if (r.kind === 'deleted') p.deleted++;
    if (r.kind === 'media') {
      p.media++;
      const t = r.mediaType || 'media';
      p.mediaTypes[t] = (p.mediaTypes[t] || 0) + 1;
    }
    let laughed = false;
    if ((r.kind === 'text' || r.kind === 'media') && r.text && !isCall) laughed = analyseText(p, r.text);

    // Who made whom laugh: a laugh right after someone else's message.
    if (laughed) {
      const target = [...recent].reverse().find((x) => x.key !== r.senderKey && r.ts - x.ts <= LAUGH_WINDOW_MS);
      if (target) people.get(target.key).laughsCaused++;
    }

    days.set(r.date, (days.get(r.date) || 0) + 1);
    months.set(r.month, (months.get(r.month) || 0) + 1);
    hours[r.hour]++;
    weekdays[weekdayOf(r.date)]++;
    if (!first || r.date < first) first = r.date;
    if (!last || r.date > last) last = r.date;

    recent.push({ key: r.senderKey, ts: r.ts, date: r.date });
    if (recent.length > 2) recent = recent.slice(-2);
  }

  function result() {
    closeSession();
    const list = [...people.values()];
    const total = list.reduce((a, p) => a + p.msgs, 0);
    const sum = (f) => list.reduce((a, p) => a + f(p), 0);
    const mediaOf = (t) => sum((p) => p.mediaTypes[t] || 0);

    // Streak and calendar
    const dates = [...days.keys()].sort();
    let streak = { days: 0, from: null, to: null };
    let runStart = 0;
    for (let i = 0; i < dates.length; i++) {
      if (i > 0 && dayNumber(dates[i]) - dayNumber(dates[i - 1]) !== 1) runStart = i;
      const len = i - runStart + 1;
      if (len > streak.days) streak = { days: len, from: dates[runStart], to: dates[i] };
    }
    const busiest = topN(days, 1)[0] ?? null;
    const busiestMonth = topN(months, 1)[0] ?? null;
    const spanDays = first ? dayNumber(last) - dayNumber(first) + 1 : 0;

    // Signature words: frequent, not a stopword, not anyone's name.
    const nameParts = new Set(list.flatMap((p) => p.name.toLowerCase().split(/[^\p{L}]+/u)).filter(Boolean));
    const signatureWords = [...words.entries()]
      .filter(([w, c]) => c >= 5 && !nameParts.has(w))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([word, count]) => ({ word, count }));

    const bestPair = topN(pairs, 1)[0];
    const bestDuo = bestPair ? { keys: bestPair.key.split('\u0000'), count: bestPair.count } : null;

    const nightTotal = sum((p) => p.night);
    const knownTypes = list.some((p) => Object.keys(p.mediaTypes).some((t) => t !== 'media'));

    return {
      schema: 'chatwrapped/1',
      period: { year: year ? String(year) : null, first, last, spanDays },
      isGroup: list.length > 2,
      totals: {
        messages: total,
        words: sum((p) => p.words),
        media: sum((p) => p.media),
        voiceNotes: mediaOf('audio'),
        images: mediaOf('image'),
        videos: mediaOf('video'),
        stickers: mediaOf('sticker'),
        mediaTypesKnown: knownTypes,
        deleted: sum((p) => p.deleted),
        calls,
        links: sum((p) => p.links),
        emojis: sum((p) => p.emojiCount),
        laughs: sum((p) => p.laughs),
        texts: sum((p) => p.texts),
        flirty: sum((p) => p.flirty),
        cheerful: sum((p) => p.cheerful),
        spicy: sum((p) => p.spicy),
        love: sum((p) => p.love + p.miss + p.pet),
        thanks: sum((p) => p.thanks),
        activeDays: days.size,
        sessions,
        nightShare: total ? nightTotal / total : 0,
      },
      people: list
        .map((p) => ({
          key: p.key,
          name: p.name,
          msgs: p.msgs,
          share: total ? p.msgs / total : 0,
          words: p.words,
          avgWords: p.texts ? p.words / p.texts : 0,
          media: p.media,
          voiceNotes: p.mediaTypes.audio || 0,
          images: p.mediaTypes.image || 0,
          stickers: p.mediaTypes.sticker || 0,
          videos: p.mediaTypes.video || 0,
          deleted: p.deleted,
          edited: p.edited,
          links: p.links,
          questions: p.questions,
          long: p.long,
          oneWord: p.oneWord,
          emojiCount: p.emojiCount,
          topEmojis: topN(p.emojis, 3),
          laughs: p.laughs,
          texts: p.texts,
          flirty: p.flirty,
          cheerful: p.cheerful,
          spicy: p.spicy,
          laughsCaused: p.laughsCaused,
          pet: p.pet,
          gm: p.gm,
          gn: p.gn,
          love: p.love,
          miss: p.miss,
          sorry: p.sorry,
          thanks: p.thanks,
          starts: p.starts,
          startShare: sessions ? p.starts / sessions : 0,
          doubles: p.doubles,
          replies: p.replies,
          replyMedianSec: medianFromHist(p.replyHist, p.replies),
          night: p.night,
          nightShare: p.msgs ? p.night / p.msgs : 0,
          calls: p.calls,
          hours: p.hours,
          peakHour: argMax(p.hours),
        }))
        .sort((a, b) => b.msgs - a.msgs),
      hours,
      weekdays,
      peakHour: argMax(hours),
      peakWeekday: argMax(weekdays),
      busiestDay: busiest ? { date: busiest.key, count: busiest.count } : null,
      busiestMonth: busiestMonth ? { month: busiestMonth.key, count: busiestMonth.count } : null,
      calendar: Object.fromEntries(days),
      longestStreak: streak,
      longestSession,
      longestGap: longestGap ? { days: Math.floor(longestGap.ms / DAY), from: longestGap.from, to: longestGap.to } : null,
      topEmojis: topN(emojis, 5),
      signatureWords,
      naijaWord: topN(naija, 1)[0] ?? null,
      bestDuo,
    };
  }

  return { push, result };
}

/** Quick first pass: who is in the chat and which years it covers. */
export function createScan() {
  const senders = new Map();
  const years = new Map();
  return {
    push(r) {
      if (r.type !== 'message') return;
      const s = senders.get(r.senderKey) ?? { key: r.senderKey, name: r.sender, count: 0 };
      s.count++;
      senders.set(r.senderKey, s);
      const y = r.date.slice(0, 4);
      years.set(y, (years.get(y) || 0) + 1);
    },
    result() {
      return {
        senders: [...senders.values()].sort((a, b) => b.count - a.count),
        years: [...years.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([y, count]) => ({ year: y, count })),
      };
    },
  };
}

/** "WhatsApp Chat with Tolu.txt" -> "Tolu" (also handles the zip name). */
export function chatNameFromFile(name = '') {
  const base = name.split(/[\\/]/).pop().replace(/\.(txt|zip)$/i, '');
  const m = /whatsapp chat (?:with|-)\s*(.+)$/i.exec(base);
  if (m) return m[1].replace(/\s*\(\d+\)$/, '').trim();
  if (/^_?chat$/i.test(base)) return null;
  return null;
}
