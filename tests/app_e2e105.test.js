// LISTENING POST on internet relay (2.101; Timothy's stub mockup, 3 Dec). The station directory (Radio Browser) and the
// streams are simulated here; every station is invented. FM by default, nothing read until a state is chosen; then one
// read for the state (state name only, exact match, https streams), AM and FM made from it: only stations with a dial
// frequency, http and internet-only ones left out, one stream per dial place, in dial order. A stream that shares its
// sound draws the waterfall FROM THE STATION'S SOUND; one that doesn't plays plainly with a SIMULATED waterfall; one
// that won't play says so and moves on. SHORTWAVE reads its own list (the tag, and international broadcasters by id),
// DIAL NOT LISTED where a listing doesn't say.
// Leaving keeps it playing with a small bar (STOP there); the lists are read again only after a day; a phone fits.
const { chromium } = require('playwright');
const { reachIns } = require('./lib/classguard');
const assert = require('assert');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const until = require('./lib/explain').until(10000, 150);
const K = 'k'.repeat(64), U = 'http://127.0.0.1:9/macros/s/test/exec';   // no bridge needed: nothing listens there

const TONE = path.join(__dirname, 'out', 'lp-tone.mp3');
fs.mkdirSync(path.dirname(TONE), { recursive: true });
if (!fs.existsSync(TONE)) execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=frequency=700:duration=40', '-f', 'lavfi', '-i', 'sine=frequency=2200:duration=40', '-filter_complex', 'amix=inputs=2', '-ac', '1', '-ar', '22050', '-b:a', '64k', TONE]);
const mp3 = fs.readFileSync(TONE);

const S = (name, tags, url, extra) => Object.assign({ stationuuid: 'id-' + name.replace(/\W+/g, '-').toLowerCase(), name, tags, url, url_resolved: url, codec: 'MP3', bitrate: 64, country: 'The United States Of America', state: 'Kansas' }, extra || {});
const LOCAL = [
  S('Sample Country 97.7', 'country,sample', 'https://stream.test/private'),
  S('KAAA 89.3 Sample Public Radio', 'news,classical', 'https://stream.test/cors'),
  S('Sample Country 97.7 HD', 'country', 'https://stream.test/cors'),          // the same dial place: the first one wins
  S('Sample Jazz 104.9', 'jazz', 'https://stream.test/broken'),
  S('Sample Internet Only', 'lounge', 'https://stream.test/cors'),               // no dial: left out
  S('Sample Plain 101.1', 'rock', 'http://stream.test/cors'),                    // http: can't play on an HTTPS page
  S('WSMP 1010 Sample News', 'news,talk', 'https://stream.test/cors'),
  S('Sample Talk 1360 AM', 'talk', 'https://stream.test/cors'),
  S('Sample 1000 Hits', 'pop', 'https://stream.test/cors'),                      // a number, but no AM and no call sign
];
const SW = [
  S('Sample Shortwave 9395 kHz', 'shortwave,variety', 'https://stream.test/cors'),
  S('Sample World Radio', 'shortwave,talk', 'https://stream.test/cors'),
  S('Sample Planet 7.490 MHz', 'shortwave,eclectic', 'https://stream.test/cors'),
];
const BROADCASTERS = [S('Sample World Service', 'news,world', 'https://stream.test/cors', { lastcheckok: 1 }), S('Sample Gone Service', 'news', 'https://stream.test/cors', { lastcheckok: 0 })];

