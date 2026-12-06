// OBSERVATION LOUNGE: OBSERVE and the sights (2.97; simulated bridge on :8105, invented). OBSERVE: nothing on the
// glass (no ring, words, clock or bar), the chosen sound plays, the buttons come back for 5 seconds on a tap, Standby
// held off, never a session (nothing saved, no habit), STOP OBSERVING, leaving the station stops it, COMPUTER
// "observe". The sights: none in the first 4 minutes, then one at a time, rare, each with its name for a few seconds;
// all four kinds turn up (the page's random numbers are seeded, so the run is the same every time); WINDOW: STARS ONLY
// turns them off and is kept. The page clock is installed and moved by hand.
const { chromium } = require('playwright');
const { lane, P8105 } = require('./lib/lane');
const { reachIns } = require('./lib/classguard');
const assert = require('assert');
const until = require('./lib/explain').until(10000, 150);
const K = 'k'.repeat(64), U = 'http://127.0.0.1:' + P8105 + '/macros/s/test/exec', B = U + '?key=' + K;
const T0 = new Date('2026-12-02T20:00:00-06:00').getTime();
const txt = async (p, sel) => (await p.innerText(sel)).replace(/\s+/g, ' ').trim();
const med = q => fetch(B + '&action=medmode&' + q).then(r => r.json());

