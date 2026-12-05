// OBSERVATION LOUNGE: SPOKEN GUIDE (2.99, bridge 1.57; simulated on :8105, invented lines, silent clips). VOICE:
// SOUND ONLY or SPOKEN GUIDE, greyed for OPEN and for a bridge without the guide. BEGIN starts at once (GUIDE
// ARRIVING), asks the bridge with the sit and its context, then GUIDED: every clip placed on the audio clock by its
// length (first at 45 s, at least 6 s apart, the closing ending 10 s before the bell); END stops the voice; the sit is
// saved with its guide, and the list shows its mantra. A guide that comes late skips the lines whose moment passed but
// never the closing; a refusal says why and the sit goes on with its sound (SOUND ONLY TODAY). Page clock installed.
const { chromium } = require('playwright');
const { lane, P8105 } = require('./lib/lane');
const { reachIns } = require('./lib/classguard');
const assert = require('assert');
const until = require('./lib/explain').until(10000, 150);
const K = 'k'.repeat(64), U = 'http://127.0.0.1:' + P8105 + '/macros/s/test/exec', B = U + '?key=' + K;
const T0 = new Date('2026-12-03T07:00:00-06:00').getTime();   // a Thursday morning
const txt = async (p, sel) => (await p.innerText(sel)).replace(/\s+/g, ' ').trim();
const med = q => fetch(B + '&action=medmode&' + q).then(r => r.json());

