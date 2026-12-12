// lib/share/slides.js
// Every story beat, redrawn on a 1080x1920 canvas (the WhatsApp Status / Stories size).
// Used to share one slide as an image and to record the whole story as a video.
// Slides are seen by other people, so they always use real first names, never "You".

import { num, pct, shortDate, longDate, hourLabel, duration, who, wordsAsBooks, weekday, monthName, shortName } from '../format.js';
import { vibeMeters, archetype, vibeScore, awards, afterDark } from '../stats/insights.js';
import { copy } from '../copy.js';
import { W, H, rr, fit, fontsFor, background, cardTitle } from './card.js';

const PAD = 90;
const CW = W - PAD * 2;

// ---------- Slide content ----------

/** The slide for a beat id, or null when that beat has no shareable slide (e.g. the quiz). */
export function slideFor(id, { stats, theme, chatName }) {
  const t = stats.totals;
  const [p0, p1] = stats.people;
  const A = p0, B = p1 && !stats.isGroup ? p1 : null;
  const n = (p) => who(p);
  const colors = [theme.accent, theme.accent2];
  const mode = theme.id;

  switch (id) {
    case 'intro':
      return { center: true, blocks: [
        { type: 'emoji', text: theme.emoji, size: 170 },
        { type: 'kicker', text: stats.period.year ? `${stats.period.year} wrapped` : 'All-time wrapped' },
        { type: 'title', text: cardTitle(stats, null, chatName), size: 130 },
        { type: 'text', text: `${shortDate(stats.period.first, true)} → ${shortDate(stats.period.last, true)}`, alpha: 0.75 },
      ] };
    case 'total': {
      const perDay = t.messages / Math.max(1, stats.period.spanDays);
      return { blocks: [
        { type: 'kicker', text: stats.isGroup ? 'The group sent' : 'We sent each other' },
        { type: 'number', value: t.messages, color: theme.accent },
        { type: 'text', text: `messages. About ${num(Math.max(1, perDay))} a day.`, size: 54 },
        { type: 'text', text: `${num(t.words)} words. ${wordsAsBooks(t.words)}`, alpha: 0.75 },
        copy.totalLine(mode) ? { type: 'text', text: copy.totalLine(mode), size: 46 } : null,
      ] };
    }
    case 'balance': {
      if (!B) return null;
      const diff = Math.abs(A.share - B.share);
      const top = A.share >= B.share ? A : B;
      return { blocks: [
        { type: 'kicker', text: 'Who carried the chat?' },
        { type: 'title', text: diff < 0.06 ? copy.balanceTitleEven(mode) : `${n(top)} did the heavy lifting.` },
        { type: 'split', a: { label: `${n(A)} · ${num(A.msgs)}`, share: A.share }, b: { label: `${n(B)} · ${num(B.msgs)}`, share: B.share }, colors },
        { type: 'text', text: copy.balanceLine(mode, { diff, low: n(top === A ? B : A), lowYou: false }), size: 46 },
      ] };
    }
    case 'starter': {
      if (!B) return null;
      const s = A.starts >= B.starts ? A : B;
      return { blocks: [
        { type: 'kicker', text: 'Who texts first?' },
        { type: 'title', text: n(s), color: theme.accent, size: 190 },
        { type: 'text', text: `started ${pct(s.startShare)} of our ${num(t.sessions)} conversations.`, size: 54 },
        { type: 'text', text: copy.starterLine(mode, { close: Math.abs(A.startShare - B.startShare) < 0.12, waiter: n(s === A ? B : A), waiterYou: false }), size: 46, alpha: 0.85 },
      ] };
    }
    case 'reply':
      if (!B || A.replyMedianSec == null || B.replyMedianSec == null) return null;
      return { blocks: [
        { type: 'kicker', text: 'Reply speed' },
        { type: 'title', text: 'Usually answers in…' },
        { type: 'vs', items: [A, B].map((p, k) => ({ name: n(p), value: duration(p.replyMedianSec), color: colors[k] })) },
        (() => {
          const fast = A.replyMedianSec <= B.replyMedianSec ? A : B; const slow = fast === A ? B : A;
          return { type: 'text', text: copy.replyLine(mode, { same: slow.replyMedianSec / Math.max(1, fast.replyMedianSec) < 1.5, fast: n(fast), fastYou: false, slow: n(slow), slowYou: false }), size: 46 };
        })(),
      ] };
    case 'clock':
      if (stats.peakHour == null) return null;
      return { blocks: [
        { type: 'kicker', text: 'Our clock' },
        { type: 'title', text: 'Prime time:' },
        { type: 'title', text: hourLabel(stats.peakHour), color: theme.accent },
        { type: 'clock', series: B ? [A.hours, B.hours] : [stats.hours], colors, names: B ? [n(A), n(B)] : null },
        t.nightShare >= 0.1
          ? { type: 'text', text: copy.nightLine(mode, { share: pct(t.nightShare) }), size: 46 }
          : stats.peakWeekday != null ? { type: 'text', text: `${weekday(stats.peakWeekday)} is our day.` } : null,
      ] };
    case 'busiest':
      if (!stats.busiestDay) return null;
      return { blocks: [
        { type: 'kicker', text: 'Our biggest day' },
        { type: 'title', text: longDate(stats.busiestDay.date) },
        { type: 'number', value: stats.busiestDay.count, color: theme.accent2 },
        { type: 'text', text: `messages in one day. ${copy.busiestLine(mode)}`, size: 50 },
      ] };
    case 'month':
      if (!stats.busiestMonth) return null;
      return { center: true, blocks: [
        { type: 'kicker', text: 'Loudest month' },
        { type: 'title', text: monthName(stats.busiestMonth.month), color: theme.accent },
        { type: 'text', text: `${num(stats.busiestMonth.count)} messages.`, size: 54 },
      ] };
    case 'calendar': {
      const s = stats.longestStreak;
      return { blocks: [
        { type: 'kicker', text: 'Showing up' },
        { type: 'number', value: t.activeDays, color: theme.accent, suffix: ' days' },
        { type: 'text', text: 'talking.', size: 54 },
        { type: 'calendar', calendar: stats.calendar, first: stats.period.first, last: stats.period.last, color: theme.accent },
        s.days >= 2 ? { type: 'text', text: `Longest streak: ${s.days} days in a row (${shortDate(s.from)} – ${shortDate(s.to)}).` } : null,
      ] };
    }
    case 'gap':
      if (!stats.longestGap) return null;
      return { blocks: [
        { type: 'kicker', text: 'The quiet spell' },
        { type: 'title', text: `${stats.longestGap.days} days of silence`, color: theme.accent2 },
        { type: 'text', text: `${shortDate(stats.longestGap.from)} – ${shortDate(stats.longestGap.to)}. ${copy.gapLine(mode).replace(/\byou\b/g, 'we')}`, size: 50 },
      ] };
    case 'emoji':
      if (stats.isGroup || !B) {
        return { center: true, blocks: [
          { type: 'kicker', text: 'In emoji' },
          { type: 'emoji', text: stats.topEmojis.map((e) => e.key).join(' '), size: 120 },
          { type: 'text', text: `${num(t.emojis)} emoji in total.`, size: 54 },
        ] };
      }
      return { blocks: [
        { type: 'kicker', text: 'In emoji' },
        { type: 'title', text: `${num(t.emojis)} emoji sent` },
        { type: 'vs', items: [A, B].map((p) => ({ name: n(p), value: p.topEmojis.map((e) => e.key).join('') || '🫥', emoji: true })) },
      ] };
    case 'language': {
      if (!B) return null;
      const both = (k) => A[k] + B[k];
      const items = [];
      if (both('gm') >= 3) items.push(['☀️', num(both('gm')), 'good mornings']);
      if (both('gn') >= 3) items.push(['🌙', num(both('gn')), 'good nights']);
      if (theme.showLove && both('love') >= 1) items.push(['❤️', num(both('love')), '"I love you"s']);
      if (both('miss') >= 1) items.push(['🥺', num(both('miss')), '"miss you"s']);
      if (theme.showLove && both('pet') >= 3) items.push(['🍯', num(both('pet')), 'pet names']);
      if (both('thanks') >= 3) items.push(['🙏', num(both('thanks')), 'thank yous']);
      if (both('sorry') >= 2) items.push(['🫶', num(both('sorry')), 'sorrys']);
      if (items.length < 2) return null;
      return { blocks: [
        { type: 'kicker', text: theme.showLove ? 'Our love language' : 'Our friendship language' },
        { type: 'tiles', items: items.slice(0, 4), colors },
      ] };
    }
    case 'laugh': {
      if (!B) return null;
      const f = A.laughsCaused >= B.laughsCaused ? A : B;
      const o = f === A ? B : A;
      return { blocks: [
        { type: 'kicker', text: 'The laugh meter 😂' },
        { type: 'title', text: `${n(f)} is the funny one.` },
        { type: 'text', text: `${n(f)} made ${n(o)} laugh ${num(f.laughsCaused)} times. ${n(o)} got ${num(o.laughsCaused)} back.`, size: 50 },
        copy.laughExtra(mode) ? { type: 'text', text: copy.laughExtra(mode), size: 46, alpha: 0.85 } : null,
      ] };
    }
    case 'media': {
      const items = [];
      if (t.mediaTypesKnown) {
        if (t.voiceNotes) items.push(['🎙️', num(t.voiceNotes), 'voice notes']);
        if (t.images) items.push(['📸', num(t.images), 'photos']);
        if (t.stickers) items.push(['🧸', num(t.stickers), 'stickers']);
        if (t.videos) items.push(['🎬', num(t.videos), 'videos']);
      } else if (t.media) items.push(['📸', num(t.media), 'photos & voice notes']);
      if (t.calls) items.push(['📞', num(t.calls), 'calls']);
      if (t.deleted) items.push(['🫣', num(t.deleted), 'deleted messages']);
      if (t.links) items.push(['🔗', num(t.links), 'links']);
      if (items.length < 2) return null;
      return { blocks: [{ type: 'kicker', text: 'More than words' }, { type: 'tiles', items: items.slice(0, 4), colors }] };
    }
    case 'words':
      if (!stats.signatureWords.length) return null;
      return { private: true, blocks: [
        { type: 'kicker', text: stats.isGroup ? 'The group\'s most used words' : 'Our most used words' },
        { type: 'words', items: stats.signatureWords.slice(0, 3), color: theme.accent },
        stats.signatureWords.length > 3 ? { type: 'text', text: `Also: ${stats.signatureWords.slice(3, 7).map((w) => `"${w.word}"`).join(', ')}`, size: 40, alpha: 0.75 } : null,
      ] };
    case 'afterdark': {
      const a = afterDark(stats);
      if (!a) return null;
      return { private: true, blocks: [
        { type: 'kicker', text: 'After dark 🌙' },
        { type: 'title', text: a.lateShare >= 0.05 ? `${pct(a.lateShare)} of our texts happened after 11pm.` : 'The after-hours awards.', size: 84 },
        { type: 'awards', items: a.rows.map((row) => ({ emoji: row.emoji, title: row.title, name: shortName(row.name), detail: row.detail })) },
      ] };
    }
    case 'vibe': {
      const v = vibeMeters(stats, theme.id);
      if (!v) return null;
      return { blocks: [
        { type: 'kicker', text: 'The vibe check' },
        { type: 'orb', colors: v.aura.colors },
        { type: 'title', text: `${v.aura.name} aura`, size: 104 },
        { type: 'text', text: `Chemistry ${v.chemistry}/100${v.lead ? ` · ${n(v.lead)} brings the ${v.top.label.toLowerCase()}` : ''}`, size: 42, alpha: 0.8 },
        { type: 'meters', items: v.meters, colors: v.aura.colors },
      ] };
    }
    case 'naija':
      if (!stats.naijaWord) return null;
      return { center: true, blocks: [
        { type: 'kicker', text: 'Certified Naija chat 🇳🇬' },
        { type: 'title', text: `"${stats.naijaWord.key}"`, color: theme.accent, size: 170 },
        { type: 'text', text: `showed up ${num(stats.naijaWord.count)} times. No wahala.`, size: 54 },
      ] };
    case 'leaderboard': {
      const top = stats.people.slice(0, 8);
      return { blocks: [
        { type: 'kicker', text: 'The leaderboard' },
        { type: 'title', text: 'Who talks the most?', size: 96 },
        { type: 'bars', rows: top.map((p) => ({ label: n(p), value: p.msgs })), colors },
      ] };
    }
    case 'duo': {
      if (!stats.bestDuo) return null;
      const [a, b] = stats.bestDuo.keys.map((k) => stats.people.find((p) => p.key === k));
      if (!a || !b) return null;
      return { center: true, blocks: [
        { type: 'kicker', text: 'The duo within the group' },
        { type: 'emoji', text: '👯', size: 150 },
        { type: 'title', text: `${n(a)} & ${n(b)}`, color: theme.accent },
        { type: 'text', text: `replied to each other ${num(stats.bestDuo.count)} times.`, size: 54 },
      ] };
    }
    case 'archetype': {
      const a = archetype(stats, theme.id);
      const vibe = B ? vibeScore(stats) : null;
      return { center: true, blocks: [
        { type: 'kicker', text: stats.isGroup ? 'Our group is' : 'We are' },
        { type: 'emoji', text: a.emoji, size: 200 },
        { type: 'title', text: a.title, color: theme.accent },
        { type: 'text', text: a.line, size: 50 },
        vibe != null ? { type: 'text', text: `Vibe check: ${vibe}%`, size: 58, color: theme.accent2, bold: true } : null,
      ] };
    }
    case 'finale':
      return { blocks: [
        { type: 'kicker', text: stats.period.year ? `That was ${stats.period.year}` : 'Our story so far' },
        { type: 'title', text: stats.isGroup ? `${num(t.activeDays)} days of noise, together.` : `We showed up for each other on ${num(t.activeDays)} days.` },
        { type: 'text', text: theme.finale, size: 46, alpha: 0.85 },
      ] };
    default:
      if (id.startsWith('awards-')) {
        const k = +id.slice(7);
        const list = awards(stats, theme.id).slice(k, k + 3);
        if (!list.length) return null;
        return { blocks: [
          { type: 'kicker', text: '🏆 The awards' },
          { type: 'awards', items: list.map((a) => ({ emoji: a.emoji, title: a.title, name: shortName(a.name), detail: awardDetail(a) })) },
        ] };
      }
      return null;
  }
}

