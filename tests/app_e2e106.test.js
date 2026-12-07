// ATMOSPHERICS (2.102; Timothy's mockup and A1 to A6, 3 Dec): farm weather with memory, from a simulated Open-Meteo
// (invented weather made from the date, so the test can work out what the station should say). In SCIENCE; the
// season read from the archive from 1 January (daily and hourly), the archive's last days missing as Open-Meteo's
// lag does and filled from the forecast; the normals and the last five years read once; SEASON's tiles (rain against
// normal, frost nights and hard freezes, soil at 2 in, GDD against last year, flying hours) as worked out here; YEARS
// and NEXT 7 DAYS; nothing read again the same day, only the new day the next; a FARM PLACE found by name starts over;
// APIARY's and ARBORETUM's borrowed lines; the Bridge's FROST WATCH says HARD FREEZE and links here; phone width.
const { chromium } = require('playwright');
const { reachIns } = require('./lib/classguard');
const assert = require('assert');
const until = require('./lib/explain').until(10000, 150);
const { lane, P8105 } = require('./lib/lane');   // this lane's copy of each simulated server (run.sh): APIARY's hives
const K = 'k'.repeat(64), U = 'http://127.0.0.1:' + P8105 + '/macros/s/test/exec', B = U + '?key=' + K;
const apmode = q => fetch(B + '&action=apmode&' + q).then(r => r.json());

// ---- invented weather: a cold winter, a warm summer, rain on some days, from the date alone
const ymd = d => d.toISOString().slice(0, 10);
const dayN = s => Math.round(Date.parse(s + 'T00:00:00Z') / 864e5);
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
function W(s) {
  const doy = (dayN(s) - dayN(s.slice(0, 4) + '-01-01')), base = 55 - 30 * Math.cos(2 * Math.PI * (doy - 15) / 365), h = hash(s);
  const hi = r1(base + 10 + (h % 7) - 3), lo = r1(base - 8 + (h % 5) - 2), rain = h % 6 === 0 ? 0.42 : h % 11 === 0 ? 1.1 : 0;
  const hours = []; for (let k = 0; k < 24; k++) {
    const t = k < 6 ? lo : k <= 15 ? lo + (hi - lo) * (k - 6) / 9 : hi - (hi - lo) * (k - 15) / 9;
    hours.push({ t: r1(t), wind: 6 + (h + k) % 12, rain: rain > 0 && k % 4 === 0 ? r2(rain / 6) : 0, day: k >= 7 && k <= 17 ? 1 : 0 });
  }
  return { hi, lo, rain, hours, soil: [r1(lo + 3), r1((hi + lo) / 2), r1(base + 2), r1(base + 6)] };
}
const fly = s => W(s).hours.filter(x => x.day === 1 && x.t >= 55 && x.wind < 15 && x.rain === 0).length;
const dates = (a, b) => { const out = []; for (let n = dayN(a); n <= dayN(b); n++) out.push(ymd(new Date(n * 864e5))); return out; };
const TODAY = '2026-12-03', LAG = '2026-11-27';   // the archive has nothing after LAG (Open-Meteo's archive runs days behind)
function daily(list, nullAfter) { return { time: list, temperature_2m_max: list.map(d => d > nullAfter ? null : W(d).hi), temperature_2m_min: list.map(d => d > nullAfter ? null : W(d).lo), precipitation_sum: list.map(d => d > nullAfter ? null : W(d).rain) }; }
function hourly(list, soil) {
  const o = { time: [], temperature_2m: [], wind_speed_10m: [], precipitation: [], is_day: [] }; if (soil) [0, 6, 18, 54].forEach(c => { o['soil_temperature_' + c + 'cm'] = []; });
  list.forEach(d => { const w = W(d); w.hours.forEach((x, k) => { o.time.push(d + 'T' + String(k).padStart(2, '0') + ':00'); o.temperature_2m.push(x.t); o.wind_speed_10m.push(x.wind); o.precipitation.push(x.rain); o.is_day.push(x.day); if (soil) [0, 6, 18, 54].forEach((c, i) => o['soil_temperature_' + c + 'cm'].push(w.soil[i])); }); });
  return o;
}