(async () => {
  await med('cap=1&guide=1&gfail=&gslow=0&fail=&reset=1');
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 900 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  await lane(ctx);
  await ctx.route('**/sound/lounge/**', r => r.fulfill({ status: 404, body: '' }));   // 2.106: the old hum, so only the guide's clips are buffers here
  await ctx.addInitScript(() => {   // every voice clip started: how far ahead of the audio clock, and how long; and each stop
    window.__vs = []; window.__stops = 0;
    const st = AudioBufferSourceNode.prototype.start, sp = AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.start = function (when) { if (this.buffer && this.buffer.duration < 5) window.__vs.push({ off: (when || 0) - this.context.currentTime, d: this.buffer.duration }); return st.apply(this, arguments); };
    AudioBufferSourceNode.prototype.stop = function () { window.__stops++; return sp.apply(this, arguments); };
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: T0 });
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, u]) => {
    localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: u, key: k })); localStorage.setItem('tos.sfx.v1', JSON.stringify('off'));  /* SOUND KIT off: only this station's sound counted (2.107, e112) */
    localStorage.setItem('tos.pins.v1', JSON.stringify(['today', 'lounge']));
    localStorage.setItem('tos.lounge.v1', JSON.stringify({ len: 5, br: 'quiet', snd: 'hum', bell: 'none', win: 'stars', voice: 'off' }));
  }, [K, U]);
  await p.reload();
  const run = async ms => { for (let t = 0; t < ms; t += 500) { await p.clock.runFor(Math.min(500, ms - t)); await new Promise(r => setTimeout(r, 15)); } };
  const jump = async ms => { await p.clock.setSystemTime(await p.evaluate(() => Date.now()) + ms); await run(300); };
  const hud = () => txt(p, '#obHud');
  await until(async () => (await p.locator('[data-screen="lounge"].nav').count()) === 1, 10000, 'the pin');
  await run(1000); await p.click('[data-screen="lounge"].nav'); await p.waitForSelector('#obWin');
  await until(async () => !(await p.isDisabled('[data-obset="voice"][data-v="guide"]')), 8000, 'SPOKEN GUIDE offered');

  // ---- VOICE: SOUND ONLY by default; SPOKEN GUIDE greyed for OPEN
  assert.ok((await txt(p, '.ob-set')).includes('VOICE SOUND ONLY SPOKEN GUIDE'));
  assert.strictEqual(await p.getAttribute('[data-obset="voice"][data-v="off"]', 'aria-pressed'), 'true');
  await p.click('[data-obset="voice"][data-v="guide"]');
  assert.ok((await txt(p, '.ob-set')).includes("A calm voice reads a guide written for this sit, with silences between."), 'no voice known yet (2.99.2)');
  await p.click('[data-obset="len"][data-v="0"]');
  assert.ok(await p.isDisabled('[data-obset="voice"][data-v="guide"]') && (await txt(p, '.ob-set')).includes('SPOKEN GUIDE needs a set length: OPEN has no end for the closing.'));
  await p.click('[data-obset="len"][data-v="5"]');
  assert.strictEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('tos.lounge.v1')).voice), 'guide', 'kept');

  // ---- BEGIN: at once, GUIDE ARRIVING, then GUIDED with every clip placed
  await med('gslow=1200');   // long enough to see it arriving
  await p.click('[data-obact="begin"]');
  assert.ok((await hud()).includes('QUIET SIT · ENGINE HUM · GUIDE ARRIVING'), await hud());
  await until(async () => (await hud()).includes('GUIDED') && (await p.evaluate(() => window.__vs.length)) === 7, 10000, 'the guide placed');
  await med('gslow=0');
  const ask = (await med('')).gasks[0];
  assert.deepStrictEqual([ask.len, ask.br, ask.snd], [5, 'quiet', 'hum']);
  assert.strictEqual(ask.ctx.when, 'Thursday 07:00, early December, winter');
  assert.ok(typeof ask.ctx.day === 'string' && ask.ctx.day.length > 5, JSON.stringify(ask.ctx));
  const vs = await p.evaluate(() => window.__vs.slice());
  assert.ok(Math.abs(vs[0].off - 45) < 3, 'the first line at about 45 s: ' + vs[0].off);
  for (let i = 1; i < 6; i++) assert.ok(vs[i].off >= vs[i - 1].off + vs[i - 1].d + 5.9, 'at least 6 s apart: ' + JSON.stringify(vs.map(v => Math.round(v.off))));
  const close = vs[6];
  assert.ok(Math.abs(close.off + close.d - 290) < 3, 'the closing ends 10 s before the bell: ' + (close.off + close.d));
  assert.ok(vs[5].off + vs[5].d + 5.9 <= close.off, 'room before the closing');
  await p.screenshot({ path: __dirname + '/out/lounge-guided.png' });
  assert.deepStrictEqual(await reachIns(p, 'lounge'), [], 'no rule from elsewhere reaches into the OBSERVATION LOUNGE (B2)');

  // ---- END stops the voice; the sit is saved with its guide; the list shows its mantra
  await jump(70000);
  const s0 = await p.evaluate(() => window.__stops);
  await p.click('#obEnd');
  assert.ok((await p.evaluate(() => window.__stops)) - s0 >= 7, 'every clip stopped');
  await until(async () => (await med('')).saves.length === 1, 8000, 'saved');
  const sv = (await med('')).saves[0];
  assert.ok(/^Mantra: Sample mantra, steady\nTheme: a sample theme\nOpening: a sample sound\nDeal: world=sea form=question move=sound ship=yes\nVoice: Sample Voice\n\nSample guide line 1\.\n/.test(sv.guide) && /Sample closing, back to the room\.$/.test(sv.guide), 'the header keeps the opening and the deal (2.108): ' + sv.guide);
  assert.ok((await txt(p, '.ob-set')).includes('Sample Voice reads a guide written for this sit'), 'the hint names the voice the bridge reported (2.99.2)');
  await p.click('[data-obcalm="0"]');
  await until(async () => (await txt(p, '.ob-recent')).includes('guided, “Sample mantra, steady”'), 8000, 'the mantra in the list');

  // ---- a late guide: the lines whose moment passed are skipped, the closing never
  await med('gslow=1500');
  await p.evaluate(() => { window.__vs = []; });
  await p.click('[data-obact="begin"]');
  await p.clock.setSystemTime(await p.evaluate(() => Date.now()) + 60000);   // a minute passes before it lands
  await until(async () => (await hud()).includes('GUIDED'), 10000, 'the late guide');
  await until(async () => (await p.evaluate(() => window.__vs.length)) >= 6, 5000, 'placed');
  const late = await p.evaluate(() => window.__vs.slice());
  assert.strictEqual(late.length, 6, 'the first line (45 s) skipped: ' + JSON.stringify(late.map(v => Math.round(v.off))));
  assert.ok(late.every(v => v.off > 0) && Math.abs(late[5].off + late[5].d - 230) < 4, 'the rest ahead, the closing still ending 10 s before the bell: ' + JSON.stringify(late.map(v => Math.round(v.off))));
  await p.click('#obEnd'); await med('gslow=0');

  // ---- a refusal: why, and the sit goes on with its sound
  await med('gfail=voice_no_credit');
  await p.click('[data-obact="begin"]');
  await until(async () => (await hud()).includes('SOUND ONLY TODAY'), 8000, 'sound only');
  assert.ok((await txt(p, '#toast')).includes("The spoken guide isn't available (the ElevenLabs plan's characters are used up). Sound only today."), await txt(p, '#toast'));
  assert.ok(await p.$eval('#obWin', e => e.classList.contains('ob-on')), 'the session carries on');
  const elog = await p.evaluate(() => localStorage.getItem('tos.errlog.v1') || '');
  assert.ok(/meditationguide/.test(elog) && /voice_no_credit/.test(elog) && /Sample words from the service\./.test(elog), 'the error log keeps the service\'s own words (2.99.1): ' + elog.slice(0, 300));
  await p.click('#obEnd'); await med('gfail=');

  // ---- an older bridge: SPOKEN GUIDE greyed, with what it needs
  await med('guide=0');
  await p.reload(); await run(1000); await p.click('[data-screen="lounge"].nav'); await p.waitForSelector('#obWin');
  await until(async () => (await txt(p, '.ob-set')).includes('SPOKEN GUIDE needs the Google bridge at 1.57 with its Claude and ElevenLabs keys.'), 8000, 'the older bridge');
  assert.ok(await p.isDisabled('[data-obset="voice"][data-v="guide"]'));

  await med('guide=0&cap=0');
  assert.deepStrictEqual(errs, []);
  await b.close();
  console.log('OBSERVATION LOUNGE SPOKEN GUIDE: VOICE, OPEN greyed, guide asked with context, clips placed, END stops, saved with mantra, late skips, refusal, older bridge: ok');
})().catch(async e => { await med('guide=0&gfail=&gslow=0').catch(() => {}); console.error(e); process.exit(1); });
