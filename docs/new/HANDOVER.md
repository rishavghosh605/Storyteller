# Handover: the /new redesign of Grandma Storyteller

Paste the "Start message" at the bottom into a fresh session. Everything else is context.

## What exists
- Current app: `docs/` (served at /). Do not change it unless the user says so.
- Redesign: `docs/new/` (served at /new/). Same code as the current app plus the changes below. It shares browser storage and the GitHub library with `/`, and reads `docs/vendor/` (pdf.js, Kokoro, Supertonic) from the folder above.
- Live: https://rishavghosh605.github.io/Storyteller/new/
- Branch `claude/peaceful-hopper-l7oyeh`; every change is committed there, pushed, then fast-forward merged into `main` (fetch origin main, checkout main, merge --ff-only origin/main, merge --ff-only the branch, push origin main, checkout the branch).
- After ANY change in `docs/new/js` or `docs/new/css` run `node tools/stamp-new.mjs` (versions the files; a test-like guard for the current app is `tools/stamp.mjs`).
- Tests: `node --test tests/markup.test.mjs tests/format.test.mjs tests/phonics.test.mjs` (31 pass). Browser checks: Playwright is installed; a local server is `python3 -m http.server 8765 --directory docs`.
- User preferences: no em dashes in replies; built-in web search/fetch first, Firecrawl only if those fail; small atomic batches of 5 or 6 changes, check desktop (1360x820) and phone (390x780) screenshots after each, then decide the next batch.

## Batches done
A foundation (Fraunces and Inter type, header with progress line, floating dock, framed picture, welcome panel) · B Study view and marks · C sheets, tabs, buttons, cards, shelf, focus rings · D Texts panel, Sound corner, phone fixes (sideways overflow from the body grid column, tea room dock) · E welcome panel, picture slides left when Texts open, calmer room changes, prompts · F app icon, web app manifest, picture lighting (this batch).

## Marks and Study view (built)
- `[[ ... ]]` wraps Grandma's own additions in German and English. `<laugh> <sigh> <breath>` are sound tags in German lines; only Supertonic acts them, other voices get them removed (`heard()` in app.js, `forVoice` in `docs/new/js/markup.js`).
- Texts panel has a Study switch: on hides both marks so German and English are plain translations. The cloud and word lists never show marks.
- The Claude instruction (`claudeInstruction()` in `docs/new/js/format.js`) now REQUIRES German feelings in `[[ ]]` and 2 to 5 sound tags per sequence; each texts request ends with a reminder. The user must copy the instruction again (Workshop, Set once).
- Unverified: real Claude output following these rules, and Supertonic really acting the tags (its public ONNX assets may not support them; the Settings > Voices tag test box exists for that).

## Painted Grandma (built)
She is now a ChatGPT picture, `docs/new/art/base.webp`, with small patches over the eyes and mouth. `tools/grandma-art.py` cuts them; `#eyes` and `#mouth .m-*` keep blinking, mouth levels and sleeping working. The cat and teacup are still drawn SVG. Painted eyes do not glance around or lift brows, and head moves are small leans of the whole picture.

In use from ChatGPT (chat "Create grandmother portrait image"): base, eyes closed, mouth slightly open. The wide and "o" mouths are reshaped from the open one. The edits come with a checkerboard painted in instead of transparency, which is fine because only the eyes and mouth are taken from them. Never generated (free image limit): mouth wide open, round "oh", teacup instead of book, sleeping grey tabby cat.

To add new pictures, run
`python3 tools/grandma-art.py base.png --blink closed.png --talk open.png [--wide wide.png] [--o o.png]`
and look at all the faces. A new teacup or cat picture also needs its own layer in `index.html`.

## Other open ideas
Gemini TTS as an optional English voice (needs a key, free limits unconfirmed); a pacing setting for pauses (fixed waits in `docs/new/js/story.js`); pre-rendered audio if a cloud voice wins the user's listening test.

## Start message (paste into the new session)
I am continuing the redesign of Grandma Storyteller. Read `docs/new/HANDOVER.md` in rishavghosh605/Storyteller (branch claude/peaceful-hopper-l7oyeh) first. Work only in `docs/new/` (live at /new/), in small batches of 5 or 6 changes, with desktop and phone screenshots after each. First task: make Grandma look less like a stick figure and more immersive and a little 3D. I will give you ChatGPT-made images if needed, so tell me exactly what layers you want.
