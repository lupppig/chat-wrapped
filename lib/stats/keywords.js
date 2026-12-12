// lib/stats/keywords.js
// Word lists the stats engine looks for. English plus Nigerian Pidgin.
// Edit freely: each list is matched case-insensitively as whole words or phrases.

const phrases = (list) => new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:${list.join('|')})(?=$|[^\\p{L}\\p{N}])`, 'iu');
const phrasesAll = (list) => new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:${list.join('|')})(?=$|[^\\p{L}\\p{N}])`, 'giu');

export const LAUGH = phrases(['l+o+l+', 'lmf?a+o+', 'ro+fl', 'h+a+h+a+[ha]*', 'h+e+h+e+[he]*', 'kk+k+', 'i\\s?don\\s?laugh']);
export const LAUGH_EMOJI = /[\u{1F602}\u{1F923}\u{1F480}\u{1F62D}]/u; // 😂 🤣 💀 😭

export const PET_NAMES = phrasesAll(['babe', 'baby', 'babyy+', 'bae', 'my love', 'darling', 'sweetheart', 'sweetie', 'boo', 'honey', 'dearest', 'my heart', 'my person', 'hubby', 'wifey', 'my king', 'my queen', 'love of my life', 'olufunmi', 'ife mi', 'obim', 'my sugar']);
export const GOOD_MORNING = phrases(['good\\s?morning', 'gud\\s?morning', 'good\\s?mornin', 'g\\.?m', 'morning o+', 'mornin+g?', 'e\\s?kaaro']);
export const GOOD_NIGHT = phrases(['good\\s?night', 'gud\\s?night', 'goodnight', 'g\\.?n', 'night night', 'sleep well', 'sweet dreams', 'e\\s?kaale', 'nite']);
export const LOVE = phrasesAll(['i\\s?love\\s?(?:you|u)', 'love\\s?(?:you|u)', 'luv\\s?(?:you|u)', 'ily', 'i\\s?dey\\s?love\\s?(?:you|u)', 'love\\s?you\\s?more']);
export const MISS = phrasesAll(['i\\s?miss\\s?(?:you|u)', 'miss\\s?(?:you|u)', 'missing\\s?(?:you|u)', 'i\\s?dey\\s?miss\\s?(?:you|u)']);
export const SORRY = phrases(['sorry', 'sowwy', 'my bad', 'apologi[sz]e', 'forgive me', 'abeg forgive']);
export const THANKS = phrases(['thank\\s?(?:you|u)', 'thanks', 'thx', 'tnx', 'e\\s?se', 'daalu', 'na\\s?gode']);
// Vibe meters: each message counts once per meter if it matches.
export const FLIRTY = phrases(['babe', 'baby', 'bae', 'cutie', 'cute', 'handsome', 'beautiful', 'gorgeous', 'pretty', 'fine boy', 'fine girl', 'kiss(?:es)?', 'cuddle', 'hug(?:s)?', 'my love', 'darling', 'sweetheart', 'love (?:you|u)', 'miss (?:you|u)', 'thinking of (?:you|u)', 'crush', 'wink', 'xo+x*', 'mwa+h?']);
export const FLIRTY_EMOJI = /[\u{1F618}\u{1F60D}\u{1F970}\u{1F609}\u{1F60F}\u{1F48B}\u{1F498}\u{1F496}\u{1F497}\u{1F63B}\u{2764}\u{1FA77}]/u; // 😘 😍 🥰 😉 😏 💋 💘 💖 💗 😻 ❤ 🩷
export const CHEERFUL = phrases(['yay+', 'yes+s', 'amazing', 'awesome', 'great', 'congrat(?:s|ulations)', 'happy', 'excited', 'can\'?t wait', 'so good', 'perfect', 'nice', 'lovely', 'blessed', 'thank god', 'we move', 'e choke', 'sweet', 'woo+', 'cool']);
export const CHEERFUL_EMOJI = /[\u{1F60A}\u{1F604}\u{1F601}\u{1F389}\u{1F973}\u{2728}\u{1F64C}\u{1F606}\u{263A}\u{1F917}\u{1F44F}\u{1F31E}]/u; // 😊 😄 😁 🎉 🥳 ✨ 🙌 😆 ☺ 🤗 👏 🌞
export const SPICY = phrases(['sexy', 'naughty', 'spicy', 'come over', 'come here', 'in bed', 'turn(?:ed|s)? me on', 'want you', 'freaky', 'bad girl', 'bad boy', 'tease', 'behave yourself', 'wink wink', 'you look hot', 'so hot', 'kiss me']);
export const SPICY_EMOJI = /[\u{1F608}\u{1F975}\u{1F445}\u{1F351}\u{1F346}\u{1F4A6}\u{1FAE6}\u{1F92D}]/u; // 😈 🥵 👅 🍑 🍆 💦 🫦 🤭

export const LINK = /https?:\/\//i;
export const CALL = /^(?:missed\s+)?(?:voice|video|group\s+voice|group\s+video)\s+call\b/i;

// Greetings only count in short messages (so "this morning I..." is not a "good morning").
export const GREETING_MAX_WORDS = 8;

// Naija flavour words: we celebrate the chat's favourite one.
export const NAIJA_WORDS = ['abeg', 'omo', 'wahala', 'sha', 'abi', 'sef', 'shey', 'oya', 'jare', 'nawa', 'chai', 'wetin', 'ehen', 'gbam', 'shebi', 'o jare', 'japa', 'ehn', 'kai', 'na wa'];

// Emoji sequences (keeps skin tones and ZWJ families together).
export const EMOJI = /\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})?(?:‍\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})?)*/gu;

export function countMatches(re, text) {
  re.lastIndex = 0;
  let n = 0;
  while (re.exec(text)) n++;
  return n;
}

// Very common words that can never be a chat's "signature" word.
export const STOPWORDS = new Set(`
a about above after again against all also am an and any are aren't as at be because been before being below between both but by can
can't cannot could couldn't did didn't do does doesn't doing don't down during each few for from further had hadn't has hasn't have
haven't having he he'd he'll he's her here here's hers herself him himself his how how's i i'd i'll i'm i've if in into is isn't it
it's its itself let's me more most mustn't my myself no nor not of off on once only or other ought our ours ourselves out over own
same shan't she she'd she'll she's should shouldn't so some such than that that's the their theirs them themselves then there
there's these they they'd they'll they're they've this those through to too under until up very was wasn't we we'd we'll we're
we've were weren't what what's when when's where where's which while who who's whom why why's with won't would wouldn't you you'd
you'll you're you've your yours yourself yourselves im ive dont cant wont didnt doesnt isnt thats whats youre ill id
yes yeah yea yep yup nope okay ok okk okay kk alright fine sure just like get got go going gonna wanna know think see said say
one two now now. today tomorrow yesterday time day night morning good well really still even back way come came make made take
want need will let lets thing things much many something nothing anything everything someone anyone people person
oh ohh ah ahh eh hmm hm mm uh um wow omg lol lmao haha hahaha hehe ooo oo o na dey go come for don dem wey wetin una
also too abeg sha oya o, the. it's ya u ur r n y pls plz please thank thanks message deleted omitted media image sticker audio video
call missed voice null https http www com edited this
love loves loved luv babe baby bae dear darling honey miss missing morning night goodnight sleep sorry thank
laugh more way where here there yes will can just really very much lot lots guy guys girl man
`.split(/\s+/).filter(Boolean));
