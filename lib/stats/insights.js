// lib/stats/insights.js
import { METER_LINES } from '../copy.js';
// Turns raw stats into the fun parts: archetypes, a vibe score, squad awards and quiz questions.
// Deterministic (same chat -> same story). No AI, no randomness.

const share = (n, d) => (d ? n / d : 0);

// Each archetype: how strongly the chat matches (1 = at threshold). Highest wins.
const DUO_ARCHETYPES = [
  { id: 'nightOwls', emoji: '🦉', title: 'The Night Owls', line: 'When the world sleeps, you two are just getting started. 👀',
    score: (s) => s.totals.nightShare / 0.2 },
  { id: 'voiceNote', emoji: '🎙️', title: 'Voice Note Diplomats', line: 'Why type when you can send a 4-minute voice note?',
    score: (s) => share(s.totals.voiceNotes, s.totals.messages) / 0.08 },
  { id: 'paragraph', emoji: '📜', title: 'Paragraph People', line: 'You don\'t text. You write letters.',
    score: (s) => avg(s.people.map((p) => p.avgWords)) / 12 },
  { id: 'memes', emoji: '🖼️', title: 'The Meme Exchange', line: 'Half your chat is pictures. The other half is reacting to them.',
    score: (s) => share(s.totals.media, s.totals.messages) / 0.2 },
  { id: 'gmClub', emoji: '🌅', title: 'Good Morning Club', line: 'Every day starts with each other.',
    score: (s) => share(sum(s.people, 'gm'), s.totals.activeDays) / 0.35 },
  { id: 'rapidFire', emoji: '⚡', title: 'Rapid Fire', line: 'Replies so fast it\'s basically a phone call.',
    score: (s) => { const m = avg(s.people.map((p) => p.replyMedianSec).filter((x) => x != null)); return m ? 90 / m : 0; } },
  { id: 'rideOrDie', emoji: '🔒', title: 'Ride or Die', line: 'Not a single week without each other.',
    score: (s) => Math.max(share(s.totals.activeDays, s.period.spanDays) / 0.8, s.longestStreak.days / 60) },
  { id: 'laughTrack', emoji: '😂', title: 'The Laugh Track', line: 'This chat is 40% jokes and 60% reacting to jokes.',
    score: (s) => share(s.totals.laughs, s.totals.messages) / 0.12 },
  { id: 'lovebirds', emoji: '😍', title: 'Certified Lovebirds', line: 'Sweet talk on tap. Your friends are sick of you (they\'re jealous).',
    score: (s) => share(s.totals.flirty, s.totals.texts) / 0.12 },
  { id: 'menaces', emoji: '😈', title: 'Menaces in Love', line: 'This chat needs a parental advisory sticker. We\'re not reading the rest.',
    score: (s) => share(s.totals.spicy, s.totals.texts) / 0.03 },
];

const GROUP_ARCHETYPES = [
  { id: 'nightOwls', emoji: '🦉', title: 'The Midnight Parliament', line: 'Important meetings held strictly after midnight.', score: (s) => s.totals.nightShare / 0.15 },
  { id: 'memes', emoji: '🖼️', title: 'The Meme Factory', line: 'Production never stops.', score: (s) => share(s.totals.media, s.totals.messages) / 0.2 },
  { id: 'laughTrack', emoji: '😂', title: 'The Comedy Club', line: 'Nobody here is serious. Ever.', score: (s) => share(s.totals.laughs, s.totals.messages) / 0.1 },
  { id: 'voiceNote', emoji: '🎙️', title: 'The Podcast', line: 'Voice notes longer than some movies.', score: (s) => share(s.totals.voiceNotes, s.totals.messages) / 0.06 },
  { id: 'alwaysOn', emoji: '📡', title: 'Always Online', line: 'This group simply does not sleep.', score: (s) => share(s.totals.activeDays, s.period.spanDays) / 0.85 },
  { id: 'balanced', emoji: '🤝', title: 'Everybody Talks', line: 'No passengers. Everyone pulls their weight.', score: (s) => evenness(s.people) / 0.75 },
];

const FALLBACK = { id: 'steady', emoji: '🌱', title: 'The Steady Ones', line: 'No drama, no gaps. Just always there.' };
const GROUP_FALLBACK = { id: 'steady', emoji: '🌱', title: 'The Family Table', line: 'Always room for one more.' };