(async () => {
  await med('cap=1&fail=&reset=1');
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 900 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  await lane(ctx);
  await ctx.addInitScript(() => {
    let a = 20261202; Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };   // mulberry32
    window.__osc = []; const st = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function () { window.__osc.push(this.frequency.value); return st.apply(this, arguments); };
    window.__beds = []; const bs = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function () { if (this.loop) window.__beds.push(this.buffer.duration); return bs.apply(this, arguments); };
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: T0 });
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, u]) => {
    localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: u, key: k }));
    localStorage.setItem('tos.pins.v1', JSON.stringify(['today', 'lounge'])); localStorage.setItem('tos.standby.v1', '5');
  }, [K, U]);
  await p.reload();
  const run = async ms => { for (let t = 0; t < ms; t += 500) { await p.clock.runFor(Math.min(500, ms - t)); await new Promise(r => setTimeout(r, 15)); } };
  const jump = async ms => { await p.clock.setSystemTime(await p.evaluate(() => Date.now()) + ms); await run(200); };
  const sight = () => p.$eval('#obWin', e => e.dataset.sight || '');
  await until(async () => (await p.locator('[data-screen="lounge"].nav').count()) === 1, 10000, 'the pin');
  await run(1000);
  await p.click('[data-screen="lounge"].nav'); await p.waitForSelector('#obWin');
  assert.ok((await txt(p, '.ob-set')).includes('WINDOW STARS AND SIGHTS STARS ONLY'), await txt(p, '.ob-set'));
  assert.strictEqual(await p.getAttribute('[data-obset="win"][data-v="sights"]', 'aria-pressed'), 'true', 'sights on by default');

  // ---- no sight in the first minutes
  await jump(3 * 60000);
  assert.strictEqual(await sight(), '', 'nothing in the first 4 minutes');

  // ---- OBSERVE: nothing on the glass, the sound plays
  await p.click('[data-obact="observe"]'); await run(500);
  assert.ok(await p.$eval('#obWin', e => e.classList.contains('ob-obs')));
  assert.strictEqual(await txt(p, '#obCue'), '', 'no READY');
  await new Promise(r => setTimeout(r, 1500));   // the fade runs on real time
  assert.deepStrictEqual(await p.$$eval('#obRing, #obCue, .ob-hud, .ob-bar, .ob-tl', es => es.map(e => getComputedStyle(e).opacity)), ['0', '0', '0', '0', '0'], 'ring, words, clock, bar and buttons all gone');
  await until(async () => (await p.evaluate(() => window.__beds.length)) === 6, 10000, 'ENGINE HUM playing: its six beds (2.106, 2.109)');
  assert.strictEqual(await txt(p, '#title'), 'OBSERVATION LOUNGE');
  assert.ok((await txt(p, '#eyebrow')).includes('OBSERVING'), await txt(p, '#eyebrow'));
  assert.ok((await txt(p, '.ob-set')).includes('STOP OBSERVING'));
  // a tap on the window: the buttons for 5 seconds
  const box = await p.locator('#obSky').boundingBox();
  await p.mouse.click(box.x + box.width * .3, box.y + box.height * .6);
  assert.ok(await p.$eval('#obWin', e => e.classList.contains('ob-peek')), 'the buttons back');
  assert.strictEqual(await txt(p, '#obEnd'), 'STOP OBSERVING');
  await run(5500);
  assert.ok(!(await p.$eval('#obWin', e => e.classList.contains('ob-peek'))), 'and gone again');
  // Standby held off, as in a session
  await p.clock.setSystemTime(await p.evaluate(() => Date.now()) + 6 * 60000); await run(16000);
  assert.ok(await p.evaluate(() => !document.querySelector('#standby:not([hidden]), .sb-tm')), 'no Standby while observing');

  // ---- the sights: one at a time, each named; all four kinds turn up
  const seen = {};
  for (let i = 0; i < 120 && Object.keys(seen).length < 4; i++) {
    await jump(16 * 60000);
    const k = await sight();
    if (k && !seen[k]) {
      seen[k] = await txt(p, '#obSeen');
      assert.ok(await p.$eval('#obSeen', e => e.classList.contains('ob-sn')), 'its name shows');
      await jump(k === 'comet' ? 5000 : 30000);   // faded in
      if (await sight() === k) await p.screenshot({ path: __dirname + '/out/lounge-sight-' + k + '.png' });
    }
  }
  assert.deepStrictEqual(Object.keys(seen).sort(), ['comet', 'galaxy', 'nebula', 'planet'], JSON.stringify(seen));
  assert.ok(/^EMISSION NEBULA$/.test(seen.nebula) && /^SPIRAL GALAXY$/.test(seen.galaxy) && /^COMET$/.test(seen.comet) && /^(CLASS [KHM] PLANET|ICE WORLD|GAS GIANT)( · RINGED)?$/.test(seen.planet), JSON.stringify(seen));
  await run(5500);
  assert.ok(!(await p.$eval('#obSeen', e => e.classList.contains('ob-sn'))), 'the name goes after a few seconds');

  // ---- STOP OBSERVING: never a session
  await p.mouse.click(box.x + box.width * .3, box.y + box.height * .6); await p.click('#obEnd'); await run(500);
  assert.ok(!(await p.$eval('#obWin', e => e.classList.contains('ob-obs'))));
  assert.ok((await txt(p, '#obCue')).startsWith('READY'));
  assert.strictEqual((await med('')).saves.length, 0, 'nothing saved to Notion');
  assert.ok(await p.isHidden('#obDone'), 'no calm question');
  assert.deepStrictEqual(await reachIns(p, 'lounge'), [], 'no rule from elsewhere reaches into the OBSERVATION LOUNGE (B2)');

  // ---- WINDOW: STARS ONLY, kept; no sight however long
  await p.click('[data-obset="win"][data-v="stars"]');
  assert.strictEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('tos.lounge.v1')).win), 'stars');
  for (let i = 0; i < 8; i++) { await jump(16 * 60000); assert.strictEqual(await sight(), '', 'stars only'); }
  // Two idle hours with nothing held: Standby is right to come on once its 15 s check runs, and the page clock also
  // moves with real time, so on a busy machine it has (2.106: it covered the chip below). Wake it, as Timothy would.
  if (await p.isVisible('#standby')) { await p.keyboard.press('Space'); await run(500); }
  await p.click('[data-obset="win"][data-v="sights"]');

  // ---- COMPUTER "observe"; leaving the station stops it
  await p.click('#cmdBtn'); await p.fill('#cmdText', 'observe');
  assert.ok((await txt(p, '#cmdList .cmd-row:first-child')).startsWith('Observe the stars'), await txt(p, '#cmdList'));
  await p.press('#cmdText', 'Enter'); await run(500);
  assert.ok(await p.$eval('#obWin', e => e.classList.contains('ob-obs')), 'observing from COMPUTER');
  await p.click('[data-screen="today"].nav'); await run(500);
  await p.click('[data-screen="lounge"].nav'); await run(500);
  assert.ok(!(await p.$eval('#obWin', e => e.classList.contains('ob-obs'))), 'leaving stopped it');
  assert.strictEqual((await med('')).saves.length, 0);

  assert.deepStrictEqual(errs, []);
  await b.close();
  console.log('OBSERVATION LOUNGE OBSERVE and sights: nothing on the glass, sound, peek, no Standby, four sights named, no session, STARS ONLY, COMPUTER, leaving: ok');
})().catch(e => { console.error(e); process.exit(1); });
