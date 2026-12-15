# ATMOSPHERICS

Farm weather with memory (2.102, D92; Timothy's mockup and postulates A1 to A6, 3 Dec 2026). Code: `js/src/36-atmospherics.js` (the `atm` module), styles `atm-` in `css/app.css` (`--atm-frost` token), test `tests/app_e2e106.test.js`.

## Reads (Open-Meteo, from the iPad, no key)

- **Place** (A1): `cfg.farm` (FARM PLACE, found by name through the geocoding API, rounded to 2 decimals) or else the Bridge's `tos.place.v1`. A new place starts the data over (`D.key`).
- **Season year:** the season starts on the 1st of `cfg.start` (default 3, March). `seasonYear()` is this year from that month on, last year before it. The detail days run from **1 January** of the season year (so the spring's last frost is in it) to yesterday.
- **Archive** (`archive-api`): daily max, min, rain plus hourly temperature, wind, rain and `is_day` (for flying hours). Read once from 1 Jan, then from the day after `D.arcTo` (the last day with whole values), at most every 6 hours. It runs about five days behind: its missing days come back as nulls and are not kept; `arcTo` only advances through whole days.
- **Forecast** (`api`, `past_days=14&forecast_days=8`): fills finished days past `arcTo` (marked as from the forecast, 5th value 1) until the archive has them; soil at 0, 6, 18, 54 cm (shown as SURFACE, 2 IN, 7 IN, 21 IN): the latest hour and each day's 06:00 for 14 days; tonight's low (now to 09:00 tomorrow); NEXT 7 DAYS. Read at most hourly.
- **Normals** (A3): 1991 to 2020 daily rain, averaged per month, read once per place (`D.nrm`).
- **Years:** the five years before the season year, daily (`D.yrs`, one run of arrays from `d0`), read once per place and season year.
- `load()` starts only from entering ATMOSPHERICS, APIARY or ARBORETUM (`go()`), or a tap (TRY AGAIN, a new place, SEASON FROM), never from drawing. A failure keeps what was there and waits 10 minutes (`RETRY`) before trying on its own.

## Worked out

- **Flying hour:** `is_day` 1, 55°F or warmer, wind under 15 mph, rain exactly 0.
- **GDD:** base 50°F, high capped at 86, low raised to 50. "Ahead of last year": the same dates a year back, from `D.yrs`.
- **Frost:** 32°F a frost night, 28°F a hard freeze. Last spring frost: the last one from 1 Jan to 30 Jun; first autumn frost: from 1 Jul. Frost-free days: the days strictly between. The FROST NIGHTS tile counts from 1 Jul.
- **Normal to date:** each month's normal, the current month's by its share of days.
- Totals run through **yesterday** (today is the Bridge's).

## Stores

- `tos.atmcfg.v1` = `{ farm, start, tab }`: PROFILE SYNC (ATMOSPHERICS group) and backups.
- `tos.atm.v1` = the data: a copy in the deep store (`dpKeys`) and `LS_COPIES`, droppable (read again from Open-Meteo).

## Borrowed elsewhere

- **APIARY:** `atm.apiaryLine()` in the yard's top line (FLYING HOURS n THIS WEEK · N SEASON); `atm.hiveLine(day)` after each hive's "Checked …" (flying hours since). Empty until the season is in.
- **ARBORETUM:** `atm.glance()` at the top of QUICK GLANCE (a button, `data-act="atmo"`, to ATMOSPHERICS). Classguard: APIARY and ARBORETUM list `atm-` under `borrows`.
- **The Bridge:** the FROST row says HARD FREEZE at 28°F and under (from the Bridge's own weather), and the weather sheet (2.112) links THE SEASON SO FAR (its foot, `data-act="atmo"`, routed by `rbSheetClick`). Nothing else: the Bridge stays today.

## Test

`app_e2e106` (lane tarot-apiary-4, for APIARY's simulated hives) simulates Open-Meteo with invented weather made from the date alone and works out the tiles itself, so a change to a formula shows as a mismatch. The archive's lag is simulated (nothing after 27 Nov).
