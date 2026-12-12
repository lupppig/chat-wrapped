// lib/format.js — numbers, dates and names for the story.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const num = (n) => (n == null ? '–' : Math.round(n).toLocaleString('en-US'));
export const pct = (x) => `${Math.round((x || 0) * 100)}%`;
export const weekday = (i) => DAYS[i] ?? '';
export const monthName = (ym) => (ym ? `${MONTHS_FULL[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}` : '');

export function shortDate(iso, withYear = false) {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00Z`);
  const s = `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  return withYear ? `${s} ${d.getUTCFullYear()}` : s;
}

export function longDate(iso) {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00Z`);
  return `${DAYS[d.getUTCDay()]}, ${d.getUTCDate()} ${MONTHS_FULL[d.getUTCMonth()]}`;
}

export function hourLabel(h) {
  if (h == null) return '';
  if (h === 0) return '12 midnight';
  if (h === 12) return '12 noon';
  return h < 12 ? `${h}am` : `${h - 12}pm`;
}

export function duration(sec) {
  if (sec == null) return '–';
  if (sec < 60) return `${Math.round(sec)} sec`;
  const m = sec / 60;
  if (m < 60) return `${Math.round(m)} min`;
  const h = m / 60;
  return `${h < 10 ? h.toFixed(1).replace(/\.0$/, '') : Math.round(h)} hr`;
}

const PHONE = /^\+?[\d\s().-]{7,}$/;

/** "You" for the user, a first name for everyone else. */
export function who(p, me) {
  if (!p) return '';
  if (me && p.key === me) return 'You';
  if (PHONE.test(p.name)) return p.name;
  return p.name.split(/\s+/)[0];
}

/** Same as who(), but for the middle of a sentence. */
export const whoLower = (p, me) => (me && p?.key === me ? 'you' : who(p, me));

export function wordsAsBooks(words) {
  const novels = words / 80000;
  if (novels >= 1) return `That's ${novels >= 10 ? Math.round(novels) : novels.toFixed(1).replace(/\.0$/, '')} novel${novels >= 1.05 ? 's' : ''} worth of words.`;
  const pages = Math.max(1, Math.round(words / 300));
  return `That's ${num(pages)} pages of a book.`;
}