(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  const reads = [];
  await ctx.route('https://*.api.radio-browser.info/**', r => {
    const u = new URL(r.request().url()); reads.push(u);
    const body = u.pathname.endsWith('/byuuid') ? (u.searchParams.get('uuids').split(',').length === 7 ? BROADCASTERS : []) : u.searchParams.get('tag') === 'shortwave' ? SW : u.searchParams.get('state') === 'Kansas' ? LOCAL : [];
    r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(body) });
  });
  await ctx.route('https://stream.test/**', async r => {
    const p = new URL(r.request().url()).pathname;
    if (p === '/broken') return r.fulfill({ status: 404, body: 'gone' });
    // A stream that keeps its sound private: a fulfilled route gets past the browser's CORS check, so the cross-origin
    // request (the analyser's element, the one sending Origin) is refused here, as a real server without the header is refused by the browser.
    if (p === '/private' && (await r.request().allHeaders()).origin) return r.fulfill({ status: 403, body: 'no cors' });
    r.fulfill({ status: 200, contentType: 'audio/mpeg', headers: p === '/cors' ? { 'Access-Control-Allow-Origin': '*' } : {}, body: mp3 });
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, u]) => { localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: u, key: k })); localStorage.setItem('tos.briefoff.v1', 'true'); }, [K, U]);
  await p.reload(); await p.waitForSelector('#allBtn');
  const txt = async sel => (await p.innerText(sel)).replace(/\s+/g, ' ').trim();
  const scr = () => p.$eval('#lpScr', s => ({ src: s.dataset.src, label: s.querySelector('#lpSrc').textContent }));
  const rows = () => p.$$eval('.lp-st', bs => bs.map(x => x.querySelector('b').textContent + ' ' + x.querySelector('span').firstChild.textContent.trim()));

  // ---- in SCIENCE, FM first, nothing read until a state is chosen
  await p.click('#allBtn');
  assert.ok((await txt('.st-group:has([data-station="listening"]) .phead h2')) === 'SCIENCE', 'in the SCIENCE group');
  await p.click('[data-station="listening"]'); await p.waitForSelector('#content .lp');
  assert.strictEqual(await txt('#eyebrow'), 'LOCAL RECEIVER OFFLINE · INTERNET RELAY');
  assert.strictEqual(await txt('#title'), 'LISTENING POST');
  assert.strictEqual(await p.getAttribute('[data-lpband="fm"]', 'aria-pressed'), 'true');
  assert.ok((await txt('#lpList')).includes('Choose your state to list its FM stations.'), await txt('#lpList'));
  assert.strictEqual(reads.length, 0, 'nothing sent before a state is chosen');
  assert.strictEqual((await scr()).label, 'NO STATION');

  // ---- the state: one read, its name only, exact; FM in dial order, the odd ones left out
  await p.selectOption('#lpState', 'Kansas');
  await until(async () => (await p.locator('.lp-st').count()) === 3, 8000, 'the FM list');
  assert.strictEqual(reads.length, 1);
  const q = reads[0].searchParams;
  assert.deepStrictEqual([q.get('countrycode'), q.get('state'), q.get('stateExact'), q.get('is_https'), q.get('hidebroken')], ['US', 'Kansas', 'true', 'true', 'true'], reads[0].href);
  assert.ok(!/lat|long|geo/i.test(reads[0].search), 'no coordinates, only the state');
  assert.deepStrictEqual(await rows(), ['89.3 KAAA 89.3 Sample Public Radio', '97.7 Sample Country 97.7', '104.9 Sample Jazz 104.9']);

  // ---- a station that shares its sound: the waterfall from it, the meter moving
  await p.click('.lp-st:has-text("KAAA")');
  await until(async () => (await scr()).src === 'sound', 10000, 'playing, read through the analyser');
  assert.strictEqual((await scr()).label, "FROM THE STATION'S SOUND");
  assert.deepStrictEqual([await txt('#lpDial'), await txt('.lp-dial span')], ['89.3', 'MHZ']);
  assert.strictEqual(await txt('[data-lp="play"]'), 'STOP');
  await until(async () => +(await p.getAttribute('#lpMeter', 'data-level')) > 0, 5000, 'the meter reads the sound');
  await p.waitForTimeout(1500);
  await p.screenshot({ path: __dirname + '/out/listening-sound.png' });
  assert.deepStrictEqual(await reachIns(p, 'listening'), [], 'no rule from elsewhere reaches into the LISTENING POST (B2)');

  // ---- one that keeps its sound private: plays plainly, SIMULATED
  await p.click('.lp-st:has-text("Sample Country")');
  await until(async () => (await scr()).src === 'simulated', 12000, 'simulated');
  assert.strictEqual((await scr()).label, 'SIMULATED · THIS STREAM KEEPS ITS SOUND PRIVATE');
  assert.ok((await txt('.lp-now')).includes("doesn't let Bridge read its sound"));

  // ---- SEEK onto one that won't play: said, and on to the next that does
  await p.click('[data-lp="next"]');
  await until(async () => (await txt('#toast')).includes("Sample Jazz 104.9 won't play here. Trying KAAA 89.3 Sample Public Radio."), 10000, 'the broken one skipped');
  await until(async () => (await scr()).src === 'sound' && (await txt('#lpDial')) === '89.3', 10000, 'on to 89.3');

  // ---- AM: kHz, the call sign rule
  await p.click('[data-lpband="am"]');
  assert.deepStrictEqual(await rows(), ['1010 WSMP 1010 Sample News', '1360 Sample Talk 1360 AM']);
  assert.strictEqual(reads.length, 1, 'AM came from the same read');
  await p.click('.lp-st:has-text("WSMP")');
  await until(async () => (await txt('.lp-dial span')) === 'KHZ' && (await txt('#lpDial')) === '1010', 5000, 'the AM dial');

  // ---- SHORTWAVE: its own read, dial in MHz, DIAL NOT LISTED where unknown
  await p.click('[data-lpband="sw"]');
  await until(async () => (await p.locator('.lp-st').count()) === 4, 8000, 'the shortwave list');
  assert.strictEqual(reads.length, 3, 'the tag and the broadcasters');
  assert.ok(reads.some(u => u.searchParams.get('tag') === 'shortwave') && reads.some(u => /\/byuuid$/.test(u.pathname)));
  assert.strictEqual(await p.locator('#lpState').count(), 0, 'no state for shortwave');
  assert.deepStrictEqual(await rows(), ['7.490 Sample Planet 7.490 MHz', '9.395 Sample Shortwave 9395 kHz', '· Sample World Radio', '· Sample World Service']);
  await p.click('.lp-st:has-text("Sample World Radio")');
  await until(async () => (await txt('#lpDial')) === 'DIAL NOT LISTED', 5000, 'no dial');

  // ---- playing on around Bridge: the small bar, STOP there
  await p.click('#allBtn'); await p.click('[data-station="today"]');
  await until(async () => p.isVisible('#lpMini'), 5000, 'the small bar');
  assert.ok((await txt('#lpMini')).startsWith('Sample World Radio INTERNET RELAY'), await txt('#lpMini'));
  assert.ok(await p.evaluate(() => document.body.classList.contains('lp-pad')));
  await p.screenshot({ path: __dirname + '/out/listening-mini.png' });
  await p.click('#lpMini [data-lpm="stop"]');
  await until(async () => !(await p.isVisible('#lpMini')), 4000, 'stopped');
  assert.deepStrictEqual(JSON.parse(await p.evaluate(() => localStorage.getItem('tos.lp.v1'))), { state: 'Kansas', band: 'sw', last: 'id-sample-world-radio' });

  // ---- back again: no new read within a day; a day later, read again
  await p.click('#allBtn'); await p.click('[data-station="listening"]'); await p.waitForSelector('#content .lp');
  await p.waitForTimeout(400);
  assert.strictEqual(reads.length, 3, 'kept for the day');
  assert.strictEqual(await txt('#lpDial'), 'DIAL NOT LISTED', 'the last station waits on the dial');
  await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('tos.lpdir.v1')); d.sw.at -= 2 * 864e5; d.local.at -= 2 * 864e5; localStorage.setItem('tos.lpdir.v1', JSON.stringify(d)); });
  await p.reload(); await p.waitForSelector('#allBtn');
  await p.click('#allBtn'); await p.click('[data-station="listening"]');
  await until(async () => reads.length === 5, 5000, 'read again after a day');
  await p.click('[data-lpband="fm"]');
  await until(async () => reads.length === 6, 5000, 'and the state list too');

  // ---- a phone: stacked, no sideways scroll
  await p.setViewportSize({ width: 400, height: 860 }); await p.waitForTimeout(300);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 400), 'no sideways scroll');
  await p.screenshot({ path: __dirname + '/out/listening-phone.png', fullPage: true });

  assert.deepStrictEqual(errs, []);
  await b.close();
  console.log('LISTENING POST: SCIENCE, state read, AM/FM/SW lists, sound, simulated, broken skipped, the small bar, kept a day, phone: ok');
})().catch(e => { console.error(e); process.exit(1); });
