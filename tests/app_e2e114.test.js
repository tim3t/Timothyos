// LISTENING POST: the STATION (2.111; Timothy's station link v1, 14 Dec). Drives Bridge against the real station API
// (pi/stationd.py) run here with invented settings: a temporary log file, a pretend green light (two files), and the
// band report and ISS position read from local files. Not linked: one line and OPEN SYSTEMS. SIMULATE THE STATION shows
// invented readings. SAVE AND TEST links it (and turns the simulation off). Online: vitals, power, bands, hail, the last
// log entries; LOG IT writes to the Pi's own log file in the terminal's format; LIGHTS and BEACON switch the light.
// A wrong token, a station that never answers (3 s) and a stopped station each show offline while the radio plays on.
const { chromium } = require('playwright');
const { reachIns } = require('./lib/classguard');
const assert = require('assert');
const fs = require('fs'), path = require('path'), http = require('http'), { spawn, execFileSync } = require('child_process');
const until = require('./lib/explain').until(10000, 150);
const K = 'k'.repeat(64), U = 'http://127.0.0.1:9/macros/s/test/exec';   // no Google bridge needed
const PORT = 8131, HANG = 8132, ST = 'http://127.0.0.1:' + PORT;

// ---- the station's files, all invented
const D = path.join(__dirname, 'out', 'station-e114');
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(path.join(D, 'led'), { recursive: true });
const TOKEN = 'test-token-' + 'x'.repeat(40);
fs.writeFileSync(path.join(D, 'token'), TOKEN + '\n');
fs.writeFileSync(path.join(D, 'led', 'trigger'), 'none rc-feedback [mmc0] timer heartbeat');
fs.writeFileSync(path.join(D, 'led', 'brightness'), '0');
fs.writeFileSync(path.join(D, 'log.txt'), 'Stardate 2026.340 09:00 | First entry. Station commissioned.\nStardate 2026.347 21:04 | Sample mast up, guy lines set.\n');
fs.writeFileSync(path.join(D, 'solar.xml'), '<solar><solardata><solarflux>142</solarflux><aindex>8</aindex><kindex>2</kindex><sunspots>96</sunspots><calculatedconditions>' +
  '<band name="80m-40m" time="day">Fair</band><band name="80m-40m" time="night">Good</band><band name="12m-10m" time="day">Fair</band><band name="12m-10m" time="night">Poor</band></calculatedconditions></solardata></solar>');
fs.writeFileSync(path.join(D, 'iss.json'), JSON.stringify({ latitude: 10.0, longitude: 20.0, altitude: 418.2, velocity: 27580.4, visibility: 'eclipsed' }));
fs.writeFileSync(path.join(D, 'station.conf'), ['PORT=' + PORT, 'ORIGINS=https://tim3t.github.io,http://localhost:8080', 'LOG_FILE=' + path.join(D, 'log.txt'), 'LED=' + path.join(D, 'led'),
  'BANDS_URL=file://' + path.join(D, 'solar.xml'), 'ISS_URL=file://' + path.join(D, 'iss.json'), 'LAT=10.5', 'LON=20.5', 'NAME=sample-post', 'VCGENCMD=' + path.join(D, 'vcgencmd'), 'THERMAL=' + path.join(D, 'temp')].join('\n'));
fs.writeFileSync(path.join(D, 'temp'), '48200\n');
fs.writeFileSync(path.join(D, 'vcgencmd'), '#!/bin/sh\necho throttled=0x50000\n'); fs.chmodSync(path.join(D, 'vcgencmd'), 0o755);
const env = Object.assign({}, process.env, { STATION_CONF: path.join(D, 'station.conf'), STATION_TOKEN_FILE: path.join(D, 'token') });
let pi = null;
const startPi = async () => {
  pi = spawn('python3', [path.join(__dirname, '..', 'pi', 'stationd.py')], { env, stdio: 'ignore' });
  await until(() => new Promise(res => http.get(ST + '/v1/status', r => { r.resume(); res(r.statusCode === 401); }).on('error', () => res(false))), 8000, 'the station API is up');
};
const stopPi = () => new Promise(res => { if (!pi) return res(); pi.once('exit', () => res()); pi.kill(); pi = null; });
// a station that takes the call and never answers
const hang = http.createServer(() => {}).listen(HANG, '127.0.0.1');

