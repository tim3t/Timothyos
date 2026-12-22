// 2.106 (Timothy, 4 Dec): OBSERVATION LOUNGE's ENGINE HUM is his pick from the listening page, "Deep Engine, gentle":
// beds (two engine takes and an air vent, sound files shipped with the app) that loop by themselves, each cut to its
// own length with its end blended into its start; a soft beep every 15 to 30 s at three pitches, never within 6 s of
// the last; all of it stops with the sound. Without the files it plays the old synthesized hum. 2.109 (Timothy, 5 Dec):
// the watery bloops are gone and three diagnostic machine beds (fax, modem, scanner) run under the engine, six beds. The page clock is installed and moved by hand; the audio itself is not listened to.
const { chromium } = require('playwright');
const { lane, P8105 } = require('./lib/lane');
const assert = require('assert');
const until = require('./lib/explain').until(10000, 150);
const K = 'k'.repeat(64), U = 'http://127.0.0.1:' + P8105 + '/macros/s/test/exec';
const T0 = new Date('2026-12-04T20:00:00-06:00').getTime();

async function open(b, missing) {
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  await lane(ctx);
  const got = [];
  await ctx.route('**/sound/lounge/**', r => { got.push(r.request().url().split('/').pop()); return missing ? r.fulfill({ status: 404, body: '' }) : r.continue(); });
  await ctx.addInitScript(() => {
    // a seeded Math.random: the lounge picks each beep's take at random, and unseeded about 1 run in 25 drew only two of
    // the five takes in six beeps (15 Dec), failing "several takes" by chance alone
    let sd = 20261215; Math.random = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    window.__osc = []; const os = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function () { window.__osc.push(this.frequency.value); return os.apply(this, arguments); };
    window.__beds = []; window.__blips = []; const ids = new Map();
    const bs = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function () {
      if (this.loop) window.__beds.push(this.buffer);
      else { if (!ids.has(this.buffer)) ids.set(this.buffer, ids.size); window.__blips.push({ at: Date.now(), take: ids.get(this.buffer), rate: this.playbackRate.value }); }
      return bs.apply(this, arguments);
    };
  });
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: T0 });
  await p.addInitScript(() => { window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 200); window.cancelAnimationFrame = id => clearTimeout(id); });   // 5 frames a second: sixty took 169 s of run.sh's 180 on a slow runner (22 Dec, as e113); the sound runs on timers
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, u]) => {
    localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: u, key: k })); localStorage.setItem('tos.sfx.v1', JSON.stringify('off'));  /* SOUND KIT off: only this station's sound counted (2.107, e112) */
    localStorage.setItem('tos.pins.v1', JSON.stringify(['today', 'lounge'])); localStorage.setItem('tos.standby.v1', '5');
    localStorage.setItem('tos.lounge.v1', JSON.stringify({ len: 15, br: 'box', snd: 'hum', bell: 'none', win: 'stars', voice: 'off' }));
  }, [K, U]);
  await p.reload();
  await until(async () => (await p.locator('[data-screen="lounge"].nav').count()) === 1, 10000, 'the pin');
  await p.click('[data-screen="lounge"].nav'); await p.waitForSelector('#obWin');
  return { ctx, p, errs, got };
}
const step = async (p, ms) => { for (let t = 0; t < ms; t += 5000) { await p.clock.runFor(Math.min(5000, ms - t)); await new Promise(r => setTimeout(r, 5)); } };

(async () => {
  const b = await chromium.launch();

  // ---- the files: six beds, then the beeps
  const { ctx, p, errs, got } = await open(b, false);
  await p.click('[data-obact="observe"]');
  await until(async () => (await p.evaluate(() => window.__beds.length)) === 6, 10000, 'the six beds');
  assert.deepStrictEqual(got.sort(), ['air.mp3', 'beep-1.mp3', 'beep-2.mp3', 'beep-3.mp3', 'beep-4.mp3', 'beep-5.mp3', 'engine-a.mp3', 'engine-b.mp3', 'mach-fax.mp3', 'mach-modem.mp3', 'mach-scan.mp3'], 'the eleven files, no bloops');
  const beds = await p.evaluate(() => window.__beds.map(buf => {
    const d = buf.getChannelData(0), n = d.length; let sum = 0;
    for (let i = 1; i < n; i++) sum += Math.abs(d[i] - d[i - 1]);
    return { s: +buf.duration.toFixed(1), seam: Math.abs(d[0] - d[n - 1]) / (sum / (n - 1)) };
  }));
  assert.deepStrictEqual(beds.map(x => x.s), [27.9, 25.3, 23.7, 26.7, 24.6, 22.1], 'each bed its own length, so they never line up the same way twice');
  beds.forEach((x, i) => assert.ok(x.seam < 8, 'bed ' + i + ' runs from its end into its start with no jump: ' + x.seam.toFixed(2) + ' times an ordinary step'));
  assert.ok(!(await p.evaluate(() => window.__osc.some(f => Math.abs(f - 55) < .01))), 'not the old hum');

  await step(p, 7000);
  let blips = await p.evaluate(() => window.__blips);
  assert.strictEqual(blips.length, 1, 'the first beep after 6 seconds');
  await step(p, 3 * 60000);   // a fake minute takes about 16 s here
  blips = await p.evaluate(() => window.__blips);
  const beeps = blips;
  assert.ok(beeps.every(x => [.6, .66, .72].includes(+x.rate.toFixed(2))), 'only beeps, at three pitches: ' + blips.map(x => x.rate.toFixed(2)));
  assert.ok(beeps.length >= 6 && beeps.length <= 14, 'about 3 minutes: a beep every 15 to 30 s (' + beeps.length + ')');
  assert.ok(new Set(beeps.map(x => x.take)).size >= 3, 'beeps drawn from several takes');
  const at = blips.map(x => x.at);
  assert.ok(at.every((t, i) => !i || t - at[i - 1] >= 6000), 'never within 6 s of each other: ' + at.map((t, i) => i ? (t - at[i - 1]) / 1000 : 0).filter(g => g < 6));

  // ---- stopping stops them; observing again plays the same files, not fetched again
  await p.click('#obSky'); await p.click('[data-obact="stopobs"]');
  const n0 = blips.length; await step(p, 40000);
  assert.strictEqual(await p.evaluate(() => window.__blips.length), n0, 'no beep after STOP OBSERVING');
  await p.click('[data-obact="observe"]');
  await until(async () => (await p.evaluate(() => window.__beds.length)) === 12, 10000, 'the beds again');
  assert.strictEqual(got.length, 11, 'the files are fetched once');
  await p.click('#obSky'); await p.click('[data-obact="stopobs"]');
  assert.deepStrictEqual(errs, []);
  await ctx.close();

  // ---- without the files: the old hum
  const o2 = await open(b, true);
  await o2.p.click('[data-obact="observe"]');
  await until(async () => o2.p.evaluate(() => window.__osc.some(f => Math.abs(f - 55) < .01)), 10000, 'the old hum when the files are missing');
  assert.strictEqual(await o2.p.evaluate(() => window.__beds.length), 0);
  await step(o2.p, 60000);
  assert.strictEqual(await o2.p.evaluate(() => window.__blips.length), 0, 'no beeps without the files');
  assert.deepStrictEqual(o2.errs, []);
  await b.close();
  console.log('OBSERVATION LOUNGE ENGINE HUM: six beds (engine, air, machines) looping seamlessly at their own lengths, beeps spaced and pitched, no bloops, stops with the sound, fetched once, the old hum without the files: ok');
})().catch(e => { console.error(e); process.exit(1); });
