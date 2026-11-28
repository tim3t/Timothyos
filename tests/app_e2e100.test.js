// HOLODECK idents and logos (2.94, H1 + H8; simulated relay, invented files). Each channel has a logo made from its
// name (the same every time, different between channels), in the channel list, the guide and the sign-off; after
// tuning in it shows in the corner for a few seconds, then goes. Over a programme's last seconds, when another
// programme follows, the ident: YOU'RE WATCHING, the channel's name, UP NEXT; on a channel of short videos at most every
// 30 minutes. The test videos are a few seconds long, so tuning in lands near a video's end.
const { chromium } = require('playwright');
const { lane, P8104 } = require('./lib/lane');
const { reachIns } = require('./lib/classguard');
const assert = require('assert');
const until = require('./lib/explain').until(10000, 150);
const K = 'k'.repeat(64), R = 'http://127.0.0.1:' + (process.env.RELAY_PORT || '8110'), T = s => new Date('2026-11-27T' + s + '-06:00');
const txt = async (p, sel) => (await p.innerText(sel)).replace(/\s+/g, ' ').trim();
const tick = async (p, ms) => { for (let t = 0; t < ms; t += 500) { await p.clock.runFor(Math.min(500, ms - t)); await new Promise(res => setTimeout(res, 20)); } };

(async () => {
  await fetch(R + '/__reset');
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 900 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  await lane(ctx);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: T('14:05:00') });
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, r, port, prem]) => {
    localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: 'http://127.0.0.1:' + port + '/macros/s/test/exec', key: k }));
    localStorage.setItem('tos.nas.v1', JSON.stringify({ url: r, token: 'relay-test-token' }));
    localStorage.setItem('tos.pins.v1', JSON.stringify(['today', 'holodeck']));
    localStorage.setItem('tos.holo.v1', JSON.stringify({ chans: [{ id: 1, name: 'Neon Harbor', dir: '/Video/Test Channel', premiere: prem }, { id: 2, name: 'Saturday Matinee', dir: '/Video/Other Channel', premiere: prem }], ch: 1, look: 'crt', muted: true, level: false, copen: true }));
  }, [K, R, P8104, T('00:00:00').getTime()]);
  await p.reload(); await p.waitForSelector('[data-screen="holodeck"].nav');
  await p.click('[data-screen="holodeck"].nav'); await p.waitForSelector('.hd-arch'); await p.click('[data-hdprog="visual"]'); await p.waitForSelector('#hdNow');

  // ---- H8: a logo per channel, from its name: the same each time, different between channels
  await until(async () => (await p.locator('.hd-clogo svg').count()) === 2, 8000, 'the logos in the channel list');
  const logos = await p.$$eval('.hd-clogo', n => n.map(x => x.innerHTML));
  assert.notStrictEqual(logos[0], logos[1], 'each channel its own');
  assert.ok(/aria-label="Neon Harbor logo"/.test(logos[0]) && /<text /.test(logos[0]), logos[0].slice(0, 200));
  assert.ok((await p.locator('.hd-glogo svg').count()) >= 2, 'in the guide too');
  await p.reload(); await p.waitForSelector('[data-screen="holodeck"].nav'); await p.click('[data-screen="holodeck"].nav'); await p.click('[data-hdprog="visual"]');
  await until(async () => (await p.locator('.hd-clogo svg').count()) === 2, 8000, 'the logos again');
  assert.deepStrictEqual(await p.$$eval('.hd-clogo', n => n.map(x => x.innerHTML)), logos, 'the same after a reload');
  assert.ok(await p.evaluate(() => document.fonts.check('700 20px Bungee') || [...document.fonts].some(f => /Bungee|Righteous|Monoton|Playfair/.test(f.family))), 'the logo faces are with the app');

  // ---- tuning in: the logo in the corner, then gone
  await until(async () => !(await p.isDisabled('#hdPower')), 15000, 'ready to tune in');
  await p.click('#hdPower');
  // the test videos are a few seconds long and play in real time while the page's clock is held: paused at once, before
  // the clock moves (the app looks at the end of a video only on its ticks), so no ident comes before the test asks
  await until(async () => p.$eval('#hdVideo', v => isFinite(v.duration) && v.duration > 1), 8000, 'a video on screen');
  await p.evaluate(() => { const v = document.getElementById('hdVideo'); v.pause(); v.currentTime = .5; });
  await tick(p, 1500);
  await until(async () => p.evaluate(() => { const l = document.getElementById('hdLBug'); return !!l && l.classList.contains('on') && /Neon Harbor logo/.test(l.innerHTML); }), 8000, 'the corner logo');

  // ---- H1: the ident over the programme's last seconds. The test videos are a few seconds long and play in real time
  // while the page's clock is held, so the video is paused and placed by hand
  const place = (fromEnd) => p.evaluate(f => { const v = document.getElementById('hdVideo'); v.pause(); v.currentTime = Math.max(0, v.duration - f); }, fromEnd);
  const first = await p.$eval('#hdVideo', v => v.getAttribute('src'));
  await place(6.8); await tick(p, 1000);
  assert.ok(await p.$eval('#hdIdent', e => e.hidden), 'not before the last six seconds');
  await place(3); await tick(p, 1000);
  await until(async () => { await tick(p, 500); return !(await p.$eval('#hdIdent', e => e.hidden)); }, 8000, 'the ident');
  const id = await txt(p, '#hdIdent');
  assert.ok(/YOU'RE WATCHING NEON HARBOR UP NEXT \S/.test(id), id);
  assert.ok(await p.$eval('#hdIdent', e => !!e.querySelector('.hd-logo')), 'with its logo');
  assert.ok(!(await p.evaluate(() => document.getElementById('hdLBug').classList.contains('on'))), 'the corner logo steps aside');
  await new Promise(res => setTimeout(res, 1200));   // its fade-in runs on real time
  assert.ok(await p.evaluate(() => [...document.querySelectorAll('#hdIdent .hd-idtx, #hdIdent > .hd-logo')].every(e => getComputedStyle(e).opacity === '1' && e.getBoundingClientRect().width > 40)), 'the ident\'s logo and words show');
  await p.screenshot({ path: __dirname + '/out/holodeck-ident.png' });
  assert.deepStrictEqual(await reachIns(p, 'holodeck'), [], 'no rule from elsewhere reaches into HOLODECK (B2)');
  // a channel of short videos: the next one ends without an ident (at most every 30 minutes)
  await p.evaluate(() => { const v = document.getElementById('hdVideo'); v.currentTime = v.duration - .2; v.play().catch(() => {}); });
  await until(async () => { await tick(p, 250); return (await p.$eval('#hdVideo', v => v.getAttribute('src'))) !== first; }, 10000, 'the next video');
  await until(async () => p.$eval('#hdVideo', v => isFinite(v.duration) && v.duration > 1), 8000, 'its length');
  await place(3); await tick(p, 2000);
  assert.ok(await p.$eval('#hdIdent', e => e.hidden), 'not on every short video');

  // ---- the sign-off card and test pattern carry the logo
  await p.click('#hdPower');
  await p.clock.setSystemTime(T('02:30:00').getTime() + 86400e3); await tick(p, 1500);
  await p.click('#hdPower'); await tick(p, 1500);
  await until(async () => p.evaluate(() => !!document.querySelector('#hdOff .hd-logo')), 8000, 'the logo off air');

  assert.deepStrictEqual(errs, []);
  await b.close();
  console.log('HOLODECK idents and logos: logos per channel, the corner logo, the ident, not every short video, off air: ok');
})().catch(e => { console.error(e); process.exit(1); });
