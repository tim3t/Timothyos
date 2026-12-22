#!/usr/bin/env bash
# TimothyOS test runner.
#   tests/run.sh            run everything
#   tests/run.sh bridge     only the Apps Script bridge tests (no browser needed)
#   JOBS=1 tests/run.sh     browser lanes one at a time (default 6 side by side)
#   ONLY="app_e2e22.test.js app_e2e24.test.js" tests/run.sh
#                           just those browser tests, in their lanes, with every simulated server (no bridge tests)
#
# Needs: node, python3. Browser tests also need Playwright with Chromium
# (globally installed, or `npm i -D playwright` in the repo root).
# Screenshots land in tests/out/ (gitignored).
set -u
cd "$(dirname "$0")"
export NODE_PATH="${NODE_PATH:-$(npm root -g 2>/dev/null)}"
# B3 (2026-11-15): every wait that times out says what the page showed (lib/explain.js). Alone: node -r ./lib/explain.js <test>
export NODE_OPTIONS="${NODE_OPTIONS:+$NODE_OPTIONS }--require $PWD/lib/explain.js"
fail=0
pids=()

run() {  # run <file>: passes if node exits 0 and no page errors were printed; returns 1 on a failure
  local out t0=$SECONDS
  out=$(timeout 180 node "$1" 2>&1); local code=$?
  # page errors: a test prints "errors [ ... ]"; anything but an empty list fails, however Node wraps or quotes it
  if [ $code -ne 0 ] || echo "$out" | grep -E '^ *errors:? \[' | grep -vqE '^ *errors:? \[\]$' || echo "$out" | grep -qE "AssertionError|TimeoutError"; then
    echo "FAIL  $1  ($((SECONDS - t0))s)"; echo "$out" | sed 's/^/      /'; fail=1; return 1
  else
    echo "PASS  $1  ($((SECONDS - t0))s)"; [ -n "${VERBOSE:-}" ] && echo "$out" | sed 's/^/      /'
  fi
  return 0
}

if [ -z "${ONLY:-}" ]; then
echo "== Lint (D79: bug rules only; tools/lint.js names the js/src part)"
if lint_out=$(node ../tools/lint.js 2>&1); then echo "PASS  lint  ($(echo "$lint_out" | tail -1 | sed 's/^LINT: //'))"; else echo "FAIL  lint"; echo "$lint_out" | sed 's/^/      /'; fail=1; fi

echo "== Bridge (Apps Script, simulated Google + Notion)"
run notion_sim.test.js       # B1: the strict simulated Notion and the Apps Script harness the bridge tests share
run bridge_calendar.test.js
run bridge_notion.test.js
run bridge_ask.test.js
run bridge_voice.test.js
run bridge_schema.test.js
run bridge_year.test.js
run bridge_inbox.test.js
run bridge_science.test.js
run version_sync.test.js
run speak_text.test.js
run sci_sky.test.js
run app_build.test.js
run notes_index.test.js
run app_names.test.js
run holo_net.test.js
run backup_keys.test.js
run sfx_logic.test.js
run sdrd.test.js             # Listening Post P4: the Live Tuner service against a simulated receiver (about 40 s)
run sdr_lock.test.js         # Listening Post P3: the receiver lock (pi/sdr-hold, sdr-who, lock-aliases.sh, lp_bench)
if python3 ../tools/build_site.py --check >/dev/null 2>&1; then echo "PASS  build_site --check"; else echo "FAIL  build_site --check"; python3 ../tools/build_site.py --check 2>&1 | sed 's/^/      /'; fail=1; fi
if python3 ../tools/ia_fetch.py --selftest >/dev/null 2>&1; then echo "PASS  ia_fetch --selftest"; else echo "FAIL  ia_fetch --selftest"; python3 ../tools/ia_fetch.py --selftest 2>&1 | sed 's/^/      /'; fail=1; fi
if python3 ../tools/split_ads.py --selftest >/dev/null 2>&1; then echo "PASS  split_ads --selftest"; else echo "FAIL  split_ads --selftest"; python3 ../tools/split_ads.py --selftest 2>&1 | sed 's/^/      /'; fail=1; fi
if python3 ../pi/stationd.py --selftest >/dev/null 2>&1; then echo "PASS  stationd --selftest"; else echo "FAIL  stationd --selftest"; python3 ../pi/stationd.py --selftest 2>&1 | sed 's/^/      /'; fail=1; fi
if python3 ../pi/sdrd.py --selftest >/dev/null 2>&1; then echo "PASS  sdrd --selftest"; else echo "FAIL  sdrd --selftest"; python3 ../pi/sdrd.py --selftest 2>&1 | sed 's/^/      /'; fail=1; fi
if python3 ../pi/lp_bench.py --selftest >/dev/null 2>&1; then echo "PASS  lp_bench --selftest"; else echo "FAIL  lp_bench --selftest (needs numpy and scipy: python3-numpy python3-scipy)"; python3 ../pi/lp_bench.py --selftest 2>&1 | sed 's/^/      /'; fail=1; fi
if python3 ../tools/fix_videos.py --selftest >/dev/null 2>&1; then echo "PASS  fix_videos --selftest"; else echo "FAIL  fix_videos --selftest"; python3 ../tools/fix_videos.py --selftest 2>&1 | sed 's/^/      /'; fail=1; fi
run bridge_ledger.test.js
run bridge_log.test.js
run bridge_habits.test.js
run bridge_tarot.test.js
run bridge_tarotbooks.test.js
run bridge_apiary.test.js
run bridge_sickbay.test.js
run bridge_meditation.test.js
run bridge_tenforward.test.js
run bridge_guide.test.js
run bridge_onthisday.test.js
run bridge_logsearch.test.js
run bridge_logask.test.js
run bridge_sessions.test.js
run bridge_profile.test.js
run bridge_news.test.js
run bridge_export.test.js
run bridge_backup.test.js
run bridge_capped.test.js     # 1.50 (A3): a read that stops at its row limit says so (pages of 100, cached, batched)
run bridge_a1a2.test.js      # 1.51 (A1, A2): a write never twice after the cache; Completed added, filled, kept, set, cleared
run bridge_meals.test.js     # MEALS (bridge 1.39): never listed here until B1 found it (16 Nov)
run run_index.test.js       # every test file is in this script
fi
[ "${1:-}" = "bridge" ] && exit $fail

