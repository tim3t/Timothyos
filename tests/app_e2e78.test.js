// THE BRIDGE: THREE WATCHES (2.110, D99; simulated bridge :8105 with MEALS seeded and tonight's dinner planned, INBOX on;
// the Time Ribbon of 2.63 kept inside). Timothy's postulates W1 to W10, on the real date at three times of day:
// MORNING (08:10): SET THE DAY (the bearing, an intent, today's orders) beside SHIP'S STATUS; no bar, no ORDERS yet.
//   Typing the intent and leaving the field ticks its step; picking orders finishes the steps, and the DAY watch takes over.
// DAY (13:05): BEARING and INTENT whole in a bar under the header, the ribbon (one NOW, one NEXT; no Then line, no +, no
//   pins), ORDERS OF THE DAY beside SHIP'S STATUS; the "no priorities" alert is left to ORDERS (each thing once).
// EVENING (18:30): STAND DOWN (the orders left with DONE and MOVE TO TOMORROW, the dinner question, habits, OPEN LOG) beside
//   TOMORROW (its first event, PICK TOMORROW'S ORDERS) and a shorter SHIP'S STATUS.
// The header's watch strip (2.110.1): MORNING · DAY · EVENING, the current one lit; none before 06:00, NIGHT WATCH spelt out.
// Every watch: LCARS frames (a coloured bar that bends down the left, no grey card), the quiet bank (lit only with
// something to say), one screen at 1180 x 820 without what needs you (W1), no rule from elsewhere reaching in; in
// portrait and at phone width the columns stack, never sideways.
const { chromium } = require('playwright');
const { quiet, settled } = require('./lib/settle');
const { lane, P8105 } = require('./lib/lane');   // this lane's copy of each simulated server (run.sh)
const { reachIns } = require('./lib/classguard');
const assert = require('assert');
const until = require('./lib/explain').until(10000, 150);
const D = __dirname + '/out/', K = 'k'.repeat(64), U = 'http://127.0.0.1:' + P8105 + '/macros/s/test/exec', B = U + '?key=' + K;
const txt = async (p, sel) => (await p.innerText(sel)).replace(/\s+/g, ' ').trim();
const ymdIn = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const TODAY = ymdIn(new Date()), TOMORROW = ymdIn(new Date(Date.parse(TODAY + 'T12:00:00Z') + 86400000));
const hourIn = d => new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Chicago', hour: '2-digit', hour12: false }).format(d);
const at = (hh, mm) => ['-06:00', '-05:00'].map(o => new Date(TODAY + 'T' + hh + ':' + mm + ':00' + o)).find(d => hourIn(d) === hh);   // today, Chicago time
const BANK = ['BRIEFING', 'SCIENCE', 'TAROT', 'ON THIS DAY'];
// the watch strip (2.110.1): three blocks above the date, the current one lit; the words are CSS, so the text stays the same
const strip = async (p, want) => {
  const w = await p.$$eval('#eyebrow .wt-b', bs => bs.map(x => [x.dataset.l, x.classList.contains('wt-on'), getComputedStyle(x).backgroundColor]));
  assert.deepStrictEqual(w.map(x => x[0]), ['MORNING', 'DAY', 'EVENING'], 'three blocks');
  assert.deepStrictEqual(w.filter(x => x[1]).map(x => x[0]), want ? [want] : [], 'lit: ' + want);
  if (want) assert.ok(w.find(x => x[1])[2] !== 'rgba(0, 0, 0, 0)' && w.filter(x => !x[1]).every(x => x[2] === 'rgba(0, 0, 0, 0)'), 'the lit block is filled, the others outlined: ' + JSON.stringify(w));
  assert.strictEqual(await p.$eval('#eyebrow .wt-name', e => e.getBoundingClientRect().width > 1), !want, want ? 'the name is read aloud, not shown twice' : 'NIGHT WATCH spelt out');
};