function sum(list, k) { return list.reduce((a, p) => a + (p[k] || 0), 0); }
function avg(xs) { return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0; }
function evenness(people) {
  // Normalised entropy of message shares: 1 = perfectly even.
  const n = people.length;
  if (n < 2) return 0;
  const h = -people.reduce((a, p) => (p.share > 0 ? a + p.share * Math.log(p.share) : a), 0);
  return h / Math.log(n);
}

const COUPLES_ONLY = new Set(['lovebirds', 'menaces']);
export function archetype(stats, mode = 'couples') {
  const list = stats.isGroup ? GROUP_ARCHETYPES : DUO_ARCHETYPES.filter((a) => mode === 'couples' || !COUPLES_ONLY.has(a.id));
  const scored = list.map((a) => ({ ...a, s: a.score(stats) || 0 })).filter((a) => a.s >= 1).sort((a, b) => b.s - a.s);
  const pick = scored[0] ?? (stats.isGroup ? GROUP_FALLBACK : FALLBACK);
  const { score, s, ...rest } = pick;
  return { ...rest, runnerUp: scored[1]?.title ?? null };
}

function cosine(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return na && nb ? dot / Math.sqrt(na * nb) : 0;
}

/** For fun only. 60–100, never lower: this app is not here to break anyone up. */
export function vibeScore(stats) {
  const [a, b] = stats.people;
  if (!a || !b) return null;
  const clock = cosine(a.hours, b.hours);
  const balance = 1 - Math.abs(a.share - b.share);
  const ra = a.replyMedianSec, rb = b.replyMedianSec;
  const replies = ra && rb ? Math.min(ra, rb) / Math.max(ra, rb) : 0.5;
  const starts = 1 - Math.abs(a.startShare - b.startShare);
  const raw = 0.35 * clock + 0.25 * balance + 0.2 * replies + 0.2 * starts;
  return Math.round(60 + 40 * Math.min(1, Math.max(0, raw)));
}

// ---------- Squad awards ----------
const AWARDS = [
  { id: 'chatterbox', emoji: '🗣️', title: 'The Chatterbox', value: (p) => p.msgs, unit: 'messages', min: 1 },
  { id: 'nightOwl', emoji: '🦉', title: 'Night Owl', value: (p) => (p.msgs >= 20 ? p.nightShare : 0), unit: 'pct', min: 0.05, fmt: 'pct' },
  { id: 'reviver', emoji: '🧯', title: 'Chat Reviver', value: (p) => p.starts, unit: 'conversations started', min: 3 },
  { id: 'firstResponder', emoji: '⚡', title: 'First Responder', value: (p) => (p.replies >= 10 && p.replyMedianSec ? -p.replyMedianSec : -Infinity), unit: 'median reply', fmt: 'secNeg' },
  { id: 'comedian', emoji: '🎤', title: 'The Comedian', value: (p) => p.laughsCaused, unit: 'laughs caused', min: 3 },
  { id: 'hype', emoji: '😂', title: 'The Audience', value: (p) => p.laughs, unit: 'laughs sent', min: 5 },
  { id: 'voiceNote', emoji: '🎙️', title: 'Voice Note Champion', value: (p) => p.voiceNotes, unit: 'voice notes', min: 3 },
  { id: 'paparazzi', emoji: '📸', title: 'Paparazzi', value: (p) => p.images + p.videos, unit: 'photos & videos', min: 3 },
  { id: 'stickers', emoji: '🧸', title: 'Sticker Lord', value: (p) => p.stickers, unit: 'stickers', min: 3 },
  { id: 'essayist', emoji: '📜', title: 'The Essayist', value: (p) => p.long, unit: 'long messages', min: 2 },
  { id: 'emoji', emoji: '✨', title: 'Emoji Artist', value: (p) => p.emojiCount, unit: 'emoji', min: 10 },
  { id: 'deleter', emoji: '🫣', title: 'Most Mysterious', value: (p) => p.deleted, unit: 'deleted messages', min: 2 },
  { id: 'flirt', emoji: '😏', title: 'The Group Flirt', value: (p) => p.flirty, unit: 'flirty messages', min: 5, spicy: true },
  { id: 'spicy', emoji: '🌶️', title: 'Needs Supervision', value: (p) => p.spicy, unit: 'spicy messages', min: 3, spicy: true },
];