(async () => {
  await apmode('on=1');
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  await lane(ctx);
  const reads = [];
  const send = (r, body) => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) });
  await ctx.route('https://archive-api.open-meteo.com/**', r => {
    const u = new URL(r.request().url()), q = u.searchParams; reads.push(['arc', q]);
    const list = dates(q.get('start_date'), q.get('end_date'));
    const body = { daily: q.get('daily') === 'precipitation_sum' ? { time: list, precipitation_sum: list.map(d => W(d).rain) } : daily(list, LAG) };
    if (q.get('hourly')) body.hourly = hourly(list.filter(d => d <= LAG), false);
    send(r, body);
  });
  await ctx.route('https://api.open-meteo.com/**', r => {
    const q = new URL(r.request().url()).searchParams; reads.push(['fc', q]);
    if (q.get('current')) {   // the Bridge's own weather: three days, from today
      const list = dates(TODAY, '2026-12-05'), hrs = hourly(list, false);
      return send(r, { current: { temperature_2m: 31, weather_code: 0, wind_speed_10m: 5 }, hourly: { time: hrs.time, temperature_2m: hrs.temperature_2m, precipitation_probability: hrs.time.map(() => 10), wind_speed_10m: hrs.wind_speed_10m, weather_code: hrs.time.map(() => 0) },
        daily: { time: list, temperature_2m_max: list.map(d => W(d).hi), temperature_2m_min: list.map(d => W(d).lo), sunrise: list.map(d => d + 'T07:20'), sunset: list.map(d => d + 'T16:55'), precipitation_probability_max: list.map(() => 10) } });
    }
    const list = dates('2026-11-19', '2026-12-10');   // past_days=14, forecast_days=8
    send(r, { daily: daily(list, '9999'), hourly: hourly(list, true) });
  });
  await ctx.route('https://geocoding-api.open-meteo.com/**', r => { reads.push(['geo', new URL(r.request().url()).searchParams]); send(r, { results: [{ name: 'Sample Hollow', admin1: 'Sample State', country_code: 'US', latitude: 39.1234, longitude: -95.5678 }] }); });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-03T16:00:00Z'));   // 10:00 in Chicago
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, u]) => { localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: u, key: k })); localStorage.setItem('tos.briefoff.v1', 'true'); localStorage.setItem('tos.place.v1', JSON.stringify({ lat: 38.97, lon: -95.24, name: 'Sample Town' })); }, [K, U]);
  await p.reload(); await p.waitForSelector('#allBtn');
  const txt = async sel => (await p.innerText(sel)).replace(/\s+/g, ' ').trim();
  const tile = async n => txt('.atm-tile:nth-child(' + n + ')');
  const of = kind => reads.filter(x => x[0] === kind);

  // ---- in SCIENCE; the first entry reads the normals, five years, the season from 1 January and the forecast
  await p.click('#allBtn');
  assert.strictEqual(await txt('.st-group:has([data-station="atmospherics"]) .phead h2'), 'SCIENCE');
  await p.click('[data-station="atmospherics"]'); await p.waitForSelector('#content .atm');
  assert.strictEqual(await txt('#title'), 'ATMOSPHERICS');
  await until(async () => (await p.locator('.atm-tile').count()) === 5 && /UPDATED/.test(await txt('#eyebrow')), 10000, 'the season');
  assert.strictEqual(await txt('#eyebrow'), 'SCIENCE · ATMOSPHERICS · SEASON FROM 1 MAR · UPDATED 10:00');
  const arc = of('arc').map(x => [x[1].get('start_date'), x[1].get('end_date'), !!x[1].get('hourly')]).sort();
  assert.deepStrictEqual(arc, [['1991-01-01', '2020-12-31', false], ['2021-01-01', '2025-12-31', false], ['2026-01-01', '2026-12-02', true]], JSON.stringify(arc));
  const season = of('arc').find(x => x[1].get('hourly'))[1];
  assert.strictEqual(season.get('hourly'), 'temperature_2m,wind_speed_10m,precipitation,is_day');
  assert.strictEqual(season.get('latitude') + ',' + season.get('longitude'), '38.97,-95.24', 'the Bridge\'s rounded place');
  const fc = of('fc').find(x => !x[1].get('current'))[1];
  assert.strictEqual(fc.get('past_days') + '/' + fc.get('forecast_days'), '14/8');
  assert.ok(fc.get('hourly').includes('soil_temperature_6cm'));

  // ---- SEASON: the tiles, as worked out from the invented weather (1 Mar to yesterday; the last days from the forecast)
  const days = dates('2026-03-01', '2026-12-02');
  const rain = days.reduce((a, d) => a + W(d).rain, 0), flyAll = days.reduce((a, d) => a + fly(d), 0), wk = dates('2026-11-26', '2026-12-02');
  const gdd = ds => ds.reduce((a, d) => { const w = W(d); return a + Math.max(0, (Math.min(w.hi, 86) + Math.max(w.lo, 50)) / 2 - 50); }, 0);
  const autumn = dates('2026-07-01', '2026-12-02').filter(d => W(d).lo <= 32), hard = autumn.filter(d => W(d).lo <= 28).length;
  const nm = m => { const ys = []; for (let y = 1991; y <= 2020; y++) { const end = new Date(Date.UTC(y, m, 0)).getUTCDate(); ys.push(dates(y + '-' + String(m).padStart(2, '0') + '-01', y + '-' + String(m).padStart(2, '0') + '-' + end).reduce((a, d) => a + W(d).rain, 0)); } return r2(ys.reduce((a, v) => a + v, 0) / 30); };
  let normal = 0; for (let m = 3; m <= 11; m++) normal += nm(m); normal += nm(12) * 2 / 31;
  const diff = Math.abs(rain - normal), inch = v => (Math.round(v * 10) / 10).toFixed(1);
  assert.strictEqual(await tile(1), 'RAIN THIS SEASON ' + inch(rain) + ' IN ' + inch(diff) + ' in ' + (rain < normal ? 'under' : 'over') + ' normal · ' + inch(wk.reduce((a, d) => a + W(d).rain, 0)) + ' this week');
  assert.strictEqual(await tile(2), 'FROST NIGHTS ' + autumn.length + ' NIGHTS ' + hard + ' hard freezes · first ' + (+autumn[0].slice(8)) + ' ' + ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][+autumn[0].slice(5, 7) - 1]);
  assert.ok(new RegExp('^SOIL AT 2 IN ' + Math.round(W(TODAY).soil[1]) + ' °F (cooling|warming|steady) over 14 days$').test(await tile(3)), await tile(3));
  const g = gdd(days), gl = gdd(dates('2025-03-01', '2025-12-02'));
  assert.strictEqual(await tile(4), 'GROWING DEGREE DAYS ' + Math.round(g).toLocaleString('en-US') + ' GDD ' + Math.round(Math.abs(g - gl)).toLocaleString('en-US') + (g > gl ? ' ahead of' : ' behind') + ' last year');
  assert.strictEqual(await tile(5), 'BEE FLYING HOURS ' + flyAll.toLocaleString('en-US') + ' HRS ' + wk.reduce((a, d) => a + fly(d), 0) + ' this week');
  assert.strictEqual(await p.locator('.atm-rain .atm-mb').count(), 10, 'a bar a month, March to December');
  assert.strictEqual(await p.locator('.atm-norm').count(), 10, 'each with its normal');
  assert.strictEqual(await p.locator('.atm-soil').count(), 4, 'four depths');
  assert.strictEqual(await p.locator('.atm-grid i').count(), 56, 'eight weeks of nights');
  assert.strictEqual(await p.locator('.atm-grid i.atm-hard').count(), dates('2026-10-08', '2026-12-02').filter(d => W(d).lo <= 28).length);
  assert.ok((await txt('.atm-r2 .atm-card:first-child .atm-p')).includes('Tonight '), 'tonight\'s low');
  assert.deepStrictEqual(await reachIns(p, 'atmospherics'), [], 'no other station\'s styles reach in');
  await p.screenshot({ path: __dirname + '/out/e106-season.png', fullPage: true });

  // ---- YEARS and NEXT 7 DAYS
  await p.click('[data-atmtab="years"]');
  assert.deepStrictEqual(await p.$$eval('.atm-t tbody th', t => t.map(x => x.textContent)), ['2026 · NOW', '2025', '2024', '2023', '2022', '2021']);
  assert.strictEqual(await txt('.atm-t tbody tr:nth-child(2) td:nth-child(2)'), inch(dates('2025-03-01', '2025-12-02').reduce((a, d) => a + W(d).rain, 0)) + ' in', 'last year to the same date');
  await p.click('[data-atmtab="next"]');
  assert.strictEqual(await p.locator('.atm-t tbody tr').count(), 7);
  assert.strictEqual(await txt('.atm-t tbody tr:first-child th'), 'TODAY');
  const nx = dates(TODAY, '2026-12-09'), tags = nx.map(d => W(d).lo <= 28 ? 'HARD FREEZE' : W(d).lo <= 32 ? 'FROST' : '');
  assert.deepStrictEqual(await p.$$eval('.atm-t tbody tr', rs => rs.map(r => { const t = r.querySelector('.atm-tag'); return t ? t.textContent : ''; })), tags);
  assert.ok(tags.includes('HARD FREEZE'), 'the invented December has a hard freeze in it');
  assert.deepStrictEqual(await reachIns(p, 'atmospherics'), []);
  await p.click('[data-atmtab="season"]');
  assert.strictEqual(JSON.parse(await p.evaluate(() => localStorage.getItem('tos.atmcfg.v1'))).tab, 'season', 'the tab is remembered');

  // ---- again the same day: nothing read; the next day: only the new day from the archive
  const n0 = reads.length;
  await p.click('#allBtn'); await p.click('[data-station="atmospherics"]'); await p.waitForSelector('.atm-tile');
  assert.strictEqual(reads.length, n0, 'nothing read again within the day');
  await p.clock.setFixedTime(new Date('2026-12-04T16:00:00Z'));
  await p.click('#allBtn'); await p.click('[data-station="atmospherics"]');
  await until(async () => of('arc').length === 4, 8000, 'the next day\'s archive read');
  const nextArc = of('arc')[3][1];
  assert.strictEqual(nextArc.get('start_date') + '/' + nextArc.get('end_date'), '2026-11-28/2026-12-03', 'from the day after the last whole one in the archive');

  // ---- a FARM PLACE found by name: rounded, and the season read again for it
  await p.fill('#atmFarmQ', 'Sample Hollow'); await p.click('[data-atm="find"]');
  await p.waitForSelector('[data-atmpick="0"]');
  assert.strictEqual(of('geo')[0][1].get('name'), 'Sample Hollow');
  await p.click('[data-atmpick="0"]');
  await until(async () => of('arc').some(x => x[1].get('latitude') === '39.12' && x[1].get('longitude') === '-95.57' && x[1].get('hourly')), 8000, 'the farm\'s season');
  await until(async () => (await p.locator('.atm-tile').count()) === 5, 8000, 'the tiles again');
  assert.ok((await txt('#eyebrow')).includes('· FARM PLACE'), await txt('#eyebrow'));
  assert.deepStrictEqual(JSON.parse(await p.evaluate(() => localStorage.getItem('tos.atmcfg.v1'))).farm, { lat: 39.12, lon: -95.57, name: 'Sample Hollow, Sample State, US' });

  // ---- borrowed: APIARY's yard, ARBORETUM's QUICK GLANCE (a tap opens ATMOSPHERICS)
  await p.click('#allBtn'); await p.click('[data-station="apiary"]');
  await until(async () => /FLYING HOURS \d+ THIS WEEK · [\d,]+ SEASON/.test(await txt('#content')), 10000, 'APIARY\'s flying hours');
  // each hive: the flying hours since its last check (the simulated checks are dated from the real day, so only when
  // they fall before the page's yesterday)
  if (ymd(new Date(Date.now() - 20 * 864e5)) <= '2026-12-02') assert.ok(/Checked [^·]+ · [^·]+ · [\d,]+ flying hours? since/.test(await txt('#content')), await txt('#content'));
  await p.click('#allBtn'); await p.click('[data-station="arboretum"]'); await p.click('[data-arbv="glance"]');
  await until(async () => !!(await p.$('.atm-gl')), 8000, 'the season on QUICK GLANCE');
  assert.ok(/^GDD [\d,]+ LAST FROST \d+ [A-Z]{3} FIRST FROST \d+ [A-Z]{3} SOIL 2 IN \d+° RAIN 7 DAYS \d+\.\d IN$/.test(await txt('.atm-gl')), await txt('.atm-gl'));
  assert.deepStrictEqual(await reachIns(p, 'arboretum'), [], 'ARBORETUM borrows the strip on purpose');
  await p.click('.atm-gl'); await p.waitForSelector('#content .atm');

  // ---- the Bridge: FROST WATCH says HARD FREEZE, and THE SEASON SO FAR opens ATMOSPHERICS
  await p.click('[data-screen="bridge"]');
  await until(async () => /Frost tonight/.test(await txt('.rb-alerts')), 10000, 'the Condition names the frost (2.110: SHIP\'S STATUS doesn\'t again)');
  if (!(await p.isVisible('.rb-wxd'))) await p.click('[data-more="env"]');   // the details, a tap away
  await until(async () => /FROST WATCH/.test(await txt('.rb-wxd')), 10000, 'the Bridge\'s weather');
  const low = Math.min(...hourly(dates('2026-12-04', '2026-12-05'), false).time.map((t, i) => ({ t, v: hourly(dates('2026-12-04', '2026-12-05'), false).temperature_2m[i] })).filter(x => x.t >= '2026-12-04T10:00' && x.t <= '2026-12-05T09:00').map(x => x.v));
  assert.ok(low <= 28, 'the invented night is a hard freeze: ' + low);
  assert.ok((await txt('#content')).includes('HARD FREEZE'), 'FROST WATCH: HARD FREEZE');
  await p.click('.rb-wxd [data-act="atmo"]');   // the link is in the weather's details, as the Bridge stays today await p.waitForSelector('#content .atm');

  // ---- phone width: stacked, no sideways scroll
  await p.setViewportSize({ width: 400, height: 860 });
  await p.waitForSelector('.atm-tile');
  assert.ok(await p.evaluate(() => Math.max(document.documentElement.scrollWidth, document.getElementById('content').scrollWidth) <= 400), 'no sideways scroll');
  await p.screenshot({ path: __dirname + '/out/e106-phone.png', fullPage: true });

  assert.deepStrictEqual(errs, []);
  await apmode('on=0');
  console.log('ATMOSPHERICS: reads, SEASON as worked out, YEARS, NEXT 7 DAYS, once a day, the farm place, APIARY, ARBORETUM, the Bridge, phone: ok');
  await b.close();
})().catch(async e => { await apmode('on=0').catch(() => {}); console.error(e); process.exit(1); });
