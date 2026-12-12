# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Naija-first: young Nigerians at home and in the diaspora. Naija humour and Pidgin are core to the brand, not a bonus. The core user is a person in a close relationship who wants a fun look back at a chat that matters to them:

- **Couples**: partners looking back at their year of texting.
- **Besties**: two friends.
- **Squads**: group chats of friends.
- **Family**: family group chats.

The usual moment: someone on their phone, often late in the year or around Valentine's Day, exports a chat from WhatsApp and wants a story to watch, laugh at and post to their WhatsApp Status or send back to the chat.

## Product Purpose

Chat Wrapped turns an exported WhatsApp chat into a "Wrapped"-style story with stats, awards, jokes and a vibe check, plus share images and a story video sized for Status. Success means people share their story and the people who see it come and make their own. It should also become a moment people come back to every year, December and Valentine's especially. It is a fun side project with no business model required.

## Positioning

Everything happens on the user's phone. The chat is read and analysed in the browser and is never uploaded. There is no account and no database. The story is built for one relationship and its type: couples, besties, squads and family each get different copy, awards and soundtrack. Sharing to WhatsApp Status is the main way people leave the app.

## Operating Context

- Used on phones in Safari (iPhone) and Chrome (Android).
- Getting a chat in means exporting it with WhatsApp's own Export chat, then picking the .txt or .zip in the app.
- Getting it out happens through the phone's share sheet: WhatsApp Status, a WhatsApp chat or Instagram Stories.
- Many people arrive from a friend's Status or a WhatsApp invite link.

## Capabilities and Constraints

**Live at https://chat-wrapped-alpha.vercel.app** (Next.js static export on Vercel).

**Reading the chat**
- Parses both the iOS and Android export formats.
- Works out the phone type and the date format automatically; the user is never asked either.

**The story**
- Opens with a "rip the pack" moment, then plays story beats with music.
- Beats include: totals, balance, who texts first, reply speed, the hour-by-hour clock, busiest day, streak calendar, quiet spells, emoji, love/friendship language, the laugh meter, media, most used words, the vibe check (aura, chemistry and meters), After dark (couples only), a quiz, squad awards, the archetype, and a finale.

**Sharing**
- A summary card with a Safe/Spicy toggle.
- Any single slide as an image.
- The full story as an MP4 video, or a Status cut of 30 seconds or less.
- Everything goes out through the Web Share API.

**Music**
- An original soundtrack per mode, generated in the browser with no licensed audio.

**Demo and how-to**
- A demo story built from a made-up chat.
- An animated walkthrough of how to export a chat.

**Constraints**
- No message text is kept in the results.
- Private slides (most used words, After dark) only go on share images when the user turns on Spicy.
- Uses WhatsApp's export only; it never reads chats from the phone directly.

## Brand Commitments

**Name:** Chat Wrapped. It is not affiliated with WhatsApp and must not use WhatsApp's branding or copy its screens.

**Voice:** short, cheeky and confident, with Naija vibes throughout (Pidgin, local references). The humour is set per mode.
- **Couples:** bold adult humour is welcome (flirty, suggestive, "go harder"), but never explicit.
- **Besties and squads:** roasting.
- **Family:** always clean and wholesome. No spicy awards or jokes.

**Design:** the user loves the current design. Add features without restyling unless asked.

## Evidence on Hand

- **Demo chat:** synthetic (`lib/demo.js`) with made-up names (Darasimi and Jenny; The Owambe Squad).
- **Not available:** no real testimonials, user counts, press or partner logos exist. Do not invent any.

## Product Principles

1. **Private by design.** The chat never leaves the phone, and nothing private is shared without the user choosing Spicy.
2. **Made to be shared.** Every screen should be worth posting to Status, and the way out is always one tap.
3. **Feel seen, then laugh.** The facts are specific to this relationship, and the jokes land because the facts are real.
4. **The right humour for the relationship.** Couples get spicy, friends get roasted, family stays sweet.
5. **No friction.** Never ask what can be detected: phone type, date format, who "you" are where possible.

## Accessibility & Inclusion

- Respect reduced motion.
- Text over the animated backgrounds must stay readable.
- The music has a mute toggle that is remembered.
- The story auto-advances and can be paused by pressing and holding.