function awardDetail(a) {
  if (a.fmt === 'pct') return `${pct(a.value)} of messages after midnight`;
  if (a.fmt === 'secNeg') return `replies in ${duration(-a.value)}`;
  return `${num(a.value)} ${a.unit}`;
}

// ---------- Drawing ----------

function wrap(ctx, text, maxW) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

// Each block: measure(ctx) -> height, draw(ctx, x, y, p) where p is its 0..1 entrance progress.
function blockOps(b, f, center) {
  const align = (ctx) => { ctx.textAlign = center ? 'center' : 'left'; return center ? W / 2 : PAD; };
  switch (b.type) {
    case 'kicker': return {
      h: () => 50,
      draw(ctx, y) { ctx.font = `600 36px ${f.body}`; ctx.fillStyle = 'rgba(255,255,255,0.82)'; const x = align(ctx); ctx.fillText(spaced(b.text.toUpperCase()), x, y + 38); },
    };
    case 'emoji': return {
      h: () => b.size * 1.15,
      draw(ctx, y) { ctx.font = `${b.size}px ${f.emoji}`; ctx.fillStyle = '#fff'; const x = align(ctx); ctx.fillText(b.text, x, y + b.size); },
    };
    case 'title': {
      let lines; let size;
      return {
        h(ctx) {
          size = b.size ?? 112;
          ctx.font = `800 ${size}px ${f.display}`;
          lines = wrap(ctx, b.text, CW);
          while (lines.length > 3 && size > 60) { size -= 8; ctx.font = `800 ${size}px ${f.display}`; lines = wrap(ctx, b.text, CW); }
          if (lines.length === 1) { size = Math.min(size, fit(ctx, lines[0], 800, f.display, size, CW, 50)); }
          return lines.length * size * 1.0 + 16;
        },
        draw(ctx, y) {
          ctx.font = `800 ${size}px ${f.display}`; ctx.fillStyle = b.color ?? '#fff'; const x = align(ctx);
          lines.forEach((l, i) => ctx.fillText(l, x, y + size * 0.86 + i * size));
        },
      };
    }
    case 'number': {
      let size;
      return {
        h(ctx) { size = fit(ctx, num(b.value) + (b.suffix ?? ''), 800, f.display, 250, CW, 80); return size * 1.02; },
        draw(ctx, y, p, t) {
          const v = b.value * ease((t - 0.08) / 0.5);
          ctx.font = `800 ${size}px ${f.display}`; ctx.fillStyle = b.color ?? '#fff'; const x = align(ctx);
          ctx.fillText(num(v) + (b.suffix ?? ''), x, y + size * 0.86);
        },
      };
    }
    case 'text': {
      let lines; const size = b.size ?? 46;
      return {
        h(ctx) { ctx.font = `${b.bold ? 700 : 500} ${size}px ${f.body}`; lines = wrap(ctx, b.text, CW); return lines.length * size * 1.3 + 14; },
        draw(ctx, y) {
          ctx.font = `${b.bold ? 700 : 500} ${size}px ${f.body}`; ctx.fillStyle = b.color ?? `rgba(255,255,255,${b.alpha ?? 0.95})`; const x = align(ctx);
          lines.forEach((l, i) => ctx.fillText(l, x, y + size + i * size * 1.3));
        },
      };
    }
    case 'split': return {
      h: () => 220,
      draw(ctx, y, p) {
        const g = ease(p * 1.2);
        const wa = CW * (0.5 + (Math.max(0.05, b.a.share) - 0.5) * g);
        ctx.save(); rr(ctx, PAD, y + 20, CW, 120, 34); ctx.clip();
        ctx.fillStyle = b.colors[0]; ctx.fillRect(PAD, y + 20, wa, 120);
        ctx.fillStyle = b.colors[1]; ctx.fillRect(PAD + wa, y + 20, CW - wa, 120);
        ctx.restore();
        ctx.font = `800 52px ${f.display}`; ctx.fillStyle = '#111';
        ctx.textAlign = 'left'; ctx.fillText(`${Math.round(b.a.share * 100)}%`, PAD + 30, y + 98);
        ctx.textAlign = 'right'; ctx.fillText(`${Math.round(b.b.share * 100)}%`, PAD + CW - 30, y + 98);
        ctx.font = `500 38px ${f.body}`; ctx.fillStyle = '#fff';
        ctx.textAlign = 'left'; ctx.fillText(b.a.label, PAD, y + 200);
        ctx.textAlign = 'right'; ctx.fillText(b.b.label, PAD + CW, y + 200);
        ctx.textAlign = 'left';
      },
    };
    case 'vs': return {
      h: () => 300,
      draw(ctx, y) {
        const w = (CW - 30) / 2;
        b.items.forEach((it, k) => {
          const x = PAD + k * (w + 30);
          rr(ctx, x, y + 10, w, 270, 40); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
          ctx.textAlign = 'center';
          ctx.font = `500 40px ${f.body}`; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText(it.name, x + w / 2, y + 90);
          if (it.emoji) { ctx.font = `90px ${f.emoji}`; ctx.fillStyle = '#fff'; ctx.fillText(it.value, x + w / 2, y + 210); }
          else { const s = fit(ctx, it.value, 800, f.display, 96, w - 40, 40); ctx.font = `800 ${s}px ${f.display}`; ctx.fillStyle = it.color; ctx.fillText(it.value, x + w / 2, y + 215); }
          ctx.textAlign = 'left';
        });
      },
    };
    case 'tiles': return {
      h: () => Math.ceil(b.items.length / 2) * 300,
      draw(ctx, y) {
        const w = (CW - 30) / 2;
        b.items.forEach(([e, v, l], i) => {
          const x = PAD + (i % 2) * (w + 30), ty = y + Math.floor(i / 2) * 300 + 10;
          rr(ctx, x, ty, w, 270, 40); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
          ctx.font = `60px ${f.emoji}`; ctx.fillStyle = '#fff'; ctx.fillText(e, x + 34, ty + 86);
          const s = fit(ctx, v, 800, f.display, 88, w - 60, 40); ctx.font = `800 ${s}px ${f.display}`; ctx.fillStyle = b.colors[i % 2]; ctx.fillText(v, x + 34, ty + 180);
          ctx.font = `500 34px ${f.body}`; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText(l, x + 34, ty + 236);
        });
      },
    };
    case 'bars': return {
      h: () => b.rows.length * 118,
      draw(ctx, y, p) {
        const max = Math.max(1, ...b.rows.map((r) => r.value));
        b.rows.forEach((r, i) => {
          const ry = y + i * 118;
          ctx.font = `600 42px ${f.body}`; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(`${i + 1}. ${r.label}`, PAD, ry + 46);
          ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillText(num(r.value), PAD + CW, ry + 46); ctx.textAlign = 'left';
          rr(ctx, PAD, ry + 66, CW, 24, 12); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
          const g = ease(p * 1.3 - i * 0.06);
          if (g > 0) { rr(ctx, PAD, ry + 66, Math.max(24, CW * (r.value / max) * g), 24, 12); ctx.fillStyle = i === 0 ? b.colors[0] : b.colors[1]; ctx.fill(); }
        });
      },
    };
    case 'clock': return {
      h: () => (b.names ? 440 : 380),
      draw(ctx, y, p) {
        const series = b.series;
        const max = Math.max(1, ...series[0].map((_, h) => series.reduce((a, s) => a + s[h], 0)));
        const bw = CW / 24;
        for (let h = 0; h < 24; h++) {
          let acc = 0;
          const g = ease(p * 1.4 - h * 0.02);
          series.forEach((s, k) => {
            const bh = (s[h] / max) * 300 * g;
            ctx.fillStyle = b.colors[k];
            rr(ctx, PAD + h * bw + 3, y + 310 - acc - bh, bw - 6, Math.max(0.1, bh), Math.min(8, (bw - 6) / 2));
            ctx.fill();
            acc += bh;
          });
        }
        ctx.font = `500 28px ${f.body}`; ctx.fillStyle = 'rgba(255,255,255,0.7)';
        [['midnight', 0], ['6am', 6], ['noon', 12], ['6pm', 18]].forEach(([l, h]) => ctx.fillText(l, PAD + h * bw, y + 360));
        if (b.names) {
          let x = PAD;
          b.names.forEach((nm, k) => {
            ctx.fillStyle = b.colors[k]; ctx.beginPath(); ctx.arc(x + 12, y + 410, 12, 0, Math.PI * 2); ctx.fill();
            ctx.font = `600 30px ${f.body}`; ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillText(nm, x + 34, y + 421);
            x += 34 + ctx.measureText(nm).width + 40;
          });
        }
      },
    };
    case 'calendar': return {
      h: () => 420,
      draw(ctx, y, p) {
        const start = Date.parse(`${b.first}T00:00:00Z`), end = Date.parse(`${b.last}T00:00:00Z`);
        const total = Math.round((end - start) / 864e5) + 1;
        const stride = total > 731 ? Math.ceil(total / 731) : 1;
        const cols = total > 200 ? 26 : 16;
        const cell = CW / cols;
        const max = Math.max(1, ...Object.values(b.calendar));
        const shown = Math.ceil(total / stride);
        const upto = Math.floor(shown * ease(p * 1.3));
        for (let k = 0; k < Math.min(shown, cols * Math.floor(400 / cell)); k++) {
          const iso = new Date(start + k * stride * 864e5).toISOString().slice(0, 10);
          const c = b.calendar[iso] || 0;
          const x = PAD + (k % cols) * cell, cy = y + Math.floor(k / cols) * cell;
          ctx.globalAlpha = k <= upto ? (c ? 0.35 + 0.65 * Math.sqrt(c / max) : 1) : 0.15;
          ctx.fillStyle = c && k <= upto ? b.color : 'rgba(255,255,255,0.14)';
          rr(ctx, x + 2, cy + 2, cell - 4, cell - 4, 5); ctx.fill();
        }
        ctx.globalAlpha = 1;
      },
    };
    case 'awards': return {
      h: () => b.items.length * 250,
      draw(ctx, y) {
        b.items.forEach((a, i) => {
          const ay = y + i * 250;
          rr(ctx, PAD, ay, CW, 224, 40); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fill();
          ctx.font = `100px ${f.emoji}`; ctx.fillStyle = '#fff'; ctx.fillText(a.emoji, PAD + 36, ay + 150);
          ctx.font = `600 32px ${f.body}`; ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillText(spaced(a.title.toUpperCase()), PAD + 200, ay + 64);
          ctx.font = `800 70px ${f.display}`; ctx.fillStyle = '#fff'; ctx.fillText(a.name, PAD + 200, ay + 140);
          ctx.font = `500 32px ${f.body}`; ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillText(a.detail, PAD + 200, ay + 188);
        });
      },
    };
    case 'words': return {
      h: () => b.items.length * 170,
      draw(ctx, y) {
        const sizes = [130, 96, 76];
        b.items.forEach((w, i) => {
          const s = fit(ctx, `"${w.word}"`, 800, f.display, sizes[i], CW - 200, 40);
          ctx.font = `800 ${s}px ${f.display}`; ctx.fillStyle = i === 0 ? b.color : '#fff'; ctx.fillText(`"${w.word}"`, PAD, y + i * 170 + s);
          ctx.font = `500 40px ${f.body}`; ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.textAlign = 'right'; ctx.fillText(`${num(w.count)}×`, PAD + CW, y + i * 170 + s); ctx.textAlign = 'left';
        });
      },
    };
    case 'orb': return {
      h: () => 300,
      draw(ctx, y, p, t = 1) {
        const cx = center ? W / 2 : PAD + 140, cy = y + 150, R = 140 * (0.85 + 0.15 * ease(p));
        const spin = (t || 0) * Math.PI * 1.2;
        ctx.save();
        // glow
        ctx.shadowColor = b.colors[0]; ctx.shadowBlur = 90;
        ctx.fillStyle = b.colors[0]; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        // iridescent body: a rotating sweep of the aura colours
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
        if (ctx.createConicGradient) {
          const cg = ctx.createConicGradient(spin, cx, cy);
          b.colors.forEach((c, i) => cg.addColorStop(i / b.colors.length, c));
          cg.addColorStop(1, b.colors[0]);
          ctx.fillStyle = cg;
        } else {
          const lg = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
          b.colors.forEach((c, i) => lg.addColorStop(i / (b.colors.length - 1), c));
          ctx.fillStyle = lg;
        }
        ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
        const shade = ctx.createRadialGradient(cx + R * 0.4, cy + R * 0.5, 0, cx + R * 0.4, cy + R * 0.5, R * 1.2);
        shade.addColorStop(0, 'rgba(0,0,0,0.35)'); shade.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = shade; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
        const hl = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, 0, cx - R * 0.35, cy - R * 0.4, R * 0.6);
        hl.addColorStop(0, 'rgba(255,255,255,0.7)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = hl; ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
        ctx.restore();
      },
    };
    case 'meters': return {
      h: () => b.items.length * 175,
      draw(ctx, y, p) {
        b.items.forEach((m, i) => {
          const ry = y + i * 175;
          const g = Math.max(0, Math.min(1, ease(p * 1.3 - i * 0.12)));
          ctx.textAlign = 'left'; ctx.font = `700 44px ${f.body}`; ctx.fillStyle = '#fff';
          ctx.fillText(m.label.toUpperCase(), PAD, ry + 46);
          ctx.textAlign = 'right'; ctx.font = `800 52px ${f.display}`;
          ctx.fillText(`${Math.round(m.score * g)}`, PAD + CW - 70, ry + 48);
          ctx.font = `500 30px ${f.body}`; ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillText('/100', PAD + CW, ry + 48);
          ctx.textAlign = 'left';
          rr(ctx, PAD, ry + 66, CW, 22, 11); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
          if (g > 0) {
            const grad = ctx.createLinearGradient(PAD, 0, PAD + CW, 0);
            b.colors.forEach((c, k) => grad.addColorStop(k / (b.colors.length - 1), c));
            rr(ctx, PAD, ry + 66, Math.max(22, CW * (m.score / 100) * g), 22, 11); ctx.fillStyle = grad; ctx.fill();
          }
          ctx.font = `italic 500 32px ${f.body}`; ctx.fillStyle = 'rgba(255,255,255,0.72)'; ctx.fillText(m.line, PAD, ry + 134);
        });
      },
    };
    default: return { h: () => 0, draw() {} };
  }
}

