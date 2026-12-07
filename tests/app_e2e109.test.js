// 2.105.2 (Timothy, 4 Dec): checking off a priority on the Bridge went grey and struck through, toasted "Done. Marked Done
// in Notion.", then came back active. The tap's redraw starts a background read of the task list when the list is over
// 5 minutes old; that read answers after the write, with the status Notion had before it (it began first, or Notion's
// query lagged the write), and replaced the list. Here the read is held until the write has answered and is then
// delivered with the old status: the tick must stay, a reopen must stay reopened, and a later read that agrees is kept.
const { chromium } = require('playwright');
const assert = require('assert');
const until = require('./lib/explain').until(10000, 150);
const D = __dirname + '/out/', B = 'http://127.0.0.1:8093';
(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: new Date('2026-10-06T10:40:00-05:00') }); await p.clock.resume();   /* DAY WATCH (2.110): ORDERS on the Bridge */
  await p.goto('http://localhost:8080/');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('tos.start.v1', '"bridge"'); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: 'http://127.0.0.1:8093/macros/s/test/exec', key: 'k'.repeat(64) })); });
  await p.reload();
  await until(async () => (await p.locator('.prio').count()) > 0, 15000, 'the priorities on the Bridge');
  if (!(await p.locator('.prio:not(.done)').count())) {   // run alone, the simulated bridge has none open: pick one
    await p.click('[data-act="plan"]'); await p.waitForSelector('.cand:not(.isdone)');
    await p.click('.cand:not(.isdone):not([aria-pressed="true"]) >> nth=0'); await p.click('#planSave');
    await until(async () => (await p.locator('.prio:not(.done)').count()) > 0, 10000, 'an open priority on the Bridge');
  }
  // Requests to the bridge still out. A clock jump while one is out is the app's 45 s limit passing: it gives up on it
  // ("app paused"), as it should after a sleep, and the read the step waited for never lands (seen on a busy machine,
  // 4 Dec). So a step lets any read out come back before it jumps.
  let out = 0;
  p.on('request', q => { if (q.url().startsWith(B)) out++; });
  const back = q => { if (q.url().startsWith(B)) out--; };
  p.on('requestfinished', back); p.on('requestfailed', back);
  const idle = () => until(async () => out === 0, 10000, 'no bridge request out');
  const id = await p.locator('.prio:not(.done)').first().getAttribute('data-task');
  const row = '.prio[data-task="' + id + '"]';

  // The simulated Notion lags: every task-list read answers only after the status write has, saying what it said before.
  let reads = 0, writes = 0, release = null, gate = null, lagged = null;
  const arm = () => { gate = new Promise(r => { release = r; }); };
  const isRead = body => body.action === 'tasks' || (body.action === 'batch' && /"action":"tasks"/.test(body.calls || ''));
  const stale = (o, st) => { if (Array.isArray(o)) o.forEach(x => stale(x, st)); else if (o && typeof o === 'object') { if (o.id === id && 'status' in o) o.status = st; Object.values(o).forEach(x => stale(x, st)); } };
  await p.route(B + '/**', async r => {
    let body = {}; try { body = JSON.parse(r.request().postData() || '{}'); } catch (e) { /* not JSON */ }
    if (body.action === 'status') { const res = await r.fetch(); writes++; await r.fulfill({ response: res }); setTimeout(() => release && release(), 300); return; }
    if (lagged && isRead(body)) {
      reads++; const res = await r.fetch(), j = await res.json(), st = lagged; await gate;
      stale(j, st); return r.fulfill({ response: res, body: JSON.stringify(j) });
    }
    return r.continue();
  });

  // ---- 1: the list is 6 minutes old, so the tap's redraw reads it again, and the read comes back after the write, stale
  await p.clock.fastForward(6 * 60000);
  arm(); lagged = '⬜ To Do';
  await p.click(row);
  await until(async () => (await p.textContent('#toast')).includes('Done. Marked Done in Notion.'), 10000, 'the toast');
  await until(async () => reads > 0, 10000, 'a read of the task list after the tap');
  assert.ok(writes > 0, 'the write went');
  await p.waitForTimeout(1200);   // the held read is let go 300 ms after the write, then redraws
  assert.ok(await p.locator(row + '.done').count() === 1, 'still done after the stale read: ' + await p.locator(row).getAttribute('class'));
  assert.strictEqual(await p.getAttribute(row, 'aria-pressed'), 'true');
  await p.screenshot({ path: D + 'prio-stays-done.png' });
  lagged = null;   // Notion catches up

  // ---- 2: reopen it while a read (begun before the tap) is still out; it answers after the write, saying Done
  await idle(); await p.clock.fastForward(3 * 60000);
  assert.strictEqual(await p.locator(row + '.done').count(), 1, 'still done once Notion caught up and the hold ended');
  await idle(); const r0 = reads; arm(); lagged = '✅ Done';
  await p.clock.fastForward(3 * 60000);
  await until(async () => reads > r0, 10000, 'a read out before the tap');
  await p.click(row);
  await until(async () => (await p.textContent('#toast')).includes('Reopened in Notion.'), 10000, 'reopened');
  await p.waitForTimeout(1200);
  assert.strictEqual(await p.locator(row + '.done').count(), 0, 'still open after the stale read');
  lagged = null;

  // ---- 3: the hold ends: six minutes on, a read that says Done (as if changed in Notion itself) is believed
  gate = Promise.resolve(); lagged = '✅ Done';
  await idle(); await p.clock.fastForward(6 * 60000);
  await idle(); await p.clock.fastForward(60000);   // the Bridge's own refresh reads the list again
  await until(async () => (await p.locator(row + '.done').count()) === 1, 10000, 'Notion\'s own change shown once the hold is over');
  await p.unroute(B + '/**');   // the simulated bridge itself still has it open, as the lane found it
  console.log('errors', errs); await b.close();
  if (errs.length) process.exit(1);
})().catch(e => { console.error(e); process.exit(1); });
