// TURBOLIFT (2.100; Timothy's T1, 2 Dec): on ALL STATIONS a shaft takes the scroll bar's place and a pixel lift car
// rides it. The readout names the deck (a station group) in view, and every deck turns up as the list scrolls, the
// slim ones too (Timothy couldn't reach DECK 4 in the mockup); the doors open at the bottom deck and shut on the way
// up; a tap dings the car; dragging the car scrolls the list; the readout's pixel font comes with the app; on a phone
// (the whole page scrolls) there's no shaft; closing ALL STATIONS hides it. No bridge needed: a link that answers nothing.
const { chromium } = require('playwright');
const assert = require('assert');
const until = require('./lib/explain').until(10000, 100);
const K = 'k'.repeat(64), U = 'http://127.0.0.1:9/macros/s/test/exec';   // nothing listens there

(async () => {
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, u]) => { localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: u, key: k })); }, [K, U]);
  await p.reload(); await p.waitForSelector('#allBtn');
  const shaft = () => p.evaluate(() => { const s = document.getElementById('liftShaft'); return s && { hidden: s.hidden || getComputedStyle(s).display === 'none', deck: s.dataset.deck, doors: s.dataset.doors, ding: s.dataset.ding || '', read: document.getElementById('liftRead').innerText.replace(/\s+/g, ' ').trim(), top: parseInt(document.getElementById('liftCar').style.top, 10) }; });
  const frame = () => p.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));

  // ---- ALL STATIONS: the shaft, the car at the top, DECK 1, doors shut, no scroll bar of its own
  await p.click('#allBtn');
  await until(async () => { const s = await shaft(); return s && !s.hidden && s.deck === '1'; }, 8000, 'the shaft');
  const groups = await p.$$eval('#launch .st-group .phead h2', hs => hs.map(h => h.textContent.trim()));
  assert.ok(groups.length >= 4 && groups[0] === 'TIME', groups.join());
  let s = await shaft();
  assert.strictEqual(s.read, 'DECK 1 TIME');
  await until(async () => (await shaft()).doors === 'shut', 4000, 'doors shut at the top');
  assert.ok(await p.$eval('#launch', l => l.scrollHeight > l.clientHeight + 100), 'ALL STATIONS scrolls in the iPad layout');
  assert.ok(await p.$eval('#launch', l => getComputedStyle(l).scrollbarWidth === 'none'), 'the shaft in place of the scroll bar');
  assert.strictEqual(await p.locator('#liftMarks .lift-mark').count(), groups.length, 'a mark on the shaft wall for each deck');
  assert.ok(await p.evaluate(() => document.fonts.check('8px "Press Start 2P"')), 'the pixel font comes with the app');
  await p.screenshot({ path: __dirname + '/out/turbolift-top.png' });

  // ---- every deck turns up, in order, as the list scrolls (the slim ones too: Timothy's note on the mockup)
  const seen = [], max = await p.$eval('#launch', l => l.scrollHeight - l.clientHeight);
  let lastTop = -1, steps = 0;
  for (let y = 0; y <= max + 8; y += 8) {
    await p.$eval('#launch', (l, v) => { l.scrollTop = v; }, y); await frame();
    s = await shaft();
    if (seen[seen.length - 1] !== s.deck) seen.push(s.deck);
    assert.ok(s.top >= lastTop, 'the car only goes down as the list does'); lastTop = s.top; steps++;
  }
  assert.deepStrictEqual(seen, groups.map((g, i) => String(i + 1)), 'every deck, in order: ' + seen.join(','));
  assert.ok((await shaft()).read.startsWith('DECK ' + groups.length + ' '), 'the last deck at the bottom');
  // ---- the bottom deck: the doors open; on the way up they shut
  await until(async () => (await shaft()).doors === 'open', 4000, 'doors open at the bottom');
  assert.ok(lastTop > 400, 'the car at the foot of the shaft: ' + lastTop);
  await p.screenshot({ path: __dirname + '/out/turbolift-bottom.png' });
  await p.$eval('#launch', l => { l.scrollTop = 0; });
  await until(async () => { const z = await shaft(); return z.doors === 'shut' && z.deck === '1'; }, 4000, 'doors shut again, back at DECK 1');

  // ---- the easter egg: a tap dings it; a drag scrolls the list
  let car, y0 = -1;   // measured once the car has stopped: it glides for 0.12 s, and a spot taken mid-glide is empty by the drag (CI, 21 Dec)
  await until(async () => { car = await p.locator('#liftCar').boundingBox(); const same = car.y === y0; y0 = car.y; return same; }, 4000, 'the car at rest');
  await p.mouse.click(car.x + car.width / 2, car.y + car.height / 2);
  await until(async () => (await shaft()).ding === '1', 2000, 'the ding');
  await until(async () => (await shaft()).ding === '' && (await shaft()).doors === 'shut', 6000, 'and back to shut');
  const before = await p.$eval('#launch', l => l.scrollTop);
  await p.mouse.move(car.x + car.width / 2, car.y + car.height / 2); await p.mouse.down();
  await p.mouse.move(car.x + car.width / 2, car.y + car.height / 2 + 120, { steps: 6 }); await p.mouse.up();
  assert.ok((await p.$eval('#launch', l => l.scrollTop)) > before + 40, 'dragging the car scrolls the list');

  // ---- closing ALL STATIONS hides it; a station screen has no shaft
  await p.click('[data-launch="close"]');
  assert.ok((await shaft()).hidden, 'hidden with ALL STATIONS');

  // ---- a phone: the whole page scrolls, no shaft
  await p.setViewportSize({ width: 400, height: 860 }); await p.click('#allBtn'); await frame();
  assert.ok((await shaft()).hidden, 'no shaft at phone width');
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 400), 'no sideways scroll');

  assert.deepStrictEqual(errs, []);
  await b.close();
  console.log('TURBOLIFT: the shaft, DECK 1, every deck in order over ' + steps + ' steps, doors at the bottom, the ding, the drag, hidden on close and on a phone: ok');
})().catch(e => { console.error(e); process.exit(1); });
