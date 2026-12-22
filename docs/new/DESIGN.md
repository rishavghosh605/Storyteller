# Grandma Storyteller, the new look (/new)

A separate copy of the app under `/new`, so the current app at `/` is never touched.
It reads and writes the same journeys (same browser storage, same GitHub library).

## Who and what for
One learner, listening to a book told by a warm grandmother, in German and English, to pick up
German the way you pick up a first language: by listening. Not a lesson, not a chat screen.

## Feel
A lamp-lit reading room in the evening. Quiet, warm, unhurried. The picture and her voice are
the stars; every control stays out of the way until it is needed.

## Principles
1. **One thing at a time.** The stage shows the picture, Grandma and what she says. Everything else is one tap away.
2. **Warm, not cute.** Real type, real spacing, soft light. No clutter, no emoji, no toy-like chrome.
3. **Never lose your place.** Where you are is always visible and one tap resumes it.
4. **Calm motion.** Slow, small, purposeful. Respect reduced motion.
5. **Works with ears and fingers.** Voice, keyboard and touch all reach everything.

## Constraints
Free, static (GitHub Pages), no account, no live AI, no API key. Phone and computer.

## Rules of the build
- Small batches: five or six changes, then look at the result at desktop and phone size, then decide the next batch.
- Nothing outside `docs/new/` changes (shared libraries under `docs/vendor/` and `docs/samples/` are only read).

## Study view and marks (the /new route)
- `[[ ... ]]` wraps anything Grandma adds that is not the book's own content, in German or English.
- Sound tags (`<laugh>`, `<sigh>`, `<breath>`) were tried and dropped at the user's request. Old texts that carry them have them removed.
- Texts panel, **Study** switch: on, the additions are hidden and German and English are plain translations of each other. Off, additions stay.
- The speech cloud and word lists never show tags or brackets.
- Claude's standing instruction teaches both marks (copy it again under Workshop, Set once).
- Files made with the old instruction still work in both routes. Files with marks show the brackets in the current app at `/`.

## Batches so far
A foundation (type, header with progress line, floating dock, framed picture, welcome) · B study view and marks · C sheets, buttons, cards, shelf, focus rings · D Texts panel, Sound corner, phone fixes (tea room dock, sideways overflow).

G reliability and study: screen stays awake while she tells, offline app shell (sw.js, network first), storage persistence, study view in paired rows, import checks for the marks.

UX rounds: 1 first visit and books · 2 workshop (action first, texts on request) · 3 More as a menu with switches · 4 settings (text size, speed, sounds on top) · 5 swipe gestures, focus, Continue in Contents.
