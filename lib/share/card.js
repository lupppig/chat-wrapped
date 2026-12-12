// lib/share/card.js
// Draws the 9:16 story card (1080x1920, the size WhatsApp Status and Instagram Stories use).
// Only counts and names go on the card. "Safe" (default) leaves out the personal stuff.
// The card is seen by other people (Status viewers), so it always uses real first names, never "You".

import { num, shortDate, duration, who, pct, shortName } from '../format.js';
import { archetype, vibeScore, awards } from '../stats/insights.js';

export const W = 1080;
export const H = 1920;
const PAD = 80;

function cssVar(name, fallback) {
  if (typeof document === 'undefined') return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Title for other people to read: "Darasimi & Jenny", with the user's name first. */
export function cardTitle(stats, me, chatName) {
  if (stats.isGroup) return chatName || 'Our Group Chat';
  const [a, b] = stats.people;
  if (!a) return chatName || 'Our chat';
  if (!b) return who(a);
  const first = b.key === me ? b : a;
  const second = first === a ? b : a;
  return `${who(first)} & ${who(second)}`;
}

/** Largest font size (<= max) at which text fits maxWidth. */
export function fit(ctx, text, weight, family, max, maxWidth, min = 28) {
  let size = max;
  for (; size > min; size -= 2) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) break;
  }
  return size;
}

const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

/** Font families from next/font (CSS variables), loaded before drawing. */
export async function fontsFor() {
  const fonts = {
    display: cssVar('--font-display', 'system-ui, sans-serif'),
    body: cssVar('--font-body', 'system-ui, sans-serif'),
    emoji: EMOJI_FONT,
  };
  try {
    await Promise.all([document.fonts.load(`800 80px ${fonts.display}`), document.fonts.load(`500 30px ${fonts.body}`), document.fonts.load(`600 30px ${fonts.body}`)]);
  } catch { /* fall back to system fonts */ }
  return fonts;
}

const GLOW_SPOTS = [
  [[120, -40, 900, 0], [1080, 260, 800, 1], [0, 1900, 900, 1], [1040, 1860, 700, 0]],
  [[1000, -60, 900, 1], [0, 300, 760, 0], [1080, 1900, 900, 0], [40, 1800, 700, 1]],
  [[540, -200, 1000, 0], [1200, 960, 760, 1], [-100, 1100, 760, 1], [540, 2100, 900, 0]],
];

export function background(ctx, t, v = 0) {
  ctx.fillStyle = t.base;
  ctx.fillRect(0, 0, W, H);
  const glow = (x, y, r, color) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `${color}aa`);
    g.addColorStop(1, `${color}00`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  };
  for (const [x, y, r, k] of GLOW_SPOTS[v % GLOW_SPOTS.length]) glow(x, y, r, t.glow[k]);
}

function tile(ctx, x, y, w, h, value, label, fonts, color) {
  rr(ctx, x, y, w, h, 36);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = color;
  const size = fit(ctx, String(value), 800, fonts.display, 84, w - 60, 36);
  ctx.font = `800 ${size}px ${fonts.display}`;
  ctx.fillText(String(value), x + 30, y + 40 + size * 0.85);
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = `500 30px ${fonts.body}`;
  ctx.fillText(label, x + 30, y + h - 36);
}

function duoTiles(stats, spicy, theme) {
  const [p0, p1] = stats.people;
  const t = stats.totals;
  const tiles = [
    [num(t.messages), 'messages'],
    [num(t.activeDays), 'days talking'],
  ];
  if (stats.longestStreak.days >= 2) tiles.push([`${stats.longestStreak.days} days`, 'longest streak']);
  if (p1 && t.sessions >= 4) {
    const s = p0.starts >= p1.starts ? p0 : p1;
    tiles.push([who(s), `texts first (${pct(s.startShare)})`]);
  }
  if (p1 && p0.replyMedianSec != null && p1.replyMedianSec != null) {
    const f = p0.replyMedianSec <= p1.replyMedianSec ? p0 : p1;
    tiles.push([who(f), `fastest replier (${duration(f.replyMedianSec)})`]);
  }
  if (stats.busiestDay) tiles.push([shortDate(stats.busiestDay.date), `biggest day (${num(stats.busiestDay.count)})`]);
  const vibe = p1 ? vibeScore(stats) : null;
  if (vibe != null) tiles.push([`${vibe}%`, 'vibe check']);
  if (spicy) {
    const love = p1 ? p0.love + p1.love : 0;
    if (theme.showLove && love) tiles.unshift([num(love), '"I love you"s']);
    if (stats.signatureWords[0]) tiles.unshift([`"${stats.signatureWords[0].word}"`, 'our word']);
  }
  return tiles.slice(0, 6);
}

