// SHEETS HOLD THE PAGE STILL (2.56.1; simulated bridge on :8105): when the Bridge is taller than the screen,
// so the page itself scrolls. When a field in a sheet took the focus, iPadOS scrolled that page to reveal it and then
// aimed taps in the sheet as if it had moved: ADD, SET PRIORITIES and the selects missed. Now an open sheet pins the
// page where it is: it can't be scrolled underneath (as iPadOS would), taps land on what's drawn, PLAN TODAY adds a
// task and sets priorities, and closing the sheet leaves the page exactly where it was. The same for CAPTURE.
const { chromium } = require('playwright');
const { quiet, settled } = require('./lib/settle');
const { lane, P8105 } = require('./lib/lane');   // this lane's copy of each simulated server (run.sh)
const assert = require('assert');
const K = 'k'.repeat(64), U = 'http://127.0.0.1:' + P8105 + '/macros/s/test/exec';
// a sheet taller than the screen scrolls inside itself: each field is brought into view there first, as a finger would
const hits = (p, id) => p.evaluate(idv => { const el = document.getElementById(idv); el.scrollIntoView({ block: 'nearest' }); const r = el.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && (h === el || el.contains(h)); }, id);

// three picks is the limit, and the simulated bridge remembers earlier ones: unpick until there's room to add
const room = async p => { while (await p.locator('#planSheet .cand[aria-pressed="true"]').count() > 2) await p.click('#planSheet .cand[aria-pressed="true"] >> nth=0'); };

(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 820, height: 820 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  await quiet(ctx);
  await lane(ctx);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  const posts = []; p.on('request', r => { if (r.method() === 'POST') posts.push(JSON.parse(r.postData() || '{}').action); });
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, u]) => { localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: u, key: k })); localStorage.setItem('tos.start.v1', JSON.stringify('bridge')); }, [K, U]);
  await p.reload(); await p.waitForSelector('#planBtn', { state: 'attached' }); await settled(p, 2500);

  // ---- a short screen (2.110: the three watches fit a full portrait iPad, so 820 tall, as with the keyboard up): the page scrolls
  const tall = await p.evaluate(() => document.scrollingElement.scrollHeight - innerHeight);
  assert.ok(tall > 300, 'the page scrolls in portrait: ' + tall);
  await p.evaluate(() => window.scrollTo(0, 260)); await p.waitForTimeout(100);
  const y0 = await p.evaluate(() => window.scrollY);
  const at = await p.evaluate(() => document.querySelector('.phead').getBoundingClientRect().top);

  // ---- PLAN TODAY: pinned while open; the iPad's "reveal the field" scroll can't move it
  await p.evaluate(() => document.getElementById('planBtn').click()); await p.waitForSelector('#planNew');   // a click that doesn't scroll the page first
  assert.ok(await p.evaluate(() => document.documentElement.classList.contains('sheet-lock')), 'pinned');
  assert.strictEqual(await p.evaluate(() => Math.round(document.querySelector('.phead').getBoundingClientRect().top)), Math.round(at), 'nothing moved when it pinned');
  await p.click('#planNew'); await p.keyboard.type('Sample task from the sheet');
  await p.evaluate(() => { window.scrollTo(0, 900); document.scrollingElement.scrollTop = 900; });   // what iPadOS does on focus
  await p.waitForTimeout(100);
  assert.strictEqual(await p.evaluate(() => window.scrollY), 0, 'the page underneath did not scroll');
  for (const id of ['planNew', 'planArea', 'planPri', 'planAdd', 'planCancel', 'planSave']) assert.ok(await hits(p, id), id + ' is where it is drawn');
  assert.strictEqual(await p.evaluate(() => window.scrollY), 0, 'only the sheet scrolled');
  await p.selectOption('#planPri', { index: 1 });
  await room(p); await p.click('#planAdd'); await p.waitForFunction(() => /Added to Master Task List/.test(document.getElementById('toast').textContent), null, { timeout: 8000 });
  assert.ok(posts.includes('addtask'));
  await p.click('#planSave'); await p.waitForFunction(() => document.getElementById('planScrim').hidden, null, { timeout: 8000 });
  await p.waitForTimeout(300);
  assert.ok(!(await p.evaluate(() => document.documentElement.classList.contains('sheet-lock'))), 'let go');
  assert.strictEqual(await p.evaluate(() => window.scrollY), y0, 'back where it was');
  assert.strictEqual(await p.evaluate(() => document.body.style.top), '');

  // ---- fresh tasks arriving while a new one is being written (2.118): nothing typed is lost, and typing goes on
  let free; const gate = new Promise(r => { free = r; });
  const slow = async r => { if (/"action":"tasks"/.test(r.request().postData() || '')) await gate; await r.continue(); };
  await p.route('**/macros/**', slow);
  await p.evaluate(() => { document.getElementById('planBtn').click(); }); await p.waitForSelector('#planNew');
  await p.waitForTimeout(400);   // the sheet's own rise
  await p.click('#planNew'); await p.keyboard.type('Half a tsk'); await p.keyboard.press('ArrowLeft'); await p.keyboard.press('ArrowLeft');
  await p.selectOption('#planArea', { index: 1 });
  const chosen = await p.inputValue('#planArea'); assert.ok(chosen);
  await p.focus('#planNew'); await p.evaluate(() => { document.getElementById('planNew').setSelectionRange(8, 8); document.getElementById('planNew').dataset.old = '1'; });
  free(); await p.waitForFunction(() => { const e = document.getElementById('planNew'); return e && !e.dataset.old; }, null, { timeout: 8000 });   // drawn again
  assert.strictEqual(await p.inputValue('#planNew'), 'Half a tsk', 'the text is still there');
  assert.strictEqual(await p.inputValue('#planArea'), chosen, 'and the area');
  await p.keyboard.type('a'); assert.strictEqual(await p.inputValue('#planNew'), 'Half a task', 'typing goes on where it was');
  await p.unroute('**/macros/**', slow);
  await room(p); await p.click('#planAdd'); await p.waitForFunction(() => document.getElementById('planNew').value === '', null, { timeout: 8000 });
  assert.strictEqual(await p.inputValue('#planArea'), '', 'added: the fields are empty again');
  await p.click('#planSave'); await p.waitForFunction(() => document.getElementById('planScrim').hidden, null, { timeout: 8000 }); await p.waitForTimeout(300);

  // ---- CAPTURE the same; CANCEL lets go too
  await p.evaluate(() => document.getElementById('capBtn').click()); await p.waitForSelector('#capText');
  assert.ok(await p.evaluate(() => document.documentElement.classList.contains('sheet-lock')));
  await p.click('#capText'); await p.evaluate(() => window.scrollTo(0, 900)); await p.waitForTimeout(100);
  assert.strictEqual(await p.evaluate(() => window.scrollY), 0);
  assert.ok(await hits(p, 'capSave'), 'SAVE is where it is drawn');
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  assert.strictEqual(await p.evaluate(() => window.scrollY), y0, 'back where it was');
  assert.ok(!(await p.evaluate(() => document.documentElement.classList.contains('sheet-lock'))));

  assert.deepStrictEqual(errs, []);
  await b.close();
  console.log('e2e68 sheets hold the page: OK');
})().catch(e => { console.error(e); process.exit(1); });
