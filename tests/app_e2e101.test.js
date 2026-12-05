// OBSERVATION LOUNGE (2.96, bridge 1.55; simulated on :8105, invented sessions). The station: the window, the settings
// (kept, PROFILE SYNC row "lounge"), the sessions read back from Notion with streak, minutes this week, sessions this
// month and average calm; a session: the ring and the words (gone after the first minute), FULL SCREEN, Standby held
// off, END; afterwards the calm and a line, saved to the same page; 5 minutes or more ticks MEDITATED in HABITS without
// touching the day's other habits; a timed session ends by itself; under a minute isn't kept; leaving the station
// ends a session and the question waits; REMOVE; COMPUTER "meditate 10"; the bell is low (Timothy found 528 Hz
// jarring); each sit has a sound engine of its own, closed after its bell (2.108.1); phone width. The page clock is installed and moved by hand (a session runs on the clock).
const { chromium } = require('playwright');
const { lane, P8105 } = require('./lib/lane');
const { reachIns } = require('./lib/classguard');
const assert = require('assert');
const until = require('./lib/explain').until(10000, 150);
const K = 'k'.repeat(64), U = 'http://127.0.0.1:' + P8105 + '/macros/s/test/exec', B = U + '?key=' + K;
const T0 = new Date('2026-12-01T07:00:00-06:00').getTime();   // a Tuesday morning
const txt = async (p, sel) => (await p.innerText(sel)).replace(/\s+/g, ' ').trim();
const med = q => fetch(B + '&action=medmode&' + q).then(r => r.json());
const post = body => fetch(U, { method: 'POST', body: JSON.stringify(Object.assign({ key: K }, body)) }).then(r => r.json());
const habits = async () => (await fetch(B + '&action=habits&from=2026-11-01&to=2026-12-31').then(r => r.json())).days;

