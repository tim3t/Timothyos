# Backlog

Where parked work lives, so it survives a long conversation. Claude adds an item in the same change that postpones, offers or promises it, and removes it (noting the version) when it is done; Timothy can edit it too. No secrets and no private data here: this repository is public.

Last reviewed: 2026-12-03 (app 2.101.0, bridge 1.57.1), with Timothy: A1 to A3 and A5 closed (SOLO notes, the converts folder, the Family calendar link, the first export report). Nothing in the diagnostic or Roadmap sections is approved: each needs Timothy's go, and anything visible gets a mockup first.

## Waiting on Timothy

| Item | Where | Notes |
|---|---|---|
| LISTENING POST: rig the gear, then confirm live on the iPad that he can listen and tune across bands | His gates (Pi ordered 3 Dec) | Everything agreed so far is in `docs/notes/listening-post.md` (phases, rules, Q1 to Q4, postulates 1 to 8, the mockup). Then phase 1: TUNER only (waterfall, live tuning, LISTEN); phase 2 adds the AI (sweeps, digest) |
| HOLODECK movie channel: batch 1 (F1 to F20) fetched and playing (5 Dec; the first run's volume line lacked `:/out`, fixed). Batch 2 (B1 to B20) fetched, 40 films (6 Dec). Batch 3 (C1 to C20, 10.7 GB) and batch 4 (D1 to D20, 10.1 GB) given 6 Dec; eight more checked and held for batch 5; more batches of 20 as he likes; each handed over as one whole compose with his path and `--go`, no test run (holodeck.md, "How a batch is handed over") | His NAS | Batches, ids, the compose and the lessons in `docs/notes/holodeck.md` under Movie channel. When he's happy, a short README note under Public access TV; G1 (ia_fetch refusing `--go` when /out isn't a mounted folder) offered, not chosen |

| What MOBILE sent on 6 Dec (it restarted HUB mid-sit while MOBILE was unused): unknown, as nothing was logged then. Since 2.109.1 every setting that arrives is a PROFILE SYNC line in the ERROR LOG (the setting, when the other iPad changed it, when it arrived) | His iPad | If an "Updated from" toast appears with nobody using the other iPad, send COPY DIAGNOSTICS: a "changed there" time at that iPad's opening means its Bridge wrote the setting by itself, a fix in that setting's code (systems.md, PROFILE SYNC) |
| Sound after a sit (5 Dec): 2.108.1 makes every sound engine fresh for each use. If silence comes back, send SYSTEMS → COPY DIAGNOSTICS (its AUDIO line) and the ERROR LOG, and say whether headphones were in use and whether reopening Bridge brought the sound back | His iPad | `docs/notes/app-core.md` → Sound engines |
| OBSERVATION LOUNGE's OPEN MEDITATION IN NOTION opened a LOG entry (5 Dec). The link's id was checked against Notion and is the 🧘 Meditation database, so the app sends him to the right place; the Notion app may be reopening the page it last showed. His checks: long-press the link, Copy, paste into Safari; and does OPEN TEN FORWARD IN NOTION (the same kind of link) land right? | His iPad | No code change until his result |


## Agreed, not started

| Item | Gate | Notes |
|---|---|---|
| TEN FORWARD phase 3: HOSPITALITY, HOLIDAY CARDS, Log links (T8) | After phase 2 (2.104); gate 2 waits on Timothy | Gatherings from the Personal calendar, guests' food needs, menus from MEALS (Last Hosted, Served); the Holiday Card column, sent and received; a person's Captain's Log mentions. Columns already in the database |


## From the diagnostic (2026-11-15), not yet agreed

What the sweep found healthy: every station opens with no page error, no request blocked by the page's rules and no sideways overflow at iPad landscape, iPad portrait and phone width; no live CSS class collision on any station; lint clean; the keys that must never sync are all on the bridge's refuse list; every GitHub Action is pinned to a commit. Three full local runs of the suite passed in a row after the 15 Nov test fixes.

**Tests that would have caught this week's bugs**

- **B4. Fixed waits in the frozen-clock tests** (carried: about a minute of the suite's time; e13, e16 to e25, e28 to e31, e37).
- **B5. Tests named for what they cover** (carried: `app_e2e55` says nothing; the index in run.sh is the only map).
- **B6. Tooling refresh** (each quarter): ESLint went to 10.15.0 in 2.88.1 (the advisory cleared). **Playwright stays at 1.63.0**: the cloud test machine comes with 1.63.0 and its browser, and a newer Playwright looks for a browser it can't install there. Move it when that machine's copy moves (or by passing the installed browser's path to every test's launch, a larger change).

**Sharper on the iPad**

- **C5. Fields with only grey hint text** in place of a label: ten in SYSTEMS (the NAS and Home Assistant addresses and tokens among them) and APIARY's list field. The hint vanishes once you type, and VoiceOver has nothing to read.
- **C6. Small targets** (carried, with numbers): HABITS' year grid (17 px cells), ASTROMETRICS' grid (12 × 22 px), RESSIKAN's beat steps in portrait (34 px wide), WEEK's blocks (34 px tall). Only where he mis-taps.
- **C7. TAROT stalls for a quarter of a second on opening** (two long tasks, 190 to 260 ms): the only station with any.

**Safety and upkeep (carried from 11 and 13 Nov, still open)**

- **D1. Image rules:** any https image may load; only book covers (Open Library) and SCIENCE's aircraft photos need it. Give aircraft photos the recipe treatment, then allow only Open Library and his own hosts.
- **D2. Count refused requests** (a wrong access or health key) and show them in SYSTEMS and COPY DIAGNOSTICS.
- **D3. HEALTH_KEY out of view:** a tiny second shortcut that only returns the key, so the main one shows none in screenshots (Timothy's, no code).
- **D4. NAS relay's access log:** check it's off or strips `?k=` (the token rides in media addresses, inside Tailscale).
- **D5. Silent error handlers:** 129 `.catch` and 78 `try`, 23 that write to the error log; log the ones that matter.
- **D6. Still proposed from the first hardening list:** an optional PIN that encrypts the stored keys; separate read and write keys; a key per iPad with ROTATE KEY in SYSTEMS; a lock inside the app for an iPad left unlocked; a backup reminder when the last backup is over 30 days old.
- **D7. Deploying the bridge by hand.** 58 of 185 releases needed it; five in the week of 9 Nov. Choices: keep it by hand but group bridge changes into fewer versions; or publish from GitHub with Google's `clasp`, which means keeping a Google credential that can edit his scripts as a GitHub secret. A real trade: decide with him.
- **D8. A "trial first" rule** for anything on a platform we don't control (Shortcuts, Health, Home Assistant, YouTube): SICKBAY's missed runs are the case for it.

## Roadmap (ideas, none approved)

### Stations proposed

| Station | What it would be | Builds on |
|---|---|---|
| **(needs a name: OBSERVATION LOUNGE went to meditation in 2.96)** | Goals longer than a week: quarter and year objectives, fed by reviews, habits and finished tasks | REVIEW looks ahead a week, ASTROMETRICS back a year; nothing holds the direction between. One Notion database |
| **READY ROOM** | One task, one timer: a focus session that ends with a line for the Log and adds its minutes to the task's Life Area. Could bring back DRIFT's ambient sound as its room tone | Nothing counts focused time today (BALANCE, which counted calendar hours, went in 2.88); RESSIKAN's DRIFT was retired in 2.82 |
| **MEMORY ALPHA** | The household's reference: manuals, serial numbers, warranty dates, paint colours, filter and part sizes, where things are kept. Searchable, kept in Notion | UPKEEP knows when a job is due but not which part it needs; pairs with QUARTERMASTER |
| **QUARTERMASTER** | One stock list for bee, farm and household supplies; running low moves an item to the Replicator Queue | LEDGER's queue, APIARY, MEALS' pantry |
| **TACTICAL** | The system's own upkeep: age of each key, last backup, last export, bridge deployment, refused requests, rotation reminders | Could be a SYSTEMS section rather than a station (SYSTEMS now has its index, 2.86; see D2, D6) |
| **ACADEMY** | Practice and learning: RESSIKAN practice minutes, courses, Growth calendar hours against a target | RESSIKAN keeps no record of practice |
| **TRANSPORTER ROOM** | Trips: itineraries, packing lists that learn from the last trip, a countdown | Calendars, Key Dates |
| **STATION BOARD / ON DECK** | A Bridge panel of unpinned stations with a live line each; or one slot under the pins for the station with a reason to open now | Shelved after COMPUTER (D43) |

### Ideas for the stations he has


- **HABITS:** habits he can name, add and retire himself (the Exercise rename needed a release: the two tick-boxes are fixed in code). Each day's water goal kept in Notion (schema change: ask). **EXERCISE offered a tick** when Health reports enough exercise minutes for the day (offered, never written silently). Needs same-day Health data, which SICKBAY doesn't promise: it is a historical record, a day or two behind (Timothy, 16 Nov), so this is likely not worth building.
- **RESSIKAN:** record a SOLO phrase into the loop; two fingers, two notes; a wider range; a count-in and a click for CAPTURE; tap tempo; A and B sections chained into a song; a loop rendered straight to an audio file (no real-time RECORD); a knob for how widely chords are spread. Held from before, raise as he refines: POCKET GRID (punch-in effects), TILT (gyroscope filter), VOICE GRAINS (mic, stays on the iPad), SKY SONATA (SCIENCE's aircraft as sound), "compose from a mood" by Claude (about 1¢), sound that carries on outside the station. Paid AI music generators only if he asks where it can go. Safari has no Web MIDI.
- **LOG:** "a year ago today you wrote…" shown inside LOG once it's unlocked (the private half of ON THIS DAY, where it's allowed to be). Log italics: paused by him.
- **ON THIS DAY:** "this week in past years" as a section of the weekly REVIEW; a way to keep one memory (pin it to the Log or Key Dates).
- **SICKBAY** (trial closed 16 Nov): the remaining measure is Sleeping Wrist Temperature (optional); weight stays a RECORDS reading by his choice.
- **MEALS:** the shopping list handed to Reminders through a shortcut; "what we ate this week last year" while planning; leftovers as a dinner.
- **LEDGER** (YNAB stays read-only): scheduled transactions due this week on the Bridge; where the month will end at this pace.
- **APIARY:** mite counts and honey as a chart per hive across years; a hive nudge after 10 days when the weather is GO.
- **ARBORETUM:** garden jobs in the Morning Briefing or a Bridge panel; frost nights from the weather; a photo per bed; a harvest log.
- **LIBRARY:** a reading goal for the year with its pace; "finish by" for the book in hand.
- **TAROT:** which cards came up most this year (the Ship's Year has the count, not the cards).
- **ENGINEERING:** doors; AUTO thermostat with two setpoints; scenes triggered by motion or presence (2.64 keeps to time, sunrise, sunset and a tap).
- **HOLODECK:** what's on now and next as a Bridge line; favourite channels first in the guide.
- **REVIEW and the ship's computer on schedules:** a Sunday draft review written from the week's data. A spoken, two-way ship's computer (OpenAI's live voice, about $0.05 a minute): asked about 2026-10-23, not planned.
- **COMPUTER:** recent commands first; a question it can't place handed to ASK.
- **Voice capture through Shortcuts** (from the 2026-10-21 brainstorm).

## Put off, to return to


- **The app-wide type pass** (Timothy, 15 Dec: too many fonts across the app; "for now let's focus on the Bridge screen only"). The Bridge got its five-size ramp in 2.112 (D101), scoped to `.rb`; the other stations still mix sizes and Antonio values. Start from the Bridge's ramp (Antonio 40/16/13, Barlow 17/15) and e78's text-size walk, one station at a time, each with its own check. Offered, not started.
- **yt-fetch: fetch only what's new.** Timothy asked (2026-11-10) whether re-enabling a channel's line downloads only new videos. It depends on whether yt-fetch keeps a download archive (`--download-archive`, with `--break-on-existing` to stop at the first video it has). Needs its compose file (keys blanked) to confirm and to write the one-time step that records what is already downloaded. Until then, a single video's own link is the safe way to fetch one.
- **Pick the voices inside Bridge** (Timothy, 2 Dec: "give myself the option to pick from a handful of voices directly from the Bridge"; parked by him the same day: "keep it in Backlog right now"). Proposed: V6 briefing voice in SYSTEMS, guide voice in the Lounge (per sit); V7 his ElevenLabs My Voices plus Matilda and Brian, read live; V8 free previews from ElevenLabs' sample clips; V9 the choice kept in his settings (PROFILE SYNC) and sent with each request, the bridge accepting only his voices, Script Properties as defaults; V10 bridge 1.58; V11 mockup first.
- **OBSERVATION LOUNGE: REPLAY a past guide** (G7, not chosen 2 Dec): play a kept guide again offline, at no cost. Offered, not started.
- **THE BRIDGE: carry clash acknowledgements between iPads** (offered 7 Dec with 2.110): ACKNOWLEDGE holds for the day on the iPad where it was tapped (`tos.clashack.v1`); HUB and MOBILE could share it through PROFILE SYNC. Offered, not started.
- **THE BRIDGE: the briefing on waking** (offered 11 Dec with 2.110.2, which built B1, the honest wording): B2 start the minute's wait from the wake and show it in the step; B3 one briefing a day shared between iPads through the bridge (the first iPad compiles, the other fetches; a bridge release, and a Claude call saved a day), or B3a through PROFILE SYNC. Offered, not started.
- **OBSERVATION LOUNGE: OBSERVE hands over to Standby after an hour** (O3's optional part, 2 Dec; built off since it wasn't chosen): so a night in front of the window ends on the dim clock. Offered, not started.
- **OBSERVATION LOUNGE: a NAS music folder as a sound** (the mockup's "optional later", 2.96): a fifth SOUND choice playing a NAS folder in shuffle, as the HOLODECK guide does. Offered, not started.
- **Weekly export:** include the synced settings (no keys). Offered, not started.
- **fix-videos:** show progress while it scans. Offered, not started.
- **Watch `app_e2e76`** (LOG keeps still while you write): failed once in a local full run on 26 Nov (the editor stayed 1477 px after Control+A and typing "Short now."; expected 320), passed in seven runs after, alone, under CPU load and with its lane. Not reproduced, so no cause yet; the test now says what had focus and what was under the tap, and what the editor held. If it fails again, read that line first.
- **Watch `app_e2e98`** (the vacuum on the Bridge): failed once on 2 Dec in a full run and once in four alone ("back again": the final read didn't show the new problem), then passed 14 times, under load too. Likely cause, not proven: Home Assistant reads time out after 15 s of the page clock, which the test advanced about 30 times faster than real time, so a half-second relay hiccup counted as a timeout and the app waited its 2 minutes. 2.99.1's test now lets reads in flight finish before moving the clock. If it fails again, the race wasn't the cause: read the run's saw line first.
- **Watch `app_e2e60`** (AUDIO scrubbing): failed twice on 1 Dec, both in or straight after a full parallel run: `#nasSeekBig` had no box (`boundingBox()` null) right after the test saw it visible, so it was redrawn or hidden in between (in the Safari pass, after ◇ ARCH then AUDIO). Not reproduced in 26 runs after (alone, and with the CPU kept busy), on 2.96 or 2.95.1; AUDIO code unchanged in 2.96. The test now prints the slider's parents and their display when it happens; read that before changing anything. Third time on 4 Dec (2.105.2 full run): the printout showed the slider laid out and visible (575 px) a moment after the null box, so the node had been replaced by AUDIO's entry redraw during the box read (Playwright answers null for a detached node). 2.105.2's test waits for a box that holds (`until`). If it fails again with a timeout on "the slider laid out", the slider really has no box: read the printout.
- **HOLODECK: the two-hour guide grid back, somewhere** (offered with 2.95): the guide channel shows now and next only; the old grid's two hours across and ◀ ▶ hour stepping went with the panel. Could return as a full-screen view from the guide channel if missed. Not started.
- **HOLODECK, more from FieldStation42** (offered 28 Nov, not chosen yet; D85): H4 folder names that say when (a commercials subfolder `December`, `Halloween` or `Late night` airs only then; seasonal channels on air between two dates); H5 marathons on NETWORK channels (a chance a show runs several episodes back to back, MARATHON in the guide); H6 dayparts (time blocks per channel, such as Saturday-morning cartoons and a prime-time show folder; a setup screen, mockup first); H7 breaks between shows only, for movie channels; H10 live stream channels (HLS `.m3u8`, each host added to the page's rules); H11 episode info from Kodi/Jellyfin `.nfo` files (better as one index written by ia_fetch); H12 a scrambled "premium" channel (heavy in Safari: an experiment at most).
- **Vacuum, more** (left out of 2.92's first card): clean one room (Roborock's segment services and its room map), suction and mop settings, the map. Offered, not started. Also offered 4 Dec (2.105.1): a Bridge Condition "Vacuum needs water" when WATER SHORTAGE or DOCK CLEAN WATER BOX reads REFILL.
- **RESTORE FROM DRIVE in the app** (offered with 2.91): list the backups the bridge keeps in Drive and open one straight from BACKUP AND RESTORE, instead of Browse → Google Drive in the file chooser. Needs a bridge read of its own files (drive.file still). Not started.
- **READ IT TO ME sooner on the first tap** (offered with 2.91, when the voice was OpenAI's Nova; the briefing has read in ElevenLabs' Matilda since 2.98, two clips at a time since 2.99.1): the first tap waits while every paragraph is voiced. To check on the iPad first whether the wait still matters; if it does, play each paragraph as it lands. Not started.
- **Download a YouTube channel by its `/videos` link** (Timothy, on the NAS): the walkthrough was given 2026-11-09.
- **Moving hosting** to his NAS (or a Mac mini with a local model: only the bridge's `claude_()` call would change), after a hosting review.
- **A type check on the bridge alone** (option B from the lint decision, D79): kept for later.

## Decided against

- **A SICKBAY reliability trial and verdict** (Timothy, 2026-11-16): SICKBAY stays as it is. It is a historical record, not a live feed; an occasional manual run to true up the data, and a day or two of lag, are fine (Apple keeps Health data close). No pass marks to meet.

- **Requiring the CI check before anything lands on `main`** (a pull request per release): too clunky for one person working from an iPad (Timothy, 2026-11-11). The deploy gate (D72) already keeps an untested version off the iPads, and `main` is protected against force-pushes and deletion.
- **A Scriptable home-screen widget:** set aside by Timothy (2026-10-21); don't raise it again unless he does.
- **Work events in ON THIS DAY** (Timothy, 2026-11-13).
- **The theremin and DRIFT in RESSIKAN:** retired in 2.82 at his word ("retire the theremin for now"; SOLO in DRIFT's place). DRIFT's sound could return only as part of another idea (READY ROOM, above).
- **Separate browser modules for the app's source** (option B of the split, D69): the source is split into parts and built into one file instead.

## Done since the last review (2026-11-11), for the record

2.112 THE BRIDGE reads at a glance (readability B, C, D; D101): one row design with chips in words, five rows at most, HABITS folded, the weather as a sheet, the bank a strip, five type sizes, PLAN DAY off the Bridge's header · 2.111.1 SHIP'S STATUS: SCIENCE and INBOX no longer borrow old styles (readability package A) · 2.111 LISTENING POST: the STATION panel under the tuner, linked to the Raspberry Pi through Tailscale (stationd.py, D100; Gate 1 closed on both iPads 14 Dec) · 2.110.2 the briefing step reads Gathering today's facts, not "Compiles after 06:00" (HUB, 11 Dec) · 2.110.1 the watch strip above the date (MORNING · DAY · EVENING, the current one lit) · 2.110 THE BRIDGE keeps three watches (MORNING: SET THE DAY; DAY: BEARING and INTENT, ORDERS; EVENING: STAND DOWN and TOMORROW), LCARS frames, SHIP'S STATUS with only rows that need a call, the quiet bank, yellow clashes with ACKNOWLEDGE (D99) · 2.109.1 PROFILE SYNC waits for a sit (and anything sounding), reopens where you were, names what changed · 2.109 ENGINE HUM: the watery bloops out, a diagnostic machine bed (fax, modem, scanner) under the engine · 2.108.1 fresh sound engines for each use (the silence after a sit) · 2.108 SPOKEN GUIDE written to docs/GUIDE.md from Timothy's tasting marks: a deal each sit, the hour, no echoes, never-words, free closing (bridge 1.59) · 2.107 SOUND KIT: eight ElevenLabs sounds for moments across the app, SYSTEMS → SOUNDS OFF, QUIET or FULL · 2.106 OBSERVATION LOUNGE's ENGINE HUM from ElevenLabs sound effects (Deep Engine, gentle: engine, air, soft beeps, watery bloops) · 2.105.3 HOLODECK's UP NEXT names what follows, programme changes without the flash and black jump · 2.105.2 a checked-off priority stays checked (a lagging task-list read no longer undoes it) · 2.105.1 yes or no sensors said by their kind (WATER SHORTAGE reads OK or REFILL) · 2.105 LINEAGE fan chart (G1) and FOLLOW THIS LINE (G3) · 2.104.1 LINEAGE lists everyone before THIS IS ME · 2.104 TEN FORWARD phase 2, LINEAGE (L1 to L10, no bridge change) · 2.103 TEN FORWARD phase 1, CREW and OCCASIONS (T1 to T8, bridge 1.58; confirmed on the iPad 3 Dec) · 2.102 ATMOSPHERICS (A1 to A6) · 2.101.1 HOLODECK's guide rolls all the way round and swipes both ways (G1 to G4) · 2.88 BALANCE removed entirely · B1 tests on one strict simulated Notion (16 Nov) · 2.101 LISTENING POST on internet relay (Radio Browser) · 2.100 TURBOLIFT on ALL STATIONS · 2.99.2 the Lounge names the guide voice the bridge reports · 2.99.1 ElevenLabs asked two clips at a time (the first guide was turned away as busy) · 2.99 OBSERVATION LOUNGE SPOKEN GUIDE read by Brian · 2.98.1 Script Properties kept under 50 (the bridge's records folded) · 2.98 the AI voice moved to ElevenLabs (Matilda) ahead of OpenAI's 6 Jan shutdown · 2.97 OBSERVATION LOUNGE: OBSERVE and sights in the window · 2.96 OBSERVATION LOUNGE, meditation kept in 🧘 Meditation, ticking MEDITATED · 2.95.1 HOLODECK channel rows on one line again, logos varied between neighbours · 2.95 HOLODECK's guide as channel 0 on the TV, with guide music · 2.94 HOLODECK logos made from channel names and idents between programmes · 2.93 HOLODECK sign-off 02:00 to 06:00 and a rolling channel change · 2.92.1 the vacuum's readings in its card, dates and times read plainly · 2.92 robot vacuums in ENGINEERING and "Vacuum needs you" on the Bridge · 2.91.1 the briefing's headlines from Politico (bridge 1.54) · 2.91 backups sent to Google Drive (E2), Nova only on READ IT TO ME (E1), FROM THE LOG before the first held answer (F2), Notion's code in the error log, bridge 1.53 (the done read gone) · 2.90.1 the export status read no longer loops when it fails (F1) · 2.90 ASK THE LOG answers held for a session (bridge 1.52) · 2.88.1 old Bridge styles removed (C8), ESLint 10.15 (B6) · 2.89 a meal's whole recipe in the editor, COOK removed · 2.89.1 Home Assistant requests time out, ENGINEERING never jams (18 Nov power cut: the NAS hadn't come back; a reboot of the NAS restored HOLODECK and ENGINEERING) · B1 (tests: one strict simulated Notion). 2.78 COPY DIAGNOSTICS and the Health shortcut's check mode · 2.79 recipe photos kept small, and the security tidy-ups · 2.80 SICKBAY's DAYS, activity rings and LEDGER's REMOVE · 2.80.2 the lint check on every run, and tests safe from the calendar · the weekly CI run 60 days ahead · 2.81 ON THIS DAY, then OPEN THIS DAY IN LOG · 2.81.2 SICKBAY's honest ARRIVED, NO SEND SINCE, and a quieter wake · 2.81.3 ON THIS DAY's tasks and tarot (bridge 1.48.1) · 2.82 RESSIKAN as CHORDS and SOLO · 2.82.2 the playing bar, and HOLODECK's instant tap · 2.83 Evening Walk became Exercise (bridge 1.49) · the HOLODECK and sync tests traced and steadied · the `lint-option-a` branch deleted by Timothy · 2.84 RECOVERED in the error log, "slowest" without frozen requests, RESSIKAN's clock only while playing (C2 to C4) · 2.84.1 the class guard on every station, which found WEEK's lost date label (B2), and timeouts that say what they saw (B3) · 2.85 reads cut short say so (A3, bridge 1.50) and the deep store for big copies (A4) · 2.86 the SYSTEMS index (C1) · 2.87 a capture never made twice (A1) and the Completed date for finished tasks (A2), bridge 1.51. Earlier work is in CHANGELOG.md and docs/DESIGN.md (D1 to D82).
