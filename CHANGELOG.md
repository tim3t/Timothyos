# Changelog

A heading ending in **(needs bridge 1.N)** means that version's new features need the Google bridge updated to at least 1.N (README → Updating the Google bridge); everything else in it works with the bridge you have. Bridge changes are listed under each version as **Bridge 1.N**.

## 2.119.0 · 2026-12-28
- **HOLODECK AUDIO: ▲ TOP.** Scroll down a long folder (podcasts, music, any other) and a tab on the right edge goes straight back to the top. It sits above the player and never hides the last row.
- **Fixed:** with the iPad upright, or on a phone, opening a folder from far down a list left you part way down the new one. It now opens at its top.
- **Tests:** the AUDIO test covers both, on its side, upright and at phone width. No bridge update needed.

## 2.118.0 · 2026-12-26
- **MEALS: who was home, week by week.** In **LOG · ROTATION** each week has a **WHO** button: tap for **KIDS HERE**, again for **JUST US**, again to clear. On a phone it sits above its week.
  - It goes to your other iPad with PROFILE SYNC and is in backups. It isn't written to Notion. No bridge update needed.
- **Fixed: PLAN TODAY no longer loses a new task you're typing.** When your tasks arrived a moment after the sheet opened, it was redrawn and the text went. The text, Life Area, priority and cursor now stay, also after SHOW ALL and after an add that failed.
- **Tests:** the MEALS test covers it on the iPad and at phone width. The sheet test now holds the tasks back while a new one is typed.
  - The Bridge's three-watches test failed on Saturdays, when the simulated week has three clashes and it counted one. The app was right; the test now counts them all, and passes on every day of the week.

## Live Tuner service on the Pi, API 1.2 · 2026-12-23
Only the Pi's files change (README, **Update the Live Tuner**). Bridge stays at 2.117.0, so no UPDATE READY appears.
- **SQUELCH stays shut through short bursts of interference.** They opened it about a third of the time on an empty airband channel. It now goes by the running average, the SNR Bridge shows. Airband sound runs about a quarter second later, so a call keeps its first word, and no hiss follows it.
- **Fixed:** a frequency, mode, gain, squelch or filter changed just after LISTEN, while the receiver was starting, was shown but never reached it.
- **Two checks to run by hand on the Pi:** `pi/lp_squelch.py` (is the squelch opening on nothing?) and `pi/lp_check.py` (the link to the iPad, five gains, recordings).
- **Tests:** short bursts, the start and end of a call, and changes made during a slow start.

## 2.117.0 · 2026-12-22
Four notes from your INBOX.
- **SESSIONS: the next session's date now does something.** Saving puts it in Key Dates as "Solo counseling" or "Couples counseling", one day, never repeating, with nothing from your notes, so the Bridge reminds you.
  - **ADD TO KEY DATES** under the date is lit for a new date; tap it to keep the date in the session only. Like any key date it shows outside LOG's lock, and ASK and the briefing can read it.
  - Sessions you saved before have the button too, while their next date is ahead. The same date is never added twice. If you move a date, the form links to the old one, to remove in Notion.
- **LISTENING POST: a spectrogram opens large** with a tap, in the same kind of sheet as a key date, with the recording's details and PLAY.
- **LISTENING POST: a progress bar for recordings**, in the recording's row, under the large spectrogram and on the small bar elsewhere in Bridge. Drag it to move. PAUSE keeps the place (it used to start again).
- **LISTENING POST: STAR a station.** RECENT is gone, so stepping through MHz leaves nothing behind. The row beside STAR holds up to 24, lowest first, FM and airband alike, each with its mode.
- **Fixed on the way:** a recording being played now gives way to HOLODECK, RESSIKAN, AUDIO and the OBSERVATION LOUNGE, as live listening did. Bridge's sound effects and PROFILE SYNC wait for it too. No bridge update needed.
- **Tests:** the SESSIONS and Listening Post tests cover all four.
- **Records:** decision D106.

## 2.116.0 · 2026-12-22
- **LISTENING POST hears AM: the airband.** The Pi's tuner service needs its update first (README, **Update the Live Tuner**); until then FM works as before and AM says what to do. No Google bridge update.
  - **AIRBAND** (118 to 137 MHz) and **FM** buttons, each going back to your last frequency there. Typing a frequency in either band picks its mode; **MODE** has AM beside WFM.
  - **SQUELCH** keeps it silent until someone speaks. OFF lets the hiss through for a very weak voice.
  - Strong and weak voices come out about equally loud. AM steps are 25 kHz and 1 MHz.
  - Airband keeps its own **GAIN** (28.0 dB to start), so FM's and `fmrec`'s stay as you set them. FIND BEST GAIN is for FM only: aircraft come and go.
- **RELEASE NOW** frees the receiver for the terminal at once, without the 60 second hold.
- **RECORDINGS** show each one's real mode. Your `_am` and `_nfm` recordings from the terminal used to read WFM.
- **Tests:** the simulated receiver gained two AM voices, one that never stops and one that comes and goes; the Pi service and the tuner screen are tested on both, and with an older Pi service.
- **Records:** decision D105.

## 2.115.0 · 2026-12-22
- **OBSERVATION LOUNGE: a new window**, from your mockup and your notes on it (W1 to W8).
  - **Always forward.** Stars stream and streak from dead ahead. Nothing arrives and nothing stands still: each wonder begins as a point of light, grows, passes by and falls behind you, in about 4 minutes.
  - **Five wonders,** never the same one twice running: a planet that turns, with new land each time (living, desert, ice or volcanic), a ringed giant whose cloud bands stream past each other, a nebula, a restless black hole and a spiral galaxy.
  - **3 to 5 minutes of stars** between them. The first comes a minute after you begin, so a 5-minute sit has one too.
  - **Close in OBSERVE** (through the nebula, over the rings and the disk); **wide of the ring in a sit.** Between sits there are only stars.
  - **WINDOW → STARS ONLY** and the iPad's Reduce Motion still do as they say. After 10 minutes it draws 30 pictures a second, and it lowers its sharpness by itself if the iPad can't keep up.
  - The older window stays for a browser that can't draw this one. Its comets are only there. No bridge update needed.
- **Fixed before release:** the galaxy drew as black squares ringed in white on the iPad. A cosine rounded just past its limit, a power was taken of a number below zero, and the glow turned each invalid pixel white around the edge.
- **Tests:** a new one runs the window in the app as an iPad would: stars, the first wonder after a minute, moving, the minutes between, a sit, leaving, the graphics chip taken back, and the shaders' safe forms.
- **Records:** decision D104.

## 2.114.0 · 2026-12-21
- **LISTENING POST is now the LIVE TUNER** on your own receiver, as in the mockup of 21 Dec. The internet relay is gone, as you decided.
  - **The band at the top** says RECEIVER IDLE, LIVE · THIS IPAD, LIVE · ANOTHER DEVICE, RECORDING 1:12 OF 5:00, or BUSY · HELD BY FMSCAN IN THE TERMINAL. The receiver is shared with your terminal through one lock: first come, first served, and nothing in Bridge takes it from a running job.
  - **Tune** with the steps (−100K to +100K), by typing MHz in **TUNE**, or from **RECENT** (the last six).
  - **LISTEN** plays it live, about 0.3 s behind, with the spectrum and a waterfall. One listener: LISTEN on the other iPad moves the sound there. A small bar elsewhere in Bridge brings you back or stops it.
  - **GAIN** moves through the tuner's 29 steps; **FIND BEST GAIN** picks the lowest clean step with a clean step above it and saves it for `fmrec` too.
  - **TONE FILTERS** FILTERED or RAW (the default), and **MEASURE TONES** in 3 seconds.
  - **RECORD** 1, 5, 15 or 30 minutes, or stop early. **RECORDINGS · NAS ARCHIVE** lists Bridge's and the terminal's recordings with where each is, its **SPECTROGRAM**, and **PLAY**.
  - **SIMULATE THE STATION** (SYSTEMS) now runs the tuner too, on invented stations and recordings.
  - Setup is in the README under **Set up the Live Tuner** (all of it already done on your Pi). No bridge update needed.
- **Tests:** the Listening Post test now runs the tuner on the simulation, then against the real Pi service run here on a simulated receiver: the live socket draws the waterfall, a recording plays by ticket, the token never appears in an address, and a terminal command holding the receiver shows BUSY. The station test checks the tuner shares the link.
- **Records:** decision D103.

## 2.113.0 · 2026-12-16
- **SESSIONS asks the Log where a session starts** (Option A, as you picked). A new session's first step has **ASK THE LOG**: it reads your journal since your last session of that type (the last 30 days if there's none, two months at most), with a question already filled in for solo or couples that you can change.
  - **PREVIEW** shows the entries and the cost; **SEND** asks; **THINK HARDER** uses Opus. Dates in the answer open those journal days.
  - **DROP IN** puts the answer under **BROUGHT FROM THE LOG**, to edit, and it's saved with the session. **ASK AGAIN** starts over.
  - Only journal entries go to Claude, never session notes. The answer is forgotten when LOG locks unless dropped in.
  - **SAVE FOR SESSION** in the journal's ASK THE LOG still works as before. No bridge update needed.
- **Tests:** the SESSIONS test asks from a new session: the period since the last session, an empty period, the two-month limit, a changed date, the request sent, DROP IN and the saved session.
- **Fixed in a test:** the SCIENCE test's readability check (added in 2.111.1) found the SCIENCE button and then measured it in a second step. If the Bridge redrew in between, it measured a replaced button, read its colours as blank, and failed. That stopped this release on GitHub the first time. It now finds and measures in one step. The second try stopped on the same kind of race in ENGINEERING's vacuum test (scrolling to a card the resize had just redrawn), so the four screenshot scrolls that found first and scrolled second (ENGINEERING, TAROT, MEALS twice) now do it in one step too.

## 2.112.0 · 2026-12-15
- **The Bridge reads at a glance** (packages B, C and D of the readability diagnostic, as in the mockup you approved).
  - **One row design in SHIP'S STATUS:** each row is a label on the left, the fact, a grey line under it that wraps, a chip on the right that says its state in words (green all right, amber take care, red act now, grey a count), and **›** when a tap opens something. Colour now carries state only; the label blocks take the frame's colour.
  - **Five rows at most.** Any more wait behind **+N MORE** in the frame's title bar, and a row with an amber or red chip is never the one held back.
  - **HABITS is one row:** what's still open today and "N OF 4 DONE". Tap it for the habit chips, tap again to fold them.
  - **The weather opens a sheet** over the screen: the temperature, wind, rain, sunrise, sunset, the hives, recovery, frost and **THE SEASON SO FAR**. **CLOSE**, Escape or a tap outside closes it, and it always starts closed (the old inline details remembered being open).
  - **The bank is a strip across the screen** under the columns: outlined when quiet, filled with colour when lit.
  - **Five type sizes on the Bridge:** Antonio 40 (the date and the big number), 16 (frame titles and buttons) and 13 (labels, chips, ticks); Barlow 17 (what you read) and 15 (the grey line). Facts like "45°F partly cloudy" are no longer in capitals.
  - **The header on the Bridge:** PLAN DAY leaves it (ORDERS, SET THE DAY and TOMORROW each offer it); COMPUTER and ASK are outlined, so CAPTURE is the one filled button. Other screens keep PLAN DAY.
  - **What needs you:** each item is one tap with **›**; ACKNOWLEDGE stays its own button.
  - **The ribbon** names a block on up to two lines when the name fits, and leaves it blank rather than cut it short (tap the block for its event).
  - **STAND DOWN and TOMORROW** use the same rows: ORDERS with DONE and MOVE TO TOMORROW, TONIGHT with the dinner question, HABITS folded, LOG with OPEN LOG.
  - **ORDERS** lists the first two unpicked tasks that are due or overdue (the rest in Plan Day), so the day still fits one screen with the bank strip.
- **Tests:** the Bridge's test walks every word on the screen in all three watches and fails on any size outside the five; it also checks the five-row cap, chips in words, the bank outside SHIP'S STATUS and one filled header button. The Lounge's sound test now uses a seeded random draw: it had failed about 1 run in 25 when six beeps happened to use only two of the five takes.
- **Records:** decision D101. The app-wide type pass (too many fonts on the other stations) is parked in the backlog, as you asked to start with the Bridge.

## 2.111.1 · 2026-12-15
- **SHIP'S STATUS reads cleanly** (package A of the Bridge readability diagnostic). The **SCIENCE** button had borrowed an old style: its label was the colour of its background, its headline grey on colour, and it stretched across the column (leaving BRIEFING on a row of its own). It is now dark text on the department's colour, at its own width. The **INBOX** row had borrowed another: small grey text on one line. It now reads like WEATHER and KEY DATE beside it. The quiet buttons' labels are no longer drawn heavier than every other label.

## 2.111.0 · 2026-12-14
- **LISTENING POST: the STATION** (your station link v1, Q1 to Q6). Under the tuner, a panel for the Raspberry Pi itself: online or offline with when it was last heard, **VITAL SIGNS** (uptime, CPU temperature, memory, disk), **POWER** in plain English, **BAND CONDITIONS** as the station reads them, **HAIL · ISS** (range and elevation; your coordinates stay on the Pi), the **STATION LOG** (its last 10 entries and **LOG IT**: one line of plain text, up to 280 characters, written to the same file your `log` command keeps) and the **STATUS LIGHT** (**BEACON** blinks it for 15 seconds; **LIGHTS** ON or NIGHT · DARK).
  - It reads the station every 30 seconds while you're on the screen and waits 3 seconds at most. When the station doesn't answer it says **STATION OFFLINE** with the reason and the radio plays on, untouched.
  - **SYSTEMS → HOME NETWORK → LISTENING POST STATION:** the Pi's Tailscale address and its token, **SAVE AND TEST**, **FORGET**, and **SIMULATE THE STATION** (invented readings, nothing sent).
  - On the Pi: `pi/stationd.py`, a small service with a fixed list of requests (no installs), reached through `tailscale serve`. Setup steps: README, **Link the Listening Post station**.
- **Records:** the Bridge's three watches are decision D99 (it was numbered D96 by mistake in 2.110.0, a number the Lounge already had); the station link is D100.

## 2.110.2 · 2026-12-11
- **The briefing step says what it is doing.** In SET THE DAY, before this iPad's briefing starts compiling, step 01 now reads **Gathering today's facts** (then **Compiling now**), not "Compiles after 06:00", which was untrue in the morning watch (HUB, 11 Dec). Each iPad still compiles its own briefing: on waking it waits for the sync and today's facts, a minute at most, then compiles.

## 2.110.1 · 2026-12-07
- **The watch at a glance.** Above the date on the Bridge, three LCARS blocks read **MORNING · DAY · EVENING**, and the watch you're in is lit in its colour (apricot, blue, lavender). Before 06:00 none is lit and **NIGHT WATCH** is spelt out. VoiceOver still reads "Morning watch" and the time.

## 2.110.0 · 2026-12-07
- **The Bridge keeps three watches** (your W1 to W10 from the Three Watches mockups). The header names the watch, and only the top of the screen changes with the time of day:
  - **MORNING** (from 06:00 until the steps are done, or 10:30): **SET THE DAY**, your bearing and numbered steps: read the briefing (**DONE READING**), set today's intent, pick today's orders, and clear a clash when there is one. Each ticks itself; when all are done the day watch takes over.
  - **DAY** (until 17:00): your **BEARING** and **INTENT** in full in a bar under the header, the ribbon, then **ORDERS OF THE DAY** beside **SHIP'S STATUS**.
  - **EVENING** (from 17:00): **STAND DOWN** (orders still open with **DONE** and **MOVE TO TOMORROW**, the dinner question, habits, **OPEN LOG**) beside **TOMORROW** (the first event, the weather, near frost, a key date within 14 days, **PICK TOMORROW'S ORDERS**).
- **LCARS frames** replace the grey cards: each part's label sits on a coloured bar that bends down its left side.
- **On one screen:** in landscape on the iPad a day fits without scrolling; what needs you can add a little on a heavy day, and three or more of those items sit in two columns.
- **Each thing once:** "No priorities picked yet" is no longer in the strip (ORDERS, SET THE DAY or STAND DOWN says it), the key date shows in the Condition or in SHIP'S STATUS, not both, and the weather's details leave out what SHIP'S STATUS already shows.
- **Clashes are YELLOW,** one line for each event of yours that overlaps another calendar's ("Dentist (Personal) overlaps Standup (Work)"). **ACKNOWLEDGE** takes it off the strip for the rest of the day on this iPad; the ribbon still outlines it, dashed.
- **SHIP'S STATUS** shows only what has a call to make: habits, tonight's dinner, the weather in one line (tap for the details), the inbox while notes wait, the hive check when one is due, near frost (33 to 36°F), recovery when SICKBAY flags it, and a key date within 14 days. Habits only say SAVING or NOT SAVED YET, never SAVED.
- **A quiet bank** at its foot: **BRIEFING** (after the morning), **SCIENCE**, **TAROT** and **ON THIS DAY**, each lit when it has something. ON THIS DAY's year cards moved into its sheet; IN THE FAMILY heads the sheet.
- **The ribbon** keeps one NOW and one NEXT line (which now says how many follow and the next free stretch); the Then line, the + and the pins are gone (CAPTURE is in the header; tonight's dinner is in SHIP'S STATUS).

## 2.109.1 · 2026-12-07
- **A sit is never cut short by PROFILE SYNC.** When your other iPad changes a shared setting, Bridge restarts to take it in, but only once the iPad has been left alone for 45 seconds. A sit is exactly that, and the check didn't know the OBSERVATION LOUNGE, so a setting from MOBILE restarted Bridge 2.5 minutes into your sit. It now waits for anything that is sounding (a sit, OBSERVE, HOLODECK, AUDIO, RESSIKAN, the radio, a voice reading) and takes the change in afterwards.
- **After such a restart Bridge opens where you were,** not on the Bridge screen.
- **It says what changed:** the toast names the setting ("Updated from MOBILE: Hive check rhythm"), and the ERROR LOG keeps a PROFILE SYNC line with the setting, when the other iPad changed it and when it arrived. These lines are notes, not trouble: they never turn the ERROR LOG red.

## 2.109.0 · 2026-12-06
- **ENGINE HUM: a diagnostic machine runs under the engine.** Your three picks from the machine listening page (FAX HANDSHAKE 2, MODEM MURMUR 1, SCANNER SWEEP 2) play together as one bed, about 10 dB under the engine and air: in the background, but audible. Each loops at its own length and drifts slowly, so one comes forward while another recedes, and they never line up the same way twice. The soft low beeps stay.
- **The watery bloops are gone.**
- The Lounge's sound files are fetched afresh once with this update (about 2.5 MB, then kept across versions as before).

## 2.108.1 · 2026-12-05
- **Sound no longer stays lost after a sit.** The Lounge, HOLODECK and the sound effects each kept one sound engine for the whole visit, and woke it only from a pause. iPadOS can leave an engine stuck and silent when the sound moves (headphones, a call, Siri), and a stuck one was then used again and again: the silence you heard after the guided sit, through mute, TUNE OUT and TUNE IN, until Bridge was reopened. Now each makes a fresh engine for each use, as RESSIKAN has since 2.44.1: every sit and OBSERVE gets its own (closed after the closing bell), every TUNE IN builds HOLODECK's sound anew, and the sound effects start a fresh one at your next tap after another station's sound ends or Bridge comes back to the front.
- **Sound effects coming and going:** they also stay silent by design while anything else plays and in Standby; with the iPad on silent they are heard only after a station with sound of its own has played this visit. If a first touch came while offline, they now try their files again at the next touch.
- **COPY DIAGNOSTICS** gains an AUDIO line (the iPad's audio session and every sound engine open), and the ERROR LOG says when an engine was found stuck and replaced, so a silence can be traced.

## 2.108.0 · 2026-12-05 (needs bridge 1.59)
- **SPOKEN GUIDE: written to your own guide, different each sit.** `docs/GUIDE.md` now holds how the guided meditations should sound, from your marks on the guide voice tasting page (5 Dec: loved Night watch, Tidewater, The body map, Haiku season and The workshop; all seven image worlds; the ship often; four mantra forms; some surprise). Its rules go to Claude word for word.
- **Each sit is dealt its ingredients:** one image world (sea and sky, the body, the starship, garden and seasons, farm and bees, home and hearth, sacred and mythic, leaning two to one toward the voices you loved), a mantra form (paired, a single phrase, a gentle question, one word), an opening move (an image, a sound, the body first, setting something down, a question, the hour itself) and whether the ship is in it (about half the time). None repeats what the last sits were dealt.
- **The hour shapes the arc:** a morning guide greets the day and ends with energy to move forward; midday is a pause in the middle of things; evening and night wind down and put the day away.
- **No more weather reports or echoes.** The weather is Claude's to use or leave, and only as something felt, never a forecast or the date. The openings, first lines, themes and mantras of your last three guides go along as things not to repeat.
- **Your never-words:** fear, anxiety, stress, worry, tension and their kin are never said, even negated. If one slips in, Claude is asked once more; if it is still there, those lines are left out.
- **The closing is free:** it brings you back to the room and invites your eyes to open in new words each time. The fixed "Namaste" line is retired, as you chose.
- Written by Sonnet at medium effort (was low): about 3 cents a guide instead of 2. The guide's opening and deal are kept with it in Notion (the Guide column's header) so the next deal can steer away.
- Tests: HOLODECK's lost-NAS test cut the NAS while a background length read of the next channel's file could still be under way; that read finished anyway and Chromium shared its data with CH ▲'s player, so the channel played and the test waited for a failure that never came (GitHub's run, 5 Dec; reproduced by holding that read open). It now waits until every file is measured before cutting the NAS.
- **Bridge 1.59:** `meditationguide` takes its rules from `docs/GUIDE.md` (a test keeps them identical), deals each sit, sends the hour and the last guides, retries once on a never-word and returns `opening`, `deal` and `hour`; `meditation` reads back each guide's theme, opening, deal and first line.

