// lib/demo.js
// A made-up chat for the home-page preview and the "Watch the demo" story.
// Synthetic only: invented names and messages, generated the same way every time.

import { createParser } from './parse/parseChat.js';
import { createStats } from './stats/engine.js';

const DUO = {
  names: ['Darasimi', 'Jenny'],
  weights: [0.55, 0.45],
  lines: [
    ['good morning babe ☀️', 'gm my love 🥰', 'did you sleep well?', 'lol 😂😂', 'haha you are mad', 'I love you', 'I love you more ❤️', 'miss you 🥺', 'where are you?', 'on my way', 'omo traffic is crazy', 'abeg call me', 'jollof tonight?', 'jollof!!! 🍛', 'sorry o', 'thank you ❤️', 'good night 😘', 'sleep well', 'audio omitted', 'image omitted', 'sticker omitted', 'this is so funny 😭', 'see this video', 'lmao 💀', 'abeg', 'wahala', 'you dey whine me 😂', 'yay 🎉', 'so proud of you ✨', 'you look so cute 😍', 'come here 😏', 'good evening', 'ok', 'I am at work', 'traffic', 'what are we eating', 'call me when you are free', 'did you see the match?', 'hmm', 'k'],
  ],
};

const SQUAD = {
  names: ['Chi', 'Dayo', 'Efe', 'Femi', 'Gbenga', 'Halima'],
  weights: [0.3, 0.22, 0.17, 0.14, 0.12, 0.05],
  lines: [['lol 😂', 'who dey for owambe this weekend?', 'image omitted', 'abeg', 'omo 😭', 'haha', 'sorry guys', 'I don cast 💀', 'jollof or fried rice?', '🔥🔥🔥', 'audio omitted', 'sticker omitted', 'good morning family', 'lmao', 'wahala be like bicycle', 'congrats!!! 🥳', 'ok', 'who is coming?', 'I am here', 'see you there', 'which venue?', 'amazing', 'send the location', 'hmm']],
};

function makeRandom(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function pick(rnd, weights) {
  let r = rnd();
  for (let i = 0; i < weights.length; i++) { r -= weights[i]; if (r <= 0) return i; }
  return weights.length - 1;
}

/** Generate the demo chat lines (iOS export style) for 2026. */
export function demoLines(group = false) {
  const spec = group ? SQUAD : DUO;
  const rnd = makeRandom(group ? 99 : 42);
  const p = (x) => String(x).padStart(2, '0');
  const out = [];
  let t = Date.UTC(2026, 0, 1, 7, 30);
  const end = Date.UTC(2026, 11, 10);
  while (t < end && out.length < 6000) {
    const r = rnd();
    t += r < 0.85 ? rnd() * 25 * 60e3 : r < 0.98 ? (4 + rnd() * 10) * 3600e3 : (30 + rnd() * 50) * 3600e3;
    const d = new Date(t);
    const h = d.getUTCHours();
    if (h >= 2 && h < 6 && rnd() < 0.8) continue; // a bit of sleep
    const who = spec.names[pick(rnd, spec.weights)];
    const msg = spec.lines[0][Math.floor(rnd() * spec.lines[0].length)];
    out.push(`[${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}, ${p(h)}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}] ${who}: ${msg}`);
  }
  return out;
}

/** Demo stats, computed with the real engine. */
export function demoStats(group = false) {
  const stats = createStats({ year: '2026' });
  const parser = createParser({ dateOrder: 'DMY', utcOffsetMinutes: 0, onRecord: stats.push });
  for (const l of demoLines(group)) parser.push(l);
  parser.end();
  const result = stats.result();
  const me = result.people.find((x) => x.name === (group ? 'Chi' : 'Darasimi'))?.key ?? null;
  return { stats: result, me, chatName: group ? 'The Owambe Squad' : 'Jenny' };
}