echo "== App (browser, against simulated bridges)"
cleanup() { for p in "${pids[@]}"; do kill "$p" 2>/dev/null; done; rm -rf "${lanes_dir:-}"; }
trap cleanup EXIT
(cd .. && exec python3 -m http.server 8080 --bind 127.0.0.1 >/dev/null 2>&1) & pids+=($!)
python3 mock_v10.py >/dev/null 2>&1 & pids+=($!)   # bridge 1.0: calendars only      :8090
python3 mock_v11.py >/dev/null 2>&1 & pids+=($!)   # bridge 1.1: + capture           :8092
python3 mock_v12.py >/dev/null 2>&1 & pids+=($!)   # bridge 1.2: + Notion tasks      :8093
python3 mock_v13.py >/dev/null 2>&1 & pids+=($!)   # bridge 1.3: + Key Dates         :8094
python3 mock_v14.py >/dev/null 2>&1 & pids+=($!)   # bridge 1.4: + done (Balance)    :8095
python3 mock_v15.py >/dev/null 2>&1 & pids+=($!)   # bridge 1.5: + Weekly Review     :8096
python3 mock_v16.py >/dev/null 2>&1 & pids+=($!)   # bridge 1.6: + Ask (scripted)    :8097
python3 mock_v17.py >/dev/null 2>&1 & pids+=($!)   # bridge 1.7: + review log        :8098
python3 mock_v18.py >/dev/null 2>&1 & pids+=($!)   # bridge 1.8: + farm calendar     :8099
python3 mock_v19.py >/dev/null 2>&1 & pids+=($!)   # bridge 1.9: + ledger + queue    :8100
python3 mock_v20.py >/dev/null 2>&1 & pids+=($!)   # bridge 1.10: + Captain's Log    :8101
python3 mock_v21.py >/dev/null 2>&1 & pids+=($!)   # bridge 1.14: + Habits, Library  :8102
python3 mock_v22.py >/dev/null 2>&1 & pids+=($!)   # bridge 1.16: + Log search      :8103
python3 mock_v23.py >/dev/null 2>&1 & pids+=($!)   # bridge 1.23: + Growth, holidays :8104
python3 mock_v24.py >/dev/null 2>&1 & pids+=($!)   # bridge 1.24/1.25: + Tarot, books :8105
python3 mock_sickbay.py >/dev/null 2>&1 & pids+=($!)   # bridge 1.43: SICKBAY only     :8106
# 2026-11-11 (D76): the long lanes are split, each with its own copy of the simulated bridge it needs (a copy keeps
# its own state, so lanes can't disturb each other) and its own relay. Ports: lane table below.
for p in 8113 8114 8115 8116 8118 8119 8121 8129; do python3 mock_v24.py $p >/dev/null 2>&1 & pids+=($!); done   # copies of :8105
for p in 8117 8128; do python3 mock_v23.py $p >/dev/null 2>&1 & pids+=($!); done   # copies of :8104
python3 mock_v22.py 8120 >/dev/null 2>&1 & pids+=($!)   # a copy of :8103
for p in 8122 8123 8124 8126 8127 8130; do python3 mock_relay.py $p >/dev/null 2>&1 & pids+=($!); done   # more relays
python3 mock_relay.py 8110 >/dev/null 2>&1 & pids+=($!)   # NAS relay, one per lane that uses it: 8110
python3 mock_relay.py 8111 >/dev/null 2>&1 & pids+=($!)   #                                                8111
python3 mock_relay.py 8112 >/dev/null 2>&1 & pids+=($!)   #                                                8112
# Wait until every server answers (the relays make their sample audio with ffmpeg first).
python3 - <<'PY' || { echo "FAIL  a simulated server never started"; exit 1; }
import socket, time, sys
ports = [8080, 8090, 8092, 8093, 8094, 8095, 8096, 8097, 8098, 8099, 8100, 8101, 8102, 8103, 8104, 8105, 8106, 8110, 8111, 8112,
         8113, 8114, 8115, 8116, 8117, 8118, 8119, 8120, 8121, 8122, 8123, 8124, 8126, 8127, 8128, 8129, 8130]   # 8131 and 8132: app_e2e114 starts its own station API and a silent one
