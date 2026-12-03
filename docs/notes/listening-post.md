# LISTENING POST (design, not built)

The first station wired to real listening equipment: a Raspberry Pi 5 with an RTL-SDR, listening to HF. Nothing of it is in the app yet. This file keeps the design agreed in conversation on 3 Dec 2026 so it survives until the hardware is ready. Timothy: "Save all this, it is excellent."

- **Mockup:** private Artifact https://claude.ai/artifact/MyfJobV4zf3WcHC5MQjcnN, with a copy in the repo at `docs/mockups/listening-post.html` (open it in a browser). Invented signals, stations and transcripts; the waterfall and the static are simulated.
- **Status:** waiting on Timothy's gates. Gate 1 (the Pi 5 Essentials Kit) was ordered on 3 Dec. Work starts in Bridge only after he has the gear rigged and has confirmed **live, on the iPad, that he can listen and tune to different bands**.

## The order he set (3 Dec)

| Phase | What | When |
|---|---|---|
| **0** | His gates: buy and rig the gear (Pi, dongle, loop, bias tee), Pi OS Lite, SSH from a-Shell; then listen and tune live on the iPad | Now, his side |
| **1** | **TUNER only:** the waterfall and spectrum, tuning live (tap the waterfall, steps, mode, bands) and LISTEN. No scanner, no AI | After phase 0 |
| **2** | AI and the rest: scheduled band sweeps (SCANNER and the conn), captures and LIBRARY, overnight transcription, the nightly DIGEST, HEALTH | After phase 1 works |
| **3** | Elsewhere in Bridge: a Condition line for a notable night, the digest headline in the Morning Briefing, COMPUTER ("tune 9580", "digest") | Later |

## A stub before the gear (proposed 3 Dec, awaiting his pick)

He asked to put the station in the app now with something real in it, not an empty "under construction" screen. Sources checked 3 Dec:

- **A. Internet radio (Radio Browser, radio-browser.info):** a free community directory of station streams. Its API answers over HTTPS with `Access-Control-Allow-Origin: *`, so the iPad reads it directly (no bridge). It lists AM and FM stations' online simulcasts and shortwave broadcasters' streams (a tag search for shortwave returned WBCQ, Radio Habana Cuba, Radio Rebelde). Limits: it is the station's internet stream, not reception; only `https://` streams can play in Bridge (Safari blocks `http://` audio on an HTTPS page); an audio waterfall from the stream (Web Audio analyser) works only when the stream sends CORS headers, otherwise silence on the analyser.
- **B. Public remote receivers (KiwiSDR, WebSDR):** real off-air HF with a real waterfall, the closest preview of the Pi. Most are `http://` on port 8073 and volunteer-run with session limits, so Bridge can't embed or drive them; links that open them in Safari are the fitting use.
- **C. The EiBi shortwave schedule (eibispace.de):** a free, seasonal, semicolon CSV of who broadcasts on which frequency, when and in which language. Feeds an ON THE AIR NOW list per band, later the scanner's plan and the digest's labels. Reach (bridge or a copy) and terms to be checked before use.
- Recommended: A with B as links, C after. Open: whether a station search may name his state to Radio Browser (a public service).
- **His picks (3 Dec):** sending his state to Radio Browser is fine; engage on stub postulates 1 to 4 (station now in SCIENCE, AM/FM/SHORTWAVE bands, LISTEN with the dial readout, the waterfall from the stream's sound or SIMULATED); **no links that take him out of Bridge** (B dropped). Mockup first: the [full design mockup](https://claude.ai/artifact/MyfJobV4zf3WcHC5MQjcnN) stays the target; the stub's own is https://claude.ai/artifact/M81HXZAz8Kz7eyiAiL7mtY (copy at `docs/mockups/listening-post-stub.html`), with postulates 1 to 6 awaiting his engage.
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
