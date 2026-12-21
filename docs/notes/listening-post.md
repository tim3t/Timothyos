# LISTENING POST

The first station wired to real listening equipment: a Raspberry Pi 5 with an RTL-SDR, listening to HF. **Since 2.101 the station is in the app on internet relay** (next section); the receiver's design below waits on the hardware. This file keeps the design agreed in conversation on 3 Dec 2026. Timothy: "Save all this, it is excellent."

- **Mockup:** private Artifact https://claude.ai/artifact/MyfJobV4zf3WcHC5MQjcnN, with a copy in the repo at `docs/mockups/listening-post.html` (open it in a browser). Invented signals, stations and transcripts; the waterfall and the static are simulated.
- **Status:** waiting on Timothy's gates. Gate 1 (the Pi 5 Essentials Kit) was ordered on 3 Dec. Work starts in Bridge only after he has the gear rigged and has confirmed **live, on the iPad, that he can listen and tune to different bands**.

## Internet relay (2.101, built; D91; to be removed with the Live Tuner, his call 21 Dec)

`js/src/35-listening.js` (`lp`, CSS `lp-`), test `app_e2e105`. **Expected to be replaced:** Timothy (3 Dec): once the receiver gives him something to monitor locally, most of this stub will likely be scrapped for the original design (the full mockup, phases 1 to 3 below). Keep it simple until then; don't grow it. Stub mockup: https://claude.ai/artifact/M81HXZAz8Kz7eyiAiL7mtY (copy `docs/mockups/listening-post-stub.html`).

