// HOLODECK REMOTE AND GUIDE (2.57; the guide as channel 0 since 2.95; simulated relay on RELAY_PORT, invented
// channels): the channels fold to one line by default, naming how many, the commercials and anything that needs a look
// (a folder that can't be reached); keypad 0 is the guide, on the TV: the clock, a promo, a row per channel with its
// logo, now and next; more rows than fit roll (a copy follows, hidden from VoiceOver and Tab), a touch holds them for 10
// seconds, a hand scroll goes round both ways, and a programme change redraws its row without starting the roll over; a tap
// on a row tunes to that channel; CH ▲ / ▼ pass through it; GUIDE MUSIC plays a NAS folder on it; at phone width the
// keypad goes to six keys a row, and the page never scrolls sideways.
const { chromium } = require('playwright');
const { quiet } = require('./lib/settle');
const { lane, P8104 } = require('./lib/lane');   // this lane's copy of each simulated server (run.sh)
const assert = require('assert');
const D = __dirname + '/out/', K = 'k'.repeat(64), R = 'http://127.0.0.1:' + (process.env.RELAY_PORT || '8110');
const txt = async (p, sel) => (await p.innerText(sel)).replace(/\s+/g, ' ').trim();
const until = require('./lib/explain').until(10000, 150);   // B3: a timeout says what the page showed

