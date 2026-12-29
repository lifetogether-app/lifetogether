# Decisions

What has been agreed about LifeTogether. The database has its own page:
[schema.md](schema.md). When a decision changes, update it here.

## What the app is for

LifeTogether helps Christians live out spiritual disciplines together. It
starts with Bible reading plans, and is named after Dietrich Bonhoeffer's book
_Life Together_.

- **Gospel-centred, never legalistic.** Reading is a gift, not a score. There
  are no streaks, statistics or rankings, and nothing tells people they are
  behind.
- **The Bible text comes first.** Social features support the reading and stay
  out of its way.
- **The first users are family and close friends.** Leave out anything a handful
  of people who trust each other don't need.
- **Most people read on a phone,** and some are older. Text is large and
  buttons are easy to tap.

## How it works

- People sign in with Google only.
- The app is invite-only for now. Someone new needs an invite link, to a plan or
  to the app, or an email on the approved list. The API's `SIGN_UPS` setting
  opens it to anyone. Before that, limit how much ESV text each person can load.
- The privacy page is open to anyone, and linked below the sign-in button and in
  the account menu. Update it whenever what the app keeps, or who can see it,
  changes.
- Home opens on one reading: the next one that isn't finished, from today on.
  "Calendar" and "Your plans" are small links below it. Someone without a plan
  sees the plans to choose from.
- When several plans have an unfinished reading that day, Home shows the newest
  plan.
- "Finish reading" is a button at the end of the chapter. It works on any day of
  the plan, early or late. "Marked as finished" shows for 10 seconds with an
  Undo, and goes away early if someone starts writing a note.
- Each plan has a calendar, which opens the reading of any day, past or future.
  Everyone sees only their own. It shows the days they have read and where they
  wrote a note. A day left unread looks the same as one still to come. "Mark as
  not read" keeps the note.
- Once today's reading is finished, Home and "Your plans" link back to it until
  the day is over.
- After finishing, people can write under "Your notes", with the hint "A
  reflection, a prayer, or a question". Each person has one note for each
  reading. It is saved with a Save button, not by itself, and can be edited or
  deleted.
- Notes are written straight onto the page, without a box. A saved note says who
  can read it. The page asks before leaving writing that isn't saved.
- Notes are private unless "Share with others" is ticked. Shared notes are seen
  by everyone reading the plan.
- Other people's notes are on their own page, which opens from "Read others'
  notes" once someone has finished the reading.
- Starting a plan means choosing a start date and the weekdays to read on.
- "Edit plan" reschedules the rest of the plan, from the next reading on. Past
  dates stay. Readings finished ahead of time are rescheduled with the rest, and
  stay finished. Only the person who started the plan can do this, because it
  reschedules everyone's readings.
- People read together by joining the same plan, on the same dates. "Invite
  others" gives a link that works for 7 days. Anyone reading the plan can send
  one, and it shows who it is from before signing in. Someone who joins late
  starts from that day's reading.
- "Invite a friend", in the account menu, gives a link to the app itself. The
  friend chooses their own plan. It also works for 7 days.
- "Your plans" names the others reading each plan.
- Ending a plan archives it. Plan runs are never deleted, because notes belong to
  them. When others are reading it too, this is called leaving, and they carry
  on. An invite link lets someone back in.

## Planned

Agreed, but not built:

- **Groups:** for people who read several plans together. They come after the
  first release, as a second section beside the plans. There are no tabs until
  groups exist.

## Look

Calm, soft and simple, like a well-made Bible.

- The background is pale blue on every screen except the reading page, which is
  white. Text is navy or near-black. No beige or cream.
- Colours are defined in `apps/web/src/index.css`. The soft red, `ribbon`, is an
  accent.
- Newsreader is for headings and Scripture. Instrument Sans is for the rest.
- Headings come in three sizes: Bible references, page titles and section
  titles. Only Home and the sign-in page have larger lettering of their own.
- White cards hold a plan, a list, or an error on the blue background. A plan's
  other actions are tiles with an icon and a label.
- Errors have a small icon and dark text. One that keeps a page from loading has
  a "Try again" button.
- A page says "Loading…" only after half a second.
- Plans are drawn as plain books. Only the Bible on the sign-in page has a
  cross.
- The reading page has no top bar, and its text is centred on wide screens. The
  red ribbon is a bookmark, never a button. Verse numbers are grey.
- Buttons are solid navy for the main action, a navy outline for a second one,
  and underlined text for a quiet one. They have softly rounded corners, are
  50px tall, or 44px where space is short, and fill the width on phones. Aim for
  one main button on a screen, or on each card. Red is only for the last step of deleting a note.
- Links that stand on their own are underlined, except back links, which have an
  arrow.
- Few icons and no emojis in the interface. They come from Lucide.
- Components come from shadcn/ui on Base UI, restyled to fit. They shouldn't
  look like the defaults.

## Wording

Plain and short, the way a person would say it. For example, the New Testament
plan is described as "Read the New Testament from Matthew to Revelation." Avoid
anything that sounds like marketing or AI.

## ESV text

The text comes from the ESV API. [Crossway's terms](https://api.esv.org/) shape
how the app uses it:

- Show "ESV" with the text, and the full copyright notice on the page.
- Store no more than 500 verses, and no more than half of any book. The API
  keeps only recent passages, in memory.
- Never change the words.
- The app has to stay non-commercial.
- Keep the API key on the server.

When the text can't be loaded, the page links to ESV.org instead.

Use the World English Bible, which is in the public domain, for tests, mockups
and screenshots. Don't give ESV text to AI tools.

## Technology

- A pnpm and Turborepo monorepo in TypeScript.
- `apps/web`: React, Vite, Tailwind, React Router and TanStack Query.
- `apps/api`: Hono and Better Auth. The web app takes the types of requests and
  answers from its routes, through Hono's client, and never declares them again.
- `packages/db`: Postgres with Drizzle.
- Code is grouped by feature, such as `plans` and `reading`. In `apps/web`, what
  several features share goes in `components` if it draws something, and in `lib`
  if it doesn't.
- Vercel hosts the web app, and Railway the API and database. There is a staging
  copy of everything. [deployment.md](deployment.md) says how it is set up.
- The licence is AGPL-3.0.