/** One award per category, at most two per person, so the glory is shared. */
export function awards(stats, mode) {
  const won = new Map();
  const out = [];
  const people = stats.people.filter((p) => p.msgs > 0);
  for (const a of AWARDS) {
    if (a.spicy && mode === 'family') continue; // keep the family chat clean
    const ranked = people.map((p) => ({ p, v: a.value(p) })).filter((x) => Number.isFinite(x.v) && (a.min == null || x.v >= a.min)).sort((x, y) => y.v - x.v);
    const winner = ranked.find((x) => (won.get(x.p.key) || 0) < 2);
    if (!winner) continue;
    won.set(winner.p.key, (won.get(winner.p.key) || 0) + 1);
    out.push({ id: a.id, emoji: a.emoji, title: a.title, key: winner.p.key, name: winner.p.name, value: winner.v, unit: a.unit, fmt: a.fmt });
  }
  // The quietest member gets a gentle award too.
  if (people.length >= 3) {
    const ghost = people[people.length - 1];
    out.push({ id: 'ghost', emoji: '👻', title: 'The Ghost', key: ghost.key, name: ghost.name, value: ghost.msgs, unit: 'messages. Reading everything, saying nothing' });
  }
  return out;
}

// ---------- Quiz: "who's more likely..." with a real answer ----------
const QUIZ = [
  { q: 'Who texts first more?', v: (p) => p.starts },
  { q: 'Who replies faster?', v: (p) => (p.replyMedianSec ? -p.replyMedianSec : null), fmt: 'sec' },
  { q: 'Who says sorry more?', v: (p) => p.sorry },
  { q: 'Who sends more voice notes?', v: (p) => p.voiceNotes },
  { q: 'Who\'s the bigger night owl?', v: (p) => p.night },
  { q: 'Who deletes more messages?', v: (p) => p.deleted },
  { q: 'Who double-texts more?', v: (p) => p.doubles },
  { q: 'Who makes the other laugh more?', v: (p) => p.laughsCaused },
  { q: 'Who uses more emoji?', v: (p) => p.emojiCount },
  { q: 'Who says "good morning" first more?', v: (p) => p.gm },
];

/** Up to `n` questions where the two people differ clearly. */
export function quiz(stats, n = 3) {
  const [a, b] = stats.people;
  if (!a || !b) return [];
  const out = [];
  for (const item of QUIZ) {
    const va = item.v(a), vb = item.v(b);
    if (va == null || vb == null) continue;
    const hi = Math.max(Math.abs(va), Math.abs(vb));
    if (hi === 0 || Math.abs(va - vb) / hi < 0.1) continue; // too close to be fun
    out.push({ q: item.q, answer: va > vb ? a.key : b.key, a: Math.abs(va), b: Math.abs(vb), fmt: item.fmt ?? 'num' });
    if (out.length >= n) break;
  }
  return out;
}

// ---------- Vibe meters ----------
// Each meter: share of text messages that hit a word list, squashed onto 0-100 with a soft curve,
// so a chat where 1 in 10 messages is flirty already reads as "very flirty".
const METERS = {
  flirty: { label: 'Flirty', emoji: '😘', k: 0.07, lines: METER_LINES.flirty },
  cheerful: { label: 'Cheerful', emoji: '☀️', k: 0.18, lines: METER_LINES.cheerful },
  spicy: { label: 'Spicy', emoji: '🌶️', k: 0.025, lines: METER_LINES.spicy },
  sweet: { label: 'Sweet', emoji: '🍯', k: 0.05, lines: METER_LINES.sweet },
  chaotic: { label: 'Chaotic', emoji: '🌀', k: 0.12, lines: METER_LINES.chaotic },
};
const AURAS = {
  flirty: { name: 'Rose quartz', colors: ['#ff5fa2', '#ffb3d1', '#9b5cff'] },
  cheerful: { name: 'Sunburst', colors: ['#ffd24d', '#ff8a3d', '#7cf0c8'] },
  spicy: { name: 'Ember', colors: ['#ff3b3b', '#ff9e2c', '#8a1fff'] },
  sweet: { name: 'Honey', colors: ['#ffc76b', '#ff86b4', '#fff0c2'] },
  chaotic: { name: 'Static', colors: ['#22e1ff', '#7c5cff', '#ff4d8d'] },
};
const METER_SETS = { couples: ['flirty', 'cheerful', 'spicy'], besties: ['cheerful', 'chaotic', 'spicy'], squad: ['chaotic', 'cheerful', 'spicy'], family: ['cheerful', 'sweet', 'chaotic'] };

