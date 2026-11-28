// HOLODECK sign-off and reception (2.93, H2 + H3; simulated relay, invented files). Each channel goes off air from the
// end of whatever is on at 02:00 until 06:00: the show on at 02:00 finishes (the now panel and the guide still show it),
// then OFF AIR: tuned in, the sign-off card for 12 seconds, then the test pattern with no video loaded; the guide shows
// an OFF AIR block; Standby isn't held off by the test pattern, and turns the TV off; at 06:00 the channel is back. A
// channel change rolls the old picture with static (hd-roll) before the new one. Lengths are set to 10 minutes per
// video, so the schedule is known: the video on at 02:00 started at 02:00 and ends at 02:10.
const { chromium } = require('playwright');
const { lane, P8104 } = require('./lib/lane');
const assert = require('assert');
const until = require('./lib/explain').until(10000, 150);
const K = 'k'.repeat(64), R = 'http://127.0.0.1:' + (process.env.RELAY_PORT || '8110'), T = s => new Date('2026-11-27T' + s + '-06:00');
const txt = async (p, sel) => (await p.innerText(sel)).replace(/\s+/g, ' ').trim();
const tick = async (p, ms) => { for (let t = 0; t < ms; t += 1000) { await p.clock.runFor(Math.min(1000, ms - t)); await new Promise(res => setTimeout(res, 20)); } };