end = time.time() + 60
for p in ports:
    while True:
        try: socket.create_connection(("127.0.0.1", p), 0.5).close(); break
        except OSError:
            if time.time() > end: sys.exit(1)
            time.sleep(0.2)
PY

# LANES. The simulated bridges keep state between requests (saves, counters, switched modes), so every test that
# uses a given bridge or relay runs in one lane, in the order below, exactly as it always has; separate lanes share
# nothing (each relay lane has its own relay, RELAY_PORT) and run side by side, up to $JOBS at once, longest first.
# A lane is: name|environment|tests…   Comments name what each test covers.
LANES=(
  "tarot-apiary-1|RELAY_PORT=8112 PORT_8105=8105|app_e2e38.test.js app_e2e39.test.js app_e2e40.test.js app_e2e41.test.js app_e2e42.test.js app_e2e43.test.js app_e2e44.test.js app_e2e46.test.js app_e2e47.test.js app_e2e67.test.js"
  "tarot-apiary-2|RELAY_PORT=8122 PORT_8105=8113|app_e2e48.test.js app_e2e49.test.js app_e2e50.test.js app_e2e51.test.js app_e2e52.test.js app_e2e53.test.js app_e2e55.test.js app_e2e58.test.js app_e2e96.test.js app_e2e65.test.js app_e2e66.test.js app_e2e113.test.js app_e2e68.test.js app_e2e71.test.js"
  "meals|RELAY_PORT=8123 PORT_8105=8114|app_e2e72.test.js app_e2e73.test.js app_e2e85.test.js app_e2e86.test.js app_e2e87.test.js app_e2e88.test.js app_e2e89.test.js app_e2e75.test.js"
  "tarot-apiary-4|RELAY_PORT=8124 PORT_8105=8115|app_e2e77.test.js app_e2e78.test.js app_e2e80.test.js app_e2e97.test.js app_e2e81.test.js app_e2e91.test.js app_e2e92.test.js app_e2e93.test.js app_e2e94.test.js app_e2e101.test.js app_e2e102.test.js app_e2e103.test.js app_e2e106.test.js app_e2e107.test.js app_e2e108.test.js"
  "log-storage-1|RELAY_PORT=8110 PORT_8103=8103 PORT_8105=8119|app_e2e26.test.js app_e2e27.test.js app_e2e28.test.js app_e2e29.test.js app_e2e30.test.js"
  "log-storage-2|RELAY_PORT=8127 PORT_8103=8120 PORT_8105=8121|app_e2e31.test.js app_e2e32.test.js app_e2e33.test.js app_e2e82.test.js app_e2e83.test.js app_e2e111.test.js app_e2e112.test.js"
  "calendars|-|app_e2e.test.js app_e2e6.test.js app_e2e9.test.js app_e2e10.test.js app_e2e11.test.js app_e2e12.test.js app_e2e109.test.js"
  "growth-engineering-1|RELAY_PORT=8111 PORT_8104=8104 PORT_8105=8116|app_e2e34.test.js app_e2e35.test.js app_e2e36.test.js app_e2e37.test.js app_e2e95.test.js app_e2e98.test.js app_e2e99.test.js app_e2e100.test.js app_e2e110.test.js app_e2e56.test.js"
  "growth-engineering-2|RELAY_PORT=8126 PORT_8104=8117 PORT_8105=8118|app_e2e57.test.js app_e2e59.test.js app_e2e60.test.js app_e2e61.test.js app_e2e62.test.js"
  "growth-engineering-3|RELAY_PORT=8130 PORT_8104=8128 PORT_8105=8129|app_e2e63.test.js app_e2e64.test.js app_e2e69.test.js app_e2e70.test.js app_e2e74.test.js app_e2e79.test.js"
  "bridge-sync|-|app_e2e13.test.js app_e2e14.test.js app_e2e15.test.js"
  "log-loom|-|app_e2e22.test.js app_e2e23.test.js app_e2e76.test.js"
  "stations|-|app_e2e24.test.js app_e2e25.test.js app_e2e104.test.js app_e2e105.test.js app_e2e114.test.js"
  "review|-|app_e2e16.test.js"
  "ask|-|app_e2e17.test.js"
  "review-log|-|app_e2e18.test.js app_e2e45.test.js"
  "farm|-|app_e2e19.test.js"
  "ledger|-|app_e2e20.test.js"
  "updates|-|app_e2e54.test.js"
  "sickbay|-|app_e2e84.test.js app_e2e90.test.js"
)
#   app_e2e        linking, Day/Week/Month, detail, offline cache, phone width
#   app_e2e6       Capture: old bridge warning, save, validation, offline queue, failure
#   app_e2e9       Plan Day + Priorities against Notion tasks
#   app_e2e10      Google's transient 404s are retried
#   app_e2e11      Key Dates: panel, DATES screen, markers, capture, Plan Day line
#   app_e2e12      lost replies: already-saved items clear without duplicates
#   app_e2e13      Bridge overview (DAY WATCH at 10:40): condition, clashes and ACKNOWLEDGE, the ribbon, weather, log, settings
#   app_e2e14      sync: dropped and background-cut requests retried, quiet outages, pacing
#   app_e2e15      ignored events: weekend blocks left out of views and totals
#   app_e2e16      Weekly Review: Sunday reminder, screen, drafts, save/update in Notion
#   app_e2e17      Ask: snapshot, THINK HARDER, confirm-to-change cards, budget, hand-off, summary
#   app_e2e18      Review log: landing page, trends, list by month, patterns, four questions
#   app_e2e19      farm calendar: standby until linked, then live everywhere, captures, review hours
#   app_e2e20      Ledger: YNAB figures, average spend, Replicator Queue (REMOVE and UNDO, 2.80), finances kept out of Ask
#   app_e2e21      Motion + standby: press, rise-in, sheets, + details, Reduce Motion, idle, night, wake (alone, last)
#   app_e2e22      Captain's Log: PIN, calendar, write/autosave, edit, locks, import, kept out of Ask
#   app_e2e23      Time Loom: swipe direction, taps, fetching ahead, layout
#   app_e2e24      Stations (pins + ALL STATIONS), Habits, Library
#   app_e2e25      NEEDS YOU on Systems: steps per error, jump tab, back to green
#   app_e2e26      LOG search: index progress, exact word, results, NEWER/OLDER, lock forgets
#   app_e2e27      LOG authorization: code word + four digits, keyboard, timed lockout (after e2e26: same mock)
#   app_e2e28      Faster task list: split batches, a new day shows the last list at once (UPDATING)
#   app_e2e29      Easter eggs (see CLAUDE.md)
#   app_e2e30      Bulleted lists in LOG and REVIEW (after e2e27: code-word PIN on the same mock)
#   app_e2e31      Log Ask: scopes, preview, send, follow-up, save, insights; REVIEW summary behind the code
#   app_e2e32      LEDGER: fresh from YNAB on opening, pull to refresh, REFRESH
#   app_e2e33      HOLODECK → AUDIO (was STORAGE; entered through the arch): relay setup, folders, player, resume on this iPad, pill, filters, read-ahead hand-off
#   app_e2e55      RESSIKAN (2.82): chords, the loop, capture, starters, the beat grid, loops and MIDI, solo, record, quiet on leaving, kept
#   app_e2e56      HOLODECK: channels from /Video (flat; a series in seasons), in order, skipped files, lengths, guide, tune in mid-stream, next video, CH ▲▼/keypad/guide switching (2.57 full guide), rename, remove, 2.45 migration, leave = off, 2.47 arch (VISUAL/AUDIO, ◇ ARCH), one at a time, radio band, 2.48 NETWORK style (show folders, UP NEXT)
#   app_e2e57      HOLODECK and Standby: none on the arch, AUDIO or while on air; VISUAL sleep timer (minutes, end of show), then Standby
#   app_e2e54      UPDATE READY: real service worker, two versions published to a copy on :8125, each comes up whole
#   app_e2e69      HOLODECK in the background: the sound moves to audio at the same point, follows the schedule, the picture takes back over
#   app_e2e70      HOLODECK remote and guide (2.57): channels folded to one line (problems named), a guide row per channel, a tap with the TV off tunes in, AUTO-SCROLL (rolls, a touch holds it, remembered), phone width; 2.70 endless AUTO-SCROLL (channel 1 after the last, no pause, hand scroll loops, taps on the repeat)
#   app_e2e74      HOLODECK LEVEL (2.61): sound through Web Audio (CORS), LEARNING then an eased gain, loudness kept per file, a folder's average for a new file, OFF swaps in a plain element; 2.62: a stuck engine or a failed load hands over to the backup player (PAUSED, logged, not marked), TAP FOR SOUND without one; the radio stays plain, phone
#   app_e2e75      ERROR LOG (2.62): bridge failures folded with ×n and RETRIED, script errors, unhandled promises, the CSP, scrubbing, filters, BRIDGE TODAY, COPY REPORT, reload, COMPUTER, CLEAR twice, phone
#   app_e2e76      LOG keeps still while you write (2.62.1): the editor is measured on a hidden copy, never set to auto, portrait and landscape
#   app_e2e77      HOLODECK keeps still on a channel change (2.62.1): CH ▲▼, keypad, LAST, a guide row, mute; portrait and landscape
#   app_e2e78      THE BRIDGE: THREE WATCHES (2.110, D99): MORNING's SET THE DAY and the handoff to DAY, DAY's bar, ribbon (one NOW, one NEXT, no pins or +) and ORDERS, EVENING's STAND DOWN, MOVE TO TOMORROW and TOMORROW; LCARS frames, the bank, one screen at 1180 x 820, portrait and phone
#   app_e2e71      HARDENING (2.58, bridge 1.38): reads by POST with the key in the body, never in an address; an older bridge falls back to GET and back again; SYSTEMS reads LEDGER and APIARY itself; the CSP blocks and logs an unlisted service
#   app_e2e72      MEALS (2.59): TONIGHT on the Bridge and TODAY (record, undo, something else), PLAN (nights, cards, groceries, ticks, extras, PRINT, SHARE, PLAN MY WEEK), meals (new, retire, remove), LOG (fill in, rotation), SYSTEMS, phone
#   app_e2e73      RECIPES AND COOK (2.60): + FROM A RECIPE by link, text and photo into the editor to review; saved with the recipe and photo; ASK and COMPUTER routes; COOK (ticks, steps, A+, screen kept on, no recipe yet)
#   app_e2e68      SHEETS: portrait page pinned while a sheet is open; taps land on ADD and SET PRIORITIES; let go where it was
#   app_e2e67      BRIEFING: hive rhythm (rest day, due, the APIARY editor), upkeep due, Politico headlines with links, off, a failed feed
#   app_e2e66      EMOJI: captured whole, kept on the Loom, the minute redraw waits while you write
#   app_e2e65      PROFILE SYNC: two iPads (HUB, MOBILE), name, turn on, nothing secret sent, join with MERGE, SYNC NOW, a row kept local, AUDIO picked up, Upkeep in Notion, pause, missing channel folder asked once
#   app_e2e113     PROFILE SYNC waits for a sit (2.109.1): a change from MOBILE mid-sit is kept and noted, no restart until after, then back on the Lounge naming the setting
#   app_e2e114     LISTENING POST STATION (2.111): the real pi/stationd.py with invented files: not linked, SIMULATE, SAVE AND TEST, readings, STATION LOG to the file, LIGHTS and BEACON, wrong token, 3 s, stopped; the tuner says it has no sdrd here
#   app_e2e34      GROWTH: renamed area, Growth calendar linked: Today, Horizon, Balance, Capture, Review
#   app_e2e35      HOLIDAYS: beside Key Dates, never counted, filter, hide, Systems row
#   app_e2e36      BREAKS: whole-title breaks shown despite ignored Out of office, never counted as work
#   app_e2e37      ENGINEERING: Home Assistant through the relay, toggles, sensors, UPKEEP, CONDITION
#   app_e2e95      ENGINEERING after a power cut: a 15 s limit per request, NO ANSWER, SAVE AND TEST reads again
#   app_e2e98      A VACUUM (2.92): added with its battery and error sensors, CLEANING card, START/PAUSE/RESUME/DOCK/LOCATE, low battery, a problem, LIST, the Bridge's Condition
#   app_e2e99      HOLODECK sign-off and reception (2.93): the 02:00 show finishes, OFF AIR, sign-off card, test pattern, roll on channel change, back at 06:00, Standby
#   app_e2e100     HOLODECK idents and logos (2.94): a logo per channel from its name (list, guide, sign-off), the corner logo after tuning, the ident over a programme's end, not every short video
#   app_e2e101     OBSERVATION LOUNGE (2.96, bridge 1.55): settings, sessions read back, a session (ring, words, full screen, no Standby), MEDITATED ticked, calm and line, timed end, under a minute, leaving, remove, COMPUTER, a low bell, phone
#   app_e2e102     OBSERVATION LOUNGE OBSERVE and sights (2.97): nothing on the glass, sound, buttons on a tap, no Standby, four sights named (seeded), no session, STARS ONLY, COMPUTER, leaving
#   app_e2e103     OBSERVATION LOUNGE SPOKEN GUIDE (2.99, bridge 1.57): VOICE, OPEN greyed, the guide asked with its context, clips placed by length, END stops, saved with its mantra, a late guide, a refusal, an older bridge
#   app_e2e104     TURBOLIFT (2.100): the shaft on ALL STATIONS, every deck in order as it scrolls (the slim ones too), doors at the bottom, the ding, the drag, none on a phone
#   app_e2e105     LISTENING POST LIVE TUNER (2.114): SIMULATE (tune, STAR, LISTEN and the waterfall, the small bar, FIND BEST GAIN, RECORD, PLAY with its bar, the large spectrogram), then the real pi/sdrd.py on the simulated receiver: the socket, a recording played by ticket, BUSY from the terminal
#   app_e2e106     ATMOSPHERICS (2.102): a simulated Open-Meteo; season reads, SEASON tiles as worked out, YEARS, NEXT 7 DAYS, once a day, farm place, APIARY/ARBORETUM lines, the Bridge's HARD FREEZE
#   app_e2e107     TEN FORWARD (2.103, bridge 1.58): crew, a person's card, LOG CONTACT, GIVEN, + NEW CREW with a Key Date, OCCASIONS, KEEP IN TOUCH, edit and remove, a failed save kept, phone, the briefing's PEOPLE
#   app_e2e108     TEN FORWARD LINEAGE (2.104): the GEDCOM from the NAS and from Files, THIS IS ME, the chart, relations, DESCENDANTS, PLACES, RESEARCH, a crew link, ON THIS DAY, a renumbered re-import, nothing sent to the bridge, phone
#   app_e2e109     A priority ticked on the Bridge stays ticked when a task-list read that lags the write answers after it (2.105.2)
#   app_e2e110     HOLODECK programme changes over a slow relay: UP NEXT names what follows, the next plays from the top, never shown mid-jump (2.105.3)
#   app_e2e111     OBSERVATION LOUNGE ENGINE HUM (2.106): six beds at their own lengths (engine, air, and the machine bed since 2.109), seamless; beeps pitched and spaced, never within 6 s, no bloops; stop; fetched once; the old hum without the files
#   app_e2e112     SOUND KIT (2.107): arrive, done, refused, listen, answer, sent, update from their files; QUIET half, FULL full, OFF silent; silent under the Lounge; fetched once
#   app_e2e115     OBSERVATION LOUNGE detailed window (2.115): WebGL 2 as on an iPad: stars, a wonder after a minute, named, moving, 3 to 5 minutes apart, wider in a sit, leaving, the chip taken back, the shaders' safe forms (alone)
#   app_e2e96      LOG: an ASK THE LOG answer held for a session, dropped into one, filed once saved
#   app_e2e97      BACKUP TO GOOGLE DRIVE (2.91, bridge 1.53): MAKE BACKUP sends the locked file by itself, OPEN IN DRIVE, a copy to Files, Drive refusing and SEND AGAIN, older bridge
#   app_e2e84      SICKBAY (2.74, bridge 1.43; 2.80, bridge 1.47; mock_sickbay :8106): readiness, rings and GOALS, latest-value tiles, chart bars that open days, DAYS (arrived, partial, waiting, missed, stamps, no weight), Condition, SLEEP, RECORDS, SYSTEMS, narrow
#   app_e2e85      MEAL LIBRARY AND PHOTOS (2.76, bridge 1.44; mock :8105): 24 rows then SHOW ALL, search by name or ingredient, kind, order, kept; a hand-entered meal's photo (square, 160 px JPEG) sent as thumb, REMOVE, a bad link refused; planning from a search clears it; LOG's picker; phone width
#   app_e2e86      A FULL STORE (2.77; mock :8105): SYSTEMS' storage section; the store filled to the brim: a setting makes room by dropping saved copies; with nothing to drop it is held in memory, the Condition turns red, the fix card names it, a dinner still reaches the bridge; MAKE ROOM AND SAVE once there is room, there after a reload; CLEAR SAVED COPIES; COMPUTER; phone width
#   app_e2e87      DIAGNOSTICS (2.78; mock :8105): the section after CONNECTION; COPY DIAGNOSTICS's report has versions, bridge, features, sync, Condition, waiting, storage, links, errors; never a key, a token, an address or a title; COMPUTER copies it; phone width
#   app_e2e88      RECIPE PHOTOS KEPT SMALL (2.79, bridge 1.46; mock :8105): older meals get their small copy once in the background, a missing picture not asked again, a pasted link, COOK; no image from a recipe site
#   app_e2e94      THE SYSTEMS INDEX (2.86, C1; mock :8105): six groups, one at a time; counts add up; opens on STATUS or the first red group;
#                  kept while you stay; yellow and red lights (a 24-hour error, a lost calendar); COMPUTER and ENGINEERING jump in; phone width
#   app_e2e93      READS CUT SHORT AND THE DEEP STORE (2.85, bridge 1.50; mock :8105): a capped read noted on LIBRARY only and in COPY DIAGNOSTICS,
#                  cleared by a whole read; copies in IndexedDB under the mark, read with the bridge out of reach, moved in, ignored once
#                  the 5 MB store is cleared, emptied by CLEAR SAVED COPIES; no IndexedDB: the 5 MB store as before
#   app_e2e92      NO RULE FROM ELSEWHERE (B2; mock :8105): every station from ALL STATIONS, no stylesheet rule but its own or the shared kit
#                  matches anything in it (lib/classguard.js; the station tests call it too, at their fullest); a planted .now is caught
#   app_e2e91      HONEST REQUEST NUMBERS (2.84; mock :8105): a request dropped once then through reads RECOVERED, dimmed, not a failure today; one open while
#                  the app was paused (Date.now jumps 200 s) reads "app paused" and stays out of "slowest"; one that fails for good still counts
#   app_e2e90      HEALTH TRUES UP (2.81.2; mock :8106): PARTIAL until a send after the day ended, NO SEND SINCE with SYNC FROM HEALTH,
#                  a wake whose dropped requests wait, retry and leave the error log alone
#   app_e2e89      ON THIS DAY (2.81, bridge 1.48; mock :8105, faked weather archive; the bank's button since 2.110): three years nearest first, weather and FROST, THAT WEEK,
#                  the year sheet and tabs, kept for the day, COMMANDS, phone width, a dark button on an empty day
#   app_e2e83      ARBORETUM (2.71): the empty map, Zone 1 with four raised beds behind and three on the left with pots between, order and sides, kind, two-tap remove, plantings, jobs and typical jobs, the pond's depth bands, QUICK GLANCE by season with ticks for this turn of the season, the garden's name, a reload, COMPUTER, 400 px wide
#   app_e2e82      HOLODECK waits out a lost NAS (2.68): requests refused → WAITING FOR THE NAS, nothing marked, TV on, LEVEL not paused, the show picks up when the NAS is back; the NAS answering 404 is logged with its code
#   app_e2e81      FAMILY CALENDAR and the WEEK strip (2.67, bridge 1.42): not linked (SYSTEMS OFF), linked (read-only, colour), one bar Fri to Sun cut on the right, the Monday piece cut on the left, no overlaps, opens READ-ONLY, hide toggle, MONTH, never in CAPTURE, ASK's snapshot, portrait
#   app_e2e80      WEEKLY NOTION EXPORT (2.65, bridge 1.41): SYSTEMS row (last copy, left out, OPEN IN DRIVE), EXPORT NOW and following a run, stalled, no Drive access, Drive full, not scheduled, older bridge; the condition (failed, over 9 days); ASK sends break names; phone
#   app_e2e79      ENGINEERING SCENES (2.64): BEDTIME built word by word in IF / THEN, the exact automation saved, tap to run (IF skipped), hold to open, pause, TAKE CURRENT LIGHTS, edited in Home Assistant (read-only), delete refused by the relay then allowed, Timothy's own automation never touched, SYSTEMS READY / NEEDS ADMIN / RELAY BLOCKS DELETE, portrait; 2.66 SCENE ORDER (▲ ▼, kept on reload, new last)
#   app_e2e38      TAROT: Bridge card, readings, Celtic Cross, meanings, spreads, Review, Ask option
#   app_e2e39      TAROT BOOKS: IMPORT in steps, BOOKS drawer, SUGGEST, ADD/DISMISS, history, never stored (after e2e38)
#   app_e2e40      TYPING SURVIVES SAVING: cursor and text kept while saves land, every field has an id
#   app_e2e41      LENGTHS + GOALS: track lengths from MP3/M4A/FLAC/WAV headers, water goal history
#   app_e2e42      TRACK # for every tag layout, retagged files, READ TAGS AGAIN
#   app_e2e43      OPEN IN CLAUDE: question first, sections left out to fit, marker + note, clipboard
#   app_e2e44      APIARY: yard, hive, checks, new check, TRUE UP STACK, add a hive, yard list, RETRY, phone width
#   app_e2e45      BACKUP AND RESTORE: pending saves wait, locked file, exactly the iPad-only settings, restore on a fresh install, allow-list