(async () => {
  await fetch(B + '&action=mealmode&cap=1&reset=1&seed=1&tonight=m-tacos');
  await fetch(B + '&action=inboxmode&cap=1&reset=1');
  const b = await chromium.launch(); const errs = [], moved = [];
  const open = async (w, h, hh, mm) => {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
    await quiet(ctx);
    await lane(ctx);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: at(hh, mm) }); await p.clock.resume();   // the clock runs: the watches change with it
    await p.goto('http://localhost:8080/');
    await p.evaluate(([k, u]) => {
      localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: u, key: k })); localStorage.setItem('tos.start.v1', '"bridge"');
      localStorage.setItem('tos.bearings.v1', JSON.stringify(['Steady hands', 'Open door']));
    }, [K, U]);
    await p.reload(); await p.waitForSelector('.rb-ribbon'); await settled(p, 2500);
    return { ctx, p };
  };
  // W1: with what needs you set aside (it grows with the day's trouble), the watch fits the screen
  const fits = async (p, sel, tag) => {
    const f = await p.evaluate(s => { const c = document.getElementById('content'), a = document.querySelector('.rb-alerts'), el = document.querySelector(s);
      return { bottom: el.getBoundingClientRect().bottom - c.getBoundingClientRect().top + c.scrollTop, alerts: a ? a.getBoundingClientRect().height + 10 : 0, h: c.clientHeight, sw: document.documentElement.scrollWidth, w: innerWidth }; }, sel);
    assert.ok(f.bottom - f.alerts <= f.h + 1, tag + 'fits one screen without what needs you: ' + JSON.stringify(f));
    assert.ok(f.sw <= f.w + 1, tag + 'no sideways scroll');
  };
  // W6: LCARS frames, not grey cards; the pill counts what the strip shows
  const frames = async (p, tag) => {
    const fr = await p.$$eval('.rb-card', cs => cs.map(c => ({ bg: getComputedStyle(c).backgroundColor, bar: getComputedStyle(c.querySelector(':scope > .phead')).backgroundColor, arm: getComputedStyle(c, '::before').width })));
    assert.ok(fr.length >= 3 && fr.every(f => f.bg === 'rgba(0, 0, 0, 0)' && f.bar !== 'rgba(0, 0, 0, 0)' && f.arm === '14px'), tag + 'every section an LCARS frame: ' + JSON.stringify(fr));
    // the pill counts what needs you: the strip, and in the morning the clash it leaves to SET THE DAY's step (the
    // simulated week has one on some weekdays; found on a Tuesday, 15 Dec)
    // (that step holds every clash: "… and 2 more" is three of them; found on a Saturday, 26 Dec)
    const steps = await p.$$eval('.rb-set .rb-sclash:not(.done)', e => e.map(x => 1 + +((x.innerText.match(/and (\d+) more/) || [0, 0])[1])));
    const pt = await txt(p, '#condSlot .ov-cond'), n = await p.locator('.rb-alerts .ov-alert').count() + steps.reduce((x, y) => x + y, 0);
    assert.ok(n === 0 ? pt === 'CONDITION GREEN' : pt.endsWith(' · ' + n), tag + 'the pill counts the strip and the clash step: ' + pt + ' / ' + n);
    assert.strictEqual(await p.locator('.rb-alerts .ov-alert:has-text("No priorities picked yet")').count(), 0, tag + 'ORDERS says it, not the strip (W3)');
    const bank = await p.$$eval('.rb-bank .rb-bk', bs => bs.map(x => x.firstChild.textContent.trim()));
    assert.deepStrictEqual(bank, BANK.filter(l => bank.includes(l)), tag + 'the bank, in its order: ' + bank.join());
    assert.ok(bank.includes('TAROT'), tag + bank.join());
    assert.deepStrictEqual(await reachIns(p, 'bridge'), [], tag + 'no rule from elsewhere reaches into the Bridge');
    // 2.112 (B6): the bank is a strip of its own across the screen, not inside SHIP'S STATUS
    assert.strictEqual(await p.locator('.rb-status .rb-bank').count(), 0, tag + 'the bank left SHIP\'S STATUS');
    assert.strictEqual(await p.locator('.rb > .rb-bank').count(), 1, tag + 'the bank, a strip under the columns');
    const bw = await p.$eval('.rb > .rb-bank', e => [Math.round(e.getBoundingClientRect().width), Math.round(document.querySelector('.rb').getBoundingClientRect().width)]);
    assert.ok(bw[0] === bw[1], tag + 'full width: ' + bw);
    // B5: five rows at most in SHIP'S STATUS
    assert.ok(await p.locator('.rb-status .rb-rows > .rb-row').count() <= 5, tag + 'five rows at most');
    // B3: every chip says its state in words
    for (const c of await p.$$eval('.rb .rb-chip', l => l.map(x => x.textContent))) assert.ok(/^[A-Z0-9 ]{2,}$/.test(c) && /[A-Z]{2}/.test(c), tag + 'a chip in words: ' + c);
    // C: the type ramp, five sizes: Antonio 40, 16, 13; Barlow 17, 15
    const ramp = await p.evaluate(() => {
      const seen = {}, w = document.createTreeWalker(document.querySelector('.rb'), NodeFilter.SHOW_TEXT);
      for (let nd; (nd = w.nextNode());) {
        const el = nd.parentElement; if (!nd.textContent.trim() || !el.getClientRects().length || getComputedStyle(el).visibility === 'hidden') continue;
        const s = getComputedStyle(el), k = (/Antonio/.test(s.fontFamily) ? 'A' : 'B') + parseFloat(s.fontSize);
        if (!/clip-path|inset/.test(s.clipPath) || s.clipPath === 'none') (seen[k] = seen[k] || []).push(el.className || el.tagName);
      }
      return seen;
    });
    assert.deepStrictEqual(Object.keys(ramp).filter(k => ['A40', 'A16', 'A13', 'B17', 'B15'].indexOf(k) < 0).map(k => k + ' ' + ramp[k].slice(0, 3)), [], tag + 'five type sizes on the Bridge');
    // D: PLAN DAY leaves the header on the Bridge; CAPTURE is the one filled button
    assert.ok(!(await p.isVisible('#planBtn')), tag + 'no PLAN DAY in the header');
    const hb = await p.$$eval('.actions .btn', l => l.filter(x => x.getClientRects().length).map(x => [x.id, getComputedStyle(x).backgroundColor]));
    assert.deepStrictEqual(hb.filter(x => x[1] !== 'rgba(0, 0, 0, 0)').map(x => x[0]), ['capBtn'], tag + 'one filled header button: ' + JSON.stringify(hb));
  };

  // ---- MORNING
  let { ctx, p } = await open(1180, 820, '08', '10');
  let tag = 'morning: ';
  assert.strictEqual(await txt(p, '#eyebrow'), 'MORNING WATCH · 08:10');
  await strip(p, 'MORNING');
  assert.ok(await p.$('.rb.rb-morning'), tag + 'the morning layout');
  let set = await txt(p, '.rb-set');
  assert.ok(/^SET THE DAY 0 OF \d DONE BEARING (Steady hands|Open door) /.test(set) && set.includes('SET AN INTENT') && set.includes("PICK TODAY'S ORDERS"), set);
  assert.strictEqual(await p.locator('.rb-set #logIntent').count(), 1, tag + 'the intent is a step');
  assert.strictEqual(await p.locator('.rb-mission, [data-panel="prio"]').count(), 0, tag + 'the bar and ORDERS wait for the day watch');
  assert.strictEqual(await p.locator('.rb-brief').count(), 0, tag + 'no BRIEFING button in the morning: it is a step');
  assert.ok(await p.$('.rb-status .rb-habrow') && await p.$('.rb-status .rb-meal[data-mlnow="open"]') && await p.$('.rb-status .rb-row:has-text("WEATHER")'), tag + 'habits, tonight and the weather in SHIP\'S STATUS');
  // B1: HABITS is one row, folded: what's open and a count; a tap opens the chips, another folds them
  assert.ok(/^HABITS \d open today .* \d OF 4 DONE$/.test(await txt(p, '.rb-habrow')), tag + await txt(p, '.rb-habrow'));
  assert.strictEqual(await p.locator('.rb-status .hb-chip').count(), 0, tag + 'habits folded');
  await p.click('.rb-habrow');
  await p.waitForSelector('.rb-status [data-panel="habits"] .hb-chip');
  assert.strictEqual(await p.getAttribute('.rb-habrow', 'aria-expanded'), 'true');
  await p.click('.rb-habrow'); await until(async () => (await p.locator('.rb-status .hb-chip').count()) === 0, 3000, 'habits folded again');
  assert.ok(/^INBOX 4 notes to sort/.test(await txt(p, '.rb-status .rb-inbox')), tag + 'the inbox, with notes to sort');
  // 2.111.1: INBOX is a row like WEATHER, not the old INBOX line's grey 15 px (one class borrowed its style)
  const inb = await p.$eval('.rb-status .rb-inbox', e => { const sp = e.querySelector('.rb-tx'), s = getComputedStyle(sp), w = document.querySelector('.rb-status .rb-row:not(.rb-inbox) .rb-tx');
    return { size: s.fontSize, color: s.color, row: getComputedStyle(e).color, wrap: s.whiteSpace, left: sp.getBoundingClientRect().left, wleft: w.getBoundingClientRect().left }; });
  assert.ok(inb.size === '17px' && inb.color === inb.row && inb.wrap === 'normal' && inb.left === inb.wleft, tag + 'INBOX reads like the rows beside it: ' + JSON.stringify(inb));
  assert.strictEqual(await p.locator('.rb-cols > .rb-set').evaluate(e => e.nextElementSibling.classList.contains('rb-status')), true, tag + 'SET THE DAY beside SHIP\'S STATUS');
  await frames(p, tag); await fits(p, '.rb', tag);
  await p.screenshot({ path: D + 'bridge-morning.png' });
  // an intent, then the field let go: its step is done
  await p.fill('#logIntent', 'Sample intent for the day'); await p.click('.rb-set .phead');
  await until(async () => (await p.locator('.rb-sintent.done').count()) === 1, 3000, 'the intent step done');
  assert.ok(/^SET THE DAY 1 OF \d DONE/.test(await txt(p, '.rb-set')), await txt(p, '.rb-set'));
  // today's orders: the last step, and the day watch takes over
  await p.click('.rb-sorders [data-act="plan"]'); await p.waitForSelector('.cand:not(.isdone)');
  await p.click('.cand:not(.isdone):not([aria-pressed="true"]) >> nth=0'); await p.click('#planSave');
  // a clash today (some weekdays of the simulated week): its step is the last one, acknowledged here
  if (await p.locator('.rb-sclash:not(.done) .rb-ack').count()) { await until(async () => (await p.locator('.rb-sorders.done').count()) === 1, 5000, 'the orders step done');
    for (let left = await p.locator('.rb-sclash:not(.done)').innerText().then(x => 1 + +((x.match(/and (\d+) more/) || [0, 0])[1])); left > 0; left--) {   // one at a time: each ACKNOWLEDGE shows the next
      const was = await txt(p, '.rb-sclash'); await p.click('.rb-sclash:not(.done) .rb-ack');
      if (left > 1) await until(async () => (await txt(p, '.rb-sclash')) !== was, 3000, 'the next clash');
    }
  }
  await until(async () => (await txt(p, '#eyebrow')).startsWith('DAY WATCH · '), 10000, 'the day watch, once every step is done');
  assert.ok(await p.$('.rb.rb-day [data-panel="prio"] .prio'), 'ORDERS with the pick');
  await strip(p, 'DAY');   // the strip moves with it
  assert.strictEqual(await p.inputValue('.rb-mission #logIntent'), 'Sample intent for the day', 'the intent moves to the bar');
  await ctx.close();

  // ---- DAY
  ({ ctx, p } = await open(1180, 820, '13', '05'));
  tag = 'day: ';
  assert.strictEqual(await txt(p, '#eyebrow'), 'DAY WATCH · 13:05');
  await strip(p, 'DAY');
  assert.ok(/^BEARING (Steady hands|Open door) INTENT$/.test(await txt(p, '.rb-mission')) && await p.$('.rb-mission #logIntent'), tag + 'BEARING and INTENT, whole, under the header: ' + await txt(p, '.rb-mission'));
  const b1 = await txt(p, '.rb-mission .ov-bearing span'); await p.click('.rb-mission .ov-bearing'); await settled(p, 300);
  assert.notStrictEqual(await txt(p, '.rb-mission .ov-bearing span'), b1, tag + 'BEARING rotates on a tap');
  // the ribbon: one NOW, one NEXT, the day with names on its blocks
  assert.strictEqual(await p.locator('.rb-ribbon .ov-now').count(), 1);
  assert.ok(await p.locator('.rb-ribbon .ov-next').count() <= 1, tag + 'at most one NEXT line');
  assert.strictEqual(await p.locator('.rb-then, .rb-add, .rb-pin').count(), 0, tag + 'no Then line, no +, no pins (W9)');
  assert.strictEqual(await p.locator('.rb-ribbon .ov-ticks span').count(), 8, tag + '07 to 21');
  const blocks = await p.locator('.rb-band .ov-blk').count(), named = await p.locator('.rb-band .ov-blk .rb-bl').count();
  assert.ok(blocks > 0 && named === blocks, tag + 'every block carries its name: ' + named + ' of ' + blocks);
  // ORDERS beside SHIP'S STATUS
  const cols = await p.$$eval('.rb-cols > .rb-card', cs => cs.map(c => { const r = c.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), h2: c.querySelector('.phead h2').textContent }; }));
  assert.deepStrictEqual(cols.map(c => c.h2), ['ORDERS OF THE DAY', "SHIP'S STATUS"], tag + 'the columns');
  assert.ok(cols[0].y === cols[1].y && cols[0].x < cols[1].x, tag + 'side by side: ' + JSON.stringify(cols));
  assert.ok(await p.$('[data-panel="prio"] .prio'), tag + 'this morning\'s pick in ORDERS');
  await p.setViewportSize({ width: 1180, height: 1500 }); await settled(p, 300); await p.screenshot({ path: D + 'bridge-day-all.png' }); await p.setViewportSize({ width: 1180, height: 820 }); await settled(p, 300);
  await frames(p, tag); await fits(p, '.rb', tag);
  // a redraw leaves the page where it was (2.62.1)
  const pos = () => p.evaluate(() => ({ y: Math.round(scrollY), c: document.getElementById('content').scrollTop }));
  await p.evaluate(() => { document.getElementById('content').scrollTop = 60; }); await settled(p, 150);
  const before = await pos();
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await settled(p, 600);
  assert.deepStrictEqual(await pos(), before, tag + 'the redraw keeps the page where it was');
  await p.evaluate(() => { document.getElementById('content').scrollTop = 0; });
  await p.screenshot({ path: D + 'bridge-day.png' });
  await ctx.close();

  // ---- EVENING
  ({ ctx, p } = await open(1180, 820, '18', '30'));
  tag = 'evening: ';
  assert.strictEqual(await txt(p, '#eyebrow'), 'EVENING WATCH · 18:30');
  await strip(p, 'EVENING');
  assert.deepStrictEqual(await p.$$eval('.rb-mission .rb-mk', l => l.map(x => x.textContent)), ['BEARING', 'YOU SET OUT TO']);
  const sd = await txt(p, '.rb-sd .phead'), tm = await txt(p, '.rb-tm .phead');
  assert.ok(/^STAND DOWN (\d+ TO SECURE|SECURED)$/.test(sd), sd);
  assert.ok(/^TOMORROW [A-Z]+DAY \d\d [A-Z]{3}$/.test(tm), tm);
  const keys = await p.$$eval('.rb-sd .rb-row > b', l => l.map(x => x.textContent));
  assert.ok(keys[0] === 'ORDERS' && keys.includes('HABITS') && keys.includes('LOG'), tag + keys.join());
  assert.ok(await p.$('.rb-sd .rb-meal [data-mlnow="had"]'), tag + 'the dinner question');
  assert.strictEqual(await p.locator('.rb-habrow').count(), 1, tag + 'habits once, in STAND DOWN');
  assert.strictEqual(await p.locator('.rb-meal').count(), 1, tag + 'dinner once');
  assert.strictEqual(await p.getAttribute('.rb-tm [data-act="plan"]', 'data-day'), TOMORROW, tag + 'PICK TOMORROW\'S ORDERS plans tomorrow');
  const ev = await p.$$eval('.rb-cols > *', cs => cs.map(c => { const r = c.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), c: c.className }; }));
  assert.ok(/rb-sd/.test(ev[0].c) && /rb-stack/.test(ev[1].c) && ev[0].y === ev[1].y && ev[0].x < ev[1].x, tag + 'STAND DOWN beside TOMORROW: ' + JSON.stringify(ev));
  assert.ok(await p.locator('.rb-stack > .rb-tm + .rb-status').count() === 1, tag + 'SHIP\'S STATUS under TOMORROW');
  await frames(p, tag); await fits(p, '.rb-cols', tag);
  await p.screenshot({ path: D + 'bridge-evening.png' });
  // MOVE TO TOMORROW: off today's orders, onto tomorrow's in Notion
  const mv = await p.getAttribute('.rb-sd [data-rbmove] >> nth=0', 'data-rbmove'), title = await txt(p, '.rb-left:has([data-rbmove="' + mv + '"]) > span:first-child');
  moved.push(mv);
  await p.click('[data-rbmove="' + mv + '"]');
  await until(async () => (await txt(p, '#toast')) === "Moved to tomorrow's orders.", 8000, 'the toast');
  await until(async () => (await p.locator('[data-rbmove="' + mv + '"]').count()) === 0, 8000, 'gone from today');
  const tasks = (await (await fetch(B + '&action=stats')).json()).tasks;
  assert.ok(tasks.some(t => t[0] === title && t[2] === TOMORROW), 'Focus is tomorrow in Notion: ' + title);
  // phone width: stacked, no sideways scroll
  await p.setViewportSize({ width: 400, height: 860 }); await settled(p, 400);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 401), 'phone: no sideways scroll');
  await p.screenshot({ path: D + 'bridge-evening-phone.png', fullPage: true });
  await ctx.close();

  // ---- night: before 06:00 no block is lit, and NIGHT WATCH is spelt out
  ({ ctx, p } = await open(1180, 820, '05', '20'));
  assert.strictEqual(await txt(p, '#eyebrow'), 'NIGHT WATCH · 05:20');
  await strip(p, null);
  await ctx.close();

  // ---- portrait: the day watch's columns stack in the same order
  ({ ctx, p } = await open(820, 1180, '13', '05'));
  const pc = await p.$$eval('.rb-cols > .rb-card', cs => cs.map(c => { const r = c.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top) }; }));
  assert.ok(pc.length === 2 && pc[0].x === pc[1].x && pc[0].y < pc[1].y, 'portrait: stacked, ORDERS first: ' + JSON.stringify(pc));
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'portrait: no sideways scroll');
  await p.screenshot({ path: D + 'bridge-portrait.png', fullPage: true });
  // leaving the Bridge hides the pill
  await p.click('[data-screen="today"].nav'); await settled(p, 400);
  assert.ok(await p.isHidden('#condSlot'), 'the pill is the Bridge\'s');
  await ctx.close();

  await b.close();
  for (const id of moved) await fetch(U, { method: 'POST', body: JSON.stringify({ key: K, action: 'focus', id, day: '' }) });   // leave the lane's tasks unpicked
  await fetch(B + '&action=mealmode&cap=0&reset=1'); await fetch(B + '&action=inboxmode&cap=0');
  console.log('errors', errs);
  assert.deepStrictEqual(errs, []);
  console.log('ok app_e2e78');
})().catch(e => { console.error(e); process.exit(1); });