(async () => {
  await fetch(R + '/__reset');
  const files = (await (await fetch(R + '/Video/Test%20Channel/', { headers: { Authorization: 'Bearer relay-test-token' } })).json()).filter(f => /\.webm$/.test(f.name));
  assert.ok(files.length >= 3, 'the sample channel');
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 900 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  await lane(ctx);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: T('02:05:00') });
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, r, port, fl, prem, prem2]) => {
    localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: 'http://127.0.0.1:' + port + '/macros/s/test/exec', key: k }));
    localStorage.setItem('tos.nas.v1', JSON.stringify({ url: r, token: 'relay-test-token' }));
    localStorage.setItem('tos.pins.v1', JSON.stringify(['today', 'holodeck'])); localStorage.setItem('tos.standby.v1', '5');
    const lens = {}; fl.forEach(f => { lens['/Video/Test Channel/' + f.name] = { s: 600, z: f.size }; if (/Satellite Heart/.test(f.name)) lens['/Video/Other Channel/a - b.webm'] = { s: 600, z: f.size }; });   // its one video is a copy of this one
    localStorage.setItem('tos.hololen.v1', JSON.stringify(lens));
    localStorage.setItem('tos.holo.v1', JSON.stringify({ chans: [{ id: 1, name: 'Test Channel', dir: '/Video/Test Channel', premiere: prem }, { id: 2, name: 'Other Channel', dir: '/Video/Other Channel', premiere: prem2 }], ch: 1, look: 'crt', muted: true, level: false, copen: true }));
  }, [K, R, P8104, files, T('00:00:00').getTime(), T('00:00:00').getTime()]);
  await p.reload(); await p.waitForSelector('[data-screen="holodeck"].nav');
  await p.click('[data-screen="holodeck"].nav'); await p.waitForSelector('.hd-arch'); await p.click('[data-hdprog="visual"]'); await p.waitForSelector('#hdNow');
  await tick(p, 2000);

  // ---- 02:05: the video on at 02:00 plays on
  await until(async () => /ON CH 1/.test(await txt(p, '#hdNow')), 8000, 'the now panel');
  assert.ok(/^ON CH 1 (?!OFF AIR).+ 4:5\d left · next: OFF AIR · Back on air at 06:00$/.test(await txt(p, '#hdNow')), 'still on at 02:05, it finishes, then OFF AIR: ' + await txt(p, '#hdNow'));

  // ---- 02:10: off air until 06:00, in the now panel and the guide
  await tick(p, 5 * 60000 + 5000);
  await until(async () => (await txt(p, '#hdNow')).includes('OFF AIR · Back on air at 06:00'), 8000, 'off air');
  const gOff = await p.evaluate(() => [1, 2].map(n => (document.getElementById('hdSum' + n) || {}).title || ''));   // 2.95: each channel's "coming up", where the guide grid showed it
  assert.ok(gOff.every(t => t.split('\n').includes('NOW 02:10–06:00 OFF AIR · Back on air at 06:00')), 'both channels: ' + JSON.stringify(gOff));

  // ---- tuned in: the sign-off card, then the test pattern; no video
  await p.click('#hdPower'); await tick(p, 1000);
  await until(async () => (await txt(p, '#hdOff')).includes('has ended its broadcast day. Programming returns at 06:00.'), 8000, 'the sign-off card');
  assert.ok((await txt(p, '#hdOff')).includes('CH 1 TEST CHANNEL has ended') && await p.$eval('#hdOff', e => !!e.querySelector('.hd-logo')), await txt(p, '#hdOff'));   // 2.94: with its logo
  assert.strictEqual(await p.$eval('#hdVideo', v => v.getAttribute('src')), null, 'no video loaded');
  assert.ok((await txt(p, '#hdLive')).includes('OFF AIR'));
  await tick(p, 12000);
  await until(async () => (await txt(p, '#hdOff')).includes('OFF AIR CH 1 · BACK AT 06:00'), 8000, 'the test pattern');
  assert.strictEqual(await p.locator('.hd-tp .hd-tpb i').count(), 7, 'the bars');
  await p.screenshot({ path: __dirname + '/out/holodeck-testpattern.png' });

  // ---- H2: a channel change rolls the picture with static, then the other channel (also off air)
  await p.click('[data-hdkey="2"]'); await p.click('[data-hdkey="ok"]');
  await until(async () => p.evaluate(() => document.getElementById('hdScreen').classList.contains('hd-roll')), 3000, 'the roll');
  await tick(p, 1500);
  assert.ok(!(await p.evaluate(() => document.getElementById('hdScreen').classList.contains('hd-roll'))), 'and it settles');
  await until(async () => (await txt(p, '#hdOff')).includes('CH 2'), 8000, 'channel 2, off air too');

  // ---- 06:00: back on air, the video where the clock says
  await p.clock.setSystemTime(T('06:00:02'));   // the night passes (without running every timer of four hours)
  await tick(p, 3000);
  await until(async () => (await p.$eval('#hdVideo', v => v.getAttribute('src') || '')).includes('/Video/Other%20Channel/'), 10000, 'a video again at 06:00');
  assert.ok(await p.$eval('#hdOff', e => e.hidden), 'the test pattern gone');

  // ---- Standby: the test pattern doesn't hold it off, and the TV goes off first (2:30 tonight, 5-minute Standby)
  await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('tos.holo.v1')); c.ch = 1; localStorage.setItem('tos.holo.v1', JSON.stringify(c)); });
  await p.clock.setSystemTime(T('02:30:00').getTime() + 86400e3);
  await p.reload(); await p.waitForSelector('[data-screen="holodeck"].nav');
  await p.click('[data-screen="holodeck"].nav'); await p.click('[data-hdprog="visual"]'); await p.waitForSelector('#hdPower');
  await tick(p, 2000); await p.click('#hdPower');
  await until(async () => !(await p.$eval('#hdOff', e => e.hidden)), 8000, 'off air');
  await tick(p, 6 * 60000);
  await until(async () => p.evaluate(() => !!document.querySelector('#standby:not([hidden]), .sb-tm')), 10000, 'Standby');
  assert.ok(await p.evaluate(() => { const v = document.getElementById('hdVideo'); return !v || !v.getAttribute('src'); }), 'the TV went off');

  assert.deepStrictEqual(errs, []);
  await b.close();
  console.log('HOLODECK sign-off and reception: finishes, OFF AIR, sign-off card, test pattern, roll, back at 06:00, Standby: ok');
})().catch(e => { console.error(e); process.exit(1); });