const spaced = (s) => s.split('').join(' ');

/**
 * Draw one slide. t = 0..1 animation time (1 = fully shown, used for still images).
 * `bgIndex` rotates the background glow like the story does.
 */
export function drawSlide(ctx, slide, { theme, fonts, t = 1, host = '', bgIndex = 0 }) {
  background(ctx, theme, bgIndex);
  const blocks = slide.blocks.filter(Boolean);
  const ops = blocks.map((b) => blockOps(b, fonts, slide.center));
  const GAP = 26;
  const heights = ops.map((o) => o.h(ctx));
  const total = heights.reduce((a, h) => a + h, 0) + GAP * (ops.length - 1);
  let y = Math.max(230, (H - total) / 2 - 20);

  // Header
  ctx.textAlign = 'left';
  ctx.font = `800 34px ${fonts.display}`; ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText('Chat Wrapped', PAD, 130);
  ctx.textAlign = 'right'; ctx.font = `600 30px ${fonts.body}`; ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillText(`${theme.emoji} ${theme.label}`, W - PAD, 130);
  ctx.textAlign = 'left';

  ops.forEach((o, i) => {
    const start = 0.06 + i * 0.09;
    const p = Math.min(1, Math.max(0, (t - start) / 0.22));
    if (p > 0) {
      ctx.save();
      ctx.globalAlpha = ease(p);
      ctx.translate(0, (1 - ease(p)) * 50);
      o.draw(ctx, y, Math.min(1, Math.max(0, (t - start) / 0.5)), t);
      ctx.restore();
    }
    y += heights[i] + GAP;
  });

  // Footer
  ctx.textAlign = 'center';
  ctx.font = `500 30px ${fonts.body}`; ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(host ? `Make yours at ${host}` : 'Make yours: Chat Wrapped', W / 2, H - 90);
  ctx.textAlign = 'left';
}

