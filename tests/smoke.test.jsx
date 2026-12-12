// SYNTHETIC data only: a generated chat with made-up names.
import { it, expect } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { createParser } from '../lib/parse/parseChat.js';
import { createStats } from '../lib/stats/engine.js';
import { buildBeats } from '../components/beats.jsx';
import { MODES } from '../lib/themes.js';

const WORDS = ['jollof', 'abeg', 'lol 😂', 'good morning babe', 'miss you', 'I love you', 'sorry o', 'haha', 'omo', 'where are you?', 'traffic', 'audio omitted', 'image omitted', 'sticker omitted', 'This message was deleted', 'thank you 🙏', 'good night ❤️'];
function synth(names, n) {
  const lines = [];
  let t = Date.UTC(2026, 0, 1, 7);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) {
    t += rnd() < 0.08 ? rnd() * 3e7 : rnd() * 3e5;
    const d = new Date(t);
    const p = (x) => String(x).padStart(2, '0');
    const who = names[Math.floor(rnd() * names.length)];
    lines.push(`[${p(d.getUTCDate())}/${p(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}, ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}] ${who}: ${WORDS[Math.floor(rnd() * WORDS.length)]} ${WORDS[Math.floor(rnd() * WORDS.length)].split(' ')[0]}`);
  }
  return lines;
}
function run(names, n, year) {
  const s = createStats({ year });
  const parser = createParser({ dateOrder: 'DMY', utcOffsetMinutes: 0, onRecord: s.push });
  for (const l of synth(names, n)) parser.push(l);
  parser.end();
  return s.result();
}

for (const [label, names, mode] of [['duo', ['Ada Obi', 'Bayo'], 'couples'], ['duo-besties', ['Ada Obi', 'Bayo'], 'besties'], ['squad', ['Ada', 'Bayo', 'Chi', 'Dayo', 'Efe', '+234 800 000 0009'], 'squad']]) {
  it(`${label}: 120k messages, all beats render`, () => {
    const t0 = performance.now();
    const stats = run(names, 120000, null);
    const ms = performance.now() - t0;
    console.log(label, 'engine ms', Math.round(ms), 'msgs', stats.totals.messages, 'json KB', Math.round(JSON.stringify(stats).length / 1024));
    const beats = buildBeats({ stats, me: stats.people[1].key, theme: MODES[mode], chatName: null });
    console.log(label, 'beats', beats.map((b) => b.id).join(','));
    for (const b of beats) {
      const html = renderToString(<>{b.render({ next: () => {} })}</>);
      expect(html.length).toBeGreaterThan(20);
      expect(html).not.toMatch(/undefined|NaN/);
    }
  }, 60000);
}
