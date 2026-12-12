import { describe, it, expect } from 'vitest';
import { makeStoryLink, readStoryLink, hasStoryLink } from '../lib/share/link.js';
import { demoStats } from '../lib/demo.js';

describe('story link', () => {
  it('round-trips the story and stays a sane length', async () => {
    const { stats, me, chatName } = demoStats(false);
    const url = await makeStoryLink({ stats, modeId: 'couples', chatName, me, spicy: true, origin: 'https://x.test' });
    expect(url.length).toBeLessThan(6000);
    const hash = url.slice(url.indexOf('#'));
    expect(hasStoryLink(hash)).toBe(true);
    const s = await readStoryLink(hash);
    expect(s.modeId).toBe('couples');
    expect(s.spicy).toBe(true);
    expect(s.from.n).toBe('Darasimi');
    expect(s.stats).toEqual(stats);
  });
  it('leaves out the most used words without Spicy', async () => {
    const { stats, me, chatName } = demoStats(false);
    const url = await makeStoryLink({ stats, modeId: 'couples', chatName, me, spicy: false, origin: 'https://x.test' });
    const s = await readStoryLink(url.slice(url.indexOf('#')));
    expect(s.stats.signatureWords).toEqual([]);
    expect(s.spicy).toBe(false);
  });
  it('rejects a broken link', async () => {
    expect(await readStoryLink('#w=z.not-real')).toBe(null);
  });
});