- **Directory:** Radio Browser, fetched from the iPad (`https://{de1,de2,all}.api.radio-browser.info`, tried in that order, 12 s each; CSP `connect-src` has `*.api.radio-browser.info`). AM and FM come from one search: `countrycode=US&state=<name>&stateExact=true&hidebroken=true&is_https=true`, by listeners, 400. SHORTWAVE: `tag=shortwave` (not exact: exact found one https stream on 3 Dec) plus `byuuid` for the seven broadcasters in `SW_IDS` (dropped if `lastcheckok` is 0). Lists kept in `tos.lpdir.v1` (a copy: LS_COPIES, left out of backups) and read again on entering the station after a day, or when the state changes. Never read from the drawing code (`lp.enter()` from `go()`, the state's change handler, the band tap).
- **The dial** (`dialOf`): FM 88.1 to 107.9 from name or tags; AM 530 to 1700 in tens, only with "AM" or a call sign (`WTAM 1100`) beside it, never when an FM number is there; shortwave "NNNN kHz" (2,300 to 26,100) or "N.NNN MHz". AM and FM keep only stations with a dial, one per dial place (the most-listened stream first), in dial order, 60 at most. Live check (3 Dec, a sample state): 43 FM, 8 AM; shortwave 9, two with a shortwave dial.
- **Sound:** two `Audio` elements. `cors` (crossOrigin anonymous) goes through `createMediaElementSource` → analyser (fft 1024) → speakers; `plain` plays a stream that won't share its sound (routed, it would be silent). Both play `VA_SILENT` inside the first LISTEN tap, so a later switch, SEEK or skip may play on the iPad. Order: `cors`, then on an error `plain` (and that station goes straight to plain for the session), then the next untried station in the band with a toast. 15 s without `playing` counts as an error. **Quiet guard:** analyser all zeros for 4 s while the element's time moves (an iPad that can't read a live stream's sound, as older WebKit couldn't) switches to `plain`, SIMULATED.
- **The viewscreen** is one element kept for the life of the app and moved into each redraw (as the LOUNGE's window), drawn at about 30 frames a second only while the station is on screen and the page visible: audio 0 to 8 kHz across, a row a frame. `#lpScr[data-src]` is idle, tuning, sound or simulated (tests read it); `#lpMeter[data-level]` 0 to 20.
- **Playing on:** `lp.mini()` (from `render()`) shows `#lpMini` on other screens (`body.lp-pad` makes room). AUDIO's `playPath` and resume, and entering HOLODECK, RESSIKAN or the LOUNGE, call `lp.stop()`; LISTEN pauses AUDIO's player.
- **Tests:** a fulfilled Playwright route gets past Chromium's CORS check, so `app_e2e105` refuses the private stream's request that carries `Origin` (the analyser's element) with a 403, which is what the app sees from a real stream without the header. Test Chromium has no AAC: tests use an MP3 tone made with ffmpeg.
- **Not yet proved on his iPad:** Safari reading a live stream through the analyser (the quiet guard covers it), and HLS streams (NHK, ABC, All India Radio) in the `cors` element.

## Station link v1 (built in 2.111, 14 Dec; D100)

His brief (14 Dec): gate 1 closed (Pi 5 4 GB, Pi OS Lite trixie, hostname `listening-post`, fixed LAN address, SSH from a-Shell; his bash aliases `station`, `power`, `bands`, `hail`, `log`, `beacon`, `lights` in his home folder, left as they are). v1 is a STATION panel in LISTENING POST beside the internet radio, which must keep working untouched. No radio work until the dongle (gate 3). Mockup canvas: https://claude.ai/artifact/WCCT88jLZnh6mZGvGSYQ9h (online landscape, offline and not linked, portrait, the SYSTEMS section).

- **Reach (answers Q1 with A):** Bridge is HTTPS on GitHub Pages, so `http://<LAN address>` is blocked as mixed content (and by the CSP). Proposed: Tailscale on the Pi, `tailscale serve` giving `https://listening-post.<tailnet>.ts.net` with a real certificate, proxying to the API on `127.0.0.1` only. `*.ts.net` is already in `connect-src`; his iPad is already on Tailscale (VPN On Demand) for the NAS relay. Fallback B: a `/lp` route in the NAS Caddyfile, as `/ha`.
- **Pi API:** Python standard library only (`ThreadingHTTPServer`), one file in `/opt/listening-post/` (root-owned, so the service can't rewrite itself), run by systemd as his user with `NoNewPrivileges`, `ProtectSystem=strict`, memory and CPU caps, `Restart=on-failure`. JSON from native reads (proc, sysfs, `vcgencmd` with a fixed argument list), never by running his scripts or any string; internet reads (hamqsl, wheretheiss) in a background thread with short timeouts, answers always from cache with `age_s`. Endpoints: `GET /v1/status` (vitals, power, bands, hail, lights, beacon, last 10 log lines), `GET /v1/log?n=`, `POST /v1/log {text}` (1 to 280 printable characters, one line, same file and format as his `log`), `POST /v1/beacon`, `POST /v1/lights {state}`. `Authorization: Bearer` token compared in constant time; CORS only for `https://tim3t.github.io`; bodies over 1 KB refused.
- **Root for the light:** proposed a udev rule giving a `stationled` group write access to the ACT light's `trigger` and `brightness`, so the API never needs sudo (and keeps `NoNewPrivileges`); alternative a root-owned helper in `/usr/local/sbin` with a sudoers line naming its exact arguments. His `/etc/cron.d/lights` stays.
- **Token:** made on the Pi with Python's `secrets`, kept in `/etc/listening-post/token` (root, group his user, 0640); typed into SYSTEMS → LISTENING POST STATION on each iPad; stored in `tos.lpst.v1` {url, token}, in backups, not in PROFILE SYNC (as the NAS relay's).
- **Coordinates for HAIL:** in a Pi-only config file the API reads; responses carry range and elevation, never his coordinates.
- **Bridge:** a new part (40) with prefix `lps-`, a simulated station (SYSTEMS switch, and a mock Pi for the tests), reads every 30 s on screen with a 3 s limit, nothing shared with the radio's code path.


- **His answers (14 Dec):** Q1 Tailscale on the Pi; Q2 the udev group; Q3 coordinates copied into a Pi-only config; Q4 STATION LOG stays the Pi's own file (not Captain's Log, not Notion); Q5 panel under the tuner (the internet radio may go entirely later); Q6 SIMULATE THE STATION kept until he removes it.

### As built (2.111)

- **Pi files** (`pi/`, installed by the README steps, **Link the Listening Post station**): `stationd.py` (to `/opt/listening-post/`, root-owned), `listening-post-api.service` (its `STATION_USER` placeholder replaced by `sed` at install, so his user name stays out of the repo), `99-stationled.rules` (udev: group `stationled` may write ACT's `trigger` and `brightness`), `station.conf.example` (to `/etc/listening-post/station.conf`: LAT, LON, ALT_M, LIGHTS_ON_TRIGGER, LED_DARK, LOG_FILE). The token is `/etc/listening-post/token` (root, his group, 0640). `STATION_CONF` and `STATION_TOKEN_FILE` override the paths (tests use them).
- **stationd.py:** stdlib only. 127.0.0.1:8765. Routes: `GET /v1/status`, `GET /v1/log?n=`, `POST /v1/log {text}`, `POST /v1/beacon`, `POST /v1/lights {state: on|off}`, OPTIONS for CORS (only `ORIGINS`). 401 without the token, 429 after 10 bad tokens a minute, 413 over 1 KB, 409 while a beacon runs, 503 when the light can't be written. Log text: 1 to 280 characters, no control or line-separator characters, one entry a second; written as `Stardate YYYY.DDD HH:MM | text`. Bands (hamqsl XML) cached 30 min, ISS 20 s, read in the background; range and elevation on a round Earth. Power from `vcgencmd get_throttled` (fixed argv). The Pi 5's ACT light is inverted: `LED_DARK=1`. Beacon: 0.25 s blinks for 15 s, then the light goes back as it was. `--selftest` checks parsing, validation and the maths without a network.
- **Bridge (`js/src/40-listening-station.js`, module `lps`, CSS `lps-`):** keys `tos.lpst.v1` {url, token} (backups, not PROFILE SYNC) and `tos.lpsim.v1`. Every request has its own 3 s AbortController; nothing touches `lp`'s audio. Polls every 30 s online, 60 s offline, only on the LISTENING POST screen with the page visible; redraws on the first answer and on a change of state, otherwise repaints `#lpsData` (skipped while the log box has focus or text). Errors reach the ERROR LOG as source STATION only when it goes offline or on a forced refresh. SAVE AND TEST accepts only `https://*.ts.net` with no path (or `http://localhost` / `127.0.0.1` with a port, for tests) and turns simulation off when the real station answers. The eyebrow: LOCAL RECEIVER OFFLINE · INTERNET RELAY until linked, then STATION ONLINE / SIMULATED / OFFLINE · INTERNET RELAY.
- **Test:** `app_e2e114` (stations lane) runs the real `stationd.py` on 8131 with invented files under `tests/out/station-e114` (file:// feeds, a fake `vcgencmd`, a fake light), and a server on 8132 that never answers for the 3 s limit; `run.sh bridge` runs `stationd.py --selftest`.
- **Gate 1 closed (14 Dec):** Pi up from the README steps, Tailscale serving, both iPads linked (answered in 0.1 s), and all five live checks passed. Setup note from his run: he is new to nano, so README step 4 sets the coordinates with `sed`.
- **Live check (his first run):** SAVE AND TEST answers; BEACON blinks the green light; LOG IT appears in `log` on the Pi; LIGHTS NIGHT · DARK darkens it and ON restores it; stopping the service shows STATION OFFLINE while the radio plays on.

## Live Tuner v1 (proposed 21 Dec; waiting on Timothy)

His brief (21 Dec): the dongle works (NooElec NESDR SMArt v5: RTL2832U + R820T2, 0.5 PPM TCXO, **no bias tee**; Q-branch direct sampling is native on the v5 per NooElec, weaker than an upconverter). He runs it from a-Shell with his scripts in his home folder (`fmscan`, `fmrec <MHz> [secs] [gain]`, `fmtune`, `fmtones`, `fmspec`, `planes`; gains in `~/.fmgain`, notch tones in `~/.fmnotch`, recordings in `~/captures` with `latest.wav`). Wants Bridge to tune, listen live, record, see a waterfall, toggle the tone filters and see who holds the receiver. Learned: gain matters (90.1 best near 10 dB, overload above 20; AUTO overloads); a comb of tones every 2 kHz is interference; one dongle, one consumer. The internet relay must keep working untouched. Mockup canvas: https://claude.ai/artifact/QAiae1FjD9CYi2BBsNnJfJ (landscape with IDLE, LIVE, RECORDING, BUSY; portrait).

- **Reach:** unchanged from D100. `http://<LAN address>` can't work from Bridge (mixed content, and the CSP); the Tailscale address already does, with a real certificate. New: `tailscale serve --set-path /sdr` to `http://127.0.0.1:8766/sdr` (Tailscale strips the mount path, so the target repeats it), and `wss://*.ts.net` added to `connect-src`. A browser WebSocket can't carry the Authorization header, so the socket takes a one-time ticket (30 s) from an authorized POST.
- **Options weighed:** A OpenWebRX+ (no trixie packages seen, Docker image only; its own UI, so an iframe against the 3 Dec "no links out of Bridge" rule; holds the dongle and ignores any lock); B a custom `sdrd` on the Pi (recommended); C raw IQ to the iPad (16 to 38 Mbit/s, all DSP in Safari, nothing left for the scanner). See the conversation of 21 Dec for the table.
- **B in short:** `/opt/listening-post/sdrd.py` (numpy, plus `python3-scipy` from apt), its own service `listening-post-sdr` as his user on 127.0.0.1:8766, same token file as stationd. It starts `rtl_tcp` on 127.0.0.1 only while it holds the receiver (retune, gain and direct sampling without a restart), demodulates WFM at 1.024 MS/s (hardware tuned 250 kHz off to keep the DC spike out of the channel), sends 48 kHz Int16 audio and 512-bin spectrum rows (about 10 a second) over one WebSocket, records WAV to `~/captures` as `fmrec` does, makes the spectrogram with `sox` (fixed arguments), and reads and writes `~/.fmgain` and `~/.fmnotch` in the terminal's own format. Releases the receiver 60 s after the last listener leaves, unless recording.
- **The lock:** `flock` on `/run/listening-post/dongle.lock` (tmpfiles.d makes the folder at boot) plus `holder.json` (who, what, pid, since). `/usr/local/bin/sdr-hold <label> <command>` (root-owned) wraps his aliases and bare `rtl_*` commands as shell functions; `sdr-who` shows the holder. First come, first served; Bridge never stops a terminal job. The kernel's single USB claim stays the backstop.
- **API sketch (`/sdr/v1/`):** GET status, POST session (ticket), WS live, POST tune {freq_hz, mode}, POST gain {index 0 to 28}, POST gain/find, POST filters {enabled}, POST tones/measure, POST listen/stop, POST record/start {seconds 10 to 3600}, POST record/stop, GET recordings, GET recordings/{id}/audio (ticket, Range), GET recordings/{id}/spectrogram.png. Ranges: 24 to 1,766 MHz in quadrature mode, 0.5 to 28.8 MHz once direct sampling arrives; gain only one of the tuner's 29 steps; ids only the server's own names.
- **Bridge:** a new part (next free number) with its own prefix, a LOCAL RECEIVER / INTERNET RELAY switch above the radio (starting one calls the other's stop; `lp` itself untouched), an AudioWorklet file served from the app (CSP `script-src 'self'`; a new path in `build_site.py`'s PARTS), SIMULATE THE STATION extended to the tuner, a simulated `sdrd` for the tests, `sdrd.py --selftest` in `run.sh bridge`.
- **Limits to tell him plainly:** sound stops when Bridge leaves the screen or the iPad locks (WebKit suspends Web Audio in home-screen apps); recordings carry on, on the Pi.
- **His answers (21 Dec):** the always-on VPN is Tailscale; install `python3-scipy` (and numpy) as needed; `sdrd` runs as his own user (no system user, ever: one person on these machines); recordings are what he hears, filtered or RAW; the 60 s release is Claude's call, tuned later if the UI feels odd; **one listener only** (the newest LISTEN takes the sound, the other iPad shows that it moved). **The internet relay goes:** the Listening Post becomes only what he captures himself, so the LOCAL / INTERNET switch is dropped and the 2.101 relay (part 35, `lp`, `tos.lpdir.v1`, the Radio Browser hosts in the CSP, `app_e2e105`, the `lp.stop()` calls from AUDIO, HOLODECK, RESSIKAN and the LOUNGE) is removed in the tuner's first release, its hooks handed to the tuner.
- **Phase 0 inventory (21 Dec):** every alias is `~/<name>.sh` (`station` is `~/status.sh`); `fmtones` has no alias; `~/.fmgain` holds one number (`20`, though he found about 10 best on 90.1); `~/.fmnotch` does not exist yet; numpy and scipy are **not** in the system Python (numpy lives in the adsb venv), so P1 installs `python3-numpy python3-scipy` from apt; `rtl_tcp` and `sox` present, no `lame` or `ffmpeg` (not needed); 24 GB free on the card; dongle `0bda:2838`; his groups include `plugdev` and `stationled`.
- **No purchase needed for v1.** For HF later: try the v5's direct sampling first; an upconverter only if it disappoints (his call). The MLA-30+ needs power from its own injector, since the v5 has no bias tee.

## The order he set (3 Dec)

| Phase | What | When |
|---|---|---|
| **0** | His gates: buy and rig the gear (Pi, dongle, loop, bias tee), Pi OS Lite, SSH from a-Shell; then listen and tune live on the iPad | Now, his side |
| **1** | **TUNER only:** the waterfall and spectrum, tuning live (tap the waterfall, steps, mode, bands) and LISTEN. No scanner, no AI | After phase 0 |
| **2** | AI and the rest: scheduled band sweeps (SCANNER and the conn), captures and LIBRARY, overnight transcription, the nightly DIGEST, HEALTH | After phase 1 works |
| **3** | Elsewhere in Bridge: a Condition line for a notable night, the digest headline in the Morning Briefing, COMPUTER ("tune 9580", "digest") | Later |

## A stub before the gear (proposed and picked 3 Dec; built in 2.101)

He asked to put the station in the app now with something real in it, not an empty "under construction" screen. Sources checked 3 Dec:

- **A. Internet radio (Radio Browser, radio-browser.info):** a free community directory of station streams. Its API answers over HTTPS with `Access-Control-Allow-Origin: *`, so the iPad reads it directly (no bridge). It lists AM and FM stations' online simulcasts and shortwave broadcasters' streams (a tag search for shortwave returned WBCQ, Radio Habana Cuba, Radio Rebelde). Limits: it is the station's internet stream, not reception; only `https://` streams can play in Bridge (Safari blocks `http://` audio on an HTTPS page); an audio waterfall from the stream (Web Audio analyser) works only when the stream sends CORS headers, otherwise silence on the analyser.
- **B. Public remote receivers (KiwiSDR, WebSDR):** real off-air HF with a real waterfall, the closest preview of the Pi. Most are `http://` on port 8073 and volunteer-run with session limits, so Bridge can't embed or drive them; links that open them in Safari are the fitting use.
- **C. The EiBi shortwave schedule (eibispace.de):** a free, seasonal, semicolon CSV of who broadcasts on which frequency, when and in which language. Feeds an ON THE AIR NOW list per band, later the scanner's plan and the digest's labels. Reach (bridge or a copy) and terms to be checked before use.
- Recommended: A with B as links, C after. Open: whether a station search may name his state to Radio Browser (a public service).
- **His picks (3 Dec):** sending his state to Radio Browser is fine; engage on stub postulates 1 to 4 (station now in SCIENCE, AM/FM/SHORTWAVE bands, LISTEN with the dial readout, the waterfall from the stream's sound or SIMULATED); **no links that take him out of Bridge** (B dropped). Mockup first: the [full design mockup](https://claude.ai/artifact/MyfJobV4zf3WcHC5MQjcnN) stays the target; the stub's own is https://claude.ai/artifact/M81HXZAz8Kz7eyiAiL7mtY (copy at `docs/mockups/listening-post-stub.html`); he confirmed its postulates 1 to 6 and it was built in 2.101.
- **Checked 3 Dec:** a state search returned 200 https stations, about 80 of them with a dial frequency in name or tags (AM like "WTAM 1100", FM like "97.7"); 22 of 25 sampled streams send CORS headers (`*` or Bridge's own origin), so most can feed a Web Audio analyser. To prove on his iPad: Safari's `createMediaElementSource` on a live stream (older WebKit gave silence for streams); the SIMULATED fallback covers it. One sampled stream was a NOAA Weather Radio relay (wxradio.org): a possible WX band later.

## The hardware and the Pi's side (his brief)

- Pi 5 (4 or 8 GB undecided), RTL-SDR Blog V3 (direct sampling for HF), MLA-30+ loop powered by the dongle's bias tee, Pi OS Lite 64-bit, headless, SSH from a-Shell. Storage undecided: NAS, USB SSD or NVMe.
- The Pi does the radio work: rtl-sdr, a scan loop driven by a frequency plan, signal-type tagging, whisper.cpp in an overnight batch, the LLM by API, the digest builder, and a local API service for Bridge. Bridge only shows and controls; iPadOS can't use a USB SDR.
- Bridge is built against a simulated Pi until the brief's Gate 7.

## Rules (his brief)

- **One dongle, one consumer at a time.** Explicit arbitration ("the conn"): the scanner pauses when he takes manual control and resumes when he returns it or after a timeout (15 minutes proposed).
- **Receive only, within US law:** HF broadcast and amateur bands; no encrypted or cellular traffic. Morse and digital modes are tagged **"detected, not decoded"**.
- **The LLM key stays on the Pi,** never in the iPad app or this repo.
- **Home network only at first,** nothing exposed to the internet.
- Invented data in the repo, tests and mockups, as everywhere.

## What the brief didn't cover yet (raised 3 Dec)

1. **Bridge is an HTTPS page** (GitHub Pages), and Safari blocks it from calling a plain `http://` or `ws://` address on the home network. The Pi needs an HTTPS/WSS address and a token, like the NAS relay's. **A:** Tailscale on the Pi with its own certificate (recommended: private to his devices, simplest). **B:** through the NAS's Caddy relay, as HOLODECK and ENGINEERING do.
2. **Live audio transport.** **A:** PCM over a WebSocket into Web Audio (under a second of delay, fits tuning by ear; recommended). **B:** HLS (Safari plays it natively, but 6 to 20 seconds behind the dial).
3. **Storage wear.** A night of captures at 22 kHz mono is a few hundred MB; keep captures on the NAS or an SSD rather than the microSD card, with a cleanup rule (starred captures never cleaned up).
4. **4 or 8 GB.** whisper.cpp's larger models want 8 GB; on 4 GB expect the small model, weaker on faint shortwave voices.

## Open questions (for phase 2 unless noted)

- **Q1 (phase 1):** reach the Pi through Tailscale on the Pi (A) or the NAS relay (B)?
- **Q2:** digests to Notion as well (a new database: needs his go), or only on the Pi with Bridge reading them there?
- **Q3:** how long to keep unstarred captures (14, 30, 90 days)?
- **Q4:** which LLM writes the summaries (Claude proposed, with its own key on the Pi)?

## Postulates (from the mockup; none confirmed yet)

1. **Placement:** a new station, LISTENING POST, in the SCIENCE group (DECK 4 on the turbolift), pinnable; tabs TUNER, SCANNER, DIGEST, LIBRARY, HEALTH. Phase 1 shows TUNER alone.
2. **The conn** above every tab: who has the dongle (SCANNER or CAPTAIN), TAKE THE CONN / RETURN THE CONN, the scanner taking it back after 15 minutes without a touch, with a countdown. Arrives with the scanner (phase 2).
3. **TUNER:** spectrum and waterfall as the viewscreen (tap to tune, drag to pan), the frequency in large figures, steps (±1K, ±5K), mode (AM, USB, LSB, CW), gain, squelch, a signal meter, band presets (49, 41, 31, 25 m broadcast; 40 and 20 m ham; CB), LISTEN live, KEEP the last 60 seconds to the library (KEEP needs phase 2).
4. **SCANNER:** the frequency plan (frequency, mode, label, active hours, priority, language), the schedule by hour, dwell, cadence, squelch, what is worth keeping, band weighting by time of day.
5. **DIGEST:** the night's written summary first, then band conditions by hour, signal types, languages, the day in numbers, the notable captures with audio and transcript; earlier nights by arrows.
6. **LIBRARY:** every capture, searchable by transcript, tag and frequency, filtered by signal type, with interest score, transcript, play and star.
7. **HEALTH:** Pi temperature, uptime, storage, last capture, the noise floor by band over the week, and the state of the dongle, antenna, scanner, transcription and digest.
8. **Elsewhere in Bridge** (phase 3): as in the table above.

## Next pieces of design, in order

- **The data contract** (HTTP + WebSocket): status, scanner config, manual tuning, the spectrum stream, the live audio stream, the captures list and audio fetch, the digest fetch, conn arbitration. Phase 1 needs only status, tuning, the spectrum stream and the audio stream.
- **Draft schemas:** Capture (id, timestamp, frequency_hz, mode, band, signal_strength, signal_type of voice / cw-like / digital-like / none, language, transcript, summary, tags, interest_score, audio_url, duration_s), then Digest, FrequencyPlan entry and Status. His brief was cut off after Capture.
- **Building it:** a simulated Pi in the tests (as `mock_relay.py` is for the NAS), then the station as a new part (35 is the next free number) with a CSS prefix nobody uses (`lp-` proposed; grep `css/app.css` first), its line in classguard's `STATIONS`, and its own test.

## Mockup details worth keeping

- The waterfall palette runs deep blue, teal, amber, near white; the tuned channel is an amber line through spectrum and waterfall.
- The frequency reads as MHz with dots (`9.580.0`) in Antonio, tabular figures.
- No ▶ or ◀ in the station (iPadOS draws them as emoji); the mockup's play buttons use ▸, and "other nights" uses ‹ ›.