const S = (name, url) => ({ stationuuid: 'id-' + name.replace(/\W+/g, '-').toLowerCase(), name, tags: 'news', url, url_resolved: url, codec: 'MP3', bitrate: 64, country: 'The United States Of America', state: 'Kansas' });
const TONE = path.join(__dirname, 'out', 'lp-tone.mp3');
if (!fs.existsSync(TONE)) execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=700:duration=40', '-ac', '1', '-ar', '22050', '-b:a', '64k', TONE]);
const mp3 = fs.readFileSync(TONE);

(async () => {
  await startPi();
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  await ctx.route('https://*.api.radio-browser.info/**', r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(new URL(r.request().url()).searchParams.get('state') === 'Kansas' ? [S('KSMP 89.3 Sample Public Radio', 'https://stream.test/cors')] : []) }));
  await ctx.route('https://stream.test/**', r => r.fulfill({ status: 200, contentType: 'audio/mpeg', headers: { 'Access-Control-Allow-Origin': '*' }, body: mp3 }));
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, u]) => { localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: u, key: k })); localStorage.setItem('tos.briefoff.v1', 'true'); localStorage.setItem('tos.lp.v1', JSON.stringify({ state: 'Kansas', band: 'fm', last: '' })); }, [K, U]);
  await p.reload(); await p.waitForSelector('#allBtn');
  const txt = async sel => (await p.innerText(sel)).replace(/\s+/g, ' ').trim();
  const open = async () => { await p.click('#allBtn'); await p.click('[data-station="listening"]'); await p.waitForSelector('#content .lp .lps'); };
  const status = () => txt('#lpsSt');

  // ---- not linked: one line, the radio as before
  await open();
  assert.ok((await txt('.lps')).startsWith('STATION NOT LINKED'), await txt('.lps'));
  assert.strictEqual(await txt('#eyebrow'), 'LOCAL RECEIVER OFFLINE · INTERNET RELAY');
  await p.waitForSelector('[data-lpst]'); await p.click('[data-lpst]');
  await until(async () => /sound|simulated/.test(await p.$eval('#lpScr', s => s.dataset.src)), 10000, 'the radio plays');
  await p.click('[data-lps="sys"]');
  await p.waitForSelector('#sec-lps:not([hidden])');
  assert.ok((await txt('#sec-lps .phead')).includes('OFF'), 'not set: OFF, no yellow nag');
  assert.ok(!/\bNOT SET\b/.test(await txt('#sec-lps .phead')));

  // ---- SIMULATE THE STATION: invented readings in the panel
  await p.click('[data-act="lpssim"]');
  assert.ok((await txt('#sec-lps')).includes('SIMULATE THE STATION: ON'));
  await open();
  await until(async () => (await status()).startsWith('SIMULATED'), 5000, 'the simulated station answers');
  assert.strictEqual(await txt('#eyebrow'), 'STATION SIMULATED · INTERNET RELAY');
  assert.ok((await txt('.lps-row3')).includes('SFI 142'), 'simulated bands');
  await p.fill('#lpsNew', 'A simulated entry.'); await p.click('[data-lps="log"]');
  await until(async () => (await txt('.lps-lg')).includes('A simulated entry.'), 5000, 'the simulated log takes it');
  assert.ok(!fs.readFileSync(path.join(D, 'log.txt'), 'utf8').includes('simulated'), 'the simulation never reaches the station');

  // ---- SAVE AND TEST: linked, the simulation turned off
  await p.click('#status'); await p.waitForSelector('#lpsUrl');
  await p.fill('#lpsUrl', 'http://192.168.0.50:8765');   // a LAN address is refused: Bridge can't call http on the home network
  await p.fill('#lpsTok', TOKEN); await p.click('[data-act="lpssave"]');
  assert.ok((await txt('#lpsTest')).startsWith("Use the station's Tailscale address"), await txt('#lpsTest'));
  await p.fill('#lpsUrl', ST + '/'); await p.fill('#lpsTok', TOKEN); await p.click('[data-act="lpssave"]');
  await until(async () => (await txt('#lpsTest')).startsWith('Answered in'), 6000, 'SAVE AND TEST answers');
  const tested = await txt('#lpsTest');
  assert.ok(/sample-post · API 1\.0 · up .* · simulation turned off$/.test(tested), tested);
  assert.ok((await txt('#sec-lps .phead')).includes('LINKED'));
  assert.ok((await txt('#sec-lps')).includes('SIMULATE THE STATION: OFF'));
  assert.ok(!(await txt('#sec-lps')).includes(TOKEN), 'the token is never shown');
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('tos.lpst.v1')));
  assert.strictEqual(saved.url, ST, 'kept without the trailing slash');

  // ---- online: the station's own readings
  await open();
  await until(async () => (await status()).startsWith('ONLINE'), 6000, 'online');
  assert.strictEqual(await txt('#eyebrow'), 'STATION ONLINE · INTERNET RELAY');
  const row3 = await txt('.lps-row3');
  assert.ok(row3.includes('CPU 48.2 °C cool'), row3);
  assert.ok(row3.includes('Healthy now. Since boot: under-voltage, throttled.'), row3);
  assert.strictEqual(await p.getAttribute('.lps-pw', 'class'), 'lps-pw lps-f', 'past trouble reads yellow');
  assert.ok(row3.includes('SFI 142 · SSN 96 · K 2 · A 8') && row3.includes('80-40 M FAIR GOOD') && row3.includes('12-10 M FAIR POOR'), row3);
  assert.ok(row3.includes('ABOVE THE HORIZON') && /RANGE [\d,]+ KM/.test(row3) && row3.includes('ALTITUDE 418 KM') && row3.includes('SPEED 27,580 KM/H'), row3);
  assert.ok(!row3.includes('10.5') && !row3.includes('20.5'), 'the coordinates never reach Bridge');
  let lg = await txt('.lps-lg');
  assert.ok(lg.startsWith('2026.347 21:04 Sample mast up') && lg.includes('2026.340 09:00 First entry.'), 'newest first: ' + lg);
  assert.deepStrictEqual(await reachIns(p, 'listening'), [], 'no rule from elsewhere reaches into the STATION panel (B2)');
  await p.screenshot({ path: path.join(__dirname, 'out', 'station-online.png'), fullPage: true });

  // ---- STATION LOG: plain text to the Pi's own file, in the terminal's format
  await p.click('[data-lps="log"]');
  assert.strictEqual(await txt('#lpsLogErr'), 'Write something first.');
  await p.fill('#lpsNew', 'Sample entry from Bridge.');
  assert.ok((await txt('#lpsCount')).endsWith('25 / 280'), await txt('#lpsCount'));
  await p.press('#lpsNew', 'Enter');
  await until(async () => (await txt('.lps-lg')).includes('Sample entry from Bridge.'), 5000, 'the new entry shows');
  const file = fs.readFileSync(path.join(D, 'log.txt'), 'utf8').trim().split('\n').pop();
  assert.ok(/^Stardate \d{4}\.\d{3} \d{2}:\d{2} \| Sample entry from Bridge\.$/.test(file), file);
  assert.strictEqual(await p.inputValue('#lpsNew'), '', 'the box empties');

  // ---- LIGHTS and BEACON switch the light (two files here)
  await p.click('[data-lpslight="off"]');
  await until(async () => (await p.getAttribute('[data-lpslight="off"]', 'aria-pressed')) === 'true', 4000, 'NIGHT · DARK pressed');
  assert.strictEqual(fs.readFileSync(path.join(D, 'led', 'trigger'), 'utf8'), 'none');
  assert.strictEqual(fs.readFileSync(path.join(D, 'led', 'brightness'), 'utf8'), '1', 'the Pi 5 light is inverted: 1 is dark');
  await p.click('[data-lpslight="on"]');
  await until(async () => (await p.getAttribute('[data-lpslight="on"]', 'aria-pressed')) === 'true', 4000, 'ON pressed');
  assert.strictEqual(fs.readFileSync(path.join(D, 'led', 'trigger'), 'utf8'), 'mmc0');
  await p.click('[data-lps="beacon"]');
  await until(async () => /^BLINKING · \d+ S$/.test(await txt('#lpsBeacon')), 4000, 'the beacon counts down');
  assert.ok(await p.isDisabled('#lpsBeacon'));

  // ---- a wrong token: offline, says why, logged; the radio plays on
  await p.evaluate(st => localStorage.setItem('tos.lpst.v1', JSON.stringify({ url: st, token: 'wrong-token-' + 'y'.repeat(40) })), ST);
  await p.click('[data-lps="refresh"]');
  await until(async () => (await status()).startsWith('OFFLINE'), 6000, 'offline on a wrong token');
  assert.ok((await txt('.lps-offc')).includes('The station refused the token.'));
  assert.ok((await txt('.lps-offc')).includes('LAST HEARD'), 'the last good reading is named');
  assert.strictEqual(await txt('#eyebrow'), 'STATION OFFLINE · INTERNET RELAY');
  assert.ok(/sound|simulated/.test(await p.$eval('#lpScr', s => s.dataset.src)), 'the radio keeps playing');
  assert.ok(await p.evaluate(() => (localStorage.getItem('tos.errlog.v1') || '').includes('"s":"station"')), 'in the ERROR LOG under STATION');

  // ---- a station that never answers: 3 seconds, then offline
  await p.evaluate(([u, t]) => localStorage.setItem('tos.lpst.v1', JSON.stringify({ url: u, token: t })), ['http://127.0.0.1:' + HANG, TOKEN]);
  const t0 = Date.now(); await p.click('[data-lps="refresh"]');
  await until(async () => (await txt('.lps-offc')).includes('No answer within 3 seconds.'), 8000, 'the 3 s limit');
  assert.ok(Date.now() - t0 < 6000, 'gave up in about 3 s');

  // ---- the station stopped, then back
  await p.evaluate(([u, t]) => localStorage.setItem('tos.lpst.v1', JSON.stringify({ url: u, token: t })), [ST, TOKEN]);
  await p.click('[data-lps="refresh"]');
  await until(async () => (await status()).startsWith('ONLINE'), 6000, 'online again');
  await stopPi();
  await p.click('[data-lps="refresh"]');
  await until(async () => (await status()).startsWith('OFFLINE'), 6000, 'offline when stopped');
  assert.ok((await txt('.lps-offc')).includes("Can't reach the station."), await txt('.lps-offc'));
  assert.strictEqual(await txt('[data-lps="refresh"]'), 'TRY AGAIN');
  await p.screenshot({ path: path.join(__dirname, 'out', 'station-offline.png'), fullPage: true });
  await startPi();
  await p.click('[data-lps="refresh"]');
  await until(async () => (await status()).startsWith('ONLINE'), 6000, 'back online');
  assert.ok(/sound|simulated/.test(await p.$eval('#lpScr', s => s.dataset.src)), 'the radio never stopped');

  // ---- portrait and phone: no sideways scroll
  for (const w of [820, 400]) {
    await p.setViewportSize({ width: w, height: 1000 }); await p.waitForTimeout(250);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'fits at ' + w);
  }
  await p.screenshot({ path: path.join(__dirname, 'out', 'station-phone.png'), fullPage: true });

  console.log('errors', errs);
  await b.close(); await stopPi(); hang.close();
})().catch(async e => { console.error(e); await stopPi(); hang.close(); process.exit(1); });
