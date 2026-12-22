// PROFILE SYNC waits for the Lounge (2.109.1; Timothy, 6 Dec: a sit was cut short 2.5 minutes in by "Updated from
// MOBILE"). PROFILE SYNC restarts the app to apply a setting another iPad changed, once the iPad has been left alone
// for 45 seconds. A sit is exactly that, and its check didn't know the Lounge. Here HUB (simulated on :8105, every
// setting invented) is mid-sit when MOBILE's change arrives: the value is kept at once, the ERROR LOG notes what came
// and when MOBILE made it (not as trouble), the sit runs to its end with no restart, and only afterwards does the app
// restart, on the Lounge rather than the start screen, naming what changed. The page clock is installed and moved by hand.
const { chromium } = require('playwright');
const { lane, P8105 } = require('./lib/lane');
const assert = require('assert');
const until = require('./lib/explain').until(10000, 150);
const K = 'k'.repeat(64), U = 'http://127.0.0.1:' + P8105 + '/macros/s/test/exec', B = U + '?key=' + K;
const T0 = new Date('2026-12-06T19:30:00-06:00').getTime();
const MOB_AT = T0 - 5 * 36e5;   // MOBILE changed it hours ago
const txt = async (p, sel) => (await p.innerText(sel)).replace(/\s+/g, ' ').trim();
const prof = q => fetch(B + '&action=profmode&' + q).then(r => r.json());
const post = body => fetch(U, { method: 'POST', body: JSON.stringify(Object.assign({ key: K }, body)) }).then(r => r.json());

(async () => {
  await prof('cap=1&reset=1');
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  await lane(ctx);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  let loads = 0; p.on('load', () => { loads++; });
  await p.clock.install({ time: T0 });
  // Five frames a second, not sixty: eight minutes are played by hand here, and each simulated frame cost about 4 ms, so
  // the test took 107 to 127 s and ran into run.sh's 180 s on a slow runner (22 Dec). The sit, its end and the restart run on the clock.
  await p.addInitScript(() => { window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 200); window.cancelAnimationFrame = id => clearTimeout(id); });
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, u]) => {
    localStorage.clear(); sessionStorage.clear();
    localStorage.setItem('tos.conn.v1', JSON.stringify({ url: u, key: k }));
    localStorage.setItem('tos.sfx.v1', JSON.stringify('off')); localStorage.setItem('tos.standby.v1', '30');
    localStorage.setItem('tos.start.v1', JSON.stringify('bridge')); localStorage.setItem('tos.pins.v1', JSON.stringify(['today', 'lounge']));
    localStorage.setItem('tos.lounge.v1', JSON.stringify({ len: 5, br: 'box', snd: 'none', bell: 'none', win: 'stars', voice: 'off' }));
    localStorage.setItem('tos.profile.v1', JSON.stringify({ on: true, name: 'HUB', paused: false, at: {}, by: {}, sent: {}, off: {}, h: {}, last: 0, rev: 0 }));
  }, [K, U]);
  await p.reload();
  const run = async ms => { for (let t = 0; t < ms; t += 1000) { const n = loads; await p.clock.runFor(Math.min(1000, ms - t)); await new Promise(r => setTimeout(r, 10)); if (loads !== n) return true; } return false; };
  await until(async () => (await p.locator('[data-screen="lounge"].nav').count()) === 1, 10000, 'the pin');
  await run(3000);
  const L0 = loads;

  // ---- a five-minute sit; a minute in, untouched, MOBILE's change arrives
  await p.click('[data-screen="lounge"].nav'); await p.waitForSelector('#obWin');
  await p.click('[data-obact="begin"]');
  assert.strictEqual(await run(60000), false);
  await post({ action: 'profileput', items: { 'tos.hiverhythm.v1': { v: { active: 12, shoulder: 21, winter: 30 }, at: MOB_AT, by: 'MOBILE' } } });
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));   // coming back to the app syncs
  await until(async () => (await p.evaluate(() => JSON.parse(localStorage.getItem('tos.hiverhythm.v1') || 'null'))) !== null, 10000, 'MOBILE\'s value kept at once');
  assert.deepStrictEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('tos.hiverhythm.v1'))), { active: 12, shoulder: 21, winter: 30 });

  // ---- P3: the ERROR LOG says what came, from whom, when MOBILE made it, and where this iPad was
  const note = (await p.evaluate(() => JSON.parse(localStorage.getItem('tos.errlog.v1') || '[]'))).filter(e => e.s === 'profile');
  assert.strictEqual(note.length, 1, JSON.stringify(note));
  assert.strictEqual(note[0].a, 'Updated from MOBILE'); assert.strictEqual(note[0].m, 'Hive check rhythm');
  assert.ok(note[0].d.includes('tos.hiverhythm.v1') && note[0].d.includes('changed there 2026-12-06 14:30') && note[0].d.includes('open here: lounge'), note[0].d);

  // ---- P1: the sit runs on to its end; no restart under it (before 2.109.1 it restarted here)
  assert.strictEqual(await run(150000), false, 'no restart during the sit');
  assert.ok(await p.$eval('#obWin', e => e.classList.contains('ob-on')), 'still sitting, 3.5 minutes in');
  assert.strictEqual(loads, L0);
  const restarted = await run(5 * 60000);   // the sit ends at 5:00; then 45 s untouched and the next 15 s check
  assert.ok(restarted, 'the change is applied after the sit');

  // ---- P2 and P3: back on the Lounge, the toast names what changed
  await p.waitForSelector('#content > *', { timeout: 15000 });
  await p.clock.runFor(1000);
  await until(async () => /Updated from MOBILE: Hive check rhythm/.test(await p.evaluate(() => document.getElementById('toast').textContent)), 5000, 'the toast names the setting');
  assert.strictEqual(await txt(p, '#title'), 'OBSERVATION LOUNGE', 'opened where it was, not the start screen');
  assert.strictEqual(await p.evaluate(() => sessionStorage.getItem('tos.profscreen')), null, 'used once');

  // ---- the note is not trouble: the ERROR LOG isn't red for it, and it reads under its own name
  await p.click('#status'); await p.waitForSelector('#sec-errlog');
  const eh = await p.$eval('#sec-errlog .phead', e => e.className + ' · ' + e.textContent);
  assert.ok(!/\bbad\b/.test(eh) && !/IN 24 H/.test(eh), eh);
  await p.click('[data-act="errcopy"]').catch(() => {});
  const rep = await p.evaluate(() => document.getElementById('sec-errlog').textContent);
  assert.ok(rep.includes('PROFILE SYNC') || rep.includes('Updated from MOBILE'), rep.slice(0, 300));

  assert.deepStrictEqual(errs, []);
  await b.close();
  await prof('cap=0&reset=1');
  console.log('e2e113 PROFILE SYNC waits for a sit, notes what came, reopens the Lounge: OK');
})().catch(async e => { console.error(e); await prof('cap=0&reset=1').catch(() => {}); process.exit(1); });