function meterCount(id, t) {
  return id === 'sweet' ? t.love + t.thanks : id === 'chaotic' ? t.laughs : t[id] || 0;
}

/** Vibe meters for this chat. Returns null when there is too little text to judge. */
export function vibeMeters(stats, modeId = 'couples') {
  const t = stats.totals;
  if (!t.texts || t.texts < 50) return null;
  const ids = METER_SETS[modeId] || METER_SETS.couples;
  const meters = ids.map((id) => {
    const m = METERS[id];
    const rate = meterCount(id, t) / t.texts;
    const score = Math.max(3, Math.min(99, Math.round(100 * (1 - Math.exp(-rate / m.k)))));
    return { id, label: m.label, emoji: m.emoji, score, line: m.lines[score >= 67 ? 2 : score >= 34 ? 1 : 0] };
  });
  const top = meters.reduce((a, b) => (b.score > a.score ? b : a));
  const chemistry = Math.round(meters.reduce((a, m) => a + m.score, 0) / meters.length * 0.6 + 40);
  // Who brings the most of the top vibe (duo or group), by rate so chattier people don't win by volume.
  let lead = null;
  if (top.id !== 'sweet' && top.id !== 'chaotic') {
    const ranked = stats.people.filter((p) => p.texts >= 20).map((p) => ({ p, r: (p[top.id] || 0) / p.texts })).sort((a, b) => b.r - a.r);
    if (ranked.length >= 2 && ranked[0].r > ranked[1].r * 1.15) lead = ranked[0].p;
  }
  return { meters, top, aura: AURAS[top.id], chemistry: Math.min(99, chemistry), lead };
}

// ---------- After dark (couples only) ----------
const LATE_HOURS = [23, 0, 1, 2, 3];
const late = (p) => LATE_HOURS.reduce((a, h) => a + (p.hours?.[h] || 0), 0);

/** Cheeky couple superlatives. Each row only appears when there is enough to say. */
export function afterDark(stats) {
  const [A, B] = stats.people;
  if (!A || !B || stats.isGroup) return null;
  const rate = (p, k) => (p.texts ? (p[k] || 0) / p.texts : 0);
  const winner = (f) => (f(A) >= f(B) ? A : B);
  const lateTotal = late(A) + late(B);
  const rows = [];
  if (A.flirty + B.flirty >= 10) {
    const w = winner((p) => rate(p, 'flirty'));
    rows.push({ emoji: '😏', title: 'Chief Flirting Officer', key: w.key, name: w.name, detail: `${w.flirty.toLocaleString('en')} flirty messages` });
  }
  if (A.spicy + B.spicy >= 3) {
    const w = winner((p) => rate(p, 'spicy'));
    rows.push({ emoji: '🌶️', title: 'Brings the heat', key: w.key, name: w.name, detail: `${w.spicy.toLocaleString('en')} spicy messages` });
  }
  if (lateTotal >= 20) {
    const w = winner(late);
    rows.push({ emoji: '🦉', title: 'Late-night menace', key: w.key, name: w.name, detail: `${late(w).toLocaleString('en')} texts after 11pm` });
  }
  if (A.love + A.miss + A.pet + B.love + B.miss + B.pet >= 5) {
    const w = winner((p) => p.love + p.miss + p.pet);
    rows.push({ emoji: '🥺', title: 'Most down bad', key: w.key, name: w.name, detail: `${(w.love + w.miss + w.pet).toLocaleString('en')} "miss you"s, "love you"s & pet names` });
  }
  if (rows.length < 2) return null;
  const lateShare = stats.totals.messages ? lateTotal / stats.totals.messages : 0;
  return { rows: rows.slice(0, 4), lateShare, lateTotal };
}
