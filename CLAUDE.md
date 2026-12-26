# TimothyOS: working notes for Claude

Personal, LCARS-inspired life dashboard for Timothy, installed as a home-screen web app on his iPad. Since 2.34 the app is named **Bridge** (home-screen name, `<title>`, manifest); **TimothyOS** is the system it runs and stays in the top bar, the repo, storage keys (`tos.*`), the Notion integration name and backup file names. Single user. He works mostly from the iPad (Safari, a-Shell), not a computer.

**This file is the short version** (kept under 30 KB; a test fails if it grows past that). It holds what applies to every change: the architecture, the rules, code conventions, the release checklist and testing. Everything about one station or subsystem lives in its own file under `docs/notes/`: **before changing a station, read its notes file** (the index below), and `docs/notes/quirks.md` before "fixing" anything that looks odd. When a change teaches something worth keeping, write it in that station's notes file, not here.

`docs/DESIGN.md` holds the decisions (D1 to D106; its sections 1 to 13 are the original plan, kept as history) and `CHANGELOG.md` every release. Both are long: search them (`grep "D57" docs/DESIGN.md`, `grep -n "^## 2.59" CHANGELOG.md`) instead of reading them whole. `README.md` is Timothy's setup and daily-use guide: keep it accurate whenever behavior or setup changes.

**`docs/BACKLOG.md` is where parked work lives**: what is waiting on Timothy, what is agreed and not started, what was put off, and the roadmap. Whenever something is postponed, offered or promised in conversation, add it there in the same change; take it out when it is done. A conversation is summarized when it grows long, and anything kept only in chat is lost then.

## Approvals (Timothy's standing rule, 2026-12-23)