function squadTiles(stats) {
  const t = stats.totals;
  const tiles = [
    [num(t.messages), 'messages'],
    [num(stats.people.length), 'members'],
    [num(t.activeDays), 'days talking'],
  ];
  if (stats.busiestDay) tiles.push([shortDate(stats.busiestDay.date), `biggest day (${num(stats.busiestDay.count)})`]);
  return tiles;
}

export async function drawCard(canvas, { stats, theme, title, spicy = false, host = '' }) {
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const fonts = await fontsFor();

  background(ctx, theme);
  ctx.textBaseline = 'alphabetic';

  // Header
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `600 32px ${fonts.body}`;
  const year = stats.period.year ? `${stats.period.year} WRAPPED` : 'ALL-TIME WRAPPED';
  ctx.fillText(`${theme.label.toUpperCase()} · ${year}`, PAD, 150);
  ctx.font = `80px ${fonts.body}`;
  ctx.textAlign = 'right';
  ctx.fillText(theme.emoji, W - PAD, 170);
  ctx.textAlign = 'left';

  // Title
  ctx.fillStyle = '#fff';
  const tSize = fit(ctx, title, 800, fonts.display, 132, W - PAD * 2, 60);
  ctx.font = `800 ${tSize}px ${fonts.display}`;
  ctx.fillText(title, PAD, 300 + tSize * 0.4);

  // Archetype
  const a = archetype(stats, theme.id);
  let y = 300 + tSize * 0.4 + 70;
  ctx.font = `600 34px ${fonts.body}`;
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fillText(stats.isGroup ? 'Our group is' : 'We are', PAD, y);
  y += 20;
  const aSize = fit(ctx, `${a.emoji} ${a.title}`, 800, fonts.display, 76, W - PAD * 2, 40);
  ctx.font = `800 ${aSize}px ${fonts.display}`;
  ctx.fillStyle = theme.accent;
  ctx.fillText(`${a.emoji} ${a.title}`, PAD, y + aSize);
  y += aSize + 60;

  // Tiles
  const tiles = stats.isGroup ? squadTiles(stats) : duoTiles(stats, spicy, theme);
  const tw = (W - PAD * 2 - 30) / 2;
  const th = 220;
  tiles.forEach(([v, l], i) => {
    const x = PAD + (i % 2) * (tw + 30);
    const ty = y + Math.floor(i / 2) * (th + 30);
    tile(ctx, x, ty, tw, th, v, l, fonts, i % 2 ? theme.accent2 : theme.accent);
  });
  y += Math.ceil(tiles.length / 2) * (th + 30) + 20;

  // Squad awards
  if (stats.isGroup) {
    const list = awards(stats, theme.id).filter((x) => x.id !== 'ghost').slice(0, 4);
    ctx.font = `600 32px ${fonts.body}`;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('🏆 AWARDS', PAD, y + 30);
    y += 70;
    for (const aw of list) {
      ctx.font = `60px ${fonts.body}`;
      ctx.fillText(aw.emoji, PAD, y + 56);
      ctx.fillStyle = '#fff';
      ctx.font = `800 50px ${fonts.display}`;
      const nm = shortName(aw.name);
      ctx.fillText(nm, PAD + 100, y + 50);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = `500 30px ${fonts.body}`;
      ctx.fillText(aw.title, PAD + 100, y + 92);
      y += 120;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
    }
  }

  // Emoji row
  const emo = (stats.isGroup ? stats.topEmojis : mergeEmojis(stats.people)).slice(0, 5).map((e) => e.key).join('  ');
  if (emo && y < H - 300) {
    ctx.font = `84px ${fonts.body}`;
    ctx.textAlign = 'center';
    ctx.fillText(emo, W / 2, Math.min(H - 260, y + 150));
    ctx.textAlign = 'left';
  }

  // Footer
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = `800 40px ${fonts.display}`;
  ctx.textAlign = 'center';
  ctx.fillText('Chat Wrapped', W / 2, H - 120);
  ctx.font = `500 30px ${fonts.body}`;
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(host ? `Make yours at ${host}` : 'Make yours', W / 2, H - 72);
  ctx.textAlign = 'left';
}

function mergeEmojis(people) {
  const m = new Map();
  for (const p of people) for (const e of p.topEmojis) m.set(e.key, (m.get(e.key) || 0) + e.count);
  return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([key, count]) => ({ key, count }));
}

export function canvasToFile(canvas, name) {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ? new File([b], name, { type: 'image/png' }) : null), 'image/png'));
}
