// lib/copy.js
// Every joke in the story lives here, per mode, so the story screens and the share slides say the same thing.
// Couples get cheeky. Besties and squads get roasted. Family stays wholesome (it's family).
//
// Each line is a function of { a, b, aYou, bYou, ...numbers }, where a/b are display names and
// aYou/bYou say whether that person is the user (for "You have" vs "Tolu has").

const vb = (you, youForm, theyForm) => (you ? youForm : theyForm);
const pick = (mode, table) => table[mode] ?? table.default;

export const copy = {
  introSub: (mode, { people = 2 } = {}) => pick(mode, {
    couples: 'Every "wyd", every "come over", every 2am "u up?". Unwrapped. 😏',
    besties: 'Your year, in receipts. And yes, we kept all of them. 🧾',
    squad: `${people} people. One chat. Zero chill. Let's see who really runs it.`,
    family: `${people} people, endless voice notes and at least one "Who is this?" Let's go. 🏠`,
    default: 'Your year, in receipts.',
  }),

  totalKicker: (mode) => pick(mode, {
    couples: 'You two sent each other', besties: 'Between you two', squad: 'The squad sent', family: 'The family sent', default: 'You sent',
  }),
  totalLine: (mode) => pick(mode, {
    couples: 'Thumbs this busy and you still said "I\'m bored"? 😏',
    besties: 'Could have written a book. Chose gossip instead. ☕',
    squad: 'Muting this chat was never an option, apparently.',
    family: 'And Mummy forwarded at least half of them. 📲',
    default: '',
  }),

  balanceTitleEven: (mode) => pick(mode, { couples: 'Equally obsessed.', default: 'Perfectly balanced.' }),
  balanceLine: (mode, { diff, low, lowYou }) => {
    if (diff < 0.06) return pick(mode, { couples: 'Same energy, same screen time. Cute. ⚖️', default: 'As all things should be. ⚖️' });
    if (diff > 0.3) {
      return pick(mode, {
        couples: `${low} ${vb(lowYou, 'have', 'has')} some catching up to do. Texting back is free, babe. 😮‍💨`,
        besties: `${low} ${vb(lowYou, 'owe', 'owes')} some texts. And maybe an apology. 🙄`,
        default: `${low} ${vb(lowYou, 'have', 'has')} some catching up to do. 😅`,
      });
    }
    return pick(mode, { couples: 'Close. But somebody is a little more down bad. 👀', default: 'Close, but not quite even.' });
  },

  starterLine: (mode, { close, waiter, waiterYou }) => {
    if (close) return pick(mode, { couples: 'You both shoot your shot. Love that for you. 🏹', default: 'You both reach out. That\'s the dream. 🤝' });
    return pick(mode, {
      couples: `${waiter} ${vb(waiterYou, 'wait', 'waits')} to be texted first. Playing hard to get? 😏`,
      besties: `${waiter} ${vb(waiterYou, 'wait', 'waits')} to be texted first. The audacity. 👀`,
      default: `${waiter} ${vb(waiterYou, 'wait', 'waits')} to be texted first. We see you. 👀`,
    });
  },

  replyLine: (mode, { same, fast, fastYou, slow, slowYou }) => {
    if (same) return pick(mode, { couples: 'Same energy. Honestly? Twin flames. 🔥', default: 'Same energy. Love to see it.' });
    return pick(mode, {
      couples: `${fast} ${vb(fastYou, 'reply', 'replies')} like the phone lives in ${vb(fastYou, 'your', 'their')} hand. ${slow}… ${vb(slowYou, 'take', 'takes')} ${vb(slowYou, 'your', 'their')} sweet time. Mysterious. 🙄`,
      besties: `${fast} ${vb(fastYou, 'reply', 'replies')} in seconds. ${slow} ${vb(slowYou, 'reply', 'replies')} when the stars align. ✨`,
      default: `${fast} ${vb(fastYou, 'reply', 'replies')} like the phone is glued to ${vb(fastYou, 'your', 'their')} hand. ${slow}… ${vb(slowYou, 'take', 'takes')} ${vb(slowYou, 'your', 'their')} time.`,
    });
  },

  nightLine: (mode, { share }) => pick(mode, {
    couples: `${share} of your texts went out between midnight and 5am. What exactly were you two discussing at 2am? 😏`,
    besties: `${share} after midnight. Who is gossiping at 3am?! ☕🦉`,
    squad: `${share} of messages landed between midnight and 5am. Who's awake?! 🦉`,
    family: `${share} after midnight. Who is up sending "Good morning" at 3am? 🦉`,
    default: `${share} of messages were sent between midnight and 5am. Go to sleep! 🦉`,
  }),

  busiestLine: (mode) => pick(mode, {
    couples: 'What happened that day? Actually… don\'t tell us. 👀',
    besties: 'What tea got spilled that day? ☕',
    squad: 'Something big went down. 👀',
    family: 'Wedding? Owambe? Someone\'s birthday? 🎉',
    default: 'What happened that day? 👀',
  }),

  streakLine: (mode) => pick(mode, {
    couples: 'Can\'t keep your hands off… your phones. 💞',
    besties: 'Real ones stay. 🫡',
    squad: 'This group does not rest.',
    family: 'Family that texts together, stays together.',
    default: 'Real ones stay.',
  }),

  gapLine: (mode) => pick(mode, {
    couples: 'Then you picked up right where you left off. Make-up texts hit different. 😌',
    besties: 'Then picked up like nothing happened. That\'s real friendship.',
    default: 'Then you picked up right where you left off.',
  }),

  loverLine: (mode, { lover }) => `${lover} said it first and said it most. Certified down bad. 💌`,

  laughExtra: (mode) => pick(mode, {
    couples: 'Funny AND fine? Dangerous combination. 😮‍💨',
    besties: 'Comedy duo. Netflix, call us.',
    default: '',
  }),

  deletedLine: (mode, { n }) => pick(mode, {
    couples: `${n} messages deleted. Too spicy for the record? 🫣`,
    besties: `${n} messages deleted. The tea was too hot. 🤐`,
    family: `${n} messages deleted. Wrong group, probably. 😅`,
    default: `${n} messages deleted. We'll never know. 🤐`,
  }),

  wordsKicker: (mode, group) => pick(mode, {
    couples: 'Your most used words (no judgement) 🙈',
    default: group ? 'The group\'s most used words' : 'Your chat\'s most used words',
  }),

  topTalkerLine: (mode, { top, topYou, last, lastYou }) => pick(mode, {
    family: `${top} ${vb(topYou, 'keep', 'keeps')} this family informed. ${last}… ${vb(lastYou, 'are', 'is')} you even here? 👀`,
    default: `${top} ${vb(topYou, 'talk', 'talks')} like ${vb(topYou, 'you pay', 'they pay')} rent here. ${last}, ${vb(lastYou, 'are', 'are')} you even in this group? 👻`,
  }),

  duoLine: () => 'Get a room. Or a DM. Or both. 😏',
};

/** Meter captions, per meter and level (0 low, 1 mid, 2 high). */
export const METER_LINES = {
  flirty: ['Strictly business. Mostly. 🤝', 'Subtle. But we noticed. 😏', 'Honestly? Get a room. 🛏️'],
  cheerful: ['Low-key. Dry humour only.', 'Good vibes, on and off. ☀️', 'Pure sunshine. Exhausting, even. 🌞'],
  spicy: ['Mild. Jollof without pepper. 🍚', 'A little heat. We saw that. 👀', 'Somebody call the fire service. 🚒'],
  sweet: ['Love shown, not said.', 'Soft spots showing. 🥹', 'Sugar levels: dangerous. 🍬'],
  chaotic: ['Calm waters. 🌊', 'Organised chaos. 🌀', 'Absolute static. Nobody is okay. 📡'],
};