lanes_dir=$(mktemp -d)
run_lane() {  # run_lane <index>: the lane's tests in order; its report goes to a file, a marker file if any failed
  local spec="${LANES[$1]}" name env tests t0=$SECONDS
  name="${spec%%|*}"; env="${spec#*|}"; tests="${env#*|}"; env="${env%%|*}"
  (
    [ "$env" != "-" ] && export $env   # one or more NAME=value, separated by spaces
    echo "-- lane $name"
    for t in $tests; do
      if [ -n "${ONLY:-}" ] && ! printf ' %s ' $ONLY | grep -qF " $t "; then continue; fi
      run "$t" || touch "$lanes_dir/$1.failed"
    done
  ) > "$lanes_dir/$1.log" 2>&1
  echo "   lane $name done in $((SECONDS - t0))s"
}
export VERBOSE="${VERBOSE:-}"
JOBS="${JOBS:-6}"   # 2026-11-11: most of a browser test's time is waiting, so 6 lanes at once run well on 4 cores
help wait 2>/dev/null | grep -q -- "-n" || JOBS=1   # bash before 4.3: one lane at a time
started=$SECONDS; lane_pids=()
for i in "${!LANES[@]}"; do
  if [ "$JOBS" -le 1 ]; then run_lane "$i"; continue; fi
  while [ "$(jobs -rp | grep -cxFf <(printf '%s\n' "${lane_pids[@]:-0}"))" -ge "$JOBS" ]; do wait -n; done   # the servers never finish, so count only lanes
  run_lane "$i" & lane_pids+=($!)
done
[ ${#lane_pids[@]} -gt 0 ] && wait "${lane_pids[@]}"   # not a bare wait: that would wait on the servers too
for i in "${!LANES[@]}"; do cat "$lanes_dir/$i.log"; [ -e "$lanes_dir/$i.failed" ] && fail=1; done
# Alone once the lanes are done: e21 is timing-sensitive (samples the standby fade frame by frame); e115 draws the
# Lounge's WebGL window in software, which beside five other lanes took over 4 s a frame on CI (22 Dec).
echo "-- alone"
if [ -z "${ONLY:-}" ] || printf ' %s ' $ONLY | grep -qF " app_e2e115.test.js "; then run app_e2e115.test.js || true; fi
if [ -z "${ONLY:-}" ] || printf ' %s ' $ONLY | grep -qF " app_e2e21.test.js "; then run app_e2e21.test.js || true; fi
echo "   browser tests took $((SECONDS - started))s"

echo
[ $fail -eq 0 ] && echo "ALL PASSED" || echo "SOME TESTS FAILED"
exit $fail