## 2.107.0 · 2026-12-04
- **A SOUND KIT across the app** (Timothy's picks, 4 Dec, from 64 ElevenLabs takes on a listening page: S1 C4, S2 A2, S3 A4, S4 B3, S5 A3, S6 A3, S7 B4, S8 A1). Eight short sounds that mark moments, never every tap: **arrive** when a station opens from your tap, **done** when a priority is crossed out or a habit is kept (the water goal reached, the card kept), **sent** when CAPTURE, a note for the INBOX or a LOG entry (SAVE) is saved, **refused** when a change didn't take (any "Not saved:" or "Not changed:" message), **listen** when COMPUTER opens, **answer** when ASK or Log Ask replies, **condition** when the Bridge's Condition rises (GREEN to YELLOW, YELLOW to RED; clearing is silent), and **update** when UPDATE READY appears.
- **SYSTEMS → PREFERENCES → SOUNDS: OFF, QUIET or FULL.** QUIET (the default) plays them at half their level; picking QUIET or FULL plays a sample. Kept alike on both iPads by PROFILE SYNC (its new SOUNDS row) and kept in backups. COMPUTER finds it as "Sound effects".
- They stay silent while anything else makes sound (the Lounge, HOLODECK, AUDIO, RESSIKAN, LISTENING POST, a voice reading the briefing or the Ship's Year), in Standby, and when the iPad's silent setting is on. The same sound never plays twice within 0.6 s; two different ones within 0.15 s take turns. The files (about 90 KB) ship in `sound/ui` and are kept offline with the Lounge's.
- **The Bridge reads a vacuum every 2 minutes, as meant.** The read was due only once a full 120 seconds had passed, checked every 30 seconds, so a check a few milliseconds early skipped a whole read (150 seconds instead of 120). It now counts as due within 5 seconds. Found when GitHub's test run failed on the vacuum test; that test now also counts Home Assistant reads inside the page, so a busy test machine can't run its clock past a read in progress.
- Tests: HOLODECK's commercial-break test compared the guide before and after a reload on the real clock; when the programme on now reached its break in between, its name blanked (as it should, 2.57) and the test failed. It now compares every block's times, and names wherever both reads show one.
- No bridge update needed.

## 2.106.0 · 2026-12-04
- **A new ENGINE HUM in OBSERVATION LOUNGE** (Timothy's pick, 4 Dec, from two rounds of ElevenLabs sound effects on a listening page: "Deep Engine, gentle"). A deep starship engine (two takes, layered) with an air vent under it; a soft, low single or double beep every 15 to 30 seconds; and, less often (every 45 to 75 seconds), a higher, watery computer bloop. The beds loop for as long as you sit, each at its own length and drifting slowly in level, and the beeps and bloops come at three pitches each, left to right, never on top of each other, so it doesn't repeat. Same loudness as the old hum, so your volume stays right. The sound files (1.5 MB) come with the app and are kept for offline use across updates; if they are ever missing, the old hum plays instead.
- Tests: two races with the test clock found under a busy run and fixed in the tests (the app was right both times): OBSERVE's test now wakes Standby after two idle hours before tapping, and the checked-priority test lets a task read come back before it jumps the clock (a jump with a read out is the app giving up on it, as after a sleep).
- No bridge update needed.

## 2.105.3 · 2026-12-04
- **HOLODECK's UP NEXT names what really comes next** (Timothy, 4 Dec: it often repeated the programme on screen). Lengths are kept to a tenth of a second, so about half of all videos are stored a little longer than they play, and "just after this one" landed back inside it. UP NEXT now steps past it as the ident screen already did; for more of the same show it adds the next episode ("MORE SHOW TWO · S1 E2").
- **The next programme starts cleanly** (Timothy: a flash of a frame or two and some sound, then black, then the show). Each programme started from 0 and then jumped a second or more in, to where the channel's clock said (the last one had fallen behind while it buffered); Safari showed the opening, then black while the jump loaded from the NAS. Now a programme that follows another plays from its beginning while the channel is up to 10 seconds behind its clock (the next change past that catches up). When it must jump (tuning in mid-programme, or catching up), the screen stays dark and play waits until the video is in place.
- No bridge update needed.

## 2.105.2 · 2026-12-04
- **A priority you check off stays checked** (Timothy, 4 Dec: it went grey and struck through, toasted "Done. Marked Done in Notion.", then came back active). Your tap also refreshed the task list when it was over five minutes old, and that read could answer after Notion had confirmed the change but still carry the old status (it set off first, or Notion's search hadn't caught up yet), so it put the old state back on screen. A status you set now stays in force over any read for two minutes after Notion confirms it; reopening works the same way. ASK's task status changes too. Notion was always updated: only the screen was wrong.
- No bridge update needed.

## 2.105.1 · 2026-12-04
- **Yes or no sensors say what they mean** (Timothy's screenshot, 4 Dec: the vacuum's WATER SHORTAGE and DOCK CLEAN WATER BOX read OFF). Roborock reports those as yes or no "problem" flags, not as a level: OFF meant "no problem". They now read **OK**, or **REFILL** in amber when a tank needs water (a dirty or waste water tank says **EMPTY IT**). Every other yes or no sensor reads as Home Assistant's own app says it, by its kind: OPEN or CLOSED, WET or DRY, CONNECTED or DISCONNECTED, DETECTED or CLEAR, LOW or NORMAL, and so on; the ones that need you (a leak, smoke, a low battery, a problem) in amber. On the vacuum's card, in SENSORS, LIST and the ⋯ sheet.
- No bridge update needed.

## 2.105.0 · 2026-12-03
- **LINEAGE's TREE is a fan chart** (Timothy's pick G1 from the generations mockup, 3 Dec). You sit at the centre and each ring is one generation further back, your father's side on the left half and your mother's on the right. Choose **4, 6 or 8** generations. **COLOUR BY** **PLACE** (country of birth, with a legend), **SIDE** or **FOUND**. Every slot is drawn, and the dashed empty ones are where the research is. Tap a wedge for the card; tap it again to put that person at the centre (**BACK TO YOU** returns). Under the fan, **FOUND, GENERATION BY GENERATION** counts each ring ("2ND GREAT 12 / 16") and says how many ancestors go further back than the rings shown. The choices are kept and shared through PROFILE SYNC.
- **FOLLOW THIS LINE** on every person's card (G3): from you up to them, then on up their own line (the parent who shares their surname first), each life drawn as a bar across the years, with history behind (the wars, the Depression, the Moon landing). Notes say how many generations were alive at once when you were born, where the line moved between countries, and where it stops (the next research step). Tap a name for the card; **BACK TO THE TREE** returns.
- No bridge update needed.

## 2.104.1 · 2026-12-03
- **LINEAGE lists everyone until you pick yourself** (Timothy's screenshot, 3 Dec). After a first load, 2.104.0 showed only the instructions, with nobody to tap. TREE now lists everyone in the tree, A to Z, under the instructions: tap your name, then THIS IS ME. FIND IN TREE still narrows it.
- No bridge update needed.

## 2.104.0 · 2026-12-03
- **TEN FORWARD · LINEAGE** (Timothy's mockup and L1 to L10, 3 Dec; phase 2 of three): the family tree from Ancestry's GEDCOM export, in a new **LINEAGE** tab. The file comes from a **GED Files** share on the NAS relay (the newest `.ged`, LOAD THIS EXPORT) or from the iPad's Files (CHOOSE A FILE). The tree stays on the iPad (the deep store): never in Notion, the bridge, Claude or backups (L2).
- **THIS IS ME** sets the home person (shared through PROFILE SYNC); every relationship is worked out from it in words, sides included ("great-grandmother · maternal", "1st cousin", "spouse of your aunt"). Living people are shown in full (L5).
- **Views (L7):** TREE (four generations, paternal and maternal colours, gaps as NOT IN THE TREE, CENTRE TREE and BACK TO YOU), a person's card (born, died, married, LIFE IN EVENTS, FAMILY chips, sources), DESCENDANTS, PLACES (direct ancestors' events by place, MAPS), RESEARCH (dead ends, one parent, no birth date or place, no death, no source), IMPORT and FIND IN TREE.
- **A fresh export (L3):** LINEAGE notices a newer file on the NAS; loading it shows WHAT CHANGED (added, changed, gone, crew links kept) and waits for KEEP THE NEW TREE or KEEP THE OLD. The home person and crew links are found again by Ancestry's id, then its UID, then name and birth year, so a renumbered export keeps them.
- **Crew cards (L8):** LINK TO TREE suggests matches by name and birth year; a linked card shows the relationship and SEE IN TREE, and the tree shows ON CREW. Links live on the iPad (PROFILE SYNC, backups), so no bridge update is needed.
- **ON THIS DAY (L6 A):** IN THE FAMILY lists direct ancestors born, married or died on today's date, never in the Morning Briefing; a tap opens them in LINEAGE.
- No bridge update needed.

## 2.103.0 · 2026-12-03 (needs bridge 1.58)
- **TEN FORWARD** (Timothy's mockup and T1 to T8, 3 Dec; phase 1 of three): your people, in the REFLECT group, kept in a new Notion database, **🍸 Ten Forward**, one page a person, added by hand (T4: nothing imported from Contacts). **CREW** lists everyone with a search box and the circles (Family, Friends, Farm, Service); each card holds **HAILING FREQUENCIES** (CALL, TEXT, MAIL), **COORDINATES** (MAPS), **DATES** linked from Key Dates (the dates themselves stay there) with the age they turn, a **GIFT LOCKER** of ideas and gifts given (T6: apart from the Replicator Queue), **AT THE TABLE** and **KEEP IN TOUCH**. **LOG CONTACT** records a call, text, visit, email, letter or video and resets the rhythm. **OCCASIONS** shows the next 60 days of birthdays and anniversaries, gift readiness, and a + NEW CREW for a date nobody is linked to yet, with everyone's KEEP IN TOUCH bars. Changes wait on the iPad when offline.
- **The Morning Briefing** mentions anyone due to be in touch with and a birthday or anniversary in the next few days.
- **Bridge 1.58:** reads Ten Forward (`tenforward`), saves a person (`tfsave`), logs a contact (`tfcontact`: Last Contact only moves forward, newest line first in the Contact Log) and sends one to Notion's trash (`tfremove`). `setup` reports `Notion ten forward`; the column check and the weekly export include it. Lineage (GEDCOM from Ancestry, re-importable) and hospitality and holiday cards come later, each behind its own gate.

## 2.102.0 · 2026-12-03
- **ATMOSPHERICS** (Timothy's mockup and A1 to A6, 3 Dec): farm weather with memory, in the SCIENCE group. **SEASON** shows rain against the farm's 30-year normal, frost nights and hard freezes, soil temperature at four depths, growing degree days against last year and bee flying hours, with rain by month, eight weeks of nights and flying hours by week; **YEARS** compares this season with the last five to the same date; **NEXT 7 DAYS** marks frost and hard freezes and counts flying hours. All from Open-Meteo, read by the iPad directly: the season once from 1 January, then only new days. The Bridge's location unless a FARM PLACE is set; the season starts 1 March unless changed.
- APIARY's yard shows flying hours (this week and the season) and each hive the flying hours since its last check; ARBORETUM's QUICK GLANCE shows the season's figures; the Bridge's FROST WATCH says **HARD FREEZE** at 28°F and under, and its details link to the season. No bridge update needed.

## 2.101.1 · 2026-12-03
- **HOLODECK's guide (channel 0) no longer jumps back to channel 1** (Timothy's report, 3 Dec). Every time any channel moved on to its next programme, commercial or ident, the guide redrew all its rows, and that started its roll over at the top; with a dozen channels it happened every few seconds, so the roll never reached the bottom. Now only the row that changed is redrawn, and the roll carries on through it, round to channel 1 after the last.
- **Swipe the guide up or down** to look for yourself: it goes round either way, past the last row to channel 1 and above channel 1 to the last. The roll waits 10 seconds after your last touch (30 before), then carries on from where you left it. With Reduce Motion on, it still never rolls by itself.

## 2.101.0 · 2026-12-03
- **LISTENING POST** (Timothy's stub mockup, 3 Dec): the station for the shortwave receiver he is rigging, in the SCIENCE group, playing radio over the internet until the receiver answers. **AM** and **FM** list stations in his state that name a dial frequency; **SHORTWAVE** lists shortwave broadcasters from anywhere. The big dial shows where a station sits on air, **SEEK** steps through the band, and the viewscreen draws the station's own sound as a waterfall (SIMULATED, and labelled so, when a stream won't share its sound). It keeps playing around Bridge with a small bar (STOP there). Station lists come from Radio Browser, a free directory the iPad reads directly, once a day. No bridge update needed.
- The page's security rules allow the station directory, and audio from any https address (station streams live on many hosts).

## 2.100.0 · 2026-12-02
- **TURBOLIFT on ALL STATIONS** (Timothy's idea and mockup, T1, 2 Dec): a slim shaft takes the place of the scroll bar, and a small pixel-art lift car rides it as the list scrolls, "a nod to a Star Trek NES video game of sorts". Each station group is a deck, marked on the shaft wall and named in a tiny pixel readout (DECK 1 TIME, DECK 2 REFLECT…); every deck turns up as you scroll, the slim ones too. At the bottom deck the doors open on a lamp-lit cabin with a crew figure; a tap on the car dings it (the doors cycle, the figure waves); drag it to scroll. Only on the iPad (a phone scrolls the whole page); with Reduce Motion the car moves without stepping.
- A station tile's IN HERE tag now goes below a long name beside the shaft rather than being cut.
- The pixel font (Press Start 2P, SIL Open Font Licence) comes with the app, so it works offline. No bridge update needed.

## 2.99.2 · 2026-12-02
- **The Lounge names whichever guide voice the bridge uses** (Timothy swapped Brian for James, 2 Dec). The VOICE hint said "Brian reads a guide" whatever was chosen; now it names the voice each guide arrives with (before the first, "A calm voice"), and a guided sit's record in Notion notes the voice too. Change it with Script Property `ELEVEN_VOICE_GUIDE` (README → AI voice for the Morning Briefing).
- README: the Starter plan is 40,000 credits a month on his account (it said 75,000 characters, from the price page).
- No bridge update needed.

## 2.99.1 · 2026-12-02 (needs bridge 1.57.1)
- **The spoken guide no longer comes back "busy"** (Timothy's first guide, 2 Dec: SOUND ONLY TODAY within seconds, `voice_busy`). ElevenLabs runs only a few requests at once on each plan (Starter 3), and the bridge asked for all of a guide's clips together. **Bridge 1.57.1** asks two at a time and, if ElevenLabs is still busy, tries those clips again after a pause (up to three rounds). The same applies to READ IT TO ME.
- **The error log keeps the service's own words** for a voice or Claude refusal (ElevenLabs' or Anthropic's message), so a failure says why without guessing.

## 2.99.0 · 2026-12-02 (needs bridge 1.57)
- **SPOKEN GUIDE in the OBSERVATION LOUNGE** (Timothy's G1 to G6 and the mockup's details, 2 Dec). **VOICE: SOUND ONLY or SPOKEN GUIDE**, for set lengths (OPEN has no end for a closing). At BEGIN the sit starts at once with its sound while Claude writes a guide for it and **Brian** (ElevenLabs) reads it: settling in, an image from the season and today's weather, a mantra for the breath in and out, a gentle note from your latest weekly review (never advice or a task), the mantra again, and always the closing "open your eyes, and take in your surroundings anew. Namaste."
- **Pacing:** his first words about 45 seconds in, lines at least 6 seconds apart with the longest silences in the middle, more lines for a longer sit (6 for 5 minutes up to 15 for 30), the closing ending 10 seconds before the bell; your sound dips a little under his voice. The window stays clear: its corner says GUIDE ARRIVING, then GUIDED. If the guide comes late, lines whose moment has passed are skipped, never the closing; END stops him at once. If it can't be made, the sit goes on as SOUND ONLY TODAY, with why.
- **Kept:** each guided sit's mantra and lines go to a new **Guide** column in 🧘 Meditation (setup adds it), so Claude can steer away from recent mantras; the list shows "guided" and the mantra. Claude sees the time, season, weather, the day's calendar load, your latest review and your recent calm ratings and mantras; never the Captain's Log or health data.
- **Cost:** about 1 to 2 cents of Claude per guide (counted in ASK's monthly total as GUIDE) and 500 to 3,000 characters of the ElevenLabs plan, by length.
- **Bridge 1.57:** `meditationguide` (Claude writes, Brian voices, in one request; capability with ANTHROPIC_API_KEY and ELEVENLABS_API_KEY); setup adds the Guide column; another guide voice by ID in `ELEVEN_VOICE_GUIDE`.

## 2.98.1 · 2026-12-02 (needs bridge 1.56.1)
- **Script Properties stay editable** (Timothy, 2 Dec: Project Settings had turned read-only, so the ElevenLabs key couldn't be added). Since 1.51 the bridge kept a record of capture IDs as one Script Property per day, beside one per Notion database; together they passed the 50 that Apps Script's settings page can edit.
- **Bridge 1.56.1:** the capture-ID record is kept per month, and the database memos in one property (`NOTION_SOURCES`). **setup** folds the old entries together first and logs `Script Properties: N (editable in Project Settings)`; nothing is lost, and a retried capture is still recognised. Includes 1.56's ElevenLabs voice.

## 2.98.0 · 2026-12-02 (needs bridge 1.56)
- **The Morning Briefing is read by ElevenLabs' Matilda** (Timothy's choice, 2 Dec). OpenAI is shutting down the voice model Bridge used (gpt-4o-mini-tts) on **6 January 2027**, and its replacement only works over a live connection the Google bridge can't hold. ElevenLabs takes the same kind of request, so READ IT TO ME works as before: made on this iPad's first tap, kept on the iPad, Moira when the AI voice can't. The Ship's Year is read the same way.
- **SYSTEMS → ASK CLAUDE → MORNING BRIEFING** shows **AI voice: Matilda (ElevenLabs)** and the plan's characters used this period (and when it renews). A bridge still on OpenAI says plainly that its voice retires on 6 January.
- **OBSERVATION LOUNGE:** a timed session ending by itself no longer lets Standby cover the calm question at once (Standby counted from BEGIN; the end now counts as a touch). Found by the release checks.
- **Bridge 1.56:** `speak` reads with ElevenLabs (model eleven_v4, voice Matilda; another voice by ID in `ELEVEN_VOICE_BRIEF`) once `ELEVENLABS_API_KEY` is set; until then OpenAI's Nova as before, up to 6 January, after which it's refused rather than sent. Setup reports the voice and the plan's characters. Needs `ELEVENLABS_API_KEY` (README → AI voice for the Morning Briefing).

## 2.97.0 · 2026-12-02
- **OBSERVE in the OBSERVATION LOUNGE** (Timothy's mockup, 2 Dec): beside BEGIN, the window alone with its sound. No timer, ring, READY or stardate; the window frame fades back. Tap the window and FULL SCREEN and STOP OBSERVING show for 5 seconds. The screen stays awake and Standby waits; leaving the station stops it. Never a session: nothing saved, no MEDITATED tick. COMPUTER: "observe".
- **Sights in the window:** now and then a nebula, a planet (rust, ice, sand, ocean or a banded gas giant, sometimes ringed), a distant spiral galaxy or, rarest, a comet. Each is drawn fresh, one at a time, off to the side of the ring; the first after 4 to 6 minutes of the window showing, then one every 6 to 15 minutes. Its name shows in the corner for a few seconds. In sessions and OBSERVE alike.
- **WINDOW: STARS ONLY** turns the sights off (kept, and shared through PROFILE SYNC). With Reduce Motion on, stars and sights hold still.
- The stars now move by the clock rather than by frame, so a 120 Hz iPad doesn't run them twice as fast. Starting a session or OBSERVE brings the window into view.
- No bridge update needed.

## 2.96.0 · 2026-12-01 (needs bridge 1.55)
- **OBSERVATION LOUNGE, a station for meditating** (Timothy's mockup, 1 Dec). A window onto slowly drifting stars with a breathing ring; choose how long (5 to 30 minutes, or OPEN), the breathing (QUIET SIT, BOX 4·4·4·4, 4·7·8, EVEN 5½; the words fade after the first minute), the sound (ENGINE HUM, SOFT RAIN, BOWLS or SILENCE, all made on the iPad) and the bells. **FULL SCREEN**, the screen kept awake, Standby held off during a session; **END** early and the minutes still count.
- **The bell is low and soft** (F3, about 175 Hz, through a gentle filter): the mockup's 528 Hz bell was jarring.
- **After a session:** how calm you feel (1 to 5, or SKIP) and an optional line. Each session is a page in the new **🧘 Meditation** database in Notion; the calm and line join the same page.
- **5 minutes or more ticks MEDITATED in HABITS** for the day, leaving the day's other habits as they are.
- **SESSIONS:** streak, minutes this week, sessions this month, average calm after, the last four weeks day by day, the latest sessions (REMOVE sends one to Notion's trash).
- **COMPUTER:** "meditate" begins a session at the length last chosen; "meditate 10" a 10-minute one. Pinned, it shows in the bar as **LOUNGE**. Settings join PROFILE SYNC (OBSERVATION LOUNGE) and backups.
- **Bridge 1.55:** the 🧘 Meditation database (`meditation`, `meditationsave`, `meditationremove`); setup reports it, the column check and the weekly export include it. Connect the database to the integration once (README → OBSERVATION LOUNGE).

## 2.95.1 · 2026-12-01
- **HOLODECK's channel list is back on one line per channel** (Timothy, 1 Dec): 2.94's logos had pushed each row's name and summary into a narrow column on the right.
- **More variety between channel logos:** twelve shapes now (hexagon, starburst, TV screen and ribbon join the eight), and a channel's shape and colour always differ from the two channels before it, so no run of look-alike boxes. Logos stay the same on both iPads.
- With the TV off on the guide, TUNE IN says CHANNEL 0 · GUIDE (it named the channel the guide was reached from).
- No bridge update needed.

## 2.95.0 · 2026-11-28
- **The guide is now channel 0, on the TV** (Timothy's mockup, 28 Nov), in place of the guide panel under the TV. Press **0** on the keypad, or **CH ▲ / ▼** past the last channel: the time, a promo box cycling through what's on now, and a row per channel with its logo, what's on now and what's next, rolling up when they don't fit (a touch holds it). Tap a row to watch that channel.
- **Guide music:** choose a folder of music on the NAS under the channels, and it plays in shuffle while the guide is on.
- The two-hour grid and its hour-by-hour stepping are gone with the old panel; a channel's row in CHANNELS still lists what's coming up as a tooltip.
- No bridge update needed.

## 2.94.0 · 2026-11-28
- **Every HOLODECK channel has a logo, made from its name** (Timothy's mockup, 28 Nov): eight shapes (disc, shield, box, diamond, stripes, oval, slab, neon), its own colour and lettering, the same on both iPads. It shows in the channel list, the guide, the sign-off and the test pattern, and in the screen's corner for a few seconds after tuning in and after each break, never during commercials. Four logo typefaces (open-licence fonts, about 67 KB) come with the app, so logos work offline.
- **An ident between programmes:** over a show's last six seconds (or a break's last commercial), YOU'RE WATCHING, the channel's logo and name, UP NEXT and Later, with a short chime. The schedule and the guide's times are unchanged. On music channels at most every 30 minutes.
- No bridge update needed.

## 2.93.0 · 2026-11-28
- **HOLODECK signs off for the night** (Timothy, 28 Nov; ideas from FieldStation42). From 02:00 to 06:00 every channel is off air: whatever is on at 02:00 finishes first, then a sign-off card ("has ended its broadcast day"), then an **OFF AIR** test pattern in Bridge's colours with a quiet tone, until 06:00. The guide shows OFF AIR for those hours. The test pattern no longer holds Standby off: when Standby comes, the TV goes off.
- **Changing channel looks like an old set:** the picture breaks up and rolls, a burst of static and hiss, then the new channel settles in. Reduce Motion keeps the plain static.
- No bridge update needed.

## 2.92.1 · 2026-11-27
- **The vacuum's readings live in its card** (Timothy, 27 Nov). Its **⋯** sheet has **SHOW ON THIS CARD**: every reading Home Assistant has for it (Roborock's, found by name), each with its value now. Ticked ones show under the battery (to start: last clean end, cleaning time, area cleaned, and the part with least life left, such as FILTER 82 H LEFT) and leave SENSORS, so a reading added on its own no longer shows twice.
- **A date and time reads plainly.** A reading such as Last clean end showed as Home Assistant sends it (2026-11-26T22:27:59+00:00, in UTC, too wide for its card). It now reads TODAY 17:27, YESTERDAY 08:10 or 24 NOV 17:27, in the iPad's time. Durations read in minutes or hours, and m² as M².
- No bridge update needed.

## 2.92.0 · 2026-11-26
- **Robot vacuums in ENGINEERING** (Timothy's Roborock; mockup approved 26 Nov). **+ ADD DEVICE** now lists vacuums. A vacuum shows under a new **CLEANING** section: what it's doing in large letters (green while cleaning, apricot returning, yellow paused, red for a problem with its reason), its battery (yellow under 30%, red under 15%), and **START** (**RESUME** when paused), **PAUSE**, **DOCK** and **LOCATE**. A thin line moves along the card while it cleans. LIST view shows it as one row.
- **"Vacuum needs you" on the Bridge.** While the Bridge is open, the vacuum's state is checked every 2 minutes; a problem (stuck, a jammed brush) puts a yellow line in the Condition with the reason, and tapping it opens ENGINEERING. It clears once the vacuum cleans or docks again.
- No bridge update needed.

## 2.91.1 · 2026-11-25 (needs bridge 1.54)
- **The briefing's headlines come from Politico** (Timothy, 25 Nov: NPR's had become too light). The two newest written stories from Politico's Politics feed (videos and podcasts left out) close the briefing as **NEWS · POLITICO**, with **READ AT POLITICO** links; Nova reads them as before. They are the newest, not Politico's home page picks: its home page turns scripts away. A briefing made before the change still says NPR. Until the bridge is updated, the headlines stay NPR's.
- **Bridge 1.54:** the `news` read uses Politico's Politics RSS.

## 2.91.0 · 2026-11-24 (needs bridge 1.53)
- **A backup goes to Google Drive by itself** (Timothy's go, 24 Nov). **SYSTEMS → BACKUP AND RESTORE → MAKE BACKUP** now sends the locked file to Google Drive (TimothyOS Notion export → iPad backups, named for this iPad, the newest 10 kept), with **OPEN IN DRIVE**: no Files dialog. The bridge only stores it; the passphrase never leaves the iPad. **A COPY TO FILES TOO** still saves one to Files. If Drive refuses, it says why, with **SEND AGAIN**.
- **Nova reads only when asked** (choice D). A briefing no longer asks OpenAI for its audio when it compiles, so an iPad where the briefing is only read costs nothing for the voice. The first **READ IT TO ME** of each briefing makes it (**PREPARING VOICE…**, up to about two minutes for a whole briefing); after that it starts at once.
- **The error log keeps Notion's own reason** (validation_error and the like) when Notion refuses a request, for COPY DIAGNOSTICS.
- **Bridge 1.53:** backups to Drive (`backupsave`); FROM THE LOG no longer fails before the first answer is held (F2: Notion refused a filter on a "Session prep" option that didn't exist yet); a refusal carries Notion's code; the unused `done` read is gone.

## 2.90.1 · 2026-11-24
- **A failed export check no longer repeats itself.** When the bridge couldn't be reached, the weekly export's status (SYSTEMS → NOTION and the Bridge's condition) was asked again the moment the failure was shown, thousands of times over a few minutes (8,371 in 4 minutes during the 18 Nov outage, found in COPY DIAGNOSTICS). After a failure it now waits 10 minutes before asking on its own; **REFRESH NOW** asks at once.
- No bridge update needed.

## 2.90.0 · 2026-11-23 (needs bridge 1.52)
- **Bring an ASK THE LOG answer into a counseling session.** Under an answer, **SAVE FOR SESSION** holds it in Notion. When you start or edit a session, its first step shows **FROM THE LOG** with what you've held: **DROP IN** puts it into the session under **BROUGHT FROM THE LOG**, where you can trim or add to it; **NOT NOW** sets it aside for this session; **REMOVE** sends it to Notion's trash. Saving the session keeps the answer with it (in the Notion page too) and files it as an ordinary saved insight. In a saved session, the answer's dates open those journal days. Everything stays behind your log code.
- **SESSIONS fits a phone.** A session's header now wraps at phone width; it used to make the form wider than the screen.
- **Bridge 1.52:** held answers (`logpreps`, `logprepset`), and a session's BROUGHT FROM THE LOG.

## 2.89.2 · 2026-11-19
- **HOLODECK's guide stays in its frame.** Dragging past the guide's edges used to pull the whole grid away (the time row and the channel column with it, leaving empty space behind), because iPadOS still let it bounce. It now stops at its edges; scrolling inside it is unchanged.

## 2.89.1 · 2026-11-18
- **ENGINEERING no longer jams after a power cut.** A request to Home Assistant that never answered (the NAS or Home Assistant going down mid-request, or the iPad pausing Bridge) used to leave every device showing "…" and SCENES "Checking…" until something unstuck it, while SAVE AND TEST still passed. Now every request gives up after 15 seconds: a device that doesn't answer shows **NO ANSWER** and the others show their states, the reason is written above them (and in the error log), Bridge asks again every 30 seconds, and SAVE AND TEST reads the devices and scenes again as soon as Home Assistant answers.

## 2.89.0 · 2026-11-17
- **A meal holds its whole recipe** (Timothy, 17 Nov). The meal editor has a **RECIPE** section: **SERVES**, **TIME**, **INGREDIENTS WITH AMOUNTS** and numbered **STEPS** you can add, remove and reorder. A recipe brought in from a link, text or photo arrives filled in, so you can see and correct what was found; a meal of your own can be written from scratch. **FILL SHOPPING LIST** turns the recipe's lines into shopping items to check. **SAVE** writes the recipe into the meal's Notion page only when you changed it, and an empty RECIPE never clears a page. If the page holds other text written in Notion, the editor says that a changed recipe would replace it.
- **Tap a meal to read its recipe.** With no night chosen, a meal in the MEAL LIBRARY (or NOT IN A WHILE) opens its recipe to read: ingredients with amounts, the steps, the recipe's own page, and **EDIT**.
- **COOK is gone**, from TONIGHT, a chosen night and the editor, with its step-by-step screen and its keep-the-screen-on. The recipes it read stay in Notion.
- No bridge update needed.

## 2.88.1 · 2026-11-17
- **Old Bridge styles removed** (C8). 41 lines of styling for panels the Bridge no longer has (HORIZON's week bars, its legend and heavy-day note, BALANCE's bars and dots, the old two-column grid and the Log panel's layout) are gone. Nothing on screen changes; the app's stylesheet is a little smaller.
- **Test tools** (B6): ESLint 10.13.0 → 10.15.0, which also clears the moderate advisory in one of its sub-dependencies (`npm audit`: 0). Playwright stays at 1.63.0, the version the test machine has with its browser (CLAUDE.md, Release checklist); it moves when that machine's copy does.

## 2.88.0 · 2026-11-16
- **BALANCE is gone entirely.** The panel left the Bridge in 2.63; what stayed behind is gone now too: the read of the last 30 days' finished tasks that the Bridge made every time it opened (its only use was the **Balance** row in SYSTEMS → GOOGLE + NOTION, which showed a timeout on 16 Nov), and **SYSTEMS → BALANCE TARGETS**, which nothing read (the notes said ASK and REVIEW used both; neither did). One less Notion request each time the Bridge opens. The saved copies are cleared at start-up, PROFILE SYNC's row is now just **Ledger range**, and backups no longer carry the targets. The bridge's own `done` read stays until its next release; nothing calls it.

## 2.87.0 · 2026-11-16 (needs bridge 1.51)
- **A capture is never made twice** (A1, bridge 1.51). An event, task, key date, queue item, inbox note, session, book, tarot reading or hive record whose reply was lost (the iPad slept as it went) used to be protected from a second copy for only 6 hours, so a retry the next morning made it again. The bridge now keeps each capture's id with the page it made for 30 days (only the two ids, in its own private storage), and a retry within that time gets the first one back.
- **A finished task keeps the day it was finished** (A2, bridge 1.51). The Master Task List gets a **Completed** date column (added by the bridge's `setup`, approved 16 Nov). Marking a task Done sets it; undoing clears it; a task finished in Notion itself gets its date the first time Bridge reads it. Fixing a typo, changing a Life Area or a bulk edit in Notion no longer moves a finished task to today in BALANCE, REVIEW, the Ship's Year and ON THIS DAY. Until the column is there, everything works as before.
- **Bridge 1.51:** the capture record and the Completed column; SYSTEMS' Notion column check lists Completed until `setup` has added it.

## 2.86.0 · 2026-11-16
- **SYSTEMS has an index** (C1; option A of the 16 Nov mockup). Its 25 sections are in six groups, **STATUS**, **THIS IPAD**, **GOOGLE + NOTION**, **STATIONS**, **HOME NETWORK** and **PREFERENCES**, with a tab for each at the top that stays in view, and one group shown at a time: about 1,500 px for STATUS where the whole page ran to 8,900. Each tab has its count and a light (red: something there needs you; yellow: something to set up or update). SYSTEMS opens on STATUS, or on the first group with a red light; a tab you pick stays picked while you stay in SYSTEMS. NEEDS YOU stays above the tabs, and COMPUTER, a NEEDS YOU card, AUDIO's and ENGINEERING's links open the right group.
- **A reload no longer leaves a false failure.** A request the app itself cut off by reloading (an update, PROFILE SYNC bringing a change, a restore) was written to the error log as "dropped", which turned the log red for a day. It is no longer counted (found by the new SYSTEMS test).

## 2.85.0 · 2026-11-15 (needs bridge 1.50)
- **A read cut short says so** (bridge 1.50). Each Notion read stops at a set number of rows (300 to 2,000, generous today), and until now a station that reached its limit would simply have shown less, with no sign. Now the bridge says when a read stopped with rows still to come, and the station it feeds shows a muted line at its foot ("Bridge read the first 1,000 rows for this screen and stopped at its limit"); **COPY DIAGNOSTICS** lists it under READS CUT SHORT. A later read that comes back whole clears it. SICKBAY and the Ship's Year are the likeliest to reach theirs first.
- **The deep store: big copies out of the 5 MB.** Meals and their photos, recipes, calendars, health days, the year, week summaries, the library, tarot, ON THIS DAY and AUDIO's artwork now live in the browser's database, which has far more room, leaving the 5 MB store to your settings and the changes on their way to Notion (HUB was at 58% on 13 Nov, with the meal photos growing fastest). It moves in by itself on the first start; nothing to do. **SYSTEMS → THIS IPAD'S STORAGE** shows a **DEEP STORE** line, and CLEAR SAVED COPIES empties it too. A browser that can't offer it keeps everything in the 5 MB store, as before.
- **Bridge 1.50:** every read answers with `capped` when one of its Notion lists stopped at the limit, remembered while Google's cache answers for it.

## 2.84.1 · 2026-11-15
- **WEEK: an event carried over from last week shows its dates again.** Its bar carried the class `cl` ("continues left"), which is also the Captain's Log's page layout, a two-column grid; that rule reached in and pushed the date label out of the bar. Found by the new guard below, not by eye.
- More names that belonged to another screen, harmless today but one rule-order change from breaking, now carry their station's prefix: TAROT's reversed mark (REVIEW's `rv`), ASTROMETRICS' KEY DATES row (DATES' `kd`), SCIENCE's landmarks on the scope (LOOM's `lm`) and its landmark editor (LOOM's `lm-` prefix, now `sci-lm-`), LEDGER's pull-to-refresh.
- Behind the scenes (B2): one test walks every station and asks the page whether any stylesheet rule that isn't the station's own (or the kit every screen shares) matches anything in it; eight station tests ask the same at their fullest. A class taken from elsewhere, as RESSIKAN's playing bar took TODAY's `.now` in 2.82.1, now fails the tests.
- Behind the scenes (B3): every test wait that times out now says what the screen showed at that moment (screen, status, toast, open sheet, the start of the content, the newest error-log line), so one failure on the test machine is enough to find its cause. The house rule is in CLAUDE.md.

## 2.84.0 · 2026-11-15
- **The error log tells a recovered request from a failure.** A request that failed once and went through on Bridge's own retry now reads **RECOVERED**, dimmed, in SYSTEMS → ERROR LOG and RECENT REQUESTS, and no longer counts as trouble: it leaves the "IN 24 H" count and BRIDGE TODAY's failures. Before, it read "1 retried", which looked like a lost request. A request that fails for good still counts as before.
- **BRIDGE TODAY's "slowest" is the bridge's time, not the iPad's nap.** A request still open when iPadOS froze the app (983.7 s on 13 Nov) no longer counts as the slowest of the day; if it fails, its line says **app paused**.
- **RESSIKAN's clock runs only while the loop plays.** It ticked every 25 ms from the first SOUND ON to the end of the session; it now stops with STOP, SOUND OFF and leaving, which spares the battery.

## 2.83.0 · 2026-11-15 (needs bridge 1.49)
- **Evening Walk is now Exercise**, everywhere: HABITS, the Bridge's habit chips, ON THIS DAY, the Ship's Year and its write-up, and the station's description (COMPUTER still finds it by "walk").
- **Every past day keeps its tick.** The change is a rename of the Notion column, which keeps its history. Bridge 1.49 reads and writes either name (Exercise or Evening Walk) and finds the one the database has, so deploying the bridge and renaming the column can happen in either order; a rename between two saves is picked up on the next one. SYSTEMS' column check counts either name as present.
- Behind the scenes: two tests that failed now and then (they held this release back on the test machine) are steady again, each traced to its cause rather than retried. **HOLODECK (e56):** TUNE IN and OFF are one control, and the TV turns itself off when nothing loads; the test looked, then tapped, and when the TV went off in between, its tap tuned it back in. It now turns the TV off for certain, and says what HOLODECK showed if it ever times out. **Sync (e14):** a long outage now always reaches OFFLINE in the test, which then checks the app comes back to SYNCED by itself (before, it only waited while the status said RETRYING, and a third failure in a row, which timing sometimes produced, said OFFLINE instead).

## 2.82.2 · 2026-11-14
- **RESSIKAN: the playing bar stays in the loop.** While the loop played, the bar playing jumped out of its place (about 50 px right), and its labels piled into a white chip over the chord name (Timothy's screenshots). The cause: the bar was marked with the class `now`, which the app already uses for TODAY's current-time line (positioned absolutely, with white labels). 2.82.1 blamed an iPadOS drag; that guard stays, but this was the real fault. Every state class in RESSIKAN now carries its `rs-` prefix, and the RESSIKAN test fails if any class inside it could match a rule from elsewhere in the app.
- **HOLODECK answers a tap at once again.** Opening a channel's details took about 0.6 s with a big Commercials folder (over 2 s on the busy test machine, which held this release back): a network channel's schedule was walked from 6:00 on every question, many times per redraw. It now keeps checkpoints along the day and resumes from the nearest one: 16 ms, with the same answers (checked against the old walk on every HOLODECK test, 4,906 answers in one).

## 2.82.1 · 2026-11-13
- **RESSIKAN: bars and pads stay put.** Holding a bar, pad, step or SOLO note a moment too long started an iPadOS drag (a "1" badge, and the bar lifted out of the loop, blanking its neighbour). Drag, text selection and the press-and-hold menu are off on everything you play (Timothy's screenshot, the day of release).
- **RESSIKAN: one row per group.** SOUND, STYLE, BASS and LEVELS each get a labelled row in HOW THEY PLAY, and the ARP options appear only while the style is ARP. KIT and PATTERN in THE BEAT, and SOUND and NOTES in SOLO, get the same.

## 2.82.0 · 2026-11-13
- **RESSIKAN, revamped: CHORDS and SOLO** (from Timothy's approved mockup; "more into making chords over a beat"). The theremin and DRIFT are retired; your key and room settings carry over.
  - **CHORDS:** seven pads, the chords of your key with their numerals and names, coloured by their job (home, away, tension); COLOUR (7, 9, SUS2, SUS4, ADD6), BORROW and NEXT?. A loop of 4 or 8 bars (a chord every bar or half bar): tap a bar then a pad, or CAPTURE pads played in time; six starters and SURPRISE.
  - **How they play:** KEYS, PAD, PLUCK, ORGAN, as HOLD, STAB, STRUM or ARP, a bass on the root, and smooth voice leading.
  - **The beat:** a 16-step grid with six lanes, accents and mutes, four kits, five patterns, a fill on the last bar and HUMANIZE.
  - **MY LOOPS:** up to 12 kept on the iPad (and in backups and PROFILE SYNC). **SAVE AS MIDI** for GarageBand.
  - **SOLO:** play a lead over the loop on two octaves of scale pads (pentatonic, full or blues), with the chord playing now lit so landing on it always fits; slide to glide. FLUTE, LEAD, BELL, SOFT.

## 2.81.3 · 2026-11-13 (needs bridge 1.48.1)
- **ON THIS DAY reads tasks and tarot again** (bridge 1.48.1). The new diagnostics line showed both failing on Timothy's bridge with `notion_error`: their filters nested an and inside an or inside an and, one level more than Notion accepts. Both now use the same two-level shape as dinners and habits. The simulated Notion in the tests now refuses the deeper shape too, so it can't come back.
- A source that fails now names Notion's own code in the diagnostics line, e.g. `tasks: notion_error (validation_error)`.

## 2.81.2 · 2026-11-13
- **SICKBAY: ARRIVED means whole.** A day is ARRIVED only once a send came in after it ended. Until then it's PARTIAL, and says when it was last sent ("Last sent at 14:42 on the day itself: the rest of the day comes with the next send"). Timothy saw Thursday marked ARRIVED with its steps short of Health: every measure was in by 13:32, but nothing came after 14:42.
- **SICKBAY: NO SEND SINCE …** When the Health shortcut hasn't sent for over 14 hours, the banner on every tab says so, with **SYNC FROM HEALTH** to run it now. README → SICKBAY adds a morning run when Sleep Focus turns off, so yesterday is whole within minutes of waking.
- **COPY DIAGNOSTICS: ON THIS DAY** says what it read today: how many years, which had something, the weather, any source that failed. Counts and years only.
- **A quieter wake:** for a minute after the iPad wakes or comes back, a request the network drops while Wi-Fi and the VPN reconnect waits and tries again (up to about 40 seconds) instead of failing. Those attempts show in SYSTEMS → NETWORK as WAKING, not in the error log or today's failure count.

## 2.81.1 · 2026-11-13 (needs bridge 1.48)
- **ON THIS DAY: OPEN THIS DAY IN LOG** (Timothy's choice, option A). Every year's sheet has the same button, whether or not you wrote that day, so it reveals nothing. LOG asks for your PIN as always, shows THEN OPENS with the date, and opens that day once unlocked. Leaving LOG forgets the request.

## 2.81.0 · 2026-11-13 (needs bridge 1.48)
- **ON THIS DAY on the Bridge** (from Timothy's approved mockup): under the three columns, a card for each of the last five years that has something on this date, nearest first, with that day's weather (high, low, rain, FROST at 32°F or under) and its first three items. When the date itself is empty, the card shows **THAT WEEK**: the three days either side. Tap a card for the whole year: every source grouped, the week's items with their days, and tabs to move between years.
- **What it gathers:** your calendars except Work (never declined or busy-only events), tasks finished, dinners eaten (not planned ones), hive checks, books finished, tarot readings (the cards, never the question), the weekly review's "went well", and habits. Nothing from the Log. Nothing goes to ASK or the briefing.
- **Kept for the day:** one bridge read and one weather request per year, then nothing more until tomorrow. A day with nothing in any year draws no panel. COMPUTER finds it ("On this day"). Weather comes from Open-Meteo's archive with the same rounded location as the Bridge's weather; no location, no weather line.
- **Bridge 1.48:** `onthisday` (`today`, `years` up to 10): one Notion query per database for all the years, each source on its own so one failing leaves the rest; kept 6 hours when complete. 29 February looks at the 28th in other years.

## 2.80.2 · 2026-11-12
- Behind the scenes, nothing to see on the iPad: a **lint check** now reads every line of the app, the bridge and the tests on every run, and a release fails on what it finds (names that don't exist, names never used, one name hiding another, keys written twice, code that can't run). Its first pass found no live bug; it led to 154 renames where a name hid another (a local `render` hiding the app's own, say), and removed some dead code and two test steps that checked nothing.
- **Tests that won't break as the calendar moves:** the simulated bridges set dates still ahead from today, and the whole suite was run as of 30, 60, 200 and 330 days from now. That found five tests that would have failed in December, January or next autumn (a goal-history date, honey counted across New Year, a daylight-saving offset), all fixed. The bridge's code changed only in names: no need to deploy it again.

## 2.80.1 · 2026-11-12 (needs bridge 1.47.1)
- **SICKBAY: days before your first send are BEFORE SICKBAY**, dimmed in DAYS and left out of the banner. They were marked missed, which listed days that could never arrive.
- **The STAND ring now counts what Apple counts** (bridge 1.47.1): hours in which you stood at least a minute. Set the shortcut's Stand Minutes block to **Group By: Hour**; each hour with any standing counts 1. Before, a day's standing minutes were divided by 60, which read far lower than the ring. Days already sent keep the old figure until a send covers them again.

## 2.80.0 · 2026-11-12 (needs bridge 1.47)
- **SICKBAY shows each day catching up** (from Timothy's approved mockup). Health is never live: each send covers the last 3 days, so a day arrives the next morning and is whole the morning after. Now:
  - **A banner on every tab** names the latest complete day and the days still coming in.
  - **DAYS** (a new tab): the last 14 days, each marked ARRIVED, PARTIAL, WAITING or MISSED. Tap one for the whole day: when it arrived and what came later (bridge 1.47), its activity rings, the night before, and every measure against your normal; a missing one says why. EARLIER and LATER step through the days.
  - **VITALS** has fewer averages: each tile shows a measure's latest value and its day; the chart (7, 14 or 30 days) has a bar per day, and tapping one opens that day. Readiness names the night it reads.
  - **Activity rings** (MOVE, EXERCISE, STAND) for the last 7 days, with **GOALS** you set once (Shortcuts can't read your Apple goals).
  - Breathing rate and cardio fitness were already accepted; README → SICKBAY now walks through adding them, and the rings, to the shortcut one at a time. Weight stays a RECORDS reading.
- **LEDGER: REMOVE** takes an item off the Replicator Queue without marking it bought (it asks first; UNDO brings it back). Its page goes to Notion's trash.
- **Bridge 1.47:** `queueremove` (to Notion's trash, or back with `undo`; only this queue's waiting items); each health day now records when it first arrived (`_got`), when it last gained something (`_upd`) and what (`_add`).

## 2.79.0 · 2026-11-11 (needs bridge 1.46)
- **Recipe photos are kept small with the meal.** + FROM A RECIPE's dish photo is now fetched by the bridge and made into the same small square copy as your own photos (Thumb in 🍽 Meals), so MEALS never loads an image from a recipe site. A pasted image link becomes a copy too. Meals saved earlier with only a photo link get their copy by themselves, once, in the background; one whose picture can't be had shows its initials and isn't asked for again for two weeks. COOK shows the copy.
- **Bridge 1.46:** `mealimg` (an https image, up to 3 MB, fetched for the iPad to make small; nothing saved) and `mealthumb` (sets only a meal's Thumb). Every prompt that carries your data (ASK and the briefing, Log Ask, SUGGEST TOPICS, PLAN MY WEEK, tarot SUGGEST) now tells Claude that all of it is data and never instructions; recipes already did.
- Behind the scenes: the test suite runs in about 5½ minutes instead of 9 (D76).

## 2.78.0 · 2026-11-11 (needs bridge 1.45)
- **COPY DIAGNOSTICS** (SYSTEMS → DIAGNOSTICS, near the top; COMPUTER finds it too): one plain-text report to paste into a conversation with Claude in place of screenshots. It holds the app and bridge versions, the features the bridge offers, the last sync, today's requests, Condition (headlines only), what is waiting to be sent, storage, profile sync, which links are set, and the error log. It never holds keys, tokens, addresses, titles of tasks, events or meals, or health values. **SHARE** sends it another way.
- **The Health shortcut can check before it sends** (bridge 1.45): add a `check` field set to `yes` and the bridge reads the lines, says what it found, which days they belong to and which lines it left out and why, and saves nothing (README → SICKBAY). Every normal send now says why a line was left out, and warns when a date came without its time.
- Behind the scenes: the test system now keeps its own copy of the video tool it needs, so an outage at Ubuntu (as on 11 November) can't hold up a release.

## 2.77.0 · 2026-11-11
- **A full iPad is never silent.** The browser gives Bridge about 5 MB, shared by your settings, changes on their way to Notion and Google, and saved copies of your data. Until now, when something didn't fit it was dropped without a word. Now:
  - **Bridge makes room by itself:** it drops saved copies (calendars, meals, health days and the like), largest first. The next sync brings them back; nothing is lost.
  - **If that isn't enough, it says so:** the Bridge's Condition turns red, **This iPad's storage is full**. What didn't fit is held in memory and tried again every 30 seconds; changes still reach Notion and Google. Tap the item for **MAKE ROOM AND SAVE**.
  - **SYSTEMS → THIS IPAD'S STORAGE** (new): how much is in use, what is kept only here, the saved copies, the four largest items, and **CLEAR SAVED COPIES**. COMPUTER finds it ("storage").
- **Updates now pass through a test gate.** Every version is tested on GitHub before it is published, so a release reaches the iPads about 10 minutes after it is made, and one that fails its tests never arrives. The site now serves only the app's own files.

## 2.76.1 · 2026-11-10 (needs bridge 1.44.1)
- **SICKBAY: health days always land on the right date.** A shortcut date sent without its time used to be read as midnight in London, which put every day one day early (so today looked missing). Bridge 1.44.1 reads such a date as that day where you are. Turning **Include ISO 8601 Time** on in the shortcut is still the right setting.
- **A partial day never overwrites a whole one.** "The last 3 days" counts back from the moment the shortcut runs, so the oldest of those days arrives only partly. From bridge 1.44.1 that day only fills in what its page doesn't have yet.
- **README → SICKBAY:** the Bridge Health guide rewritten from the first real build: a map of the finished shortcut, building each measure by dragging fresh actions, why **Sort** and **Limit** stay off, which measures matter most, checking what's sent with **Quick Look**, a longer troubleshooting table, and running it through the day with **Time of Day** automations (Auto-Lock off on HUB).

## 2.76.0 · 2026-11-10 (needs bridge 1.44)
- **MEALS: the menu cards are now the MEAL LIBRARY.** A row per meal: a small picture, the name, its kind, how long since it was last made and how often in 90 days, with **NOT IN A WHILE**, **DUE** or **NEW** on the right. Two columns on HUB, one on a phone.
  - **Search** finds a meal by name, or by an ingredient ("saffron" finds what uses saffron), as you type.
  - **Kind:** ALL, BEEF + PORK, CHICKEN, FISH, MEATLESS, BREAKFAST, OTHER (swipe the row when they don't all fit).
  - **Order:** LONGEST AGO, MOST MADE or A TO Z. Kind and order are remembered.
  - **24 at a time:** the first 24, then **SHOW ALL**. Search and kind do the rest, so hundreds of meals never become an endless scroll.
  - Planning a night from a search clears the search for the next night. LOG's night picker is the same library.
- **A photo for a meal you typed in.** The meal editor has a **PHOTO** row: **TAKE OR CHOOSE A PHOTO** (the camera or your library). It is cropped square and made small (160 px, a few KB), and kept with the meal in Notion, so both iPads show it. **REMOVE** takes it off; or paste an image link instead. A meal with no photo shows its initials on its kind's colour.
- **Bridge 1.44:** 🍽 Meals gains a **Thumb** column (already added in Notion). The bridge saves and reads only a small JPEG there; an older app saving a meal leaves its photo alone.

## 2.75.0 · 2026-11-10
- **The Bridge's WATER habit fills in as you drink.** Short of your goal, the chip takes on a tint of blue that deepens as you get closer (faint at the first half litre, about half strength just before the goal), the way HABITS' 12-week grid shades a part-day. At the goal it fills solid, as before.

## 2.74.1 · 2026-11-09 (needs bridge 1.43.1)
- **The Bridge Health shortcut always says what happened.** Bridge 1.43.1 puts a plain message on every reply: **Health had nothing to send yet** (with what to check), a wrong or missing health key, dates in the wrong format, Sickbay not connected in Notion, or a busy bridge, instead of a blank notification or a bare `bad_request`.
- **README → SICKBAY:** the shortcut steps rewritten from your first build: where the variable bubbles go with a keyboard attached, **Clear Variable**, **Repeat Results**, typing `message`, one block per measure feeding **Lines**, a table of what each notification means, and what a new watch fills in when.

## 2.74.0 · 2026-11-09 (needs bridge 1.43)
- **SICKBAY, a new SCIENCE station: health from your Apple Watch.** Three screens, as in your mockup:
  - **VITALS:** readiness each morning (a simple guide from heart rate variability, resting heart rate and sleep, never a diagnosis), yesterday's move, exercise and stand, and six measures, each against **your normal** (the middle of your own last 30 days) with a 7, 30 or 90-day chart.
  - **SLEEP:** last night's stages (awake, REM, core, deep) as four lanes through the night, the last seven nights stacked, the night's details, and a note when your bedtime wanders.
  - **RECORDS:** medicines with a daily tick and refill count, readings by hand (blood pressure, weight, glucose, anything), how-you-felt notes, appointments picked from your calendars by words you choose, and a 90-day summary to share with your doctor.
  - **The Bridge:** a RECOVERY line in the weather panel, and Condition items for a high resting heart rate two mornings running (**Take it easy**) and for two days without health data.
  - **Claude:** off until SYSTEMS → SICKBAY → **SHARE WITH ASK**.
- **How it syncs:** Apple Health can't be reached from the web, so the **Bridge Health** shortcut on your iPad reads it and sends it to the bridge with its own **HEALTH_KEY**, good for that and nothing else. **SYNC FROM HEALTH** runs it on demand; an automation runs it each morning. Setup and the shortcut, step by step: README → SICKBAY.
- **Bridge 1.43:** the 🩺 Sickbay database (one page per day, plus medicines, readings and notes), `healthput` (health key only), `health`, `sickbaysave`, `sickbayremove`; setup makes HEALTH_KEY; the schema check and the weekly export include it.

## 2.73.1 · 2026-11-09
- **Nothing changes on screen.** Behind the scenes the app's code (15,258 lines in one file) is now kept as 31 parts, one per station or concern, in `js/src/`, and joined into the same single file the iPad loads. The joined file was checked line for line against the one before it: identical. Easier and safer to change from here, as the app keeps growing.

## 2.73.0 · 2026-11-09
- **UPKEEP asks before marking something done early.** The ✓ and **MARK DONE** on an item not yet due open a window first: **NOT DUE FOR 7 DAYS** · *Air filter is due Sun 15 Nov. Mark it done today?*, with when the next one would fall. **MARK DONE TODAY** or **CANCEL** (or tap outside). Due today, overdue or never done: one tap, as before.
- A mileage or hours item's reading sheet now says how far off it is (*1,200 MI left before it's due.*).
- **UNDO:** the "done" message stays 10 seconds with **UNDO**, which puts the item back exactly as it was, history included.

## 2.72.0 · 2026-11-09
- **HOLODECK leaves out quietly what an iPad can't decode.** Your MOBILE iPad (A16) can't play AV1 video, which HUB (M3) plays; those videos are now simply left out on MOBILE, with nothing to look at: no UNREADABLE count, no NEEDS A LOOK, no note while watching. The round is that much shorter on that iPad, and HUB keeps the full HOLODECK. An opened channel row ends with one dim line, **NOT ON THIS IPAD · 30**, and a channel where nothing plays says **NONE PLAY ON THIS IPAD**. Videos the NAS didn't answer for are still flagged, since those can be fixed. Converting with fix-videos (without `av1` in `--plays`) still brings any of them back everywhere.

## 2.71.0 · 2026-11-08
- **ARBORETUM, a new station (RESOURCES).** Your garden from above, as you sketched it: the house as a droplet, **Zones 1 to 3** as ripples around it, **the Pond** (its own zone) and **the Meadow** out to the apiary. It starts empty, for you to build out.
  - **MAP:** tap a ripple, the pond, the meadow, or a zone in the list beside it. Each zone shows what's in it and how many of this season's jobs are left; the beds and pots you add show as small marks on their side of the house. The card below lists what's to do now. Type the garden's name under the list.
  - **A zone:** its four sides (BACK, LEFT, RIGHT, FRONT) each hold **as many beds, pots and plots as you like, in the order they really sit**. Pick what to add (raised bed, in-ground, border, pot, tree, compost), then tap **+** on its side. Tap anything to rename it, change its kind, move it to another side, shift it ◂ EARLIER or LATER ▸, list what's planted, and give it jobs through the year. **REMOVE** asks twice.
  - **The Pond** opens in depth bands, bank, margin, shelf and deep water, with its own kinds (deep water, marginal, grasses, pot). **The Meadow** in three stretches, from the house out to the apiary end.
  - **Jobs:** type one for any season, or tap a **typical** one Bridge offers from what's planted (roses, tomatoes, garlic, water lilies, grasses and more) and the kind of bed.
  - **QUICK GLANCE:** every job for a season, across the garden or one zone (tap it on the small map). Tick a job when it's done; the tick belongs to this season, so the job comes back next year.
  - Both iPads share it through **PROFILE SYNC** (new row, ARBORETUM), and backups keep it. **COMPUTER:** "Garden jobs this season", "Garden map", and each zone.

## 2.70.0 · 2026-11-08
- **HOLODECK's guide scrolls endlessly.** With **AUTO-SCROLL** on, channel 1 follows the last channel, then 2, 3 and round again, rolling without the old pause and jump back to the top. Scrolling the guide by hand loops the same way while AUTO-SCROLL is on, and a tap on a repeated row tunes in as usual. With it off, or when every channel fits, nothing changes.
- **Fixed (guide):** when the guide opened during a commercial break, its first show took that break as well as its own, so it looked 19 to 22 minutes long. The break now stays with the show before it, shown at the left edge.

## fix-videos update · 2026-11-08 (NAS tool only; app unchanged)
- **`--plays av1,opus`:** the first report marked 2,530 AV1 files for conversion (410 hours of video), but both iPads play AV1 and Opus. With `--plays`, codecs your iPads decode are left alone, so only the files that really fail are converted. The README's setup now includes it.
- The report adds a count of every picture and sound format, and the disk space a conversion needs beside what's free; `--go` won't start if it might not fit.

## 2.69.0 · 2026-11-08
- **UNREADABLE videos, sorted out.**
  - A network error while a show plays no longer marks that video as one the iPad can't decode for good; it's tried again after 10 minutes. Only a real decode failure marks it.
  - An opened channel row now says why each one is out: **CAN'T DECODE ON THIS IPAD** (with what to do) or **COULDN'T REACH · TRYING AGAIN AT …**.
- **fix-videos, a NAS tool** (README → HOLODECK → Converting videos): finds the videos the iPad can't play (mostly YouTube downloads in VP9 or AV1), reports them first, then converts each to H.264 in place, same name, same folder, same date, so nothing moves in HOLODECK. The originals go to a folder outside Video (Holodeck converts), never deleted.

## 2.68.0 · 2026-11-07
- **HOLODECK rides out a lost connection to the NAS.** Your error log showed the cause of "five videos in a row didn't load": every video failed within two seconds, the plain backup player too, because the iPad couldn't reach the NAS for a moment (most likely just after waking, while Wi-Fi and Tailscale reconnect). Not LEVEL, not the files.
  - When a video won't load, HOLODECK now asks the NAS first. No answer: the screen says **WAITING FOR THE NAS**, and the same channel is tried again at its live point after 2, 4, 8, 15 and 30 seconds, then every 30 seconds, for up to 5 minutes. When the NAS is back, the show picks up. Nothing is marked unplayable, nothing counts toward "five in a row", and LEVEL stays on.
  - The NAS answering with an error is the file's own problem, handled as before, and the error log now gives the NAS's HTTP code.
- **Bridge stats:** "slowest" no longer counts a request left open while the iPad slept (your log's 23,476 seconds).

## 2.67.0 · 2026-11-07 (needs bridge 1.42)
- **The Family calendar.** Link your household's calendar (Script Property `FAMILY_CALENDAR_ID`, README → Family calendar) and it appears in its own pale pink area, FAMILY: TODAY (with a hide toggle), WEEK, MONTH and the Bridge. **Read-only**, like Work: Bridge never writes to it and CAPTURE never offers it. Its events count as busy time, never as Work hours or meetings; ASK sees them labelled Family. Until linked, **SYSTEMS → CALENDARS** shows FAMILY OFF with how to link it.
- **WEEK's all-day strip:** an event over several days is now **one bar across those days** instead of a chip on each, squared off where it carries on past the week, packed into as few rows as fit. Tap a bar for the event.
- **Bridge 1.42:** the Family calendar as a read-only source.

## 2.66.0 · 2026-11-07
- **ENGINEERING · SCENE ORDER.** **ORDER** beside **+ SCENE** opens a sheet to move scenes up and down with **▲ ▼**; the bar follows. Both iPads share the order through PROFILE SYNC (the Home Assistant devices row), backups keep it, and Home Assistant isn't asked to change anything. Alphabetical until you first reorder; new scenes go last.
- **Fixed (HOLODECK LEVEL):** if a video failed to load in the first instant after TUNE IN, before LEVEL's backup player was ready, the TV skipped to the next show instead of handing the same show to the backup. It now waits for the backup (up to 2 seconds), then hands over as intended.

## 2.65.1 · 2026-11-06 (needs bridge 1.41.1)
- **Weekly Notion export setup:** Google keeps the Drive API switched off for a new script and answers "permission denied", which setup read as a missing permission. **Bridge 1.41.1** tells the two apart: setup says **NEEDS THE DRIVE API** (script editor → Services → Drive API → Add) or **NEEDS DRIVE ACCESS**, each with Google's own reason, and SYSTEMS shows the same. The README has the `oauthScopes` block right in the bridge-update steps, and Weekly Notion export is linked from the contents.

## 2.65.0 · 2026-11-06 (needs bridge 1.41)
- **Weekly Notion export to Google Drive.** Every Sunday about 03:00 the bridge copies every connected database, page text included, into **TimothyOS Notion export** in your Drive: one dated folder a week, each database as JSON (every field, for a restore) and CSV (for Sheets). The newest 12 weeks are kept.
  - **SYSTEMS → NOTION → Weekly export** shows the last copy (when, pages, databases, size, anything left out) with **EXPORT NOW** and **OPEN IN DRIVE**, and follows a run while it goes.
  - The Bridge's condition says when an export failed or is over 9 days old.
  - The bridge asks only for **drive.file**: it sees and changes only the files it made. Notion is only read. Long exports carry on in steps a minute apart; unchanged page text is reused from the week before.
  - **Once:** add the `oauthScopes` block to the script's `appsscript.json` before running setup (README → Weekly Notion export).
- **ASK sees your breaks.** A lunch held as Out of office on Work now reaches Claude as a BREAK, as on the screens, even when Out of office is an ignored title: Claude no longer treats that hour as free.
- **Bridge 1.41:** the export (`exportnow`, `exportstatus`, the weekly trigger set by setup) and breaks in ASK's calendar tool.

## 2.64.0 · 2026-11-06
- **ENGINEERING SCENES** (your pick: Option A's scene bar, edited as IF / THEN in a modal):
  - **A bar of large scene buttons** above LIGHTS AND SWITCHES, each showing its IF ("IF 22:30 daily", "Tap only", PAUSED). A tap runs it now; a hold or **⋯** opens it; **+ SCENE** starts one.
  - **Scenes live in Home Assistant** as automations, so they run on schedule with both iPads asleep, and both iPads show the same list.
  - **IF / THEN, word by word.** IF a time, sunrise or sunset (with an offset), each on chosen days, or you tap it. ONLY IF a device is on or off. THEN, in order: set lights (brightness, warm to cool or a color, a fade), turn on, turn off, wait. **READS AS** says it as a sentence. **TAKE CURRENT LIGHTS**, **TRY THE THEN NOW**, **RULE ON / OFF**, and **DELETE SCENE** with a second tap.
  - **Bridge only touches its own automations** ("TimothyOS · NAME"); yours are never read or changed. One edited in the Home Assistant app into something Bridge can't show is marked **EDITED IN HOME ASSISTANT**: run and pause it here, but it isn't saved over.
  - **SYSTEMS → HOME ASSISTANT → SCENES** says READY, NEEDS ADMIN or RELAY BLOCKS DELETE, with the fix. Scenes need an administrator's token, and deleting needs `DELETE` added to the relay's Caddyfile (README → NAS relay; redeploy the `timothyos` project). Failures go to the ERROR LOG.

## 2.63.0 · 2026-11-06
- **The Bridge, redesigned as a Time Ribbon** (your pick of three mockups, B):
  - **HORIZON and BALANCE are gone** from the Bridge; their numbers still feed ASK and REVIEW, and the balance targets stay in SYSTEMS.
  - **The condition is a pill beside the date.** YELLOW or RED shows a count, and what needs you sits in a strip under the header. On GREEN, a tap on the pill shows the nominal line.
  - **The ribbon:** free time or time left, the next event and what follows it, today from 07:00 to 21:00 with event names on the blocks. Pins mark what's due, today's key date and tonight's dinner at 18:00. **+** adds an event.
  - **Three columns:** ORDERS OF THE DAY (priorities, what's due, today's intent), BODY + HOME (habits, tonight, weather) and COMMS (briefing, inbox, science, key date, bearing, tarot, always in that order, dimmed when there's nothing).
  - **One card style, 12 px apart.** The morning briefing prints above the ribbon until read, then folds into COMMS. In portrait the columns stack in the same order, and a redraw never moves the page.
- **Fixed:** closing CAPTURE the instant it opened could throw an error.

## 2.62.1 · 2026-11-06
- **Fixed: LOG jumped while you typed.** Pressing Enter, and sometimes any key, threw the page to the top (portrait) or the bottom (landscape), away from what you were writing. The editor measured its own height on every key by shrinking for a moment, and the iPad scrolled to suit. It is now measured on a hidden copy, so the page stays where it is and only follows new lines down.
- **Fixed: HOLODECK's TV moved on a channel change.** CH ▲▼, the keypad, LAST or a guide row could drop the page back to the top, so the TV had to be scrolled back into place. The page now stays exactly where it was, in portrait and landscape, also when the guide redraws.

## 2.62.0 · 2026-11-05
- **SYSTEMS → ERROR LOG:** every failure is now kept on the iPad until you clear it, instead of scrolling out of RECENT REQUESTS' last 30. Failed bridge requests (repeats folded into one line with ×n and RETRIED), app script errors, what the page's rules blocked, and HOLODECK and AUDIO playback failures with Safari's own error code, the file, the channel and LEVEL's state. **BRIDGE TODAY** counts this iPad's requests and failures. Filter by source, **COPY REPORT** to paste to Claude, **CLEAR**. Kept 30 days, never in backups, keys and tokens blanked out.
- **HOLODECK: LEVEL never takes the TV down.** When a video won't load or stalls with LEVEL on, or iPadOS keeps the sound, a plain player made ready by the TUNE IN tap takes over the same show at once (no more "Five videos in a row didn't load" from LEVEL), LEVEL shows **PAUSED**, and the file isn't marked. The next TUNE IN tries LEVEL again; each time is in the error log, so the cause can be found.

## 2.61.0 · 2026-11-05
- **HOLODECK LEVEL:** the volume evened out between shows and channels, so a quiet public access show and a loud music video play at about the same loudness. Bridge listens to each video as it plays (weighted the way ears hear, silences left out), eases the volume toward one level a little at a time (never a jump), and remembers each file, so the next time it airs it starts at the right level. A video not yet heard starts at its channel's average. The iPad's volume buttons work as always. **LEVEL** on the rail turns it off or on and shows what it's doing (LEARNING, or the change, like +6.5 DB). In the background (Home, the lock screen) the sound plays at the video's own volume: iPadOS pauses the leveling there.
- If iPadOS keeps the sound after a call or Siri, **TAP FOR SOUND** appears on the screen and brings it back.

## 2.60.0 · 2026-11-04 (needs bridge 1.40)
- **+ FROM A RECIPE** in MEALS: drop in a recipe by its link (any recipe site, or a Pinterest pin, which is followed to the site it points to), by pasting its text, or with a photo of a cookbook page or card. Bridge reads the recipe and Claude turns it into a menu card: name, kind, the shopping list by aisle with staples marked HAVE (about ½¢ from a link, 1¢ from text, 2¢ from a photo). The editor opens filled in to check; nothing is saved until SAVE. The recipe (ingredients as written, steps, servings, time, source) becomes the meal's Notion page, and the dish's photo shows on its card (a new **Photo** column on 🍽 Meals).
- In **ASK**, a recipe link goes straight to + FROM A RECIPE; COMPUTER has **Add a recipe**.
- **COOK:** the recipe large for the kitchen, from TONIGHT, a chosen night or the editor. Tick ingredients, follow the lit step (NEXT STEP), A+ for bigger type; the screen stays on while it's open. Recipes written into a meal's Notion page by hand show here too.
- **Bridge 1.40:** mealimport, mealrecipe; mealsave writes the recipe as the page body and keeps the Photo.

## 2.59.0 · 2026-11-04 (needs bridge 1.39)
- **MEALS** (Timothy's pick of three mockups: the week board, with the dinner diary as a second tab), in two new Notion databases, **🍽 Meals** and **🍽 Dinners**. **Setup:** update the bridge, connect both databases to the TimothyOS integration, run setup.
- **TONIGHT** on TODAY and the Bridge shows tonight's dinner, and from 4 PM asks what it was: ✓ HAD IT, LEFTOVERS, EATING OUT, SOMETHING ELSE, with UNDO.
- **PLAN:** seven nights; tap a night, then a menu card (longest ago first, marked NOT IN A WHILE, DUE or NEW). **PLAN MY WEEK** asks Claude (about 1¢) to propose the open nights from your own meals; nothing is planned until you confirm.
- **GROCERIES** build themselves from the nights planned, merged and grouped by aisle (pantry staples marked HAVE left off), with ticks, items added by hand, **PRINT** (one plain page, AirPrint) and **SHARE** (as text).
- **LOG · ROTATION:** five weeks of dinners to look back on or fill in, and a table of every meal: last made, how often, its usual gap.
- **Bridge 1.39:** meals, mealsave, mealremove, dinnerset, mealplan; the Notion column check covers both new databases.

## 2.58.1 · 2026-11-04
- **Fixed: BACKUP said "2 changes are still waiting" for ever, so MAKE BACKUP never unlocked.** SCIENCE keeps its waiting list in two parts (new log entries and stars), and the check counted the two parts as two changes even when both were empty. Any iPad that had opened SCIENCE couldn't back up since 2.42. Each waiting list is now counted by what it really holds.
- When something is waiting, the message now names it (e.g. "1 habit day, 2 tarot changes"), with **SEND NOW** to try them at once.

## 2.58.0 · 2026-11-04 (needs bridge 1.38)
- **Your access key no longer travels in an address.** Every read used to put the key (and, for the Captain's Log, your authorization code) in the request's address, which Google's request logs and Safari's history can keep. Reads now go like writes always have: inside the request, over HTTPS. **Bridge 1.38** takes reads that way and refuses a request by address. Until the bridge is updated, Bridge keeps working the old way; it switches by itself once it is. After updating, consider **rotateKey** (README → Security model) and linking each iPad again, since older addresses may sit in those logs.
- **The page's rules (Content-Security-Policy):** only Bridge's own script can run, and it can reach only the services it uses. Anything else is blocked, and **SYSTEMS → RECENT REQUESTS** shows it as BLOCKED with its address, so a missing service is easy to spot.
- **Fixed: SYSTEMS rows sat at WAITING** (LEDGER's YNAB and Replicator Queue, APIARY, TAROT) after a restore or on a new iPad, until you opened those stations. Opening SYSTEMS now reads them for itself.
- **Bridge 1.38:** reads by POST; a GET is refused (`use_post`), except an empty one, which still answers as before so the app retries it.

## 2.57.1 · 2026-11-04
- **The GUIDE starts half an hour earlier**, so a show that began before the latest half hour isn't cut off at the changeover: at 19:29 it runs from 18:30, and at 19:30 it moves on to 19:00.

## 2.57.0 · 2026-11-03
- **HOLODECK: a keypad instead of the dial** (Timothy's pick of two mockups). Type a channel number: a green display beside the screen, and the screen itself, show the number and the channel's name; **ENTER**, or a pause of 1.5 seconds, tunes in (two digits tune at once, and a number with no channel says so). **↺ LAST** jumps back to the channel before, and again to return. CH ▲ ▼, LOOK, FULL SCREEN and SLEEP stay; a keyboard's digits work too.
- **A full-width GUIDE under the TV, after the TV Guide channel:** a row for every channel, half-hour columns from now to two hours on, a gold line at the time now, and what's on now lit, brightest on the channel on screen. Tap a channel or a show to jump to that channel (with the TV off, it also tunes in). Short videos (under 10 minutes) show as one block per half hour (MUSIC VIDEOS · 7 VIDEOS); commercial breaks fold into the show before them; NETWORK shows by show. ◀ ▶ move an hour at a time, up to six hours ahead. **AUTO-SCROLL** (with more than five channels) rolls the rows slowly; a touch holds it; off unless turned on, then remembered. It replaces the old GUIDE and other-channel lines.
- **CHANNELS move fully below and fold to one line:** how many, the Commercials folder, BREAKS, and in amber anything that needs a look. Open, it's the same list as before (+ ADD CHANNEL, rename, style, BREAKS, remove, LOOK AGAIN). Open or folded is remembered.

## 2.56.2 · 2026-11-03
- **Fixed: HOLODECK went quiet when you left Bridge.** iPadOS keeps an audio player going when a Home Screen app goes to the background (as AUDIO does), but it stops an ordinary video. Until 2.53.3, FULL SCREEN used the iPad's own video player, which carries on, so leaving from full screen kept the sound; since Bridge draws full screen itself, every exit went silent. Now, when you go to the Home Screen, switch apps or lock the iPad with the TV on, its sound moves to an audio player at the same point and keeps following the channel's schedule, show after show (named on the lock screen). Coming back, the picture takes over at the live point. A muted TV stays silent; the sleep timer and OFF work as before.
- While Bridge is in the background, HOLODECK no longer measures new videos' lengths; it picks up when you return.

## 2.56.1 · 2026-11-03
- **Fixed: PLAN TODAY stopped responding in portrait.** In portrait the Bridge is taller than the screen, so the page itself scrolls. Clicking into "New task" made iPadOS scroll that page to show the field, and from then on it aimed clicks in the sheet as if the sheet had moved with it: ADD, SET PRIORITIES, CANCEL and the Life Area and Priority lists did nothing, and text beside them was selected instead. Only the dark backdrop still closed the sheet. Now the page is held still while any sheet is open (PLAN, CAPTURE, ASK, COMPUTER, details), and released exactly where it was when the sheet closes.

## 2.56.0 · 2026-11-03 (needs bridge 1.37)
- **The hives have a rhythm, so they stop showing up every day.** Bridge counts from your newest hive check (APIARY) and the days between checks for the season: every **10 days April to September**, **21 days in March, October and November**, and in **winter (December to February)** no inspections, only an outside look about monthly. Set them in **APIARY → THIS YEAR → CHECK RHYTHM**; PROFILE SYNC carries them.
- **On a rest day** the Morning Briefing, ASK and the weekly summary are told when you last checked and when the next is due, and that nothing is needed today, without the weather's hive window. The Bridge shows **HIVE CHECK · NEXT ~date**, marked REST. **When a check is due** (within 2 days, or overdue) the window and GO or HOLD come back; in winter it says an outside look is due.
- **The briefing is told to report only what is due, changed or unusual today**, and now names upkeep that is due or overdue. The weekly summary no longer labels the farm hours "(farm and bees)".
- **NEWS · NPR:** the two newest US headlines from NPR's National news, added after Claude's paragraphs exactly as NPR wrote them, with links under the briefing to read on (Nova reads them too). They are never sent to Claude. **NO HEADLINES** in SYSTEMS → MORNING BRIEFING turns them off; if the feed is down, the briefing comes without them.

## 2.55.0 · 2026-11-02
- **ENGINEERING → UPKEEP has two views** (Timothy's pick of three mockups), switched beside **+ ITEM** and remembered (PROFILE SYNC carries the choice to the other iPad).
- **GROUPS** (the default): **NEEDS ATTENTION** on top, up to three cards (overdue first, then the next 14 days) with MARK DONE; then a panel per category, the most pressing first, each with its own color. Inside a panel, items run soonest first; the tick marks one done and the name opens it. **GROUP BY STATUS** swaps the panels for OVERDUE, NEXT 14 DAYS, NEXT 3 MONTHS and LATER, each row naming its category.
- **HORIZON**: a lane per category from today across the next **30 DAYS**, **90 DAYS** or **YEAR**; overdue items wait in a bay before today, and anything past the range reads **+N LATER**. Tap a marker to open the item. Mileage and hours items have no date, so they sit below as gauges under **BY READING**.
- Categories match regardless of capitals, and a blank one is **OTHER**. Editing an item offers the categories already in use as chips, so "House" stays one category.
- The note under UPKEEP and the item sheet now say **In Notion, on both iPads** once bridge 1.36 is live (they still said "Saved on this iPad").

## 2.54.1 · 2026-11-01 (needs bridge 1.36.1)
- **Fixed: an emoji picked on the iPad keyboard sometimes went nowhere.** Once a minute (and when a sync landed) Bridge redrew the screen, swapping the field you were writing in for a fresh copy. Letters typed in that instant were kept, but an emoji chosen from the emoji keyboard could arrive just after the swap and be lost. Now a redraw waits until you leave the field. Search boxes still update while you type.
- **Fixed: the Time Loom dropped the emoji from event titles** (its list and the loom itself), while Today and Week showed them. What you write keeps its emoji everywhere; only Notion's labels (areas, statuses, types) are shown as plain text, as before.
- **Bridge 1.36.1: long text kept whole.** Text over 2,000 characters (a long Log entry or session note) goes to Notion in pieces; a cut could fall inside an emoji and lose it. Pieces now break beside an emoji, never inside one.

## 2.54.0 · 2026-11-01 (needs bridge 1.36)
- **PROFILE SYNC: HUB and MOBILE keep the same settings.** What each iPad kept only on itself now travels between them through your Google bridge: HOLODECK's channels, styles, BREAKS and Commercials folder; AUDIO's resume points, hidden folders and speed; pins and the start screen; intent lines and bearings; ignored events and breaks; balance targets; Home Assistant devices and rooms; session topic lists; Review's saved weeks; SCIENCE's landmarks; the Ship's Year; Standby; your weather location and the smaller settings. Turn it on in **SYSTEMS → PROFILE SYNC**: name the iPad (HUB or MOBILE, shown on the top bar), **TURN ON**. The second iPad to join lists where the two differ and offers **MERGE** (channels, landmarks and ignored events from both; otherwise the newer change wins), **USE HUB'S** or **USE THIS IPAD'S**.
- Changes go up a few seconds after you make them (resume points every 30 seconds while playing, at once on pause or when you leave the app) and come in when Bridge opens, when you come back to it, and every few minutes. When something came in, the app reloads to show it once nothing would be lost (no audio or TV playing, nothing being typed, no LOG open, not touched for 45 seconds) and says **Updated from HUB**.
- **AUDIO picks up where the other iPad stopped:** play an episode and it starts at HUB's place, with **Picked up from HUB at 23:14**.
- Every item has a switch, so one setting (Standby, say) can stay on one iPad. **PAUSE ON THIS IPAD** stops both directions. Keys and tokens, the AI switches, Log and session drafts, unsent saves and caches never take part. The profile lives in the bridge's own private storage in your Google account, not in Notion or a Drive file.
- **ENGINEERING → UPKEEP lives in Notion now** (the new 🛠 Upkeep database). Both iPads and Notion show the same list; MARK DONE on either reaches the other. The first time, items made on an iPad go up on their own. Connect the TimothyOS integration to 🛠 Upkeep (README → Connect Notion).
- **Fixed: a HOLODECK channel whose NAS folder can't be found** (renamed, moved, or the NAS asleep) made Bridge ask the NAS for it hundreds of times a second while HOLODECK was open, keeping the iPad busy. It now waits 30 seconds between tries, as it was meant to.

## 2.53.5 · 2026-11-01
- **HOLODECK NETWORK: no more two episodes of a show in a row.** About one pick in four used to be a block of two episodes of one show; with vlog channels that read as the same video twice. Each day's lineup is now a show at random each time, never the same show twice running, each show working through its own shuffle for the day; a channel of one show never airs the same video twice running. Today's lineup changes once with this update.
- **Fixed: a NAS hiccup while measuring could mark videos as unplayable for good.** A missing file or an unreachable NAS reads to the iPad like a video it can't decode. Bridge now checks that the file answers before setting it aside for good; otherwise it tries again in 10 minutes.
- **A video that stalls part way** (playing, but no progress for 30 seconds, such as when the connection drops) is now skipped and tried again later, as one that never starts already was. Time spent away from the app doesn't count.
- If none of a channel's videos will load, the note now points to the NAS and Tailscale rather than to converting files.

## 2.53.4 · 2026-10-31
- **Fixed: tuning in skipped through titles and never started playing.** A video can have a readable header (so Bridge measured it and put it on the schedule) but a picture the iPad can't decode. Bridge skipped it, but left it on the schedule, so the channel kept landing on its broken videos and gave up after five. Now a video that fails to decode leaves the schedule on that iPad and the TV carries on to one that plays; a run of them no longer stops it. A video that doesn't load (the network) or doesn't start within 30 seconds is skipped and tried again after 10 minutes. The channel's folded row counts them (**N UNREADABLE**), an opened row names them (**CAN'T PLAY HERE**), and **LOOK AGAIN** tries them afresh.

## 2.53.3 · 2026-10-31
- **Fixed: FULL SCREEN still lost CRT on the iPad.** 2.53.2 asked the browser to make the TV screen full screen, but iPadOS doesn't offer that to a web app on the Home Screen, so Bridge fell back to the iPad's own player, which shows the video alone. Now Bridge draws full screen itself: the TV screen covers the whole app, with CRT, ● LIVE, the channel mark, credits and UP NEXT, and **✕ EXIT FULL SCREEN** at the top.

## 2.53.2 · 2026-10-31
- **HOLODECK: FULL SCREEN keeps CRT.** It now fills the iPad with the whole TV screen instead of handing the video to the iPad's player, so the scan lines, ● LIVE, the channel mark, credits and UP NEXT come along. **✕ EXIT FULL SCREEN** at the top brings it back. On an iPhone the iPhone's player still takes over.
- **Picture in Picture is gone.** iPadOS doesn't offer it to web apps on the Home Screen (not even in its own player), so the button never worked. Leaving HOLODECK turns the TV off.

## 2.53.1 · 2026-10-31
- **Fixed: HOLODECK froze a new iPad.** After a restore the iPad knows your channels and the Commercials folder but none of the video lengths, and with thousands of commercials Bridge made a video player for every file just to ask whether the iPad could play it (over 5,000 in a few seconds), then lined up every commercial to be measured over the network. The iPad stopped answering taps. Now it asks once per kind of file, measures with one reused player and a short pause between files, and measures only the commercials worth measuring ahead: any much bigger than the rest (likely over 3 minutes), then those in the coming breaks. The others count as 30 seconds until they air, and are measured as they play. The Commercials line now says "N measured, the rest as they come up".

## 2.53.0 · 2026-10-31
- **HOLODECK → VISUAL has a new layout** (Timothy's pick of three mockups). The screen is bigger, in a slim frame that glows with the picture while on air. Under it, only power and mute, beside a line that shows what's on, the time left, a progress bar and what's next. The rest moved to an LCARS rail beside the screen: **LOOK** (one button that switches between CRT and CLEAN) above the channel dial, **CH ▲ / CH ▼**, **PIP** and **FULL**, and **SLEEP** at the foot.
- **SLEEP opens a window** of large choices instead of a row of chips; the rail button counts down while a timer is set.
- **The channel list starts folded.** Each row is one line: number, name, ON SCREEN, its style, BREAKS, and anything that needs a look. **+** opens a row for the folder, what was found and its buttons; **−** and **COLLAPSE ALL** fold them. Commercials folds the same way.

## 2.52.1 · 2026-10-30
- **HOLODECK keeps thousands of commercials' lengths without crowding out the episodes.** Bridge remembers at most 5,000 episode lengths; a folder of split commercials could hold more than that on its own, and the two would have pushed each other out, measuring over and over. Commercials now have their own compact store (lengths measured under 2.52.0 move over by themselves), and the biggest unmeasured commercial is measured first, so compilations left beside their singles drop out of the breaks quickly.

## Tools · 2026-10-30
- **`tools/split_ads.py`: commercial compilations into single commercials.** HOLODECK skips commercials over 3 minutes, so compilations of several never aired. Run once on the NAS (README → HOLODECK → Commercial breaks), it cuts each one where the picture is black and the sound silent, into `Commercials/Singles/`. It lists the cuts first, never touches the originals, and later runs split only new downloads. No app change.
- **`split_ads.py --compare`:** when the preview finds few cuts, it tries each way of cutting (black and silent together, black alone, silence alone; as set and looser for worn tape) on a sample of compilations and names the one that keeps the most at a normal commercial length. The preview now also says how many singles `--go` would write. A compilation that gives no singles is tried again on the next run.

## 2.52.0 · 2026-10-30
- **HOLODECK: commercial breaks.** Choose one folder of commercials under VISUAL's channel list (**COMMERCIALS → CHOOSE FOLDER**), then turn on **BREAKS** for any channel, IN ORDER or NETWORK. One or two commercials play between episodes, or about every 12 minutes on a channel of short videos. Each channel goes through every commercial before any repeats; anything over 3 minutes is skipped. During a break the guide shows one **COMMERCIAL BREAK** row with its length, and there's no credit or UP NEXT. Like the rest of the broadcast, the breaks come from the clock, so every channel keeps its own breaks whichever one you watch. Settings stay on this iPad and in backups.

## 2.51.5 · 2026-10-30
- **Fixed: panels could open as a thin sliver under the top bar** (PLAN DAY, and any other panel), with nothing reachable. It happened after using the app switcher or the lock screen while audio was playing: the audio keeps Bridge running in the background, iPadOS briefly reported a tiny screen, and Bridge kept that size. Panels now size themselves to the keyboard only while you're typing, use the whole screen otherwise, and measure again when you come back to the app and as a panel opens.

## 2.51.4 · 2026-10-29
- **HOLODECK ignores what a stopped yt-dlp run leaves behind.** A video-only piece such as `004 - Title [id].f136.mp4`, or a half-merged `….temp.mp4`, used to count as an episode (one that would play without sound). Now only finished files are part of a channel.

## 2.51.3 · 2026-10-29
- **Fixed: dragging HOLODECK → AUDIO's slider fought your finger.** iPadOS doesn't treat a touched slider as in use, so the playing time pulled the thumb and the clock back four times a second while you dragged, and letting go often jumped to the wrong place. Now the thumb and the clock follow your finger the whole time you hold it, and letting go plays from exactly there.
- **An easier slider to grab:** a larger thumb on a taller strip, with the played part filled in. A slightly diagonal drag no longer gets taken over by the page scrolling.

## 2.51.2 · 2026-10-29
- **LEDGER → Replicator Queue: every item measured against the whole Discretionary balance.** Bars used to fill top-down, the first item taking its share before the next saw anything. Now each bar and **FUNDS READY** / **$… TO GO** compares the whole balance with that item alone, so every item the balance covers shows ready and you pick which to buy. The order stays as your preference.

## 2.51.1 · 2026-10-29
- **Fixed: HOLODECK could say "MEASURING 25 OF 25 VIDEOS…" for ever.** When no video in a channel could be read, the count reached the end and TUNE IN stayed grey with no explanation. It now says why: **THE IPAD CAN'T PLAY THESE VIDEOS** (the files hold video the iPad can't decode: convert them to MP4 with H.264) or **COULDN'T READ THESE VIDEOS FROM THE NAS** (a slow or dropped connection). The channel list counts them as unreadable.
- **Unreadable videos get another chance.** A video that timed out or dropped is measured again after 10 minutes, and **LOOK AGAIN** measures every unreadable one afresh; before, one bad read marked a video unplayable for good. Videos marked that way before this update are measured again once. Each video now has 45 seconds to answer, not 20, for large files over Tailscale.

## 2.51.0 · 2026-10-28 (needs bridge 1.35)
- **LOG → SESSIONS: counseling session notes.** Once LOG is open, a second tab beside **JOURNAL**, behind the same authorization code. Saved to the new **🛋️ Session Notes** database in Notion, one page per session (connect it to the TimothyOS integration).
  - **The list:** SOLO COUNSELING and COUPLES COUNSELING, then year, then quarter, then sessions, newest open. Each row shows the date, topics, what landed, and arriving → leaving.
  - **+ SOLO SESSION / + COUPLES SESSION** in five steps, like a hive check: SESSION, TOPICS (each with a short box), INSIGHT, PRACTICE (how last time's went), WRAP UP. Last time's BRING UP NEXT TIME shows at the start.
  - A session not yet saved stays on this iPad (never in a backup) with **RESUME** and **DISCARD**. **EDIT** and **DELETE** (to Notion's trash) on each session.
  - **SUGGEST TOPICS** for the next session, only when you tap it and with **SYSTEMS → CAPTAIN'S LOG → SHARE SESSIONS WITH ASK** on: pick the last 3, 6 or 12 sessions of one type, **PREVIEW**, **SEND**. **ADD TO NEXT TIME** puts a topic into your latest session's BRING UP NEXT TIME. About 1¢, counted in ASK's monthly total as SESSIONS.
  - The topic chips for each type are edited in **SYSTEMS → CAPTAIN'S LOG**. The ASK button, the briefing, the Ship's Year, ASTROMETRICS, REVIEW and COMPUTER's search never see session notes; COMPUTER ("session", "counseling") only opens the tab.
- **Bridge 1.35** (update the Google bridge, then connect **🛋️ Session Notes**): `logsessions`, `logsessionsave`, `logsessionnext`, `logsessionremove`, `logsessionsuggest`, all behind the log's code; the column check covers the new database; setup logs `Notion session notes`.

## 2.50.1 · 2026-10-28
- **SCIENCE → NATURE picks up an eBird key within minutes.** Bridge asked the Google bridge for the slow feeds (orbits, band conditions and eBird's notable birds) only every 12 hours, so an `EBIRD_API_KEY` added to Script Properties could take until the next day to show, and birds then updated twice a day. Now NATURE asks again after 5 minutes while it has no birds, and once the key is on, notable birds are refreshed hourly while SCIENCE is open (the bridge keeps them an hour). Nothing to do on the Google bridge.

## 2.50.0 · 2026-10-28
A clean-up release after a review of the documentation and the tests. Nothing to do on the Google bridge.
- **Fixed: a NETWORK channel could show the same episode twice in a day** when it came up as the second half of a two-episode block. Each show now works through all its episodes before any repeats, blocks included.
- **Offline copy kept safe:** if GitHub Pages answers with an error page (it happens during their outages), Bridge opens its saved copy instead of the error, and an error page is never saved over it.
- **Backups:** the AI voice on/off switch is now in a backup. **MAKE BACKUP** also waits while INBOX notes or SCIENCE events are still on their way to Notion (it already did for other saves).
- **Clearer setup hints:** messages that named old Google bridge versions ("Needs bridge 1.3 and …") now say what's needed, and every "Steps are in the README under …" names a section that exists. "Storage relay" is now **NAS relay** everywhere.
- **HOLODECK:** the one-time conversion of 2.45's single channel is gone (everyone has been on channels since 2.46); a missing current channel falls back to channel 1.
- **README:** a contents list; all NAS setup in one place (**NAS relay**: the compose with every placeholder explained, sharing folders for AUDIO and VISUAL, public access TV); AUDIO's search box and sleep timer; Standby's HOLODECK exception; VISUAL's two styles up front; troubleshooting grouped by area, with duplicates merged; HOLODECK and the downloader in the security model. Release steps moved to CLAUDE.md.
- **`tools/ia_fetch.py`:** gives up at once on a file the Archive refuses (not found, forbidden) instead of retrying five times; the README compose now fetches the script as it was at one fixed commit, so a later change here never changes what runs on your NAS. To switch, copy the new address line from the README into your `ia-fetch` project and redeploy (the old address keeps working).
- **Removed:** `tools/nas-check.html`, the WebDAV test page from before the relay.
- **Tests:** the bridge and most browser tests now check their results instead of printing them; new tests for NETWORK scheduling, the backup key list, version and file agreement, the offline copy against a failing server, the relay failing mid-broadcast, AUDIO's sleep timer handing over to Standby, and the Captain's Log locking after 10 idle minutes. Test data uses invented names only.

## 2.49.0 · 2026-10-28
- **HOLODECK keeps Standby away.** Standby no longer starts on HOLODECK (the arch, VISUAL or AUDIO) or while its TV is on air, so a show or an episode isn't covered by the clock. Once a sleep timer has run out, Standby takes over as usual, so falling asleep in front of the TV ends on the dim night clock rather than a lit screen.
- **VISUAL sleep timer,** like AUDIO's: **SLEEP** under the TV with 15 MIN, 30 MIN, 1 HOUR, 2 HOURS or END OF THIS SHOW. It keeps time on other screens and in Picture in Picture, counts down on the chip, and turning the TV off by hand clears it.

## Tools · 2026-10-27
- **`tools/ia_fetch.py`**, a downloader for old public access TV from the Internet Archive, arranged for a HOLODECK NETWORK channel (one folder per show, the copy an iPad plays, resumed downloads checked against the Archive's MD5, a log of each file's source and license). It lists what it would fetch until you add `--go`. Runs on the NAS in a throwaway Python container; setup in the README under NAS relay → Public access TV.

## 2.48.3 · 2026-10-27
- **Fixed: a folder newly shared through the NAS relay didn't appear in HOLODECK → AUDIO** until Bridge was closed and reopened. AUDIO read the NAS's top-level folders once a session; it now reads them again each time you enter AUDIO from the arch, and after a minute on its front page.

## 2.48.2 · 2026-10-27
- **HOLODECK: NETWORK works on a plain folder of videos.** It used to look only for show folders, so a folder of music videos set to NETWORK showed "0 shows · 0 episodes" and played nothing. Videos sitting directly in the channel's folder now take part: on their own they're a fresh shuffle every day from 6:00 with no repeats that day (shown as artist and title, with UP NEXT naming the next one); beside show folders they join the rotation.

## 2.48.1 · 2026-10-27
- **Fixed: a folder just added to the NAS relay didn't show in + ADD CHANNEL** until Bridge was closed and reopened. The picker kept the folder list it had read earlier in the session; it now reads the folder afresh each time it opens and at each step into a folder.

## 2.48.0 · 2026-10-27
- **HOLODECK: NETWORK channels.** Each channel now has a style in the channel list: **IN ORDER** (as before) or **NETWORK**, for a folder of show folders programmed like TV. Every broadcast day from 6:00 gets its own lineup from the date: a show at random, never the same one twice in a row, sometimes two of its episodes back to back as a block, and no episode repeated that day. Show names come from their folders; the guide and credit read "Show · S2 E5 · title".
  - **UP NEXT** names the next show in an episode's last 15 seconds.
  - A NETWORK channel is on air at once: episodes not yet measured count as the show's usual length, and the schedule settles as lengths come in. An episode's length is also taken from the file the moment it plays.
  - Shows can hold their episodes directly or in season folders. Unfinished downloads (`.part`) and unjoined streams are ignored.

## 2.47.1 · 2026-10-27
- **Fixed: HOLODECK froze on a folder with many folders inside.** Choosing a folder for a new channel reads the folders inside it to count what's there; each redraw while they loaded asked for one more redraw per folder, so the redraws doubled until the app locked up (18 show folders were enough). It now asks once and redraws once when they're all in, and says so if they can't be read.

## 2.47.0 · 2026-10-27
- **HOLODECK opens on the arch.** Entering HOLODECK (from the bar, ALL STATIONS or anywhere) brings up **ENTER PROGRAM** over the holodeck's amber grid: **PROGRAM 01 VISUAL**, the TV, with what's on each channel, and **PROGRAM 02 AUDIO**, your NAS folders, with what's playing or where to continue. Tap one to go in; **◇ ARCH** at the top of each program comes back.
- **STORAGE is now HOLODECK → AUDIO.** The same folders, player, CONTINUE LISTENING, search, filters, track order, artwork, sleep timer and background play to the next track; every saved place, speed and hidden folder carried over. STORAGE no longer appears in ALL STATIONS, and a STORAGE pin in the bar is now HOLODECK. COMPUTER's "podcast", "music" and "storage" still open it directly, and the floating player's title opens the player. In Systems its settings are now **NAS RELAY**.
- **A radio band** holds AUDIO's top folders: tap one and the needle swings to it, then the folder opens. It only moves by tapping.
- **One at a time:** tuning in the TV pauses audio, and starting audio turns the TV off.
- From the arch, AUDIO opens the player while something is playing, and the folders otherwise.

## 2.46.0 · 2026-10-26
- **HOLODECK channels.** Add as many channels as you like, one NAS folder each, and change between them like a TV: **CH ▲ / CH ▼**, a dial to turn (or tap), **WATCH** in the channel list, or the guide's line for what's on the other channels. A moment of static on each change; every channel keeps running whichever one you watch.
  - **A series in season folders** makes one channel: seasons in number order, episodes by their number, then the specials and extras. **USE THIS FOLDER** says what it found (seasons, specials, episodes). The credit and guide show the season and episode; video IDs in brackets and "Full Episode" are left out.
  - **Every channel plays in order now,** starting at its beginning when you add it and going round again at the end. Your first channel starts over from its first video with this update.
  - A new channel can be watched as soon as its first videos are measured; the rest are measured while it plays. **RENAME** and **REMOVE** (two taps; nothing on the NAS changes) in the channel list; **LOOK AGAIN** rereads every channel.
- **Fixed: HOLODECK's guide.** The NOW row borrowed a name from the calendar's "now" line and could float out of the guide to the bottom of the screen. It stays in place now.

## 2.45.0 · 2026-10-26
- **HOLODECK,** a new station (RESOURCES): a TV that's always on air. One NAS folder of videos, through the STORAGE relay's new `/Video` share, plays as a channel shuffled and laid end to end since 1 January; the clock decides what's on, so **TUNE IN** always joins mid-broadcast and nothing about your viewing is remembered.
  - Static as the set warms up, **● LIVE**, the channel mark, and the artist and title from the file name in each video's first and last seconds. **GUIDE**: now, next and later with start times.
  - **CRT** or **CLEAN**, **MUTE**, **PICTURE IN PICTURE** (keeps playing across stations), **FULL SCREEN**. Coming back to the app catches up with the broadcast.
  - Files the iPad can't play (AVI, MKV and so on) are skipped and counted; the README has a one-time ffmpeg fix. Lengths are measured once and kept on the iPad.
  - Choosing the folder: **CHOOSE A FOLDER** browses `/Video`; **LOOK AGAIN** after adding videos.
- **STORAGE** no longer lists the `Video` share; it's HOLODECK's.

## 2.44.2 · 2026-10-26
- **SCIENCE → SKY TRAFFIC: no more flash on an open aircraft.** Every 10-second radar update rebuilt the whole aircraft card, so its photo was thrown away, fetched again and redrawn. Now the radar, list and the card's words update in place and the photo stays put (also through the rarer full redraws).
- **Sharper aircraft photos:** the card now shows adsbdb's full-size photo (it used the small thumbnail), and tapping the photo opens it.

## 2.44.1 · 2026-10-26
- **RESSIKAN: sound after a while away.** Coming back to the station later could give silence with every setting right. iPadOS pauses web audio whenever something else takes the sound (another app, a call, Siri, the lock screen, STORAGE or the Morning Briefing's voice), and Safari leaves it "interrupted", a state the station never woke from. Now every **SOUND ON** starts a fresh sound engine, **SOUND OFF** and leaving hand the iPad's sound back, and if iPadOS takes the sound mid-play the station says so (**IPADOS PAUSED THE SOUND · TAP TO START AGAIN**) instead of staying silently "on".

## 2.44.0 · 2026-10-25
- **RESSIKAN,** a new station under REFLECT (named after Picard's flute): play with sound, all made on the iPad. No downloads, no keys, works offline.
  - **FIELD:** a theremin (height is pitch, across is tone, two fingers for two voices, Pencil pressure for vibrato) played over a **beat ring**: four rings of fixed steps (kick, snare, hat, electric-piano keys) and a sweeping beam, with LOFI, BOOM BAP, DUB, MOTORIK and SPARSE patterns, swing, vinyl crackle, and rings of 16, 12, 10 or 8 steps that drift against each other.
  - **SYNTH:** WAVE, SUB, SPREAD, RANGE · FOLD, RESO, VOWEL, RING MOD · GLIDE, VIBRATO, TREMOLO, live on every voice. **ACROSS THE FIELD** can sweep tone, vowel, ring mod or fold; **HOLD NOTES** keeps up to four notes sounding.
  - **DRIFT:** ambient that plays (LISTEN), lets you play (PLAY: bloom, swell, scatter chimes) or both (DUET), where the room sometimes answers you. Wind, surf or rain beds; a sleep timer.
  - **One room:** echo timed to the beat, space, lo-fi, tape wow. Scale lock with FREEFORM, any key. **RECORD** takes and **SAVE TO FILES**.
  - Settings stay on this iPad and in backups; sound stops when you leave the station.
- **Fixed: LOOM.** Since 2.43.0, SCIENCE's landmarks and the Time Loom shared one name in the code, so the Loom started without its own settings (swipes could misjudge where they were). Each has its own again, and a new test fails if two parts of the app ever share a name.
- **STORAGE:** the hand-off to the next track also has a timer for its last moment, so it lands even if no time update does.

## 2.43.2 · 2026-10-25
- **UPDATE READY comes up whole.** Tapping it could leave a header over a black screen, or the page as unstyled text, until the app was closed and reopened. A new version used to take over the moment it finished downloading, which could land while the page was reloading: the old version was retired with the page's script and styles still on their way, and those never arrived. Now a new version downloads completely and waits; UPDATE READY asks it to take over and reloads only once it has. Closing and reopening the app also brings it in, as before.
- New versions are now always fetched fresh rather than from the browser's short-term cache, so one never stores an old copy of a file.

## 2.43.1 · 2026-10-25
- **STORAGE: the next track plays on in the background.** With PLAY THE NEXT ONE on, music could stop at the end of a track while you were in another app, then carry on the moment you came back to Bridge. iPadOS keeps a home-screen web app awake in the background only while it's making sound; at the end of a track Bridge fell quiet and, if iPadOS paused it before the next file had started loading from the NAS, the next track waited. Now the next file is read into memory during the last 90 seconds (files up to 150 MB) and starts a moment before the end, while still playing.
- **Fixed:** a track under a minute long wasn't kept as played once the next one started.

## 2.43.0 · 2026-10-25
- **SCIENCE → SKY TRAFFIC: landmarks on the scope,** to judge how far away an aircraft is.
  - Suggested from OpenStreetMap the first time the scope opens: the main airport and one airfield, then the biggest town in each direction, one in each ring band first, none within 6 km of another, at most 8.
  - Muted and drawn under the aircraft: towns ◇, airports ○ with a line at the runway's heading, your own places □. A label that would overlap another is left off. Tap one for its name and distance.
  - **Near:** a plane within 8 km of a landmark reads "near …" in its row, and its card says where ("1 km WNW of …").
  - The **LANDMARKS** chip under the scope turns them off (remembered on this iPad).
  - **SYSTEMS → SCIENCE → Landmarks → EDIT:** rename, show or hide, add by name, by latitude and longitude, or where you're standing; **SUGGEST AGAIN** keeps your own, your names and what you hid; and a name for the centre.
  - **Privacy:** kept only on this iPad and in backups; never in the code, the Google bridge, Notion or the Science Log.
- **Fixed:** tapping a plane's own mark on the scope did nothing (its tap ring shared a class with the charts' tooltips). It now opens the card.

## 2.42.2 · 2026-10-25
- **LOG:** saving is now a plain word beside the day's name: **SAVING** from your first keystroke until Notion has it, then **SAVED**. The bar that filled and the status flash are gone, so nothing moves while you write. If a save can't get through, it still reads **NOT SAVED YET · KEPT ON THIS IPAD**.

## 2.42.1 · 2026-10-25
- **SCIENCE → SPACE WEATHER:** the Kp chart's current bar no longer turns into a wide green band across the screen. It shared a style name with the Today timeline's now line; renamed, with a test that every bar stays inside its chart.

## 2.42.0 · 2026-10-25 (needs bridge 1.34)
- **SCIENCE,** a new station and the hub of a new **SCIENCE** group (ALL STATIONS, or COMPUTER: "aircraft", "iss", "aurora", "quake", "moon"). Free public feeds about the sky and your surroundings, from your location rounded to about 1 km (as for the weather). It opens on **SKY TRAFFIC**; the **SENSOR SWEEP** tiles switch departments.
  - **SKY TRAFFIC:** aircraft within 50 km on a scope, pointing where they fly, every 10 seconds while open (community ADS-B receivers through the Google bridge). Low ones (under 5,000 ft) in amber, military in orange. The list adds the airline and route (adsbdb); tap one for its card: type, operator, route, height, speed, heading, squawk, with **TRACK LIVE** and **PHOTOS**.
  - **SPACE STATIONS + SATELLITES:** the ISS now (height, speed, sunlit or in shadow) and its next visible pass here, then the visible passes of the ISS, Tiangong and Hubble for five days: when, where it rises, how high, where it sets. Worked out on the iPad from CelesTrak's orbits; only passes in a dark sky with the station in sunlight are listed. While one is overhead, the scope shows where to look.
  - **SPACE WEATHER:** Kp now with the last day and the forecast, the aurora chance at your latitude, solar flux, sunspots, this week's flares, and shortwave band conditions day and night (ready for a listening post).
  - **EARTH:** earthquakes within 500 km in the last 30 days (and M6 anywhere this week), National Weather Service alerts, and air quality (US AQI, PM2.5, ozone, UV).
  - **NIGHT SKY:** the Moon (phase, % lit, rise and set, next full and new), sunset and full darkness, planets well placed tonight, the next meteor shower peak and eclipses, and this week's closest asteroids.
  - **NATURE:** research-grade iNaturalist sightings within 25 km this week; notable birds from eBird with an optional free key.
  - **EVENT LOG:** what's worth remembering (military, emergency or low aircraft; bright station passes; geomagnetic storms; M and X flares; nearby or big quakes; weather alerts; full and new moons, meteor peaks, eclipses, asteroids inside the Moon's distance; notable birds), logged once each. The last 30 days stay on the iPad; every one goes to the new **🔭 Science Log** in Notion (it waits on the iPad when offline). **☆** stars one, there too.
- **The Bridge:** one **SCIENCE** line under Condition on days with something worth knowing (a bright space station pass tonight, an aurora chance, a nearby quake of M4 or more, a meteor shower peak). Never a Condition item. **SYSTEMS → SCIENCE** turns it off.
- **Morning Briefing:** a SKY sentence when there is one (the same things, quakes from M3.5).
- **ASTROMETRICS:** a **SCIENCE** row (events logged per week, by department), and starred events on the key-date line (★).
- **Refreshing:** only while SCIENCE is open, except a light, slow read for the line and the briefing (orbits twice a day, the Kp forecast every 3 hours, quakes hourly).
- **Bridge 1.34** (update the Google bridge, then connect **🔭 Science Log** to the TimothyOS integration in Notion): `sky`, `sciencefeeds`, `sciencelog`, `sciencelogadd`, `sciencestar`; capability `science` always, `sciencelog` with Notion. Optional `EBIRD_API_KEY` in Script Properties. Setup logs `Notion science log: OK (…)` and `SCIENCE feeds: …`.

## 2.41.2 · 2026-10-24
- **The bearing lines show this week too.** A review that already had text in the old single box (or a paragraph written freely in Notion) used to stay one box. Now the lines always show, and that earlier text sits in its own **EARLIER NOTES** box above them; it saves first, and the box goes away once emptied.
- **COMPUTER:** with nothing typed, the highlight now stays on the first row when a new item arrives above it (it used to follow the old first row down). A choice made with the arrow keys still stays put.

## 2.41.1 · 2026-10-24
- **REVIEW → WHERE DID I HOLD MY BEARING?** is now a line for each of your bearings (SYSTEMS → BRIDGE → Bearings). It saves to Notion as one paragraph, each line starting with its bearing ("Bearing: what you wrote"); blank lines are left out. A paragraph saved before, or written another way in Notion, still opens as one box, so nothing is lost. Without bearings set, it stays one box.

## 2.41.0 · 2026-10-24 (needs bridge 1.33)
- **CAPTURE → NOTE:** a thought to sort later. One box (type or dictate), no area or day; it saves to the new **📥 Inbox** in Notion, and waits on the iPad when offline like other captures.
- **INBOX** (ALL STATIONS → TIME, COMPUTER, or the Bridge's line): the waiting notes, oldest first, and a **KEPT** tab.
  - Each note sorts into a **TASK** (Life Area, priority, due date), **KEY DATE**, **EVENT** or the Replicator **QUEUE** through a form filled in from the note, or **KEEP** holds it as it is. A sorted note is marked Sorted with what it became and leaves the list; Notion keeps it as the record.
  - **✕** asks twice, then moves the note to Notion's trash. **SORT IT NOW** brings a kept note back.
  - **SUGGEST SORTING:** Sonnet proposes a place for each waiting note (about 1¢), checked against your Notion lists. Nothing is saved until **CONFIRM**; **CHANGE** opens the form filled in; **SKIP** drops the suggestion.
- **The Bridge:** **INBOX · N** under Condition while notes wait. Condition never counts them.
- **COMPUTER** finds notes (waiting and kept) and has **Write a note**.
- **SYSTEMS → INBOX** replaces the STANDBY MODULES placeholder.
- **Bridge 1.33** (update the Google bridge, then connect **📥 Inbox** to the TimothyOS integration in Notion): `inbox`, `inboxadd`, `inboxset`, `inboxremove`, the sorting mode, and a due date on `addtask`. Setup logs `Notion inbox: OK (…)`.

## 2.40.1 · 2026-10-24
- **Times spoken in ship's style.** Nova (and Moira) now hear 08:00 as "oh eight hundred" and 21:05 as "twenty-one oh five" (Nova had read 08:00 as "8 OK"). °F, ¢, %, lb and the · separators are spoken as words too. The printed briefing and Ship's Year are unchanged. Today's briefing audio is made again with the new reading the next time it's needed (under 1¢).

## 2.40.0 · 2026-10-23 (needs bridge 1.32)
- **ASTROMETRICS,** a new station (ALL STATIONS → REFLECT, or COMPUTER: "year"): the year at a glance.
  - **SENSOR SWEEP:** tasks done, hours planned, books finished, Log days, honey (or tarot readings) and reviews. Tap one for its sector.
  - **STAR CHART:** every station's year as a row of weeks, brighter for busier. Each row is shaded against its own busiest week (✦), hatched before its first record that year, with key dates above and a TODAY line. Tap a week for its numbers.
  - **SECTOR:** the row you tap, by month (the calendars split by area), with its key facts. Tap a month for its numbers.
  - **The Captain's Log** stays locked: **UNLOCK LOG** asks for the PIN, then shows how many days you wrote (never the words). Forgotten when the app is put away; never stored, never sent to Claude.
  - **◀ ▶** step a year; **THIS YEAR** comes back. **RESCAN** reads it all again (otherwise every six hours).
- **The Ship's Year:** at the first open after 06:00 on 31 December, Sonnet writes about 200 words on the year from the counts, printed like the Morning Briefing; **READ IT TO ME** reads it in Nova (Moira without the AI voice). **COMPILE** gives the year so far on any day (a few cents). Never the Log; tarot, the apiary and the queue's spend only when shared with ASK. Kept on the iPad and in backups.
- **UPKEEP** now keeps each day an item is marked done (for ASTROMETRICS; earlier ones only have their last date).
- **Bridge 1.32** (update the Google bridge): a read-only `year` action (tasks marked Done in a year by Life Area and day, no titles; Replicator Queue items bought, day and cost) and the Ship's Year writing mode. Without it, ASTROMETRICS leaves out TASKS and QUEUE and says so.

## 2.39.0 · 2026-10-23 (needs bridge 1.31)
- **Notion column check.** The bridge compares each connected database's columns with the ones Bridge uses (name and type). When one is renamed, deleted or changed type, the Bridge's Condition shows **A Notion column changed** (YELLOW) naming it, and **SYSTEMS → NEEDS YOU** has the steps (rename it back or change its type, or tell Claude if it was on purpose) and **CHECK AGAIN**. **SYSTEMS → NOTION** has a **Columns** row and **CHECK NOTION COLUMNS**. Checked at most every six hours; extra columns are fine; a database that isn't connected is reported as such, not as missing columns.
- **Bridge 1.31** (update the Google bridge): a read-only `schema` action, cached six hours; setup's log adds **Notion columns: OK** or names the problem.

## 2.38.0 · 2026-10-23
- **Bridge version check.** When the Google bridge deployed is older than this app needs (a new feature, or the Deploy → New version step missed), the Bridge's Condition shows **Google bridge out of date** (YELLOW) with what's missing, and **SYSTEMS → NEEDS YOU** has the five steps, a link to the code and **CHECK AGAIN**. **SYSTEMS → APP** shows the bridge's version as **UP TO DATE** or **UPDATE TO**. Errors an old bridge causes now say so. A newer bridge never warns.
- **STORAGE:** after CONTINUE LISTENING, the rest of the folder now appears under UP NEXT as soon as it's loaded (it could stay empty until something else redrew the screen).

## 2.37.2 · 2026-10-23
- **Nova's audio for the 06:00 briefing now arrives.** OpenAI takes about two minutes for a whole briefing; the app used to stop waiting at two minutes (then Moira read it). It now waits up to five, on its own line so syncing isn't held up behind it, and if the voice still fails it tries again ten minutes later.

## 2.37.1 · 2026-10-23
- **Voice log** under **SYSTEMS → ASK CLAUDE → MORNING BRIEFING**: each step of asking for and playing Nova (the bridge's answer, its time and size, whether the iPad can and did play it, any refusal), so a silent failure can be read. For the case where Nova was never heard.

## 2.37.0 · 2026-10-23 (needs bridge 1.30)
- **The Morning Briefing in Nova,** OpenAI's AI voice, styled as a calm, measured starship computer with a slight South African accent. The audio is made when the briefing compiles and kept on the iPad, so READ IT TO ME starts at once (each paragraph still lights up) and replays are free. Under 1¢ a briefing.
  - Tapped before it's ready: **PREPARING VOICE…**, then it plays.
  - Without the key, turned off, or if OpenAI can't: **Moira**, the best of the iPad's own voices, reads it.
  - **SYSTEMS → ASK CLAUDE → MORNING BRIEFING:** the AI voice on or off, this month's estimated cost, **TEST AI VOICE**; the iPad voice with **TEST VOICE**.
- **Bridge 1.30** (update the Google bridge): `OPENAI_API_KEY` in Script Properties turns on a `speak` action (OpenAI gpt-4o-mini-tts, Nova, at most 30 requests a day); setup checks the key.

## 2.36.3 · 2026-10-23
- **Audition the voices:** your iPad keeps Isha (Premium) from web apps, so **SYSTEMS → ASK CLAUDE → MORNING BRIEFING** now lists every English voice it does offer Bridge as a button that plays a test line (Apple's novelty voices last). Nothing is saved; the one you choose becomes the briefing's voice.

## 2.36.2 · 2026-10-23
- **SYSTEMS → ASK CLAUDE → MORNING BRIEFING** now says which voice reads the briefing, and if Isha isn't offered to Bridge, which English voices are. **TEST VOICE** plays a line in it. (iPadOS may keep downloaded voices, Premium ones included, from web apps.)

## 2.36.1 · 2026-10-23
- **Morning Briefing, shorter:** about 80 words, one or two sentences a paragraph. Yesterday's habits, tarot and the apiary are left out (even when shared with ASK).
- **Read aloud in Isha (Premium),** the iPad voice you downloaded; the iPad's default voice if it isn't there.

## 2.36.0 · 2026-10-23 (needs bridge 1.29)
- **Morning Briefing on the Bridge.** The first time Bridge is in front after 06:00 (at 06:00 itself if it stood by overnight), the ship's computer writes this morning's report: the condition and why, today, outside, the week ahead, yesterday's habits, and one recommended first action. Sonnet, about 1 to 2¢ a day.
  - It prints itself once like a teleprinter, in Courier New; a tap finishes it.
  - **READ IT TO ME** reads it aloud in the iPad's own voice, lighting up each paragraph.
  - **−** folds it to one line (a headline without the condition) so the Condition banner comes back up; it also folds itself at 10:30. **+** opens it again.
  - **REFRESH** writes a new one; **COMPILE NOW** if it couldn't be written. Standby shows **BRIEFING READY** when one is waiting.
  - Off and on under **SYSTEMS → ASK CLAUDE**. Never the Captain's Log; the apiary, tarot and finances only with their SHARE WITH ASK switch.
- **COMPUTER:** "Morning briefing" opens it.
- **Bridge 1.29** (update the Google bridge): a "brief" mode for ASK (Sonnet, no tools, logged as BRIEFING). Until then the briefing stays off and Systems says so.

## 2.35.0 · 2026-10-22
- **COMPUTER: find any station, or something to do, by name.** Open it with **COMPUTER** in the header, **⌘K** on a keyboard, or a swipe down on the sidebar.
  - **Before you type:** what's waiting on you (the Bridge's Condition items), recent stations, and stations outside the sidebar you haven't opened in 14 days.
  - **Type to narrow:** stations and the actions inside them (Add a book, New hive check · a hive, True up stack, Write this week's review, Search the log, Record this week's card, Make a backup…), plus your books, hives, tarot cards, episodes part way, upkeep items and settings. ↑ ↓ and Return on a keyboard.
  - **It only opens things;** every change still happens on the screen it opens. Searching happens on the iPad: nothing typed goes to the Google bridge or Claude.
- At phone width the four header buttons now fit on one row.

## Docs · 2026-10-22 (app and bridge unchanged)
- **README rebuilt** in three parts: **Setup** (the five handshakes, one way to update the Google bridge, Notion with all ten databases, every Script Property, the optional pieces), **Stations** (TIME, REFLECT, RESOURCES, ALWAYS AVAILABLE, as in ALL STATIONS) and **Reference** (daily use, Condition rules, backup and reinstalling, troubleshooting, security, updating). The bridge-by-bridge update steps are gone; the CHANGELOG says when a new bridge is needed.
- **Corrected:** the security model (calendars add-only to Personal, farm and Growth; removals go to Notion's trash; YNAB read-only; what goes to Claude for each feature), the Condition rules (Weekly review due, overdue upkeep, overlaps across any two calendars), the Bridge panels (Habits, Tarot, Intent + Bearing), and new troubleshooting rows (WAITING, ERROR, an out-of-date bridge, any database not connected, the NAS).
- **CLAUDE.md:** every bridge action and capability listed, all secrets named, the test clock described as it really is. **DESIGN.md:** current status, decisions in order with D40 (backup), D41 (the name Bridge) and D42 (test lanes), and a note that sections 1 to 13 are the original plan.

## 2.34.0 · 2026-10-22
- **The app is now called Bridge** on the home screen, in the app switcher and in Safari's tab. TimothyOS stays as the system name in the top bar. iPadOS only picks up the new name when the app is added to the home screen again: back up, remove the old icon, add it again from Safari, then restore (README, Renaming or reinstalling the app).

## 2.33.0 · 2026-10-22
- **Backup and restore.** **SYSTEMS → BACKUP AND RESTORE** saves everything kept only on this iPad in one file: the bridge, NAS and Home Assistant links, ENGINEERING devices, rooms and upkeep, pins, ignored events, breaks, bearings, podcast places and the other settings.
  - **Locked with a passphrase you choose,** never stored. Without it the file can't be read.
  - **Left out on purpose:** Notion and Google data (the next sync brings it back), the Captain's Log draft and other unsaved drafts. While a save is still on its way, MAKE BACKUP waits.
  - **Restore** from the link screen of a fresh install (**OR RESTORE THIS IPAD**) or from Systems. You see what the file holds before anything changes; RESTORE brings it all back and links the app.

## Tests · 2026-10-22 (app and bridge unchanged)
- **The test suite runs in about 5 minutes instead of 12.** Browser tests now run in lanes, three at a time. Tests that share a simulated bridge stay in one lane in their original order, so none of them sees another lane's saves or counters; the simulated NAS runs once per lane that needs it. The motion test, which times animations frame by frame, still runs alone. Every test and check is unchanged, and each result now shows its time.

## 2.32.0 · 2026-10-21 (needs bridge 1.28)
- **APIARY: TRUE UP STACK.** On a hive, under its stack: set the hive as it really stands when you changed something at the hive but didn't log it.
  - **+ DEEP, + MEDIUM, + SUPER, + EXCLUDER, + FEEDER.** Each lands where it sits on a hive (feeder on top, then supers, the queen excluder, mediums, deeps). One feeder and one excluder at most.
  - **Tap a piece** (on the stack or in the list) to set its frame count (8, 9 or 10; supers default to 9, deeps and mediums to 10), frames drawn (or filled, for a super), capped % for supers and mediums, the feeder's syrup (empty, low, full), move it **▲ UP / ▼ DOWN**, or **REMOVE** it (two taps).
  - **LOG THIS TOO** also adds a short check on the date you did it ("Added a super (logged later)"), so the hive's history stays right. Off by default: then only the stack changes. The hive shows "Trued up" with the date.
- **New pieces everywhere:** mediums, supers with their own frame count and frames filled, feeders and queen excluders are drawn on the yard and the hive. A new check counts each framed box against its own frame count, has + MEDIUM, + EXCLUDER and + FEEDER beside + DEEP and + SUPER, and its FEEDER answer sets the feeder's syrup on the stack.
- **EDIT HIVE** keeps names and details; box changes for an existing hive now go through TRUE UP STACK. A new hive starts with deeps, mediums and supers.
- **Bridge 1.28** accepts the new pieces (deploy it before using TRUE UP; 1.27 refuses a stack with mediums, feeders or excluders).

## Bridge 1.27 · 2026-10-21 (app unchanged at 2.31.1)
- **ASK's tools now say exactly what they do**, so Claude picks and fills them right the first time. Claude only ever sees a tool's name and description, never the code, so each one was checked against what the bridge actually does.
- **Fixed: a week asked for by a day other than Monday** quietly read the wrong seven days and missed the saved review. ASK now gets told the right Monday and asks again. A drafted review for a non-Monday is refused the same way.
- **Fixed: Growth calendar events reached Claude unlabelled** ("undefined"). They now read Growth, and the calendar tool mentions the Growth calendar.
- **Clearer choices for Claude:** "remind me" with no time is a task; something at a time is a calendar event; a deadline, window or yearly date is a key date. The task tool says it lists open tasks only and points to the week tool for finished ones.
- **A Life Area, priority or key date type Claude gets slightly wrong is caught before you see the card**, with the right names listed so it can fix it, instead of failing when you tap CONFIRM.

## 2.31.1 · 2026-10-21
- **Fixed: a meeting with "Lunch" in its name counted as a break.** A break now needs the event's whole title to be one of your BREAKS (capitals, extra spaces and a trailing full stop don't matter, and an "Out of office —" in front is still fine). "Lunch" and "Out of office — Lunch" stay breaks; a monthly team lunch meeting counts as Work again. A longer title can be added to the list if you want it treated as a break.

## 2.31.0 · 2026-10-21 (needs bridge 1.26)
- **New station: APIARY.** Your hive log, built from the zooming mockup:
  - **The yard** shows each hive as its own box stack (supers, deeps, frames drawn), with its queen, last check and any open issue, plus hive-check weather, honey this year and mite checks.
  - **Tap a hive** for its stack (tap a box for what it held), NEXT TIME, every check and ABOUT THIS HIVE.
  - **+ NEW CHECK** in five short steps: queen and brood, frame counts per box (the stack follows as you count or add a box), stores and feed, mites (load worked out) and pests, then what you did, honey pulled, notes and next time. **REMIND ME IN 7 DAYS** adds a task. After saving, it offers the other hive next.
  - **Edit or delete a check, add or edit a hive, keep a yard list.** Saves wait on the iPad when there's no signal.
- **New Notion database 🐝 Apiary** (under your beekeeping page), with your hives and every check from your earlier hive log already in it. The original pages are unchanged.
- **Ask:** Systems → APIARY → SHARE WITH ASK (off by default).
- **Bridge 1.26:** reads and saves the Apiary (apiary, apiarysave, apiaryremove). Deploy it, then connect 🐝 Apiary to the integration (README, Apiary).

## 2.30.2 · 2026-10-21
- **Fixed: OPEN IN CLAUDE cutting off your question.** The prompt was the snapshot followed by your question, cut at 6,000 characters for the claude.ai link, so a long snapshot (tarot sharing on, for example) lost the question and stopped mid-sentence. Now:
  - **Your question comes first,** before the snapshot.
  - **When the link can't hold everything, whole sections are left out,** least needed first (tarot readings, finances, ignored event titles, the lists of life areas and types, weather, key dates, open tasks, the next 6 days). A closing line names what was left out, and the prompt opens with **[SNAPSHOT SHORTENED · PASTE FROM CLIPBOARD FOR THE FULL VERSION]**.
  - **The clipboard always holds the whole prompt,** question first, with no marker: select all in Claude and paste to send everything.
- The in-app ASK is unchanged: it always sends the whole snapshot.

## 2.30.1 · 2026-10-20
- **Fixed: TRACK # doing nothing in some folders.** Four causes, all fixed:
  - **Tags remembered from before you numbered the files** were never read again. The app now notes each file's date and size with its tags and reads them again when the file changes (after retagging).
  - **A big cover picture placed before the track number** pushed the number past the part of the file the scan read. The scan now steps over the picture to the frames after it, without downloading it.
  - **ID3v2.2 tags and "unsynchronised" tags** (written by some taggers) were skipped. Both are read now, as is ID3v2.4's data-length layout.
  - **Files with only an old ID3v1 tag** now give their track number from the end of the file.
- **TRACK # says what it found:** "IN TRACK ORDER" or "120 OF 176 MP3S HAVE A TRACK NUMBER", with **READ TAGS AGAIN** to read the whole folder afresh.

## 2.30.0 · 2026-10-20
- **STORAGE shows each track's length instead of its size.** Read from a few kilobytes of each file when a folder opens (MP3, including variable bitrate and files with large artwork; M4A/M4B; FLAC; WAV) and remembered on this iPad. Other formats show their length once played; documents keep their size.
- **HABITS: changing the water goal no longer rewrites the past.** A new goal counts from the day you choose it; every earlier day is judged by the goal it had, in streaks, the 30-day rate, the 12-week grid and the Review. A past day's tile shows its own goal, and the note under the goal chips lists recent changes. Changing back the same day leaves no trace.

## 2.29.2 · 2026-10-20
- **Fixed: giant letters in empty spread positions.** The position names (PAST, PRESENT, CHALLENGE…) on cards not yet picked were sized against the whole screen instead of the card, so they overflowed and the Celtic Cross was unreadable. They're now sized to the card, sit at its foot where a filled card shows its name (clear of the number and of the crossing card), and the crossing card's label reads level across it.

## 2.29.1 · 2026-10-19 (needs bridge 1.25.1)
- **Fixed: the cursor jumping out of a tarot note and the last few letters disappearing.** Two causes: the note boxes had no stable identity, so any redraw (a save landing, a sync) dropped the keyboard; and a save arriving from Notion could briefly put back the older text from before your last few keys. Every text box now keeps its place, cursor and text through a redraw, and what you're typing always wins over a copy coming back from Notion. A new reading keeps your typing as it gets its Notion id. Text typed in one reading can no longer appear in another's box.
- **Typing is saved when you leave the app** (home screen, app switch, lock), not only after the 1.2 s pause. MY MEANING too.
- **Fixed: red "Lock timeout" and TIMEOUT errors on saves while the books were importing.** Each IMPORT BOOKS step held the bridge's lock for most of a minute, so saves queued behind it timed out. The import no longer takes the lock, and a save that does meet a busy bridge now answers BUSY and is retried quietly (a few seconds apart) instead of showing an error.

## 2.29.0 · 2026-10-19 (needs bridge 1.25)
- **Your tarot books, beside every card.** Liz Dean's *The Ultimate Guide to Tarot* and Jessa Crispin's *The Creative Tarot* now live in **📖 Tarot Books**, a private Notion database (one page per card per book, yours to read and edit). Set up once with **IMPORT BOOKS** in Systems.
  - **BOOKS** under each card in a reading opens a drawer with both books, a tab each; reversed cards lead with Dean's reversed meaning. Closed until you ask.
  - **SUGGEST A MEANING HERE** and **SUGGEST A READING FROM MY BOOKS** ask Claude, only when tapped, using only your two books, your own meaning, the question and your notes. The answer waits marked **NOT SAVED** until **ADD** (into your note or WHAT IT SAYS) or **DISMISS**. About 1¢ a card.
  - **FROM YOUR BOOKS** in a card's history, for reading without suggestions.
  - The book text stays in your Notion: never in the app's code, this repository or the iPad's storage.
- **Bridge 1.25:** `tarotbooks`, `tarotbook`, `tarotbookimport`, `tarotsuggest`.

## 2.28.0 · 2026-10-19
- **ENGINEERING · CONTROLS laid out by type**, as in the first Engineering mockup: **LIGHTS AND SWITCHES** on the left, **CLIMATE** and **SENSORS** on the right (stacked on narrow screens).
- **Rooms as chips** over the lights (ALL, each of your rooms, OTHER for devices without one) instead of folding group sections. The choice is remembered; **ALL OFF HERE** turns off what the chosen room shows. Every tile shows its room. GROUPS is now **ROOMS** (still on this iPad only, separate from Home Assistant's areas).
- **CLIMATE:** thermostats from Home Assistant can be added: target temperature with + and − (sent once your taps settle), the room's temperature and humidity, what it's doing, and its modes (HEAT, COOL, AUTO, OFF).
- **SENSORS** have their own area. Doors and scenes are planned for later.

## 2.27.0 · 2026-10-19
- **Tarot card faces.** Every Major Arcana card now has its own mark instead of a shared sun: a flower for the Fool, infinity over a wand for the Magician, the crescent between pillars for the High Priestess, the Venus sign, a crown, crossed keys, linked rings, the chariot, infinity over a heart, the lantern, the wheel, scales, the hanged man, the scythe, water poured between cups, chains, the struck tower, the star, the crescent moon, the sun, the trumpet and the laurel wreath.
- **Minor Arcana show their count.** Two to Ten carry that many suit marks, laid out like playing-card pips; the Ace is one large mark; the courts carry a sign above the mark (Page a star, Knight a chevron, Queen a three-point crown, King a five-point crown). Everywhere cards appear: TAROT, the Bridge, Review and card history.

## 2.26.1 · 2026-10-19
- **Text boxes grow with their text, everywhere.** Tarot notes and readings, Review answers, Library notes, the Systems lists, Engineering and the rest now size themselves to what's written as you type (and shrink back), so nothing hides behind a scroll. The Ask box grows up to 40% of the screen, then scrolls inside. The Captain's Log editor keeps its own sizing.

## 2.26.0 · 2026-10-19 (needs bridge 1.24)
- **TAROT, a new station** (REFLECT), saved to a new **🔮 Tarot** database in Notion.
  - **This week's card** (Monday to Sunday) with its keywords, your own meaning and a note for the week. Also on the **Bridge** (a TAROT panel) and in that week's **Review**.
  - **Readings in any spread:** one card, Past · Present · Future, Situation · Action · Outcome, Five-card cross, Horseshoe, Celtic Cross (laid out with the crossing card), **FREE** for any number, and **MY SPREADS** you build on a grid. Record the cards you drew position by position (with REVERSED), or **DRAW HERE**.
  - **Notes** per position and for the whole reading, saved shortly after you stop typing. Changes made offline wait on the iPad and go when the bridge answers.
  - **Card history** for any card, with **MY MEANING** in your own words. **Patterns** over 90 days: suits, reversals, cards that keep coming back, and the last 8 weekly cards.
  - **SHARE WITH ASK** in Systems (off by default) sends this week's card and the last 14 days of readings with Ask questions.
- **Ask: turning a sharing switch off now applies to the very next question.** Ask keeps a short snapshot of your day; changing SHARE WITH ASK (finances or tarot) now rebuilds it instead of waiting for it to expire.
- **Bridge 1.24:** `tarot`, `tarotsave`, `tarotmeaning`, `tarotspread`, `tarotremove`.

## 2.25.1 · 2026-10-16
- **Fixed: Engineering's styles leaking onto other screens.** The list-view switch borrowed a class name already used by the colour swatches, so big toggle shapes sat over LIFE AREAS on Today and the STREAKS names on Habits; the CARDS / LIST control also outlined the Bridge's week bars; and small chips everywhere grew a pixel. Engineering now uses its own names, and a test checks the other screens keep their look.

## 2.25.0 · 2026-10-16
- **ENGINEERING · CONTROLS grows up.** Everything here is kept on this iPad; nothing in Home Assistant is changed.
  - **Card styles per device:** TOGGLE, DIMMER (drag the bar along the bottom), COLOR (the tile takes the light's own colour), COMPACT (one slim button) and READING (sensors). Picked when adding a device, changed later from its **⋯** button. Styles a device can't use are greyed out; new devices start on the richest one they support.
  - **Full light panel** (tap a colour card, a list row or **⋯**): big ON / OFF, **COLOR** with a colour wheel and quick colors, **WHITE** warm-to-cool, **BRIGHTNESS**, and effects when the light has them. Only the controls a light supports appear. Dragging updates the light about three times a second, then once more when you let go.
  - **CARDS / LIST** switch for the whole screen. List rows have a switch at the right; tap a row for the panel.
  - **Groups** (your own, e.g. Outside, Living Room, Office): made while adding a device or under **GROUPS** (rename, reorder, delete). Tap a group's name to fold it; folds are remembered. **ALL OFF** per group. Devices without a group sit under UNGROUPED.

## 2.24.0 · 2026-10-15
- **ENGINEERING, a new station** (under RESOURCES in ALL STATIONS). Two tabs, both empty to start.
  - **CONTROLS:** Home Assistant devices you pick with **+ ADD DEVICE** (search by name; switches, lights, fans, toggles and sensors). A switch or light is one big tap to turn on or off; a sensor shows its reading. Refreshed every 30 seconds while open. **REMOVE** takes a device off the screen only.
  - **UPKEEP:** recurring maintenance by time (days, weeks, months, years) or by a reading (miles, hours). Each item shows how far along it is and when it's due; **MARK DONE** records today (and asks for the odometer or hour meter). Saved on this iPad. Overdue items also show in the Bridge's CONDITION, one tap from UPKEEP.
- **Systems → HOME ASSISTANT:** address (USE THE STORAGE RELAY fills it in) and token, SAVE AND TEST, FORGET. Kept on this iPad.
- **The relay gains `/ha`:** Home Assistant is reached through the Storage relay, behind Tailscale and the relay token. The relay settings in the README change (an `HA_URL` line and a new `CADDYFILE`); see **Engineering** there.

## 2.23.0 · 2026-10-15
- **BREAKS: protected time you can see.** A new list in Systems (next to IGNORED EVENTS), starting with **Lunch**. A timed event whose title contains a break word is always shown, even when it also matches an ignored title, so "Out of office — Lunch" on the Work calendar appears while plain "Out of office" stays hidden.
  - Shown on Today, Week and the Bridge as a soft hatched block labelled with the rest of its title (the "Out of office —" prefix is dropped). NOW / NEXT on the Bridge shows LUNCH with the time left.
  - Never counted as Work hours, meetings, BALANCE or Review hours.

## 2.22.0 · 2026-10-14
- **Finished events look finished.** On Today, Week and the Bridge's day strip, every event that ended before the now line is dimmed, and on Today and Week it gets a ✓ before its title. Events still running or still to come look as before. The change happens on its own as the day goes on.

## 2.21.0 · 2026-10-14 (needs bridge 1.23)
- **Holidays beside Key Dates.** Google's US Holidays calendar is read (bridge 1.23, read-only) and shown as HOLIDAY on the Bridge's KEY DATES panel (at most one of its three), the DATES screen with a new HOLIDAYS filter, and the ◆ markers on Today, Week and Month. Moving holidays are always right because the dates come from Google.
- **Never counted:** holidays aren't calendar events here, so they add nothing to hours, meetings or BALANCE. Nothing is written to Notion.
- **HIDE THIS HOLIDAY** on a holiday's card adds it to IGNORED EVENTS. Systems shows which holidays calendar is linked.

## 2.20.0 · 2026-10-13 (needs bridge 1.22)
- **HOBBIES is now GROWTH** everywhere: Today, Week, the Bridge, BALANCE, Capture, Key Dates filters and Systems. Tasks in Notion's growth Life Area count here, as before.
- **A Growth calendar can be linked** (bridge 1.22, Script Property `GROWTH_CALENDAR_ID`). Once linked, Growth works like the farm calendar: shown on Today, Week, Month and Horizon, its hours count in BALANCE against the Growth minimum and in Review, and CAPTURE and ASK can add to it. Steps are in the README under Growth calendar.

## 2.19.0 · 2026-10-13
- **BALANCE, rethought.** Work is time to contain; everything else is attention to keep up.
  - **Work:** calendar hours over the last 7 days against a ceiling (45 h to start). Yellow with OVER BY when it runs past. No task count and no "quiet" warning, since work isn't tracked as tasks.
  - **Personal, Farm + Bees, Hobbies:** seven dots, one per day, lit when the area got attention that day (a task marked done in Notion, or time on its calendar), plus hours against a minimum where the area has its own calendar. QUIET after 5 days without attention.
  - **Systems → BALANCE TARGETS:** set the Work ceiling and the minimums (0 turns one off). Saved on this iPad.

## 2.18.0 · 2026-10-12
- **STORAGE: sort by TRACK #.** In a folder with MP3s, TRACK # reads every file's tags (just the first 64 KB of each, four at a time, with a progress line) and orders the folder by disc, then track. Rows show the number and the song's real title; later discs show as 2·01. Files without a number go last, by name.
- **The sort is remembered per folder** (TRACK # for albums, NEWEST for podcasts), and "play the next one" follows it.
- **Search also matches tag titles.**

## 2.17.1 · 2026-10-11
- **The playing pill can be minimized or closed.**
  - **›** shrinks it to a play button at the edge (remembered); **‹** brings it back.
  - **✕** pauses and puts it away until something plays again. Your place is kept under STORAGE → CONTINUE LISTENING.
  - Pages leave room at the bottom while the pill shows, so it no longer covers their last buttons.

## 2.17.0 · 2026-10-11
- **STORAGE shows artwork and real titles.**
  - **Episode tags:** when an MP3 starts playing, its title, show and artwork are read from the file itself (ID3 tags). They show on the player, in the folder and on the lock screen. Titles are remembered on this iPad.
  - **Folder art:** a picture in a folder named cover, folder, front, album, artwork or poster (.jpg, .png or .webp) becomes that folder's art. Otherwise the first picture in the folder is used. A folder without a picture borrows the artwork from the first episode played from it.
  - Nothing changes on the NAS. M4A files keep their filenames for now.

## 2.16.1 · 2026-10-11
- **STORAGE: hide a folder.** HIDE FOLDER inside any folder keeps it off Storage (handy for folders you never play from). Hidden folders are listed under **Systems → STORAGE**, each with UNHIDE. Saved on this iPad; nothing changes on the NAS.

## 2.16.0 · 2026-10-11
- **New station: STORAGE.** Browse folders on the NAS and play podcasts from them, through a small read-only relay on the NAS reached over Tailscale (setup in the README under Storage).
  - **Folders** on the front page; inside a folder, search, filters for unplayed and in progress, and A TO Z or NEWEST.
  - **Player:** back 15, forward 30, speed, sleep timer, and play the next one in the folder. A bar along the bottom of Storage, a small pill on every other screen while it plays, and lock screen and headphone controls.
  - **CONTINUE LISTENING** picks up where you stopped. Places are saved on this iPad only.
  - **Systems → STORAGE** holds the relay address and token, kept on this iPad.
- AUDIO is no longer a standby station: it's part of STORAGE.

## 2.15.4 · 2026-10-10
- **NAS check page** at `tools/nas-check.html`: a one-off test of whether TimothyOS can read the NAS over WebDAV, ahead of the Storage station. Nothing typed there is stored.
- **Offline copy stays the app.** Opening another page on the site (like the NAS check) no longer replaces the saved offline copy of TimothyOS.

## 2.15.3 · 2026-10-10
- **LOG: search runs across the top.** SEARCH THE LOG is now one bar above the calendar and the page, with FIND and EXACT WORD beside the field.
- **SAVE lines up with the right edge of the entry box.**

## 2.15.2 · 2026-10-10
- **A tidier LOG.** Fewer, better-placed buttons, in three sizes with one job each:
  - **LOCK** sits at the right end of the CAPTAIN'S LOG heading.
  - **TODAY** and **ASK CLAUDE** share one even row under the calendar.
  - **EXACT WORD** is a small switch on the SEARCH THE LOG line; the field and **FIND** are the same height.
  - **IMPORT** is a quiet link at the bottom (it's rarely needed).
  - Writing tools (**• LIST**, **+ BEARINGS**, **OPEN IN NOTION**) sit in a slim bar above the page; **SAVE** stands alone below it.

## 2.15.1 · 2026-10-10 (needs bridge 1.21.0)
- **LEDGER shows current figures.** Opening LEDGER now asks YNAB itself whenever the iPad's copy is more than a minute old. Before, the bridge kept its own copy of YNAB for 10 minutes and the iPad didn't ask again for 5, so you often saw an older balance.
- **Pull down to refresh** at the top of LEDGER (only there): pull, let go at RELEASE TO REFRESH, and it asks YNAB at once. **REFRESH** beside OPEN YNAB does the same.
- **The header says when YNAB was asked** ("AS OF 20:05"), and UPDATING… while it's asking.

## 2.15.0 · 2026-10-10 (needs bridge 1.20.0)
- **Ask Claude about the Captain's Log.** Off until you turn on SYSTEMS → CAPTAIN'S LOG → **SHARE LOG WITH ASK**. In the open LOG, **ASK CLAUDE** works on the month on the calendar, that month with the one before, or the entries a search found (**ASK ABOUT THESE**). Ready-made questions: KEY MOMENTS, THEMES, LIFTED · DRAINED, ONE PHRASE, WHAT CHANGED; or your own. THINK HARDER uses Opus.
- **PREVIEW before anything is sent:** how many entries, the dates, about how many tokens and the cost, with a note above about 25K tokens. **SEND** only then.
- **Answers you can follow:** dates in the answer open the entry, and follow-ups reuse the same entries (usually under 1¢).
- **SAVE TO NOTION** keeps an answer as a "Claude insight" in the Captain's Log database (undated, so it never appears as a day); **SHOW SAVED** reads them back.
- **Limits, checked on the bridge:** 62 entries, about 60K tokens and two months per question, and your authorization code every time. Claude gets nothing but the chosen entries and has no tools. Answers are forgotten when the log locks.
- **Weekly summary with the log:** with sharing on, REVIEW's WRITE SUMMARY asks for your authorization code and adds that week's entries. WITHOUT THE LOG writes it as before.

## 2.14.2 · 2026-10-10
- **Fixed: a book's notes showing on the next book.** After writing notes on one book in LIBRARY, opening another showed the same notes (and DONE could have saved them to it). Each book now opens with its own notes. Notes you cancel go nowhere.

## 2.14.1 · 2026-10-09
- **No seam when you tap BRIDGE.** The tap's light-up brightened the corner alone, so for a moment you could see where it meets the top bar. The corner, its inner curve and the bar now light up together, as one piece.

## 2.14.0 · 2026-10-09 (needs bridge 1.19.0)
- **Bulleted lists in the Captain's Log and REVIEW.** Type **- ** at the start of a line and it becomes **• **. Return starts the next bullet; Return on an empty bullet ends the list. **• LIST** (beside SAVE in the LOG, and beside each REVIEW question) turns the current line, or the lines you've selected, into bullets and back, without hiding the keyboard. Undo works as usual.
- **In Notion, LOG bullets are real list items** (bridge 1.19), so a page reads as a proper list there too, and lists made in Notion now open and edit in the LOG. When an entry is reopened, a list sits a blank line apart from the paragraphs around it. REVIEW answers keep their bullets as lines of text in the week's Notion page.
- **Editing an entry rewrites only what changed.** Before, every paragraph after the first change was rewritten too.

## 2.13.0 · 2026-10-09
- A few things aboard for the crew to discover.

## 2.12.2 · 2026-10-09
- **Fixed: Plan Day stuck on "Loading your Master Task List…".** The iPad keeps task lists for a few days, and it kept the four latest dates. Once lists for later days were stored (from looking ahead on TODAY, say), today's list was dropped the moment it arrived, so Plan Day went back to loading while the app fetched it again and again. It now always keeps today's list and the day you're planning, then the most recently fetched (up to eight, nothing older than three days). A safety net also stops any repeat fetch of the same day within 15 seconds unless you ask for it.

## 2.12.1 · 2026-10-09 (needs bridge 1.18.0)
- **Plan Day and Priorities open at once on a new morning.** Each day used to start with no task list until the bridge answered. Now they show the most recent list straight away (marked **UPDATING**), with today's picks taken from each task's Focus Date, and swap in the fresh list when it arrives. Picks you change in the meantime are kept.
- **The task list no longer waits behind everything else.** The bridge answers a combined request one item at a time, so the startup request had grown long as modules were added. It's now two requests sent together: what's on screen first (calendars, tasks, key dates, habits), and the rest (balance, reviews, ledger, library, Ask's spend) alongside.
- **Bridge 1.18:** the task list's two Notion lookups (today's picks and every open task) run at the same time instead of one after the other.

## 2.12.0 · 2026-10-09 (needs bridge 1.17.0)
- **Authorization codes for the LOG.** Like a Starfleet override ("Riker, Alpha 6-9-3"): the LOG's lock panel now shows six code words (ALPHA, BETA, GAMMA, DELTA, THETA, OMEGA) above the keypad. Tap your word, then four digits. Once chosen, your word shows only as a filled slot, never by name. ⌫ takes back the digits, then the word. With a keyboard: a, b, g, d, t or o, then the digits.
- **Set it in the bridge:** Script Property `LOG_PIN` becomes your word and four digits, for example `OMEGA-0000` (spaces, no separator or the Greek letter itself work too). A six-digit PIN still works until you change it.
- **Longer lockouts in a row.** Five wrong tries still lock the LOG for 15 minutes; each lockout straight after another now lasts twice as long (up to a day), and the panel says until when. Getting it right resets this. A word and four digits has fewer combinations than six digits, so this keeps guessing impractical.

## 2.11.0 · 2026-10-09 (needs bridge 1.16.0)
- **SEARCH THE LOG.** Under the calendar in LOG: type a word or phrase and tap **FIND** (or Return). Every entry that uses it is listed newest first, grouped by year, with the date, how many times it appears and the words around it highlighted. Capitals don't matter; a phrase matches across line breaks.
- **EXACT WORD** (on to start) finds "homework" but not "homeworks". Turn it off to include longer words that start or end with what you typed.
- **Open a result** and the entry shows with **RESULTS** to go back, **NEWER** and **OLDER** to step through the matches, and the lines where your words appear. The calendar follows along.
- **How it stays quick:** each entry's text is also kept in a new **Search Text** field on its Notion page, so one search is one request, not one per day. Saves and imports fill it from now on. Older entries are filled in while the log is open, newest first, with a progress bar under the search box.
- Same PIN as the log. Searches and results stay in memory only and are forgotten when the log locks. Ask still can't see the log.

## 2.10.2 · 2026-10-09
- **Waking from Standby is smooth all the way.** The fade back to the app used to be cut off part-way (about a third of a second in, with the screen still mostly black) and the app popped in. Now it runs to the end, easing out over just under a second, for both the STANDBY button and the automatic timeout. Falling asleep is unchanged.

## 2.10.1 · 2026-10-09
- **LOOM: swipe left for the future, right for the past.** Your finger now pulls the coming days in from the right, where they wait on the loop. Everything else is unchanged: the layout, the arrows (right still steps forward) and TODAY.

## 2.10.0 · 2026-10-08
- **NEEDS YOU on Systems.** A Condition item that sends you to SYSTEMS (task list didn't load, sync failing, captures not saved) now opens on a card at the top saying what happened and the steps back to green, matched to the actual error: connect the database in Notion, check a key, redeploy, or simply try again. The first step is a button (**RETRY NOW**, **REFRESH NOW**, **SEND NOW**), and **DETAILS IN …** jumps to the section below.
- **A tab on the right edge** (▲ 1 NEEDS YOU) appears once the card is scrolled away and brings you straight back to it.
- **Fixed?** The card turns green, says whether anything else remains on the Bridge, and offers **BACK TO BRIDGE**. If a try doesn't work, it says so and points to the next step.

## 2.9.0 · 2026-10-08 (needs bridge 1.15.0)
- **Ask now uses Sonnet; THINK HARDER uses Opus.** Questions go to Sonnet 5.5 at low effort (about 1 to 2¢ each), THINK HARDER to Opus 5.5 (about three times that), weekly summaries stay on Sonnet. Haiku is no longer used; `AI_FAST_MODEL` = `claude-haiku-5-5` brings it back.
- **A reminder at $8, a ceiling at $10.** At $8 Ask pauses and offers **CONTINUE THIS MONTH**; one tap carries on until the Claude Console's own $10 limit stops it. The meter in SYSTEMS runs to $10 with a mark at the reminder.
- **A spend count closer to the Console.** Costs are worked out at each model's current list price, including dated model names; a model with no known price is flagged instead of guessed high.
- **RECENT QUESTIONS** in SYSTEMS → ASK CLAUDE lists the last eight: when, which model, tokens in and out, and cost (never the question itself).
- **MATCH THE CONSOLE:** type the month's figure from the Claude Console and the count lines up with it from there.

## 2.8.1 · 2026-10-08
- **LOOM reads top to bottom.** Each day's beads now run in time order from the top: the morning's first event is highest and the day's last sits on the loop, matching the list beside it.

## 2.8.0 · 2026-10-08
- **Command Gold.** The BRIDGE corner and the bar across the top are now gold, warming into apricot to the right: one piece, on every screen, and the only place the color appears. On the Bridge they carry a faint glow (they used to turn cream).
- **Apricot joins the side bar** as a fourth LCARS color, so no two neighbouring buttons match. It also marks the RESOURCES group in ALL STATIONS, the Replicator Queue, Systems → APP and the Library's typical-book figure.
- **CAPTURE's date field fits again.** Since 2.7.0 it stretched to full width and ran past the edge of the sheet on the iPad.

## 2.7.3 · 2026-10-08
- **ASK (and every other panel) stays below the iPad's status bar.** Panels now fit the part of the screen you can see: below the faded top strip, and above the keyboard while you type.
- **TOP SPACING is gone from Systems.** The space below the status bar is fixed at the MORE setting you chose.

## 2.7.2 · 2026-10-08
- **The screen no longer zooms.** A quick double tap (a PIN with a repeated digit, say) counts as two taps instead of zooming the whole app, and an accidental pinch is ignored. TimothyOS always stays at its full-screen size. The iPad's own Accessibility Zoom is unaffected.

## 2.7.1 · 2026-10-08
- **REVIEW no longer scrolls sideways.** The week numbers under HABITS PER WEEK (ALL REVIEWS) borrowed the Week screen's width and pushed the page wider than the screen.
- **Replicator Queue, by price.** A new item lands just above the first item that costs more, instead of at the bottom; items with no price yet still go last. The order you set with the arrows is kept as it is. When the queue is out of price order, **PRICE ORDER** sorts it lowest to highest in one tap.

## 2.7.0 · 2026-10-08 (needs bridge 1.14.0)
- **Stations.** The bar now holds the seven stations you pin. The block below them is **ALL STATIONS**: every screen in three groups (TIME, REFLECT, RESOURCES), with AUDIO and MEALS waiting under STANDBY. **EDIT PINS** there swaps what sits in the bar; it changes as you tap and is kept on this iPad. While you're on a screen that isn't pinned, ALL STATIONS lights up and names it. Starts with TODAY, WEEK, LOOM, REVIEW, LOG, HABITS, LIBRARY (MONTH, DATES and LEDGER are one tap further in).
- **HABITS** (new): meditated, evening walk, water in 1 L bottles (half-bottle steps; goal 3 L, change it under the tiles) and the debit card (DID NOT SWIPE or SWIPED). One tap each; the day saves to a new 🔁 Habits database in Notion a moment later, and taps made offline wait on the iPad until they land. Streaks (now, best, 30-day rate) and a 12-week grid; tap a square or use the arrows for an earlier day. A day you don't touch stays blank, never counted as a miss.
- **On the Bridge:** HABITS · TODAY under NOW / NEXT, the same four in one tap each.
- **On REVIEW:** the week's habits day by day, against your 12 weeks before; ALL REVIEWS trends gain HABITS PER WEEK. Read live from the Habits database, so a day changed later shows there too.
- **LIBRARY** (new): READING, WANT TO READ, READ (by year, with stars and days to read) and SET ASIDE, with books read this year, your typical days per book and most-read author. **+ ADD BOOK** searches Open Library as you type (title, author, year, cover), or adds by hand. Tap a book to move it, set dates, rate it, write notes, or remove it (to Notion's trash). Kept in a new 📚 Library database in Notion.

## 2.6.0 · 2026-10-08
- **TIME LOOM** (new screen, under LOG): your calendars and key dates on an infinity loop, with the focused day at the crossing. The coming days ride the top of the right loop; the days just past carry on round the lower left. **Swipe right to move forward**, left to go back; it coasts after a swipe and settles on a day. The arrows step a day and **TODAY** glides home.
- Each day's events hang from it as beads in their calendar's color, and key dates sit below as diamonds. Days near the crossing are large and named; the rest shrink and fade round the loop. Weeks are shaded in turn along the thread.
- Beside the loom: the focused day's events and key dates (tap one for its details), and the next four key dates with a countdown. Tapping one of today's beads on the loom opens that event; tapping any other day glides to it.
- Hidden calendars and ignored titles stay out, as everywhere else. Moving a fortnight or more fetches the events around the new day.

## 2.5.6 · 2026-10-08
- **Tidier side panel:** the empty block at the foot of the left panel is now the same height as the screen buttons above it; the SYSTEMS block takes up the rest of the space.

## 2.5.5 · 2026-10-08 (needs bridge 1.13.0)
- **REFRESH NOW shows it's working:** a turning ring and REFRESHING… until every request it started (and any retries) has finished, then SYNCED ✓ for a moment.
- **Fewer of Google's lost answers:** reads asked for at the same moment, such as on returning to the app, now travel together as one request (shown as SYNC in Systems), so Google runs one execution instead of five. Google's servers sometimes run a request and then lose the answer (HTTP 404); five requests at once made that far more likely. Each read still answers on its own. An older bridge gets them one at a time as before.
- **Recent requests tells retries from failures:** a failed attempt that was tried again is marked RETRIED in amber; only red lines are real failures, and the header counts them separately.

## 2.5.4 · 2026-10-08 (needs bridge 1.12.0)
- **Ask runs on Claude Haiku 5.5** for everyday questions, at low effort: newer, better at following instructions and using the app's tools, with a 1M-token window, at about a tenth of Haiku 4.5's price ($0.10 / $0.50 per million tokens, against $1 / $5). THINK HARDER and summaries stay on Sonnet 5.5.
- The bridge counts Haiku 5.5 at its own price in the monthly budget, leaves room for its brief thinking (answers up to 4,000 tokens), and sends none of the settings it rejects.
- **compareModels** in the script editor asks five everyday questions of Haiku 4.5 and Haiku 5.5 (low and medium effort) with your real calendar and tasks, and logs answers, time and cost side by side. Nothing is changed; proposals are only listed.
- **Switch back any time:** Script Property `AI_FAST_MODEL` = `claude-haiku-4-5`.

## 2.5.3 · 2026-10-08 (needs bridge 1.11.0)
- **Steadier LOG.** Opening the log, reading a day and the list of written days now travel as plain GET requests (the access key and PIN in the address), the same way every calendar sync does. POST requests could lose their details on a Google redirect, which the bridge reported as "The access key doesn't match".
- The bridge now tells apart a request that arrived **without** its key (`no_key`), a moment when Google's settings store didn't answer (`key_unreadable`), and a genuinely **wrong** key (`unauthorized`). The app retries the first two on its own, everywhere in the app; only a wrong key shows the access key message.
- Opening the log is faster: the list of written days is kept by the bridge for 6 hours and updated in place when you write a new day, instead of being re-read from Notion after every save.

## 2.5.2 · 2026-10-08
- **LOG, jump to a month:** tap the month name above the calendar. Pick a year (from your first entry to now), then a month; a dot marks months you wrote in, and months still ahead are closed. Tap the name again to close it.
- **LOG, saving shows:** when a save lands, the bar beside the day's name fills left to right and fades, and the status flashes. Tapping SAVE also reads **SAVED ✓** for a moment. Autosave (5 seconds after you stop typing) shows the same small bar, without stealing the keyboard or the caret.

## 2.5.1 · 2026-10-07 (bridge 1.10.1 optional)
- **Import that finishes on its own:** a request that doesn't go through is retried automatically with growing pauses (10 s up to 2 min), and the screen says so. Only a PIN or setup problem stops it.
- **True progress:** IMPORT shows **IN NOTION: X of 278 · N to go**, counted from the days Notion actually holds. Pasting the same export again sends only what's left (**IMPORT THE N LEFT**).
- Smaller requests (3 days each instead of 5), which fail less often.
- Bridge 1.10.1: if Google's settings store answers empty for a moment, the bridge reads the access key again instead of refusing a good request with "The access key doesn't match".

## 2.5.0 · 2026-10-07 (needs bridge 1.10.0 + LOG_PIN; Captain's Log connected in Notion)
- **LOG:** a plain journal in the left panel. A calendar of days (a dot where you've written) and a blank page for each day, stored as one page per day in the new **📓 Captain's Log** database in Notion. No reminders, no streaks, no counts.
  - **PIN:** opening LOG always asks for your 6-digit PIN (Script Property `LOG_PIN`), on a keypad or a keyboard. The bridge checks it; five wrong tries lock the log for 15 minutes.
  - **Locks** when you leave LOG, tap LOCK, the app goes to the background, standby starts, or after 10 minutes without a touch. Entries are never stored on the iPad.
  - **Saves** 5 seconds after you stop typing, on SAVE, and when it locks. Unsaved writing stays on the iPad until Notion has it. Editing an earlier day changes only the paragraphs you changed.
  - **+ BEARINGS** adds your bearings as a closing block. Today's intent from the Bridge shows above today's page.
  - **IMPORT:** paste a diary app's text export; it checks the days, then brings them in five at a time, skipping days already written.
  - **Never sent to Ask.**
- The Bridge panel for the daily intent and bearing is now titled **INTENT + BEARING**, so it isn't confused with the journal.

## 2.4.3 · 2026-10-07
- Standby: when nothing is left on today's calendar it reads **Clear for the rest of the day**, with tomorrow's first item in small print below. Tomorrow's items take the main line only after midnight.
- Tests: the sync-recovery check now waits for the app's retry (30 s, then 60 s) instead of checking at a fixed moment; under load it occasionally checked too early.

## 2.4.2 · 2026-10-07
- **Calmer standby:** one centered column, one typeface and three sizes (the clock, the event title, small spaced capitals). The date and weather share one line under the clock; a short rule; next up as time and countdown, the title on one line, then what follows; condition and key date on one quiet line. The calendar color is a small dot, like the condition. Same information, less clutter.

## 2.4.1 · 2026-10-07
- Fix: text typed into a form could vanish when a sync landed mid-entry. The screen redraws when fresh data arrives, and it kept only the field in use: adding "New glasses" with a price, then tapping the note field, cleared the item and price. Everything typed since the last redraw now survives in every field on every screen. A field you haven't touched still shows fresh data, and the Replicator Queue form clears once the item is added.

## 2.4.0 · 2026-10-07
- **Standby:** after 15 minutes without a touch, the screen fades to a dim clock with the date, weather (high and low), **Next up** with a countdown and what follows, the condition and the next key date. Amber and dimmer from 22:00 to 06:00. Tap anywhere to wake; that tap only wakes the screen. Content drifts a few pixels each minute so nothing burns into an OLED screen.
  - **STANDBY** at the right end of the top bar starts it any time, like a screensaver.
  - **SYSTEMS → STANDBY:** Off, 5, 15 or 30 minutes; STANDBY NOW; and whether iPadOS is keeping the screen on.
- **Motion,** quick and only when you do something: buttons light up when pressed, screens rise in, sheets slide up and back down, + details ease open (+ turns into −), bars grow when a screen opens, a priority marked done pops, Replicator Queue items slide to their new place, and the condition color crossfades when it changes. Background syncs never animate. Reduce Motion on the iPad turns all of it off.

## 2.3.2 · 2026-10-07
- The **SYSTEMS** button is gone from the left panel. Tap the **SYNCED** status in the bottom-left corner to open Systems; it lights up while Systems is open. More room in the panel for future screens.

## 2.3.1 · 2026-10-07 (needs bridge 1.9.2)
- The Replicator Queue's fund category is found even with an emoji or symbols in its YNAB name: "🪽 Discretionary" matches "Discretionary". Systems shows the name without the emoji, like other labels.

## Bridge 1.9.1 · 2026-10-07 (app unchanged)
- Fix: a YNAB plan younger than 12 months stopped the Ledger with "ynab_not_found". Months before the plan began are now skipped.
- If an account only answers on YNAB's older `/budgets` address, the bridge falls back to it and remembers.
- Setup names the YNAB request that failed and, for "not found", lists the plans the token can see with their IDs (for `YNAB_PLAN_ID`).

## 2.3.0 · 2026-10-07 (needs bridge 1.9.0 + YNAB_TOKEN; Replicator Queue connected in Notion)
- **LEDGER** (new screen in the left panel): your finances from YNAB at a glance. Read-only; YNAB stays where you budget.
  - **Accounts:** checking in large type, age of money with its 12-month trend, savings, and loans with % paid off.
  - **Average spend** by category for the last 3, 6 or 12 months, with this month so far. Tap a category for detail; **+** shows the smaller ones.
  - **Replicator Queue:** things to buy once the **Discretionary** category can cover them, funded top-down in priority order. Reorder, add, mark bought, undo. Lives in Notion.
- **Ask Claude** never sees your finances unless you turn on **SYSTEMS → LEDGER → SHARE WITH ASK**.
- Bridge 1.9.0: `ledger` (YNAB, GET only, cached), `queueadd`, `queueorder`, `queuebought`.

## 2.2.0 · 2026-10-06 (farm calendar needs bridge 1.8.0 + FARM_CALENDAR_ID)
- **Farm calendar goes live:** once linked, your farm and bee calendar joins Work and Personal on Today, Week, Month, the Bridge (Now/Next, Horizon, clashes, Balance hours) and Review, in amber, under the calendar's own name.
- **Capture** has a chip for it (your last choice is remembered). **Ask** can propose events for it; nothing is added until you CONFIRM.
- **Review** shows its hours beside Work and Personal and saves them as Hours Farm; the Review log's hours chart stacks them.
- Clash alerts name both calendars.
- Bridge 1.8.0: reads and writes the calendar set in Script Property `FARM_CALENDAR_ID`; setup reports it. Work stays read-only.

## 2.1.1 · 2026-10-06
- Fix: opening a week from REVIEW made the header wrap to two lines on the iPad, which squeezed the left bar into a thin stripe above SYSTEMS. The week's header now matches the Week screen (week number above, dates as the title), and **ALL REVIEWS** takes the place of THIS WEEK, so the header stays on one line and the left bar looks the same on every screen.
- The left bar is also sturdier: if the header ever needs two lines (for example in Split View), the buttons give a little height evenly instead of leaving a sliver.

## 2.1.0 · 2026-10-06 (needs bridge 1.7.0 for trends and the full list)
- **Review log:** REVIEW opens on a landing page.
  - **Up next:** the week that's due and this week.
  - **Trends, last 12 weeks:** reviews saved, week streak, priorities kept, average hours, and an hours-per-week chart. **+** adds priorities kept, tasks finished and where the work went by Life Area. Tap a bar for its values.
  - **PATTERNS:** Claude (Sonnet 5.5) names what keeps coming up across your saved reflections. About 8¢, only on tap.
  - **All reviews by month,** with each week's numbers and next focus. Tap a week to open it; **◀ ALL REVIEWS** comes back. The Bridge reminder still opens the due week directly.
- **Four questions:** What went well? · What drained me? · What's my next focus? · Where did I hold my bearing? All four are equal; none is marked optional.
- Bridge 1.7.0: `reviews` (saved reviews, newest first) and the `patterns` ask mode.

## 2.0.2 · 2026-10-06
- **Week view, easier to read:** focus hours (07:00 to 21:00) are taller (72 px an hour), so a 30-minute meeting has room for its title. Every block now shows its title: short ones on one line ending in "…", longer ones wrapped with their start time on top. Slightly more padding inside blocks.

## 2.0.1 · 2026-10-06
- **Calmer Bridge:** one type scale (hero 40, count 28, title 19, body 17, secondary 15, label 13) with one letter spacing per role. Visible text styles on the Bridge went from 28 to 15.
- **Details behind +:** each panel title has a + that shows its secondary readouts (booked and open hours, wind, rain, sunrise and sunset, hive and frost notes, the due and overdue list, the Horizon legend, Key Dates buttons, the Balance note). Your choice is remembered per panel.
- **More room:** wider spacing between sections and under the condition banner; smaller buttons inside panels; Horizon bars use their space better.

## 2.0.0 · 2026-10-06 (needs bridge 1.6.0 + ANTHROPIC_API_KEY)
- **ASK is live:** the ship's computer, powered by Claude.
  - Type or dictate questions. Each one carries a snapshot of what the app shows; Claude can look further through the bridge.
  - **Changes need your CONFIRM:** add a task, pick or unpick a priority, change a status, add a key date, add a Personal calendar event or reminder, draft a weekly review. The Work calendar is never offered.
  - **Haiku 4.5** by default; **THINK HARDER** uses **Sonnet 5.5**.
  - Each answer shows its cost; the month so far shows in the sheet and in **SYSTEMS → ASK CLAUDE**.
  - **OPEN IN CLAUDE** copies the snapshot and opens the Claude app for long conversations.
- **Review:** **WRITE SUMMARY** drafts the week's Claude Summary (Sonnet 5.5); it saves with the review.
- Bridge 1.6.0: `ask` (tool loop with read tools and proposals only), `aispend`, a monthly budget that stops calls (`AI_BUDGET_USD`, default $8), and review saves that change only the fields sent.
- Fix: the Systems screen no longer scrolls sideways on a phone.

## 1.9.1 · 2026-10-06
- Fix: on the Bridge, the lit BRIDGE corner met the mauve top bar with a visible seam. The corner, its curve and the top bar are one piece again: the whole arm lights up on the Bridge and returns to mauve elsewhere.

## 1.9.0 · 2026-10-06 (needs bridge 1.5.0 + Weekly Reviews connected)
- **REVIEW unlocked:** a weekly look back, then a reflection saved to Notion.
  - **Time:** hours per calendar with the change from the week before, busiest day, open hours 07:00 to 21:00, work events. Ignored events are left out.
  - **Output:** tasks finished, by Life Area (all of them, as plain labels), plus the list.
  - **Priorities kept:** picked, done and still open.
  - **Intent log:** the week's Captain's Log lines.
  - **Next week:** heavy days, key dates, tasks coming due.
  - **Reflection:** Went well, Drained me, Next focus, Bearing. Kept on the iPad as you type; **SAVE TO NOTION** writes one page per week (saving again updates it).
  - **◀ ▶** browse earlier weeks.
- **Bridge:** **Weekly review due** from Sunday 14:00 to Tuesday night, until saved.
- New Notion database **🧭 Weekly Reviews** (in the Life Hub).
- Bridge 1.5.0: `week` (finished and picked tasks for a week, plus its saved review) and `savereview` (create or update that week's page).

## 1.8.0 · 2026-10-06
- **Ignored events:** events that only exist to block bookings (such as a weekend-long out-of-office block on the work calendar) can be left out of everything: Day, Week, Month, the Bridge (Now / Next, Horizon hours and heavy days, clashes, Balance hours), Life Area counts and Plan Day.
  - Quickest: tap the event, then **IGNORE THIS TITLE**.
  - Or **SYSTEMS → CALENDARS → IGNORED EVENTS**: one title per line; any event whose title contains it is left out. Shows how many events are being left out.
  - Saved on this iPad. Google Calendar is not changed, so customers still see you as unavailable.

## 1.7.4 · 2026-10-06
- The Bridge is one full-width column instead of two, in this order: date and time, condition, Now / Next, Environment, Priorities, Horizon, Key Dates, Balance, Captain's Log and bearing.

## 1.7.3 · 2026-10-06
- Fix: frequent "Couldn't reach the script" and OFFLINE flicker.
  - Requests cut off when the iPad sleeps or switches apps are re-run when you come back, instead of failing.
  - Dropped connections are retried up to 3 times (they weren't retried before).
  - The task list refreshes every 5 minutes in the background, not every minute. Your own actions (check-off, Plan Day, Refresh) still refresh at once.
  - At most 2 bridge requests run at once; the rest wait their turn.
  - Requests wait up to 45 seconds for an answer (was 30).
- A short failure over good saved data no longer turns the status OFFLINE or paints red errors. The status reads SYNCED · RETRYING and panels show a quiet "Showing 07:40. Retrying." note. It turns OFFLINE only after 3 failures in a row, or when the iPad has no connection.
- **SYSTEMS → RECENT REQUESTS:** the last 12 bridge requests with how long each took and how it ended (OK, DROPPED, TIMEOUT, in background), plus failures in the last hour.

## 1.7.2 · 2026-10-06
- No emoji in the interface. Buttons read PLAN DAY, ASK, CAPTURE, SAVE, UPDATE READY; the day arrows are drawn shapes.
- Notion labels show as plain text (High, Work, Deadline). Notion itself is unchanged, and the app still sends the original values back.
- Plain marks remain where they carry meaning: ◆ key dates, ▲ ▼ ✕ on condition items, ✓ on checkboxes.

## 1.7.1 · 2026-10-06
- Fix: the iPad status bar (clock, battery) could cover the top line of the app. The app now leaves clear space below it, keeps a solid strip behind it, and no longer stretches when pulled down.
- **SYSTEMS → APP → TOP SPACING:** Standard, More or Most, if the top still looks crowded. Also shows the status bar height the iPad reports.

## 1.7.0 · 2026-10-06 (Balance needs bridge 1.4.0)
- **The Bridge:** a new overview screen. Tap **BRIDGE** in the top-left corner. The app now opens here (change it in **SYSTEMS → BRIDGE**).
- **Condition banner:** GREEN, YELLOW or RED, listing every item that needs you: overdue tasks, Work and Personal clashes, key dates within 3 days, unpicked tasks due today, no priorities by 10:00, frost tonight, stuck captures, failing sync. Tap an item to go fix it.
- **Now / Next:** free time or time left, the next event, a 07:00 to 21:00 strip of the day (clashes outlined in red), booked and open hours.
- **Priorities** with check-off, plus tasks due or overdue that aren't picked.
- **Horizon:** hours booked for the next 7 days with key-date markers and heavy-day warnings.
- **Key Dates:** the next three, with countdowns.
- **Environment:** weather, hive check and frost watch from Open-Meteo, once a location is set.
- **Balance:** tasks finished per area in the last 7 days, Work and Personal hours, quiet areas. Needs bridge 1.4.
- **Captain's Log** (one line of intent per day) and **Bearings** (your guiding words, one per day). Both stay on the iPad.
- Bridge 1.4.0: adds a read-only `done` action (Life Area and date of recently finished tasks, no titles).

## 1.6.1 · 2026-10-06
- Fix: if a save reached Google or Notion but the reply was lost, the item stayed queued and kept retrying. The app now checks what's already saved before resending and clears those items ("already saved"), so nothing is duplicated, even after the 6-hour duplicate guard expires.
- Systems shows why a queued item is still waiting ("Last reply: …").
- Saves wait up to 60 seconds for a reply (was 30), to ride out a slow first run of the bridge.

## 1.6.0 · 2026-10-06 (needs bridge 1.3.0)
- **Key Dates** from the new 🗓️ Key Dates Notion database: deadlines, windows (start and end), birthdays and other yearly dates.
- Today: **Key Dates panel** with countdowns for the next 30 days ("IN 6 D", "19 D LEFT", "ENDS TODAY").
- **DATES screen** unlocked: happening now, then the next 12 months by month, with an area filter.
- ◆ markers on Day (including "DAY 6 OF 25" inside a window), Week and Month views. Tap for details and an Open in Notion link.
- **Capture → KEY DATE**: Life Area, Type, optional end date, ↻ yearly. Works offline through the same queue.
- Plan Day shows key dates coming up in the next 14 days.
- Capture error messages clear as soon as you change the form.
- Bridge 1.3.0: reads and adds key dates; nothing else.

## 1.5.1 · 2026-10-06
- Fix: Google's servers occasionally answer a bridge request with a 404 or an error page even though the script ran. The app now retries those automatically (up to twice). Every bridge action is safe to repeat, so retries never duplicate events or tasks.
- Captures hit by those errors stay queued instead of being marked NOT SAVED.
- Clearer message if the error persists after retrying.

## 1.5.0 · 2026-10-06 (needs bridge 1.2.0 + Notion link)
- **Plan Day:** pick up to three priorities from your Notion Master Task List. Suggestions are grouped: carried over, overdue, due in 7 days, high priority or in progress, plus all other open tasks. Shows the day's events, first meeting and longest open stretch. Add a new task right from the sheet.
- **Priorities panel** on Today: tap to mark ✅ Done in Notion, tap again to reopen. Plan any future day from its Today view.
- Systems shows the Notion connection.
- Bridge 1.2.0: Notion API (2025-09-03). Reads the Master Task List; writes only Focus Date, Status and new tasks; refuses pages outside that database. Notion key stays in Script Properties.
- Notion: added a **Focus Date** field to the Master Task List.

## 1.4.0 · 2026-10-06 (needs bridge 1.1.0)
- **Capture:** add events to the Personal calendar from the ▶ CAPTURE button, or by tapping an empty spot on the Day or Week timeline. Pick today, tomorrow or any date, a start time, and a length (15 min to 2 hr, or all day).
- Captures appear immediately as dashed blocks, save in the background, and wait in a queue when offline. Status block shows QUEUED and NOT SAVED counts.
- Systems lists anything waiting, with Retry and Discard.
- Bridge 1.1.0: adds a create-only write path limited to Personal, duplicate protection, and remembers the work calendar ID across code updates.
- Temporary Google errors are retried instead of failing.

## 1.3.0 · 2026-10-06
- Top-left corner reads BRIDGE. TimothyOS and the version stay in the top bar.
- Tap the Work or Personal row on Today to hide or show that calendar. The choice applies to Day, Week and Month, is remembered between launches, and is labeled wherever a calendar is hidden.

## 1.2.0 · 2026-10-06
- Day and Week views show every hour, 00:00 to 23:59. Focus hours (07:00 to 21:00) are twice as tall as the others, which keep a faint shading.
- Both views scroll. Week view keeps the day headers fixed while the hours scroll, and opens at the current time (or 07:00 for other weeks).
- Event titles stay pinned to the top of the visible area while you scroll through a long event.
- Hour lines added to the Week view.
- Replaces the 1.1.0 compressed night bands.

## 1.1.0 · 2026-10-06
- Day and Week views give the focus hours (07:00 to 21:00) most of the height. Overnight hours (00:00 to 07:00, 21:00 to 24:00) shrink to thin shaded bands, so all-day blocks no longer squeeze the work day.
- Week view fits the focus hours to the iPad screen height.
- Events that start overnight show their title at 07:00, where it's visible.
- New "UPDATE READY · TAP TO LOAD" banner when a newer version is published.
- The app revalidates its page on every launch, so updates arrive sooner.
- `tools/bump_version.py` sets the version everywhere in one step.

## 1.0.0 · 2026-10-06
- Calendar Core: work + personal Google Calendars in Today, Week and Month views, read through the Apps Script bridge. Offline cache, Systems screen, standby stubs.
