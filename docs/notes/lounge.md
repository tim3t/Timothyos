# OBSERVATION LOUNGE (meditation)

Working notes for Claude. App 2.96, bridge 1.55, D86. Code: `js/src/34-lounge.js` (`obl`), CSS prefix `ob-`, test `app_e2e101` (browser, mock_v24 `medmode`) and `bridge_meditation` (bridge).

## Notion

- **🧘 Meditation** (`NOTION_MEDITATION_DATABASE`, id in CONFIG), created by Claude with Timothy's go-ahead (1 Dec 2026, his choice B) under the Life Hub: Session (title, "Box · 15 min"), Date (start time, ISO with time), Minutes, Planned (0 for OPEN), Breathing (Quiet sit, Box, 4-7-8, Even), Sound (Silence, Engine hum, Soft rain, Bowls), Calm (1 to 5 or empty), Note, App ID. Timothy connects it to the integration himself.
- Bridge keys: `MED_BREATH` / `MED_SOUND` map the app's keys (`quiet box 478 even`, `none hum rain bowls`) to the select names; `meditation_(from)` (newest first, at most 400 days, cached 2 minutes under `mgen`), `meditationSave_` (whole session by App ID, safe to repeat), `meditationRemove_` (to the trash). In `schemaSpec_()`, so the column check and the weekly export include it.

## The app

- **Clock, not timers.** A session is `{ id, t0, plan, br, snd, bell, b5 }`; everything shown is worked out from `Date.now() - t0`. `breath(s)` gives the step, the seconds left and the ring's scale (eased between the step's start and end sizes), so the ring is drawn per frame, never by a CSS transition (moving the window into a redraw would cancel one).
- **The window is kept.** `win()` builds `#obWin` once; `draw()` renders the page and appends it into `#obSlot`. During a session `render(true)` returns early (`obl.holdRedraw()` in 90-app-shell), so background syncs don't touch the page. The stars are a canvas drawn in `sky()` (rAF, only while the station shows and the page is visible; still under reduced motion).
- **Ending.** END, a timed end (`obTick`, every 500 ms), or leaving the station (`go()` calls `obl.leave()`) all go through `finish(early)`: minutes are the plan when it ran its course, otherwise the whole minutes sat; under one minute nothing is kept. The session is queued (`tos.loungeq.v1`, an array, in `BK_QUEUES`) and saved at once with calm empty; `answer()` saves it again with the calm and line (SKIP with no line saves nothing more).
- **HABITS.** 5 minutes or more: `tickHabit(day)`. HABITS writes a whole day, so with a copy older than 2 minutes it sets `hb.medAfter` and reloads; `loadHabits` ticks MEDITATED once the day is read. Never writes a day from a stale copy.
- **Standby and the screen.** `checkIdle` skips while `obl.busy()`; the session asks for its own wake lock (released at the end). FULL SCREEN is drawn by the app (`ob-big`, fixed over everything) and asks the browser for full screen too, as HOLODECK does.
- **Sound.** Web Audio, made on the iPad: hum (55/82.5/110.2 Hz sines with slow wobble), rain (brown-ish noise, low-passed), bowls (196 to 294 Hz with 2.76 and 5.4 partials, every 8 to 14 s). **The bell is low on purpose:** 174.6 Hz with faint 349.2 and 482 Hz overtones through a 1.2 kHz low-pass, 7 s decay. Timothy found the mockup's 528 Hz bell jarring; e101 asserts no tone above 600 Hz.
- **Settings** `tos.lounge.v1` `{len, br, snd, bell}`: PROFILE SYNC row `lounge`, `BK_KEYS`. Sessions read back: `tos.lounges.v1` (a copy).
- **COMPUTER:** "Meditate now" plus "Meditate N minutes" for each length (words include the number, so "meditate 10" finds it). The bar shows the station as **LOUNGE** (`bar` in `STATIONS`).
- **Breathing order** comes from `BR_ORDER`: an object's own key order puts `"478"` first.
