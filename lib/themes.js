// lib/themes.js — one look and one voice per mode. The engine underneath is the same.

export const MODES = {
  couples: {
    id: 'couples', label: 'Couples', emoji: '💞', tagline: 'Your love story, in messages',
    base: '#1f0718', glow: ['#ff4d8d', '#ffb36b'], accent: '#ff7aa8', accent2: '#ffd27a', fg: '#fff7fb',
    pair: 'you two',
    finale: 'Through every good morning, every late-night voice note and every "I\'m sorry", you kept choosing each other. Here\'s to the next chapter.',
    showLove: true,
  },
  besties: {
    id: 'besties', label: 'Besties', emoji: '🤝', tagline: 'Ride or die, in receipts',
    base: '#0b1a0d', glow: ['#c8ff3d', '#ff8a3d'], accent: '#d7ff3f', accent2: '#ff9d57', fg: '#f6ffe9',
    pair: 'you two',
    finale: 'Friends like this don\'t happen by accident. You showed up, again and again. Keep showing up.',
    showLove: false,
  },
  squad: {
    id: 'squad', label: 'Squad', emoji: '👯', tagline: 'Awards night for the group chat',
    base: '#0f0a2b', glow: ['#7c5cff', '#22e1ff'], accent: '#3ee8ff', accent2: '#b59bff', fg: '#f3f1ff',
    pair: 'the squad',
    finale: 'Group chats come and go. This one stayed loud. Protect it at all costs.',
    showLove: false,
  },
  family: {
    id: 'family', label: 'Family', emoji: '🏠', tagline: 'From "Good morning family" to voice notes',
    base: '#1c1208', glow: ['#ffb547', '#2ec4b6'], accent: '#ffc861', accent2: '#47dccb', fg: '#fff9ef',
    pair: 'the family',
    finale: 'Miles apart or down the road, this chat kept everyone close. Call someone in it today.',
    showLove: false,
  },
};

export const MODE_LIST = Object.values(MODES);

/** Background for a beat. `v` rotates the glow so consecutive beats feel different. */
export function themeBg(t, v = 0) {
  const spots = [
    ['12% -6%', '100% 8%', '0% 104%', '96% 98%'],
    ['92% -4%', '0% 10%', '100% 102%', '4% 96%'],
    ['50% -10%', '110% 50%', '-10% 60%', '50% 110%'],
  ][v % 3];
  const [g1, g2] = t.glow;
  return [
    `radial-gradient(70% 40% at ${spots[0]}, ${g1}88, transparent 70%)`,
    `radial-gradient(70% 40% at ${spots[1]}, ${g2}77, transparent 70%)`,
    `radial-gradient(80% 42% at ${spots[2]}, ${g2}55, transparent 70%)`,
    `radial-gradient(60% 36% at ${spots[3]}, ${g1}66, transparent 70%)`,
    t.base,
  ].join(', ');
}