(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  await quiet(ctx);
  await lane(ctx);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, r]) => {
    localStorage.clear();
    localStorage.setItem('tos.conn.v1', JSON.stringify({ url: 'http://127.0.0.1:' + P8104 + '/macros/s/test/exec', key: k })); localStorage.setItem('tos.start.v1', JSON.stringify('bridge'));
    localStorage.setItem('tos.nas.v1', JSON.stringify({ url: r, token: 'relay-test-token' })); localStorage.setItem('tos.pins.v1', JSON.stringify(['today', 'holodeck']));
    const d = Date.now() - 3600e3, dirs = ['Test Channel', 'Test Series', 'Test Network', 'Test Channel', 'Test Series', 'Test Channel', 'Not There'];
    localStorage.setItem('tos.holo.v1', JSON.stringify({ chans: dirs.map((x, i) => ({ id: i + 1, name: 'Sample ' + (i + 1), dir: '/Video/' + x, premiere: d - i * 7000, style: x === 'Test Network' ? 'network' : 'order' })), ch: 1, look: 'clean', muted: true }));
  }, [K, R]);
  await p.reload(); await p.waitForSelector('[data-screen="holodeck"].nav');
  await p.click('[data-screen="holodeck"].nav'); await p.waitForSelector('.hd-arch'); await p.click('[data-hdprog="visual"]'); await p.waitForSelector('#hdNow');

  // ---- the channels, folded by default: one line that still names a problem
  assert.strictEqual(await p.$$eval('.hd-chan', e => e.length), 0);
  assert.strictEqual(await p.getAttribute('[data-hd="chans"]', 'aria-expanded'), 'false');
  await p.waitForFunction(() => /NEEDS A LOOK/.test(document.getElementById('hdCSum').textContent), null, { timeout: 15000 });
  assert.strictEqual(await txt(p, '#hdCSum'), '7 CHANNELS · NO COMMERCIALS · 1 NEEDS A LOOK');
  assert.strictEqual(await p.$('.hd-tg'), null, 'no guide under the TV since 2.95');

  // ---- 2.95: the guide is channel 0, on the TV. Keypad 0: CH 0 GUIDE; TUNE IN: a row per channel, with its logo
  await p.click('[data-hdkey="0"]');
  assert.strictEqual(await txt(p, '#hdLcd'), 'CH 0 GUIDE · ENTER OR WAIT');
  await p.click('[data-hdkey="ok"]');
  assert.strictEqual(await txt(p, '#hdLcd'), 'CH 0 GUIDE');
  assert.ok((await txt(p, '#eyebrow')).endsWith('· CH 0 · GUIDE'));
  assert.strictEqual(await txt(p, '#hdTuneSub'), 'CHANNEL 0 · GUIDE', 'TUNE IN names the guide');
  await p.click('[data-hd="tune"]');
  await p.waitForSelector('#hdGtv .hd-gtr');
  assert.ok((await txt(p, '#eyebrow')).endsWith('· CH 0 · GUIDE · ON AIR'));
  assert.strictEqual(await p.$$eval('#hdGtRoll > .hd-gtr', e => e.length), 7, 'a row per channel');
  assert.strictEqual(await p.$$eval('#hdGtRoll > .hd-gtr .hd-gtn .hd-logo', e => e.length), 7, 'each with its logo');
  await until(async () => /CAN'T REACH THE FOLDER/.test(await txt(p, '#hdGtRoll > .hd-gtr[data-hdg="7"]')), 15000, 'the channel that can\'t be read');
  await until(async () => (await txt(p, '#hdGtRoll > .hd-gtr[data-hdg="3"] .hd-gtw')).length > 2 && /^\d\d:\d\d\s*\S/.test(await txt(p, '#hdGtRoll > .hd-gtr[data-hdg="3"] .hd-gtx')), 20000, 'channel 3: now and next');
  assert.strictEqual(await txt(p, '#hdLive'), 'CH 0 · GUIDE');
  assert.ok(/^\d\d:\d\d [A-Z]{3}, [A-Z]{3} \d+$/.test(await txt(p, '.hd-gtclock')), 'the clock: ' + await txt(p, '.hd-gtclock'));
  await until(async () => /NOW ON \d · SAMPLE \d/.test(await txt(p, '#hdGtPro')), 10000, 'the promo');
  assert.ok((await txt(p, '#hdNow')).startsWith('CH 0 GUIDE'), await txt(p, '#hdNow'));
  assert.ok(await p.$eval('#hdVideo', v => !v.getAttribute('src')), 'no video on the guide');
  await p.waitForTimeout(800);   // past the static of tuning in
  await p.screenshot({ path: D + 'e70-guide.png' });

  // ---- more rows than fit: they roll, a copy follows the last (out of VoiceOver's and Tab's way), a touch holds it
  const roll = () => p.evaluate(() => { const r = document.getElementById('hdGtRoll'), cp = r.querySelector('.hd-gtcopy'); return { roll: r.classList.contains('roll'), held: r.classList.contains('held'), copy: !cp.hidden, rows: cp.querySelectorAll('.hd-gtr').length, hidden: cp.getAttribute('aria-hidden'), tabs: [...cp.querySelectorAll('button')].every(x => x.tabIndex === -1) }; });
  await until(async () => (await roll()).roll, 5000, 'the roll');
  assert.deepStrictEqual(await roll(), { roll: true, held: false, copy: true, rows: 7, hidden: 'true', tabs: true });
  // 2.101.1 (G1, G2): rows redrawn in place as their programmes move on, and the roll carries on through it (it used
  // to start again at channel 1 whenever any row changed, so it never reached the bottom)
  const gst = () => p.evaluate(() => { const l = document.getElementById('hdGtl'); return { y: l.scrollTop, lap: l.querySelector('.hd-gtcopy').offsetTop, max: l.scrollHeight - l.clientHeight }; });
  await p.evaluate(() => { window.__roll = document.getElementById('hdGtRoll'); window.__rows = 0; new MutationObserver(ms => ms.forEach(m => { window.__rows += [...m.addedNodes].filter(n => n.classList && n.classList.contains('hd-gtr')).length; })).observe(window.__roll, { childList: true, subtree: true }); });
  const y0 = (await gst()).y; let last = y0;
  await until(async () => { const s = await gst(); assert.ok(s.y >= last - 0.5, 'the roll never jumps back: ' + last + ' then ' + s.y); last = s.y; return s.y > y0 + 25 && await p.evaluate(() => window.__rows) > 0; }, 25000, 'a row redrawn while the roll carries on');
  assert.ok(await p.evaluate(() => document.getElementById('hdGtRoll') === window.__roll), 'the list itself is never rebuilt for a programme change');

  // G3: a touch holds it for 10 seconds; a hand scroll goes round both ways; then the roll carries on from where he left it
  await p.dispatchEvent('#hdGtl', 'pointerdown', { bubbles: true });
  assert.ok((await roll()).held, 'a touch holds it');
  const { lap, max } = await gst(); assert.ok(max > lap + 10, 'room past the last row: ' + lap + '/' + max);
  await p.$eval('#hdGtl', (l, v) => { l.scrollTop = v; }, lap + 10);
  await until(async () => { const y = (await gst()).y; return y > 0 && y < 40; }, 3000, 'past the last row: channel 1 again');
  await p.$eval('#hdGtl', l => { l.scrollTop = 0; });
  await until(async () => Math.abs((await gst()).y - lap) < 2, 3000, 'above channel 1: the last rows');
  await p.$eval('#hdGtl', (l, v) => { l.scrollTop = v; }, lap - 30);
  const left = (await gst()).y; await p.waitForTimeout(2000);
  assert.ok(Math.abs((await gst()).y - left) < 2, 'held where he left it');
  await until(async () => !(await roll()).held, 12000, 'the hold ends after 10 seconds');
  await until(async () => (await gst()).y < 30, 8000, 'the roll carries on from there, round to channel 1');

  // ---- a tap on a row: that channel, on air; CH ▲ / ▼ pass through the guide
  await p.click('#hdGtRoll > .hd-gtr[data-hdg="3"]');
  await p.waitForFunction(() => { const v = document.getElementById('hdVideo'); return v && /Test Network/.test(decodeURIComponent(v.getAttribute('src') || '')) && v.currentTime > 0; }, null, { timeout: 15000 });
  assert.ok((await txt(p, '#eyebrow')).includes('· CH 3 · SAMPLE 3 · ON AIR'));
  assert.strictEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('tos.holo.v1')).guide), false);
  await p.click('[data-hdkey="1"]'); await p.click('[data-hdkey="ok"]');
  await p.click('[data-hd="down"]');
  await until(async () => (await txt(p, '#eyebrow')).includes('· CH 0 · GUIDE'), 5000, 'below channel 1: the guide');
  await p.click('[data-hd="up"]');
  await until(async () => (await txt(p, '#eyebrow')).includes('· CH 1 · SAMPLE 1'), 5000, 'above the guide: channel 1');
  assert.strictEqual(await p.$$eval('.hd-key', e => e.length), 12);
  await p.click('[data-hd="tune"]');   // off

  // ---- GUIDE MUSIC: a folder of music, played in shuffle on channel 0 (unmuted)
  await p.click('[data-hd="chans"]');
  await p.click('[data-hdopen="gm"]'); await p.click('[data-hd="gmpick"]');
  await p.click('[data-hdpick="/Music"]'); await p.click('[data-hdpick="/Music/Album"]');
  await p.waitForSelector('[data-hd="usegm"]');
  assert.ok(/^USE FOR GUIDE MUSIC · \d+ TRACKS?$/.test(await txt(p, '[data-hd="usegm"]')), await txt(p, '[data-hd="usegm"]'));
  await p.click('[data-hd="usegm"]');
  assert.strictEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('tos.holo.v1')).gmusic), '/Music/Album');
  assert.ok((await txt(p, '.hd-gmrow')).includes('Album · plays on channel 0'));
  const sent0 = await (await fetch(R + '/__stats')).json();
  await p.click('[data-hd="mute"]');   // sound on
  await p.click('[data-hdkey="0"]'); await p.click('[data-hdkey="ok"]'); await p.click('[data-hd="tune"]');
  await until(async () => { const st = await (await fetch(R + '/__stats')).json(); return Object.keys(st.sent).some(k => k.startsWith('/Music/Album/') && (st.sent[k] || 0) > (sent0.sent[k] || 0)); }, 10000, 'the guide music playing from the NAS');
  assert.ok((await txt(p, '#hdNow')).includes('music from Album'));
  await p.click('[data-hd="mute"]');   // muted again
  await p.click('[data-hd="tune"]');   // off
  await p.click('[data-hd="chans"]');   // fold the channels again (the next step opens them)

  // ---- open the channels: today's rows, remembered
  await p.click('[data-hd="chans"]');
  assert.strictEqual(await p.$$eval('.hd-chan', e => e.length), 7);
  assert.ok(await p.isVisible('[data-hd="pick"]') && await p.isVisible('.hd-ads'));
  assert.strictEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('tos.holo.v1')).copen), true);
  // 2.95.1: each row on one line (number, logo, name and summary, +), as before logos came (2.94 broke it: a fourth piece in three columns)
  const rows = await p.$$eval('.hd-chan > .hd-chrow', rs => rs.map(r => { const n = r.querySelector('.hd-n').getBoundingClientRect(), nm = r.querySelector('.hd-nm').getBoundingClientRect(), lg = r.querySelector('.hd-clogo').getBoundingClientRect(); return { h: Math.round(r.getBoundingClientRect().height), same: Math.abs((n.top + n.bottom) / 2 - (lg.top + lg.bottom) / 2) < 12 && nm.left > lg.right && nm.width > 120 }; }));
  assert.ok(rows.length === 7 && rows.every(r => r.h < 90 && r.same), 'rows on one line: ' + JSON.stringify(rows));
  // 2.95.1: neighbours never share a logo's shape or colour (Timothy: too many coloured boxes in a row); names alike, as here, did
  const looks = await p.$$eval('.hd-clogo svg', e => e.map(x => [x.dataset.logo, x.dataset.pal]));
  assert.ok(looks.every((l, i) => !i || (l[0] !== looks[i - 1][0] && l[1] !== looks[i - 1][1] && (i < 2 || (l[0] !== looks[i - 2][0] && l[1] !== looks[i - 2][1])))), 'neighbours differ: ' + JSON.stringify(looks));
  assert.ok(new Set(looks.map(l => l[0])).size >= 5, 'a variety of shapes: ' + JSON.stringify(looks));
  await p.locator('.hd-chans').screenshot({ path: D + 'e70-channels.png' });
  await p.screenshot({ path: D + 'e70-holodeck.png', fullPage: true });

  // ---- phone width: the guide scrolls sideways in its box, the channel column stays; the page doesn't
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no sideways page scroll');
  assert.strictEqual(await p.$eval('.hd-keys', e => getComputedStyle(e).gridTemplateColumns.split(' ').length), 6);
  await p.screenshot({ path: D + 'e70-phone.png', fullPage: true });

  assert.deepStrictEqual(errs, []);
  await b.close();
  console.log('e2e70 HOLODECK remote and guide: OK');
})().catch(e => { console.error(e); process.exit(1); });
