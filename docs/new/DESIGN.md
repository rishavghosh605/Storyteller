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
