// SYNTHETIC chats only. Never paste a real chat, real names or real numbers here.
import { describe, it, expect } from 'vitest';
import { parseText } from '../lib/parse/parseChat.js';
import { createStats, createScan, chatNameFromFile } from '../lib/stats/engine.js';
import { archetype, vibeScore, awards, quiz } from '../lib/stats/insights.js';

const feed = (text, opts) => {
  const s = createStats(opts);
  for (const r of parseText(text, { dateOrder: 'DMY', utcOffsetMinutes: 0 }).records) s.push(r);
  return s.result();
};

const DUO = [
  '[01/02/2026, 07:00:00] Ada: Good morning babe ☀️',
  '[01/02/2026, 07:01:00] Bayo: good morning 😂',
  '[01/02/2026, 07:02:00] Ada: lol you are silly',
  '[01/02/2026, 07:03:00] Bayo: hahaha I love you',
  '[01/02/2026, 23:59:00] Ada: miss you already. sorry about today',
  '[02/02/2026, 01:30:00] Bayo: audio omitted',
  '[02/02/2026, 01:31:00] Bayo: jollof jollof jollof',
  '[02/02/2026, 01:50:00] Bayo: jollof again?',
  '[02/02/2026, 02:00:00] Ada: abeg 😂😂',
  '[03/02/2026, 09:00:00] Bayo: This message was deleted',
  '[03/02/2026, 09:05:00] Ada: jollof tonight',
  '[05/02/2026, 09:05:00] Ada: Missed voice call',
  '[05/02/2026, 09:06:00] Bayo: jollof',
  '[05/01/2025, 10:00:00] Ada: old year message',
].join('\n') + '\n';

describe('createStats', () => {
  const s = feed(DUO, { year: '2026' });
  const ada = s.people.find((p) => p.name === 'Ada');
  const bayo = s.people.find((p) => p.name === 'Bayo');

  it('filters by year', () => {
    expect(s.totals.messages).toBe(13);
    expect(s.period).toMatchObject({ year: '2026', first: '2026-02-01', last: '2026-02-05', spanDays: 5 });
  });

  it('counts conversation starters with a 6-hour gap', () => {
    // Sessions: 07:00, 23:59, 09:00 (3 Feb), 09:05 (5 Feb). 01:30 is within 6h of 23:59.
    expect(s.totals.sessions).toBe(4);
    expect(ada.starts).toBe(3);
    expect(bayo.starts).toBe(1);
  });

  it('finds greetings, affection, laughs and who caused them', () => {
    expect(ada.gm).toBe(1);
    expect(bayo.gm).toBe(1);
    expect(ada.pet).toBe(1);
    expect(bayo.love).toBe(1);
    expect(ada.miss).toBe(1);
    expect(ada.sorry).toBe(1);
    expect(bayo.laughs).toBe(2);
    expect(ada.laughsCaused).toBeGreaterThanOrEqual(1);
  });

  it('counts media, deletes, calls and night messages', () => {
    expect(s.totals.voiceNotes).toBe(1);
    expect(s.totals.deleted).toBe(1);
    expect(s.totals.calls).toBe(1);
    expect(bayo.night).toBe(3);
  });

  it('finds signature words and the Naija word, but never names', () => {
    expect(s.signatureWords[0]).toEqual({ word: 'jollof', count: 6 });
    expect(s.signatureWords.map((w) => w.word)).not.toContain('ada');
    expect(s.naijaWord).toEqual({ key: 'abeg', count: 1 });
  });

  it('tracks streaks and the busiest day', () => {
    expect(s.longestStreak).toEqual({ days: 3, from: '2026-02-01', to: '2026-02-03' });
    expect(s.busiestDay).toEqual({ date: '2026-02-01', count: 5 });
    expect(s.longestGap.days).toBe(2);
  });

  it('never keeps message text', () => {
    const json = JSON.stringify(s);
    expect(json).not.toContain('silly');
    expect(json).not.toContain('already');
  });

  it('produces insights', () => {
    expect(archetype(s).title).toBeTruthy();
    const v = vibeScore(s);
    expect(v).toBeGreaterThanOrEqual(60);
    expect(v).toBeLessThanOrEqual(100);
    expect(quiz(s).length).toBeGreaterThan(0);
  });
});

describe('groups', () => {
  const GROUP = [
    '01/03/2026, 10:00 - Ada: who dey for jollof',
    '01/03/2026, 10:01 - Bayo: me 😂',
    '01/03/2026, 10:02 - Chi: lol',
    '01/03/2026, 10:03 - Bayo: <Media omitted>',
    '01/03/2026, 10:04 - Ada: haha',
    '01/03/2026, 10:05 - Bayo: sticker omitted',
  ].join('\n') + '\n';
  const s = feed(GROUP, {});
  it('detects a group and hands out awards', () => {
    expect(s.isGroup).toBe(true);
    const a = awards(s);
    expect(a.find((x) => x.id === 'chatterbox').name).toBe('Bayo');
    expect(a.find((x) => x.id === 'ghost').name).toBe('Chi');
    expect(s.bestDuo.keys.length).toBe(2);
  });
});

describe('helpers', () => {
  it('reads the chat name from the file name', () => {
    expect(chatNameFromFile('WhatsApp Chat with Tolu.txt')).toBe('Tolu');
    expect(chatNameFromFile('WhatsApp Chat - Squad Goals.zip')).toBe('Squad Goals');
    expect(chatNameFromFile('_chat.txt')).toBe(null);
  });
  it('scans senders and years', () => {
    const sc = createScan();
    for (const r of parseText(DUO, { dateOrder: 'DMY' }).records) sc.push(r);
    const out = sc.result();
    expect(out.senders.map((x) => x.name).sort()).toEqual(['Ada', 'Bayo']);
    expect(out.years).toEqual([{ year: '2025', count: 1 }, { year: '2026', count: 13 }]);
  });
});

import { shortName } from '../lib/format.js';
describe('shortName', () => {
  it('keeps the first name normally', () => { expect(shortName('Tolu Adeyemi')).toBe('Tolu'); });
  it('does not turn a contact into a pronoun or title', () => {
    expect(shortName('He 🫶')).toBe('He 🫶');
    expect(shortName('Mr Bayo')).toBe('Mr Bayo');
    expect(shortName('She Who Laughs Last')).toBe('She Who');
  });
});
