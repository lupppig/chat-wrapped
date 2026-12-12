# Chat Wrapped

Your WhatsApp chat, wrapped. A story-style recap of the year for **couples**, **besties**, **squads** and **family**, with a 9:16 card made for WhatsApp Status and Instagram Stories.

**The chat never leaves your phone.** The export is read in a Web Worker in the browser, turned into counts, and forgotten. There is no server, no database and no analytics on message content.

## How it works

1. Pick a mode: 💞 Couples, 🤝 Besties, 👯 Squad or 🏠 Family.
2. Export the chat from WhatsApp (**Without media**) and open the `.zip` or `.txt` here.
   - iPhone: chat name → Export Chat → Without Media → Save to Files, then pick the zip.
   - Android: ⋮ → More → Export chat → Without media, then pick the file.
3. Tap your own name, pick the year, tear the pack and watch the story.
4. Share the card to Status or Stories with the native share sheet (iOS Safari 15+ and Android Chrome), or save the image.

## What's in the story

| Couples and Besties | Squad and Family |
|---|---|
| Total messages and words | Total messages and words |
| Who carried the chat | Leaderboard |
| Who texts first | Prime time and loudest day |
| Reply speed | Days talking and streaks |
| Your clock and night-owl share | Awards: Chatterbox, Night Owl, Chat Reviver, First Responder, Comedian, Voice Note Champion, Paparazzi, The Ghost and more |
| Biggest day, streaks, the quiet spell | The duo inside the group |
| Top emoji each | Group emoji and favourite words |
| Love or friendship language (good mornings, "miss you"s…) | Group archetype |
| Laugh meter: who makes whom laugh | |
| Voice notes, photos, deleted messages | |
| Signature words and the Naija word of the year | |
| A "who's more likely" quiz | |
| Duo archetype and a for-fun vibe score | |

The share card has a **Safe** mode (default) that shows only fun numbers, and an opt-in **Spicy** mode that adds the signature word and, for couples, the "I love you" count.

## Develop

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm test         # parser, stats engine and a render smoke test (synthetic chats only)
pnpm build        # static export to out/. Host it anywhere (Vercel, Netlify, Cloudflare Pages)
```

## Layout

```
app/                 Next.js app (static export)
components/          Screens: Home, Upload, Setup, PackRip, Story, ShareScreen, beats
lib/parse/           WhatsApp export parser (iOS + Android, day/month order detection, zip)
lib/stats/engine.js  Streaming stats: sessions, reply times, streaks, emoji, keywords
lib/stats/insights.js Archetypes, vibe score, squad awards, quiz
lib/stats/keywords.js Word lists (English + Pidgin). Edit freely
lib/share/card.js    1080x1920 canvas card
lib/worker/          Module Web Worker + client
```

## Rules

- **Never commit a real chat export.** Tests use synthetic chats with made-up names.
- The stats result must never contain message text. `tests/engine.test.js` checks this.
- Keep everything on-device. No network calls with chat data, ever.

Not affiliated with WhatsApp or Meta.