/** One slide as a PNG File, ready for navigator.share(). */
// Rendered PNGs, kept per slide object, so the story and the share screen never draw the same slide twice.
// Each entry also has a small preview, so grids don't make the phone decode full 1080x1920 images.
const rendered = new WeakMap();
const THUMB_W = 270, THUMB_H = 480;

// OffscreenCanvas encodes right away. HTMLCanvas.toBlob waits for the page to go idle, which on a
// screen with music and moving backgrounds can take seconds.
const canOffscreen = () => typeof OffscreenCanvas !== 'undefined' && typeof OffscreenCanvas.prototype.convertToBlob === 'function';
const makeCanvas = (w, h) => {
  if (canOffscreen()) return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
};
const toBlob = (canvas, type, quality) => (canvas.convertToBlob
  ? canvas.convertToBlob({ type, quality }).catch(() => null)
  : new Promise((resolve) => canvas.toBlob(resolve, type, quality)));

function render(slide, { theme, host, bgIndex }) {
  const key = `${theme.id}|${bgIndex}|${host}`;
  let byKey = rendered.get(slide);
  if (!byKey) { byKey = new Map(); rendered.set(slide, byKey); }
  if (!byKey.has(key)) {
    byKey.set(key, (async () => {
      const fonts = await fontsFor();
      const canvas = makeCanvas(W, H);
      const ctx = canvas.getContext('2d');
      if (!ctx) { byKey.delete(key); return null; }
      drawSlide(ctx, slide, { theme, fonts, t: 1, host, bgIndex });
      const small = makeCanvas(THUMB_W, THUMB_H);
      small.getContext('2d').drawImage(canvas, 0, 0, THUMB_W, THUMB_H);
      const [full, thumb] = await Promise.all([toBlob(canvas, 'image/png'), toBlob(small, 'image/jpeg', 0.85)]);
      if (!full) { byKey.delete(key); return null; }
      return { full, thumb };
    })());
  }
  return byKey.get(key);
}

/** One slide as a full-size PNG File, ready for navigator.share(). */
export async function slideToFile(slide, { theme, host, bgIndex = 0, name = 'chat-wrapped-slide.png' }) {
  const r = await render(slide, { theme, host, bgIndex });
  return r ? new File([r.full], name, { type: 'image/png' }) : null;
}

/** A small JPEG preview of the slide (for grids and thumbnails). */
export async function slideThumb(slide, { theme, host, bgIndex = 0 }) {
  const r = await render(slide, { theme, host, bgIndex });
  return r?.thumb ?? null;
}
