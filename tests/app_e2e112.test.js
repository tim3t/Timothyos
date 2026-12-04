// SOUND KIT (2.107, Timothy's picks of 4 Dec): each moment plays its own file from sound/ui, in the real app. A station
// opened by a tap (arrive), a priority crossed out (done; reopening it is silent), a change the bridge refused
// (refused), COMPUTER (listen), an ASK reply (answer), a CAPTURE saved (sent), UPDATE READY (update). QUIET (the
// default) at half the level; SYSTEMS → SOUNDS: FULL plays a sample at full level, OFF is silent. Silent while the
// Lounge's sound plays. The files are fetched once. The Condition's rule is checked in sfx_logic.test.js. Runs last in
// its lane: the priority it crosses out is reopened before it ends. Invented data only.
const { chromium } = require('playwright');
const { lane, P8105 } = require('./lib/lane');
const assert = require('assert');
const until = require('./lib/explain').until(10000, 150);
const K = 'k'.repeat(64), U = 'http://127.0.0.1:' + P8105 + '/macros/s/test/exec';

(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  await lane(ctx);
  const got = [];
  ctx.on('request', r => { if (r.url().includes('/sound/ui/')) got.push(r.url().split('/').pop()); });
  let refuse = false, newer = false;
  await ctx.route(U, r => {
    let a = ''; try { a = JSON.parse(r.request().postData() || '{}').action; } catch (e) { /* a GET */ }
    if (refuse && a === 'status') { refuse = false; return r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: false, error: 'notion_error', detail: 'simulated' }) }); }
    return r.continue();
  });
  await ctx.route('**/version.json*', r => newer ? r.fulfill({ contentType: 'application/json', body: JSON.stringify({ version: '9.9.9' }) }) : r.continue());
  await ctx.addInitScript(() => {   // which file each sound came from, and the level it was given
    window.__sfx = [];
    const ra = Response.prototype.arrayBuffer;
    Response.prototype.arrayBuffer = function () { const u = this.url; return ra.call(this).then(ab => { ab.__u = u; return ab; }); };
    const dd = BaseAudioContext.prototype.decodeAudioData;
    BaseAudioContext.prototype.decodeAudioData = function (ab, ok, no) { const u = ab.__u; return dd.call(this, ab, buf => { if (u) buf.__u = u; if (ok) ok(buf); }, no); };
    const cn = AudioNode.prototype.connect;
    AudioNode.prototype.connect = function (d) { this.__to = d; return cn.apply(this, arguments); };
    const st = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function () {
      const u = (this.buffer && this.buffer.__u) || '';
      if (u.includes('/sound/ui/')) window.__sfx.push({ n: u.split('/').pop().replace('.mp3', ''), g: this.__to && this.__to.gain ? this.__to.gain.value : null });
      return st.apply(this, arguments);
    };
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: new Date('2026-10-05T09:00:00-05:00') }); await p.clock.resume();   // "Order spring bulbs" is a priority that day
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, u]) => {
    localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: u, key: k }));
    localStorage.setItem('tos.pins.v1', JSON.stringify(['today', 'week', 'lounge'])); localStorage.setItem('tos.standby.v1', '0');
    localStorage.setItem('tos.lounge.v1', JSON.stringify({ len: 15, br: 'box', snd: 'hum', bell: 'none', win: 'stars', voice: 'off' }));
  }, [K, U]);
  await p.reload();
  await until(async () => (await p.locator('[data-screen="today"].nav').count()) === 1, 10000, 'the pins');
  const heard = () => p.evaluate(() => window.__sfx.splice(0));
  const hear = async (want, what) => {
    let h = [];
    await until(async () => { h = h.concat(await heard()); return h.length >= want.length; }, 5000, what);
    await p.waitForTimeout(300); h = h.concat(await heard());
    assert.deepStrictEqual(h, want, what);
  };
  const silent = async (what) => { await p.waitForTimeout(800); assert.deepStrictEqual(await heard(), [], what); };

  // ---- nothing before the first touch; the first touch fetches the eight files
  assert.deepStrictEqual(await heard(), [], 'no sound before a touch');
  await p.click('#title').catch(() => {});
  await until(async () => got.length === 8, 5000, 'the eight files on the first touch');

  // ---- arrive: a station opened by a tap, at QUIET's half level
  await p.click('[data-screen="today"].nav');
  await hear([{ n: 'arrive', g: .5 }], 'TODAY opened: arrive, at half the level');
  await p.waitForTimeout(700);
  await p.click('[data-screen="today"].nav');
  await silent('tapping the station you are on is silent');

  // ---- done: a priority crossed out; reopening it is silent
  const prio = '.prio[data-task]:has-text("Order spring bulbs")';
  await p.waitForSelector(prio);
  await p.click(prio);
  await hear([{ n: 'done', g: .5 }], 'a priority crossed out: done');
  await until(async () => !(await p.locator(prio).getAttribute('class')).includes('busy'), 5000, 'saved');
  await p.click(prio);
  await until(async () => !(await p.locator(prio).getAttribute('class')).includes('done') && !(await p.locator(prio).getAttribute('class')).includes('busy'), 5000, 'reopened');
  await silent('reopening is silent');

  // ---- refused: the bridge turns a change down ("Not changed: …")
  refuse = true; await p.waitForTimeout(700);
  await p.click(prio);
  await until(async () => /^Not changed: /.test(await p.textContent('#toast')), 5000, 'the refusal toast');
  await hear([{ n: 'done', g: .5 }, { n: 'refused', g: .5 }], 'crossed out, then refused');

  // ---- listen: COMPUTER opens
  await p.click('#cmdBtn');
  await hear([{ n: 'listen', g: .5 }], 'COMPUTER: listen');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);

  // ---- answer: an ASK reply arrives
  await p.click('#askBtn'); await p.fill('#askText', 'What is next on my list?'); await p.keyboard.press('Enter');
  await hear([{ n: 'answer', g: .5 }], 'ASK reply: answer');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);

  // ---- sent: a CAPTURE saved
  await p.click('#capBtn'); await p.fill('#capText', 'Sound kit sample event tomorrow 3pm'); await p.click('#capSave');
  await hear([{ n: 'sent', g: .5 }], 'CAPTURE saved: sent');

  // ---- update: UPDATE READY appears (once)
  newer = true;
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await until(async () => !(await p.locator('#updateBtn').isHidden()), 5000, 'UPDATE READY');
  await hear([{ n: 'update', g: .5 }], 'UPDATE READY: update');
  await p.waitForTimeout(700);
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await silent('UPDATE READY already showing: silent'); newer = false;

  // ---- SYSTEMS → SOUNDS: FULL plays a sample at full level, and every sound after; OFF is silent
  await p.click('#status'); await p.waitForTimeout(500);
  const sec = 'section:has(.phead h2:text-is("SOUNDS"))';
  assert.strictEqual(await p.getAttribute(sec + ' [data-sfx="quiet"]', 'aria-pressed'), 'true', 'QUIET unless set');
  await heard();
  await p.click(sec + ' [data-sfx="full"]');
  await hear([{ n: 'arrive', g: 1 }], 'FULL: a sample at full level');
  assert.strictEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('tos.sfx.v1'))), 'full');
  await p.waitForTimeout(700);
  await p.click('[data-screen="week"].nav');
  await hear([{ n: 'arrive', g: 1 }], 'FULL: WEEK at full level');
  await p.click('#status'); await p.waitForTimeout(500); await heard();
  await p.click(sec + ' [data-sfx="off"]');
  await p.click('[data-screen="today"].nav');
  await silent('OFF: no sample, no arrive');
  await p.click('#status'); await p.waitForTimeout(500);
  await p.click(sec + ' [data-sfx="quiet"]');
  await hear([{ n: 'arrive', g: .5 }], 'back to QUIET: its sample');

  // ---- silent while the Lounge's sound plays
  await p.waitForTimeout(700);
  await p.click('[data-screen="lounge"].nav'); await hear([{ n: 'arrive', g: .5 }], 'LOUNGE opened');
  await p.click('[data-obact="observe"]'); await p.waitForTimeout(1500);
  await p.keyboard.press('Control+k');
  await until(async () => p.isVisible('#cmdScrim'), 5000, 'COMPUTER open over the Lounge');
  await silent('COMPUTER while the Lounge sounds: silent');
  await p.keyboard.press('Escape').catch(() => {});

  assert.strictEqual(got.length, 8, 'the eight files fetched once: ' + got.join(', '));
  assert.deepStrictEqual(errs, []);
  await b.close();
  console.log('SOUND KIT: arrive, done, refused, listen, answer, sent and update each from their file; QUIET half, FULL full, OFF silent; silent under the Lounge; fetched once: ok');
})().catch(e => { console.error(e); process.exit(1); });