This overrides every earlier approval rule, here and in the skills (`timothy-mode`, `poteto-mode`'s overrides), `docs/BACKLOG.md` and the notes.

- **Go ahead without asking:** bug fixes, tests, docs, speed, accessibility, small visual changes, and hiding stations. Ship when tests pass (a push to `main`, by the Release checklist), then send him one short summary with how to undo it.
- **Ask first only for:** new stations or major redesigns, deleting data, database changes, security or keys, new spending, and anything sent to other people.
- **When unsure and it can be undone:** choose, ship, and tell him.

It says when to ask, not what is allowed: the limits under Rules (secrets, privacy, read-only calendars, the Drive scope) still hold. A bridge change can ship too, but only he can deploy it, so the summary says so.

## Notes index

| Area | File | Covers |
|---|---|---|
| Bridge actions | `docs/notes/bridge-actions.md` | Every bridge action: method, name, what it does, limits |
| App core | `docs/notes/app-core.md` | Redraws that keep the page still, the error log, requests and the page's security rules, the service worker, storage (a full store), motion and standby, the SOUND KIT, life areas and colours |
| SYSTEMS | `docs/notes/systems.md` | Bridge version and Notion column checks, backup and restore, PROFILE SYNC, Upkeep in Notion, the weekly Notion export |
| The Bridge, briefing, COMPUTER | `docs/notes/bridge-screen.md` | The overview screen (Time Ribbon, Condition rules, weather, balance, holidays, breaks), ON THIS DAY, the Morning Briefing, the Family calendar and WEEK strip, COMPUTER |
| REVIEW, LEDGER, TIME LOOM | `docs/notes/review-ledger-loom.md` | Weekly Review, Ledger (YNAB, read-only), Time Loom |
| LOG | `docs/notes/log.md` | Captain's Log (authorization, search, Log Ask, bulleted lists, Easter eggs) and SESSIONS |
| Stations, HABITS, LIBRARY, TAROT, APIARY | `docs/notes/stations-habits-library.md` | The station list and pins, the TURBOLIFT, Habits, growing text boxes, Tarot and its books, Apiary, Library |
| ENGINEERING | `docs/notes/engineering.md` | Home Assistant devices, controls, layout, Scenes (tos_ automations only) |
| ASK | `docs/notes/ask.md` | Ask Claude: tools, proposal cards, models, spending |
| INBOX | `docs/notes/inbox.md` | Notes captured to sort later |
| ASTROMETRICS | `docs/notes/astrometrics.md` | The Ship's Year |
| SCIENCE | `docs/notes/science.md` | Public feeds, sky traffic, ISS passes, the Science Log |
| HOLODECK | `docs/notes/holodeck.md` | Channels, the guide, commercial breaks, unreadable and undecodable videos, the relay, tools/ia_fetch.py |
| AUDIO | `docs/notes/audio.md` | The NAS relay, playback, lengths and tags |
| RESSIKAN | `docs/notes/ressikan.md` | The music station |
| MEALS | `docs/notes/meals.md` | Plan, groceries, log and rotation, recipes and COOK, the MEAL LIBRARY and photos |
| OBSERVATION LOUNGE | `docs/notes/lounge.md` | Meditation: sessions on the clock, the kept window, sound and the low bell, 🧘 Meditation, MEDITATED in HABITS, OBSERVE and the sights, the detailed window (WebGL 2), SPOKEN GUIDE (its voice: `docs/GUIDE.md`) |
| SICKBAY | `docs/notes/sickbay.md` | Health days from the Bridge Health shortcut, HEALTH_KEY, readiness, records |
| ARBORETUM | `docs/notes/arboretum.md` | The garden map, zones, Quick Glance |
| ATMOSPHERICS | `docs/notes/atmospherics.md` | Farm weather with memory: Open-Meteo reads, the season year, normals, flying hours, GDD, frost, what APIARY, ARBORETUM and the Bridge borrow |
| TEN FORWARD | `docs/notes/tenforward.md` | People in 🍸 Ten Forward: CREW, OCCASIONS, KEEP IN TOUCH, the queue, Key Date links, the briefing line; LINEAGE (the GEDCOM tree kept on the iPad, re-import, relationships, the fan, FOLLOW THIS LINE); the phases still to come |
| LISTENING POST | `docs/notes/listening-post.md` | The LIVE TUNER (part 35, `sdrd` on the Pi, the shared receiver lock, the NAS archive; the 2.101 internet relay removed); the STATION link to the Pi (stationd.py, Tailscale, the token); the Pi 5 + RTL-SDR plan: phases, rules, open questions, postulates |
| Known quirks | `docs/notes/quirks.md` | Things that look wrong and are deliberate: read before "fixing" odd behaviour |

**pstack** (Lauren Tan's agent skills, MIT) is copied into `.claude/` (skills, agents, adapter; source and exclusions in `.claude/pstack/README.md`), because cloud sessions don't load plugins. `/poteto-mode` and the others run only when Timothy types them; Approvals above comes first.

## Architecture

```
iPad app (static, GitHub Pages: https://tim3t.github.io/Timothyos/)
  index.html · css/app.css · js/app.js (one IIFE, built from js/src/ by tools/build_app.py since 2.73.1) · sw.js (offline shell)
  · sound/lounge (the Lounge's ENGINE HUM files, 2.106) and sound/ui (the SOUND KIT, 2.107), cached apart as tos-sound-N
  │ HTTPS: POST text/plain JSON {key, action, …} for reads and writes (2.58, bridge 1.38; the key never in a URL)
  ▼
Google Apps Script "bridge" (apps-script/Code.gs, runs as Timothy's personal Google account)
  ├─ CalendarApp: Work (read-only forever, shared to personal), Personal (default calendar),
  │    farm (FARM_CALENDAR_ID) and Growth (GROWTH_CALENDAR_ID) once linked, US holidays (read-only)
  ├─ UrlFetchApp → Notion API (Notion-Version 2025-09-03), databases in CONFIG:
  │    🎯 Master Task List
  │    🗓️ Key Dates
  │    🧭 Weekly Reviews
  │    Replicator Queue, Captain's Log, Habits, Library, 🔮 Tarot, 📖 Tarot Books, 🐝 Apiary,
  │    📥 Inbox, 🔭 Science Log, 🛋️ Session Notes, 🛠 Upkeep, 🍽 Meals, 🍽 Dinners, 🩺 Sickbay, 🧘 Meditation, 🍸 Ten Forward
  │    (ids in CONFIG; data source ids looked up once and kept in Script Properties)
  ├─ UrlFetchApp → YNAB API (GET only, YNAB_TOKEN)
  ├─ UrlFetchApp → Claude Messages API (ANTHROPIC_API_KEY): ASK, Log Ask, briefing, summaries, sorting, tarot, Ship's Year
  ├─ UrlFetchApp → ElevenLabs speech (ELEVENLABS_API_KEY; 1.56): the briefing's AI voice (OpenAI's until 6 Jan 2027)
  └─ UrlFetchApp → SCIENCE feeds that need a server (adsb.lol, CelesTrak, eBird)
     All Notion databases live under one private hub page in Timothy's workspace (its id is not kept here).

iPad app, directly (no bridge): Open-Meteo (weather), Open Library (book search), and the NAS relay
  (Caddy + Tailscale on the NAS, read-only files for HOLODECK; /ha proxies Home Assistant for ENGINEERING),
  plus SCIENCE's public feeds (NOAA, USGS, NWS, NASA, iNaturalist, Overpass).

On the NAS, run by hand: tools/ia_fetch.py (public access TV from archive.org into a HOLODECK folder).

On the Listening Post Pi (2.111, D100): pi/stationd.py (stdlib, 127.0.0.1:8765, fixed requests, a token in a header),
  served to the tailnet by `tailscale serve`; LISTENING POST's STATION panel (js/src/40) calls it directly.
  pi/sdrd.py (2.114, D103, AM D105; 127.0.0.1:8766, served at /sdr): the LIVE TUNER (js/src/35): rtl_tcp under one lock
  (pi/sdr-hold) shared with the terminal, a WebSocket for sound and spectrum, recordings moved to the NAS.
```

Current versions: **app 2.118.0**, **bridge 1.59.0** (release checklist step 2 keeps this line current).

## Rules

- **Secrets never go in code, chat, commits or notes:** `ACCESS_KEY`, `NOTION_TOKEN`, `ANTHROPIC_API_KEY`, `ELEVENLABS_API_KEY`, `OPENAI_API_KEY`, `YNAB_TOKEN`, `LOG_PIN`, `HEALTH_KEY`. **Health values** (anything from 🩺 Sickbay) never go in the repo, tests, mocks or commits either; tests use invented numbers. They live only in the bridge's Script Properties (and the access key in the iPad app). The NAS relay token, the Home Assistant token and the Tailscale auth key live only on the iPad (and in backups) or the NAS; the tailnet name and real NAS paths stay out of the repo. The repo is public.
- **Tarot books are copyrighted.** Passages from Timothy's two tarot books (Dean, Crispin) live only in his private 📖 Tarot Books database. Never put book text in this repo, tests, mocks, commits, published pages or artifacts; use placeholder text. The app keeps passages in memory only (never localStorage).
- **Privacy:** the Life Hub holds private pages. Never open or read them without Timothy's explicit permission, and never put real personal data (task or date titles, Life Area names, people) in this public repo, including tests. The Notion integration is connected only to Master Task List, Key Dates, Weekly Reviews, Replicator Queue, Captain's Log, Habits, Library, 🔮 Tarot, 📖 Tarot Books, 🐝 Apiary, 📥 Inbox and the later ones listed above, 🩺 Sickbay (health data), 🧘 Meditation and 🍸 Ten Forward included (Timothy connects each one himself); keep it that way. When reading the workspace to plan, read structure (schemas), not content.
- **Work and Family calendars are read-only forever.** Don't add write paths for either (Family: bridge 1.42, `FAMILY_CALENDAR_ID`, area `family`, never in `WRITABLE`).
- **Google Drive (bridge 1.41, Timothy's choice):** only through the REST API with `drive.file` (the manifest's `oauthScopes`); never `DriveApp` (it needs the full Drive scope). The export only creates its own folders and files and trashes its own dated folders past `EXPORT.KEEP`. Never widen this scope.
- **Farm calendar** (bridge 1.8): area `farm`, ID only in Script Property `FARM_CALENDAR_ID` (never in code: its name is personal). `sources_()` leaves it out until set. The app's `setAreas()` moves `farm` from STANDBY_AREAS to LIVE when the bridge lists it, labels it with the calendar's name, and adds it to Capture's `WRITABLE`. Tests: `mock_v18.py` + `app_e2e19`.
- **Don't change Notion schemas or create databases** without asking first.
- UI copy and docs: **no em dashes**. **No emoji in the interface** (they clash with LCARS): show Notion labels through `bare()`, keep the raw value for writes. Flat marks (◆ ▲ ▼ ✕ ✓) are fine; ☀ ▶ ◀ ❄ are not (iPadOS draws them as emoji). `app_e2e13` checks this. Uppercase display labels use the Antonio font; keep the LCARS frame (elbow, chrome colors, area colors as tokens in `css/app.css`).
- **Mockups:** when Timothy asks for a mockup, publish it straight away as a private Artifact link he can open in Safari (his standing instruction, 2026-10-23; no need to ask first). Invented data only, as in tests.
- Big touch targets (≥ 48 px), works offline, fits iPad landscape (1180×820 and 1133×744) and phone width (400 px, no horizontal scroll).

## Code conventions

- **Edit `js/src/`, never `js/app.js`** (2.73.1, D69). The iPad still loads one file with one function and one shared scope; only the source is split. `tools/build_app.py` joins `js/src/*.js` in file-name order under a one-line BUILT FILE notice: `00-head.js` opens the function, `99-foot.js` closes it, and the parts between are its body at the usual two-space indent, so any part can call any other as before. After editing a part, run `python3 tools/build_app.py`; `tests/app_build.test.js` (first in the unit tests) fails until `js/app.js` is its exact build, which also catches a hand edit of `js/app.js`. Find code with `grep -n name js/src/*.js`. Parts: 01 core (constants, storage, dates, helpers, state), 02 bridge API and ERROR LOG, 03 calendar data (ranges, breaks, ignored events, visibility, sync), 04 the frame (header, nav, status) and DAY/WEEK/MONTH, 05 SYSTEMS (PROFILE SYNC, NEEDS YOU, version and schema checks, the export; `BRIDGE_WANT` and `BRIDGE_FEATURES` live here), 06 first-run link, detail sheet, CAPTURE, 07 key dates and Plan Day, 08 the Bridge screen, 09 briefing and voice, 10 REVIEW, 11 ASK, 12 LEDGER, 13 motion and Standby, 14 LOG and SESSIONS, 15 LOOM, list boxes, easter eggs, 16 stations and COMPUTER, 17 HABITS and LIBRARY, 18 AUDIO (the NAS player), 19 ENGINEERING and UPKEEP, 20 SCENES, 21 TAROT, 22 APIARY, 23 SCIENCE, 24 HOLODECK, 25 RESSIKAN, 26 INBOX, 27 MEALS, 28 ARBORETUM, 29 ASTROMETRICS, 30 backup and restore, 90 the app shell (growing text boxes, `render()`, `go()`, the click handlers, the update notice, the clock and start-up; always last before the foot, because its start-up code runs as the file loads and every part's `var`s must be set by then). New stations take the free numbers from 32 up (32 SICKBAY, 33 ON THIS DAY, 34 OBSERVATION LOUNGE, 35 LISTENING POST, 36 ATMOSPHERICS, 37 TEN FORWARD, 38 TEN FORWARD LINEAGE, 39 the SOUND KIT, 40 the LISTENING POST STATION, 41 the LOUNGE's detailed window: WebGL 2 shaders and its engine). A new station gets its own part, numbered between its neighbours (`27b-` is not allowed: use the next free number and renumber in a commit of its own, since order is the file order). Move code between parts only in a commit that changes nothing else, and check it with the build's line count.
- **One name, one thing.** `js/app.js` is one function; two top-level `var`s or functions with the same name silently merge (2.43.0's landmarks `lm` took over the Loom's `lm`; fixed in 2.44.0 as `slm`). `tests/app_names.test.js` fails on any repeat; new modules use a prefix or an inner function (as `rs` does).
- **Two stores (2.85, A4).** Large saved copies live in the deep store (IndexedDB, `dpKeys` in `js/src/00-head.js`, read before the app starts, so `lsGet` stays synchronous). Only a copy a sync refills may join that list, never a setting or a queue. Tests read or drop those copies with `tests/lib/deep.js`, not `localStorage`.
- **CSS classes are global too.** A new class needs a prefix nobody uses (`hd-`, `rs-`, `sci-`, `nas-`…); grep `css/app.css` before naming one. Collisions so far: the guide's NOW row took the calendar's absolutely positioned `.now` (2.46, now `hd-now`); the arch cards took the guide's `.hd-prog` progress bar and drew 6 px tall (2.47, now `hd-pg`); scope taps took `.hit`, the charts' tooltip class (2.43, now `tap`); RESSIKAN's playing bar took `.now` again (2.82.2); the B2 walk (2.84.1) found four more (WEEK's carried-over event took LOG's `.cl` grid, TAROT's reversed mark took REVIEW's `.rv`, ASTROMETRICS took DATES' `.kd`, SCIENCE's landmarks took LOOM's `.lm`, LEDGER's lone `.ptr`). **State classes count too** (`now`, `sel`, `on`, `next`, `empty`): prefix them as well. **The guard (B2):** `tests/lib/classguard.js` `reachIns(page, id)` lists every stylesheet rule that isn't the station's own or the shared kit and still matches something in the station; `app_e2e92` walks every station, and each station test calls it at its fullest. **A new station** gets a line in its `STATIONS` table (root and prefix) and a `reachIns` assert in its own test; a new piece meant for every screen goes in `SHARED`, a piece one station shows from another in its `borrows`.
- **Never attach a redraw to a request from inside a redraw.** Each redraw starts more requests and each answer redraws again: the HOLODECK picker froze on 18 folders (2.47.1). Gather the requests (one `Promise.all`), redraw once, and start reads from the click, not from the drawing code.
- **Every list kept for the session needs a refresh path.** Timothy adds relay folders and Notion rows while Bridge is open: the picker (2.48.1) and AUDIO's shares (2.48.3) each kept a stale list until reload. Reread on entry, on a timer, or on the user's step.
- **Text fields need a stable id** so `render()` can keep focus, caret and typed text (`docs/notes/quirks.md`).
- **The service worker never calls `skipWaiting()` on install** (`docs/notes/app-core.md`: Service worker).
- **In-app hints name README sections by their exact heading** ("Steps are in the README under <b>Connect Notion</b>"); rename a README heading and grep `js/app.js` for it.
- **Setup text describes a fresh install of the current version.** Don't add "needs bridge 1.N" to README setup steps; version needs belong in `BRIDGE_FEATURES` (the app names them) and the CHANGELOG.
- **Test servers:** `tests/run.sh` starts and stops its own. To stop a stray one, use a separate command of its own: `pgrep -f "[h]ttp.server 8080|[m]ock_" | xargs -r kill`. Never put `pkill` in a compound command (it matches the shell running it, which exits with 144).

## Release checklist

1. Make the change in `js/src/` and run `python3 tools/build_app.py`. Keep `README.md` (setup text describes a fresh install; Code conventions), `CHANGELOG.md`, the station's file in `docs/notes/`, `docs/BACKLOG.md` (anything put off or finished) and (for decisions) `docs/DESIGN.md` in step.
2. `python3 tools/bump_version.py X.Y.Z` (updates `js/src/01-core.js` and rebuilds `js/app.js`, then sw.js, index.html, version.json), and update **Current versions** at the top of this file. Without the bump the iPad keeps old files and no banner appears.
3. `tests/run.sh` must print `ALL PASSED` (stop stray test servers first, in a command of their own: Code conventions). Extend the matching test and its simulated bridge or relay when behavior changes; new checks are `assert` calls.
4. Commit to `main` with the session attribution lines, push. **CI (D72, `.github/workflows/ci.yml`) then runs the whole suite on GitHub and publishes only if it passes** (and every Monday 10:23 UTC it runs by itself: tests today and as of 60 days ahead, never publishes; a failure is GitHub's email to Timothy): `tools/build_site.py`'s folder (the app's own files; notes, tests, tools, `js/src` and the bridge's code are not on the site). Allow about 15 minutes, then poll `https://tim3t.github.io/Timothyos/version.json` until it shows the new version. A red run publishes nothing (the iPads keep the last good version): read the run (GitHub MCP `actions_list` / `get_job_logs` for `tim3t/Timothyos`, or its screenshots artifact), fix, push again. Never skip or weaken a test to get a release out. Actions are pinned to full commits; `package-lock.json` pins Playwright (keep it at the version the local machine has). A new top-level folder the app loads from goes in `build_site.py`'s `PARTS` (its check fails until it does). ffmpeg (with numpy and scipy for `pi/lp_bench.py --selftest`, since 21 Dec) reaches the runner from a copy kept in GitHub's cache (key `ffmpeg-debs-ubuntu-24.04-v2`), so an outage of Ubuntu's package server doesn't stop a release; if a new runner image makes the copy fail to install, the run installs from Ubuntu and the copy is stale: bump the key to `-v3`.
5. **Bridge changes** need Timothy: copy `https://raw.githubusercontent.com/tim3t/Timothyos/main/apps-script/Code.gs`, replace the code in script.google.com, run `setup` (check the log), then Deploy → Manage deployments → pencil → New version. Bump `VERSION` in `Code.gs`, set `BRIDGE_WANT` in `js/src/05-systems.js` to the same (then build) and add a line at the top of `BRIDGE_FEATURES` naming what it adds (`version_sync.test.js` fails otherwise), and say so clearly. Simulated bridges report `Code.gs`'s VERSION themselves (`BV`).
6. **`tools/ia_fetch.py`, `tools/split_ads.py` or `tools/fix_videos.py` changes:** after the push, put that commit's full hash in the README compose's raw address (a second, docs-only commit), and tell Timothy to change the address in his `ia-fetch` project on the NAS.
7. Tell Timothy, in one short summary: what changed, tap **UPDATE READY**, then (if needed) **SYSTEMS → REFRESH NOW**, and how to undo it (name the commit; undoing is a `git revert` released under a new version number, so the iPads pick it up).

## Testing

**Prerequisites:** Node (and `npm ci` for Playwright and ESLint), Python 3 with numpy and scipy (`pi/lp_bench.py --selftest`), ffmpeg (the simulated relays make their sample audio and WebM video with it), and Playwright with Chromium (`require('playwright')` must resolve; `run.sh` sets `NODE_PATH` to the global npm root). Ports 8080, 8090 to 8130 must be free. `tests/run.sh bridge` runs only the unit tests (bridge, app logic lifted out with `vm`, `ia_fetch.py --selftest`), no browser.

`tests/run.sh` runs the bridge against simulated Google, Notion, YNAB and Claude services (Node `vm`), then drives the real app in headless Chromium (Playwright) against simulated bridges `mock_v10` to `mock_v24` and the relay `mock_relay.py`, in America/Chicago time (deliberately not Timothy's Eastern time, so time-zone bugs show up). Most browser tests fix the clock (`page.clock.setFixedTime`, mostly 6 Oct 2026); about a dozen newer ones (e2e27, 32 to 35, 38 to 45) and some bridge tests run on the real date, so give any new date-dependent test a fixed clock, or it can pass one day and fail the next. The app itself always uses the iPad's own time zone. Screenshots go to `tests/out/`. Real Google/Notion can't be tested here (no keys, by design); Timothy's first real run is the live check, so give him a concrete thing to verify.

**Lanes (2026-10-22; split 2026-11-11, D76):** the browser tests run in `LANES` (in `run.sh`), up to `JOBS` (default 6: most of a browser test's time is waiting, so 6 run well on 4 cores) side by side, longest first. The run takes about as long as the longer of its longest lane and the total test time ÷ JOBS (about 5½ minutes on 11 Nov, from 9). The simulated bridges keep state between tests, so tests that build on each other stay in one lane, in order (e67 needs the hives e44 leaves; e66 to e71 follow e65). The busy bridges run as several copies (`mock_v22/23/24.py PORT`), and each lane names its copies (`PORT_8103/8104/8105=…`, plus `RELAY_PORT`): a test reads them as `P8103/P8104/P8105` from `tests/lib/lane.js` and calls `await lane(ctx)` after `newContext` so code run in the page sees them too. **Never write a bare `127.0.0.1:8105` (or `:8105/` in a request filter) in a test:** use the lane's port. `ONLY="app_e2e22.test.js …" tests/run.sh` runs just those tests in their lanes.

**A wait that times out says what it saw (B3, 2.84.1):** `tests/lib/explain.js`, loaded into every test by run.sh (`NODE_OPTIONS --require`; alone: `node -r ./lib/explain.js <test>` from `tests/`), adds " · saw: " and the page's state (screen, status, toast, sheet, the start of the content, the newest error-log line) to the first line of any Playwright TimeoutError. Poll with its `until`, never a hand-rolled loop: `const until = require('./lib/explain').until(10000, 150);` then `await until(fn, ms, 'what it waits for')`. A test that knows better what to report adds it with `saw(page, async () => '…')` (e56's HOLODECK state is the model). A timeout with only "timed out" to go on is a bug in the test. **SYSTEMS' groups (2.86):** the same layer taps a SYSTEMS tab when a test names a selector inside a hidden group (sections carry `data-sysg`), so tests use SYSTEMS as before; a test that reads SYSTEMS text should name the section (`section:has(.phead h2:text-is("ASK CLAUDE"))`), not `#content`.

**Waits (D76):** `tests/lib/settle.js`. `await quiet(ctx)` after `newContext`, then `await settled(p, ms)` in place of `p.waitForTimeout(ms)`: it goes on as soon as nothing more can happen within `ms` (no request in flight, no app timer due within it, no media playing, the DOM still for 100 ms) and never waits longer than `ms`. Used in the real-clock tests. **Keep a fixed wait** where time itself is the point: a hold between `mouse.down()` and `mouse.up()`, "after 3 seconds", standby, a toast's lifetime; and in tests that freeze the page clock (`setFixedTime`: the app's tick timers re-arm at 0 ms, so the page never looks quiet). `SETTLE_DEBUG=1` prints why a wait ran to its limit. A test that compares a clock-driven screen twice starts the page clock away from the boundary instead of freezing it (`page.clock.install({time}); page.clock.resume()`, as e62 does).

**Lint (D79):** `node tools/lint.js` (run first by `tests/run.sh`, so CI too; suite also checked at +30, +60, +200 and +330 days on 12 Nov): ESLint 10.15.0 (a test tool, pinned in package.json; `npm ci` installs it) with bug rules only (`eslint.config.js`: undefined and unused names, one name hiding another, duplicate keys and cases, unreachable code, self-comparison). It checks `js/app.js` as built and names the `js/src` part and line. **One name never hides another** (`no-shadow`): a local `render`, `go`, `pl`, `html`… would hide the app's own; pick a distinct name. A finding fails the run like a failing test.

**Dates in tests (D79):** a test on the real clock must not depend on a fixed calendar date that real time will reach. Simulated bridges set dates still ahead from today (`_KDAHEAD(n)` in mock_v14 to v24); mock_v13 keeps fixed ones because KEY DATES (e11) freezes its clock on 6 Oct 2026. Before a test-only release that touches dates, run the suite in the future too: `NO_FAKE_STAT=1 FAKETIME_FORCE_MONOTONIC_FIX=1 faketime -f "+60d" tests/run.sh` (needs the `faketime` package; NO_FAKE_STAT keeps file times real, which `fix_videos --selftest` needs).

What fails a test: a non-zero exit, an uncaught `AssertionError` or `TimeoutError`, or a printed `errors [...]` line that isn't empty (page errors). Since 2.50 the bridge and most browser tests assert their key values; a few older ones still print some (event counts, toasts) as well. Run `VERBOSE=1 tests/run.sh` to read that output, and convert printed checks to `assert` calls when touching a test.

**Bridge tests (B1, 16 Nov):** `tests/lib/gas.js` loads `Code.gs` with simulated Apps Script (`bridge({ props, notion, fetch, globals, tz })`, then `b.post(body)` adds the key), and `tests/lib/notion.js` is the strict simulated Notion behind it (`b.nx`). Its databases and columns come from `schemaSpec_()`, so a column the code uses must be in that list; it refuses what Notion refuses (filters nested past two levels, unknown properties, wrong types, `page_size` over 100, text over 2,000 or arrays over 100, wrong token or version), hands back pages of 100, and serves a 429 or any status on `nx.fail(...)`. Seed with plain values (`nx.add('tasks', { Task: 'x', Status: '⬜ To Do' })`), assert on `nx.rows(key)` / `nx.row(id)`, end with `nx.refused()` holding only the refusals the test meant. Apps Script's cache refuses values over 100 KB, as Google's does. `notion_sim.test.js` checks each refusal. Properties refuse values over 9 KB. A new test file needs its line in `run.sh` (`run_index.test.js` fails otherwise).

Writing tests: arrays from `vm.runInNewContext` belong to another realm, so `deepStrictEqual` against a local array fails; compare JSON or items. The simulated bridges and relays keep state across tests in a lane (and across runs, if left running): use relative counts, or `mock_relay`'s `/__reset`. Test Chromium has no H.264, so test video is WebM. Each simulated bridge `mock_v10` to `mock_v24` is still the base of its own lane; folding them into one is a deferred cleanup.
