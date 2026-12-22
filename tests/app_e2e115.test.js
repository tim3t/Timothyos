// OBSERVATION LOUNGE: the detailed window (2.115, D104; js/src/41, WebGL 2; simulated bridge on :8105, invented). The
// test browser draws in software, which the app leaves to the older window (e101 to e103 cover that), so here it is told
// the chip is an iPad's. Idle: stars only. OBSERVE: the first wonder after a minute, named, and it moves; then 3 to 5
// minutes of stars. A sit lets a close one go and brings its own, wider. STARS ONLY, leaving. The chip taken back: a new
// canvas, and after three times the older window with a line in the ERROR LOG. The shaders keep to the safe forms
// (a power of a number below zero drew the galaxy as black squares on the iPad, 22 Dec).
const { chromium } = require('playwright');
const { lane, P8105 } = require('./lib/lane');
const { reachIns } = require('./lib/classguard');
const assert = require('assert'), fs = require('fs'), path = require('path');
const until = require('./lib/explain').until(10000, 150);
const K = 'k'.repeat(64), U = 'http://127.0.0.1:' + P8105 + '/macros/s/test/exec', B = U + '?key=' + K;

// ---- the shaders: every power and root through pw() and rt(), every texture read inside a loop at a stated sharpness
const src = fs.readFileSync(path.join(__dirname, '../js/src/41-lounge-window.js'), 'utf8'), glsl = src.slice(src.indexOf('function obShaders'), src.indexOf('function obEngine'));
assert.strictEqual((glsl.match(/\bpow\(/g) || []).length, 2, 'pow( only inside pw(): use pw(), a number below zero is not a number on the iPad');
assert.strictEqual((glsl.match(/\bsqrt\(/g) || []).length, 2, 'sqrt( only inside rt()');
assert.strictEqual((glsl.match(/o=mix\(ok\(texelFetch\(uPrev[^;]*ok\(r\),uK\);/g) || []).length, 3, 'the three gathered over frames drop an invalid pixel');

(async () => {
  await fetch(B + '&action=medmode&cap=1&fail=&reset=1');
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ viewport: { width: 640, height: 560 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  await lane(ctx);
  await ctx.addInitScript(() => {
    let a = 11; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    const gp = WebGL2RenderingContext.prototype.getParameter; WebGL2RenderingContext.prototype.getParameter = function (k) { return k === 37446 ? 'Apple GPU' : gp.call(this, k); };
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && /shader|WebGL|GL_/i.test(m.text())) errs.push(m.text()); });
  await p.clock.install({ time: new Date('2026-12-22T20:00:00-06:00') });
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, u]) => {
    localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: u, key: k }));
    localStorage.setItem('tos.pins.v1', JSON.stringify(['today', 'lounge'])); localStorage.setItem('tos.lounge.v1', JSON.stringify({ snd: 'none', bell: 'none', len: 30 }));
  }, [K, U]);
  await p.reload();
  const jump = async s => { await p.clock.setSystemTime(await p.evaluate(() => Date.now()) + s * 1000); };
  const sight = () => p.$eval('#obWin', e => e.dataset.sight || '');
  const COMES = 150000;   // a planet takes 214 frames to make ready: seconds on an iPad, 39 s in software on one core, more on a busy CI runner
  // the light on the glass, thinned to 48 by 30, read in the frame it is drawn
  const light = () => p.evaluate(() => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(() => { const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 48; c.height = 30; g.drawImage(document.querySelector('#obSky'), 0, 0, 48, 30); res(Array.from(g.getImageData(0, 0, 48, 30).data).filter((x, i) => i % 4 < 3)); })))).then(a => ({ a, sum: a.reduce((x, y) => x + y, 0) }));
  const litGlass = what => until(async () => { for (let i = 0; i < 6; i++) if ((await light()).sum > 2000) return true; return false; }, 30000, what);
  const pressed = sel => p.evaluate(s => document.querySelector(s).click(), sel);
  await p.waitForSelector('[data-screen="lounge"].nav'); await p.click('[data-screen="lounge"].nav'); await p.waitForSelector('#obWin');

  // ---- between sits: stars, and nothing comes
  await litGlass('stars on the glass');
  assert.ok(await p.evaluate(() => !!document.querySelector('#obSky').getContext('webgl2')), 'drawn by WebGL 2');
  await jump(900); await p.waitForTimeout(600);
  assert.strictEqual(await sight(), '', 'nothing passes while nobody watches');

  // ---- OBSERVE: the first after a minute, named, and never still
  await pressed('[data-obact="observe"]'); await p.waitForTimeout(400);
  await jump(35); await p.waitForTimeout(400);
  assert.strictEqual(await sight(), '', 'not before a minute');
  await jump(26);
  const first = await until(sight, COMES, 'the first wonder');
  assert.ok(['planet', 'giant', 'nebula', 'singularity', 'galaxy'].includes(first), first);
  assert.ok(await p.$eval('#obSeen', e => e.classList.contains('ob-sn') && /^[A-Z0-9 ·]+$/.test(e.textContent)), await p.textContent('#obSeen'));
  await jump(125); await litGlass('it draws near');
  const near = await light(); await p.locator('#obWin').screenshot({ path: __dirname + '/out/lounge-window-' + first + '.png' });
  await jump(30); await litGlass('and nearer');
  const nearer = await light();
  assert.ok(nearer.a.reduce((x, y, i) => x + Math.abs(y - near.a[i]), 0) > 20000, 'it has moved on in half a minute');
  assert.strictEqual(await sight(), first);
  await jump(100); await until(async () => (await sight()) === '', 8000, 'four minutes: behind us');
  await jump(170); await p.waitForTimeout(500);
  assert.strictEqual(await sight(), '', 'at least 3 minutes of stars between two');
  await jump(131);
  const second = await until(sight, COMES, 'the next, within 5 minutes');
  assert.notStrictEqual(second, first, 'another kind');

  // ---- a sit: the close one fades out, its own comes after a minute
  await pressed('#obEnd'); await p.waitForTimeout(300);
  assert.strictEqual(await sight(), second, 'STOP OBSERVING leaves it to pass');
  await pressed('[data-obact="begin"]'); await p.waitForTimeout(300); await jump(7);
  await until(async () => (await sight()) === '', 8000, 'too close for a sit: let go');
  await jump(61); assert.ok(await until(sight, COMES, 'one for the sit'));
  assert.deepStrictEqual(await reachIns(p, 'lounge'), [], 'no rule from elsewhere reaches into the OBSERVATION LOUNGE (B2)');

  // ---- leaving gives the wonder up; the stars are there on return
  await pressed('[data-screen="today"].nav'); await p.waitForTimeout(300); await pressed('[data-screen="lounge"].nav');
  await litGlass('stars again'); assert.strictEqual(await sight(), '');

  // ---- the chip taken back: a fresh canvas each time, and the older window after the third
  const lose = () => p.evaluate(() => { const c = document.querySelector('#obSky'); c.__old = true; c.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext(); });
  for (let i = 0; i < 3; i++) { await lose(); await until(() => p.evaluate(() => !document.querySelector('#obSky').__old), 8000, 'a fresh canvas'); await litGlass('drawing again, ' + (i + 1)); }
  await lose(); await until(() => p.evaluate(() => { const c = document.querySelector('#obSky'); return !c.__old && !!c.getContext('2d'); }), 8000, 'the older window');
  assert.ok(await p.evaluate(() => (localStorage.getItem('tos.errlog.v1') || '').includes('simpler one is showing')), 'said in the ERROR LOG');

  assert.deepStrictEqual(errs, []);
  await b.close();
  console.log('OBSERVATION LOUNGE detailed window: stars, a wonder after a minute (' + first + ', then ' + second + '), named, moving, 3 to 5 minutes apart, wider in a sit, leaving, the chip taken back, safe shaders: ok');
})().catch(e => { console.error(e); process.exit(1); });