(async () => {
  await med('cap=1&fail=&reset=1&seed=' + encodeURIComponent(JSON.stringify([
    { id: 'ob-seed-1', at: new Date(T0 - 864e5 + 36e5 * 14).toISOString(), min: 15, plan: 15, br: 'box', snd: 'hum', calm: 4, note: '' },
    { id: 'ob-seed-2', at: new Date(T0 - 3 * 864e5).toISOString(), min: 10, plan: 10, br: '478', snd: 'none', calm: null, note: 'Sample line' }])));
  await post({ action: 'habitset', day: { date: '2026-12-01', med: false, walk: true, water: 2.5, card: null } });   // the other habits of the day, kept

  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 900 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  await lane(ctx);
  await ctx.addInitScript(() => {   // every tone made: its pitch, when it starts
    window.__osc = []; const st = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function () { window.__osc.push(this.frequency.value); return st.apply(this, arguments); };
    const C0 = window.AudioContext; window.__acs = [];   // every sound engine made (2.108.1)
    window.AudioContext = class extends C0 { constructor(o) { super(o); window.__acs.push(this); } };
  });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: T0 });
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, u]) => {
    localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: u, key: k }));
    localStorage.setItem('tos.pins.v1', JSON.stringify(['today', 'habits', 'lounge'])); localStorage.setItem('tos.standby.v1', '5');
  }, [K, U]);
  await p.reload();
  const run = async ms => { for (let t = 0; t < ms; t += 500) { await p.clock.runFor(Math.min(500, ms - t)); await new Promise(r => setTimeout(r, 15)); } };
  await until(async () => (await p.locator('[data-screen="lounge"].nav').count()) === 1, 10000, 'the pin');
  await run(1500);
  await p.click('[data-screen="lounge"].nav');
  await until(async () => (await txt(p, '.ob-stats')).includes('15 MIN THIS WEEK'), 10000, 'the sessions read back');

  // ---- the station at rest: the window, the settings, the sessions
  assert.strictEqual(await txt(p, '.ob-stats'), '1 DAY STREAK 15 MIN THIS WEEK 0 SESSIONS · DEC 4.0 AVERAGE CALM AFTER');
  assert.ok((await txt(p, '#obCue')).startsWith('READY'), await txt(p, '#obCue'));
  assert.strictEqual(await txt(p, '#obClock'), '15:00');
  const rec = await txt(p, '.ob-recent');
  assert.ok(/^YESTERDAY 21:00 Box breathing Engine hum · calm 4 15 MIN ✕ /.test(rec) && rec.includes('4·7·8 breathing Silence · “Sample line” 10 MIN'), rec);
  assert.strictEqual(await p.locator('.ob-cal i:not(.ob-d)').count(), 28);
  assert.ok(await p.$eval('.ob-cal .ob-today', e => !e.classList.contains('ob-l1')), 'nothing yet today');
  assert.strictEqual(await p.getAttribute('.ob-foot a', 'href'), 'https://www.notion.so/meditation');
  assert.deepStrictEqual(await reachIns(p, 'lounge'), [], 'no rule from elsewhere reaches into the OBSERVATION LOUNGE (B2)');

  // ---- settings, kept
  await p.click('[data-obset="len"][data-v="0"]'); await p.click('[data-obset="br"][data-v="even"]'); await p.click('[data-obset="snd"][data-v="rain"]'); await p.click('[data-obset="bell"][data-v="five"]');
  assert.deepStrictEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('tos.lounge.v1'))), { len: 0, br: 'even', snd: 'rain', bell: 'five', win: 'sights', voice: 'off' });
  assert.strictEqual(await txt(p, '#obClock'), '0:00', 'OPEN counts up');

  // ---- an open session: the ring, the words, FULL SCREEN, Standby held off
  await p.click('[data-obact="begin"]');
  await run(2000);
  assert.ok(await p.$eval('#obWin', e => e.classList.contains('ob-on')) && !(await p.isHidden('#obEnd')), 'END in the window');
  assert.ok(/^BREATHE IN \d$/.test(await txt(p, '#obCue')), await txt(p, '#obCue'));
  assert.strictEqual(await txt(p, '#obClock'), '0:02');
  assert.ok(await p.$$eval('[data-obset]', bs => bs.every(x => x.disabled)), 'settings held during a session');
  const sc1 = await p.$eval('#obRing', e => e.style.transform); await run(2000);
  assert.notStrictEqual(await p.$eval('#obRing', e => e.style.transform), sc1, 'the ring breathes');
  const bells = await p.evaluate(() => window.__osc.slice());
  assert.ok(bells.some(f => Math.abs(f - 174.6) < .01) && !bells.some(f => f > 600), 'a low bell, nothing near 528 Hz and up: ' + bells.join(','));
  await p.click('#obFull');
  assert.ok(await p.$eval('#obWin', e => { const r = e.getBoundingClientRect(); return e.classList.contains('ob-big') && r.width === innerWidth && r.height === innerHeight; }), 'the whole screen');
  await p.clock.setSystemTime(T0 + 6 * 60000 + 30000); await run(16000);   // six and a half minutes on, and Standby's check has run
  assert.ok(await p.evaluate(() => !document.querySelector('#standby:not([hidden]), .sb-tm')), 'no Standby during a session');
  assert.strictEqual(await txt(p, '#obCue'), '', 'the words gone after the first minute');
  assert.ok(/^6:4\d$/.test(await txt(p, '#obClock')), await txt(p, '#obClock'));
  await p.screenshot({ path: __dirname + '/out/lounge-session.png' });
  await p.click('#obEnd');
  await until(async () => !(await p.isHidden('#obDone')), 5000, 'the question');
  assert.ok(/^SESSION ENDED 6 MIN ✓ MEDITATED IN HABITS How calm do you feel\? 1 2 3 4 5 SKIP$/.test(await txt(p, '#obDone')), await txt(p, '#obDone'));
  const lounges = () => p.evaluate(() => window.__acs.filter(a => a._axName === 'lounge').map(a => a.state));
  assert.deepStrictEqual(await lounges(), ['running'], 'one engine for the sit, still open for the closing bell');
  await run(10000);
  await until(async () => (await lounges()).join() === 'closed', 5000, 'the sit\'s engine closed once the bell has rung (2.108.1)');
  await until(async () => (await med('')).saves.length === 1, 8000, 'saved at once');
  let s = (await med('')).saves[0];
  assert.deepStrictEqual([s.min, s.plan, s.br, s.snd, s.calm, s.note], [6, 0, 'even', 'rain', null, ''], JSON.stringify(s));
  assert.ok(Math.abs(new Date(s.at) - T0) < 10000, 'began at about 07:00: ' + s.at);
  await until(async () => (await habits()).some(d => d.date === '2026-12-01' && d.med), 10000, 'MEDITATED ticked');
  const day = (await habits()).find(d => d.date === '2026-12-01');
  assert.deepStrictEqual([day.med, day.walk, day.water], [true, true, 2.5], 'the day\'s other habits kept');
  await p.fill('#obNote', 'Sample calm morning'); await p.click('[data-obcalm="4"]');
  await until(async () => (await med('')).saves.length === 2, 8000, 'saved again');
  s = (await med('')).saves[1];
  assert.deepStrictEqual([s.id, s.calm, s.note], [(await med('')).saves[0].id, 4, 'Sample calm morning'], 'the same session, with its calm and line');
  assert.ok(!(await p.$eval('#obWin', e => e.classList.contains('ob-big'))), 'out of full screen');
  await until(async () => (await txt(p, '.ob-recent')).startsWith('TODAY 07:00 Even 5½ Soft rain · calm 4 · “Sample calm morning” 6 MIN'), 8000, 'at the top of the list');
  assert.ok((await txt(p, '.ob-stats')).startsWith('2 DAY STREAK 21 MIN THIS WEEK 1 SESSIONS · DEC 4.0'), await txt(p, '.ob-stats'));

  // ---- a timed session ends by itself; SKIP saves nothing more
  await p.click('[data-obset="len"][data-v="5"]'); await p.click('[data-obset="bell"][data-v="ends"]');
  await p.clock.setSystemTime(T0 + 3600e3); await run(500);
  await p.click('[data-obact="begin"]'); await run(1000);
  assert.ok(/^4:5[89]$/.test(await txt(p, '#obClock')), await txt(p, '#obClock'));
  await p.clock.setSystemTime(T0 + 3600e3 + 5 * 60000 + 2000); await run(1000);
  await until(async () => !(await p.isHidden('#obDone')), 5000, 'complete');
  assert.ok((await txt(p, '#obDone')).startsWith('SESSION COMPLETE 5 MIN'), await txt(p, '#obDone'));
  await run(16000);   // Standby (5 minutes, counted from BEGIN) checks every 15 s: the end counts as a touch, so the question stays
  assert.ok(await p.evaluate(() => !document.querySelector('#standby.on')), 'no Standby over the calm question');
  await until(async () => (await med('')).saves.length === 3, 8000, 'saved');
  assert.deepStrictEqual([(await med('')).saves[2].min, (await med('')).saves[2].plan], [5, 5]);
  await p.click('[data-obcalm="0"]'); await run(1500);
  assert.strictEqual((await med('')).saves.length, 3, 'SKIP with no line: nothing more to save');

  // ---- under a minute: not kept
  await p.click('[data-obact="begin"]'); await run(20000); await p.click('#obEnd'); await run(500);
  assert.ok((await txt(p, '#toast')).includes('Under a minute: not kept'));
  assert.ok(await p.isHidden('#obDone')); assert.strictEqual((await med('')).saves.length, 3);
  assert.ok((await lounges()).length >= 2 && (await lounges())[0] === 'closed', 'a later sit has an engine of its own: ' + await lounges());

  // ---- leaving mid-session ends it (its minutes count); the question waits
  await p.click('[data-obact="begin"]'); await p.clock.setSystemTime(await p.evaluate(() => Date.now()) + 3 * 60000 + 5000); await run(1000);   // three minutes of five
  await p.click('[data-screen="today"].nav');
  await until(async () => (await med('')).saves.length === 4, 8000, 'saved on leaving');
  assert.strictEqual((await med('')).saves[3].min, 3);
  await p.click('[data-screen="lounge"].nav');
  assert.ok((await txt(p, '#obDone')).startsWith('SESSION ENDED 3 MIN How calm'), 'waiting, and no habit line under 5 minutes: ' + await txt(p, '#obDone'));
  await p.click('[data-obcalm="0"]');

  // ---- REMOVE: armed, then gone
  await until(async () => (await p.locator('.ob-row').count()) >= 4, 8000, 'the rows');
  const id0 = (await med('')).sessions.find(x => x.min === 3).id;
  await p.click('.ob-row:first-child [data-obrm]');
  assert.strictEqual(await txt(p, '.ob-row:first-child .ob-x'), 'REMOVE');
  await p.click('.ob-row:first-child [data-obrm]');
  await until(async () => (await med('')).removes.includes(id0), 8000, 'removed in Notion');

  // ---- COMPUTER: "meditate 10" begins a 10-minute session here
  await p.click('#cmdBtn'); await p.fill('#cmdText', 'meditate 10');
  assert.ok((await txt(p, '#cmdList .cmd-row:first-child')).startsWith('Meditate 10 minutes'), await txt(p, '#cmdList'));
  await p.press('#cmdText', 'Enter'); await run(1000);
  assert.ok(await p.$eval('#obWin', e => e.classList.contains('ob-on')));
  assert.ok(/^9:5[89]$/.test(await txt(p, '#obClock')), await txt(p, '#obClock'));
  await p.click('#obEnd'); await run(500);

  // ---- phone width
  await p.setViewportSize({ width: 400, height: 860 }); await run(800);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 400 && document.getElementById('content').scrollWidth <= 400), 'no sideways scroll');
  await p.screenshot({ path: __dirname + '/out/lounge-phone.png', fullPage: true });

  assert.deepStrictEqual(errs, []);
  await b.close();
  console.log('OBSERVATION LOUNGE: settings, sessions read, a session (ring, words, full screen, no Standby), habit ticked, calm and line, timed end, under a minute, leaving, remove, COMPUTER, low bell, phone: ok');
})().catch(e => { console.error(e); process.exit(1); });
