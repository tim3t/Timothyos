// 2.105.3 (Timothy, 4 Dec), on a NETWORK channel with the real clock and a relay that answers each video request 1.2 s
// late, as a NAS over Tailscale can:
//  1. UP NEXT in a programme's last seconds names what then plays (it often named the programme on screen: lengths are
//     kept to a tenth of a second, so "just after this one" could land back inside it);
//  2. changing programme, the next one plays from the top, without a jump (it started from 0, then jumped to where the
//     clock said: Safari showed the opening frames, then black while the jump loaded);
//  3. tuning in mid-programme the screen stays dark until the video is where the clock says: never shown while it jumps.
const { chromium } = require('playwright');
const { lane, P8104 } = require('./lib/lane');
const assert = require('assert');
const until = require('./lib/explain').until(10000, 150);
const K = 'k'.repeat(64), R = 'http://127.0.0.1:' + (process.env.RELAY_PORT || '8110');

(async () => {
  await fetch(R + '/__reset');
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  await lane(ctx);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: new Date('2026-11-27T14:05:00-06:00') }); await p.clock.resume();   // the real pace, away from the 02:00 to 06:00 sign-off
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, r, port]) => {
    localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: 'http://127.0.0.1:' + port + '/macros/s/test/exec', key: k }));
    localStorage.setItem('tos.nas.v1', JSON.stringify({ url: r, token: 'relay-test-token' }));
    localStorage.setItem('tos.pins.v1', JSON.stringify(['today', 'holodeck']));
    localStorage.setItem('tos.holo.v1', JSON.stringify({ chans: [{ id: 1, name: 'Test Network', dir: '/Video/Test Network', style: 'network', premiere: new Date('2026-11-27T00:00:00-06:00').getTime() }], ch: 1, look: 'crt', muted: true, level: false, copen: true }));
  }, [K, R, P8104]);
  await p.reload(); await p.waitForSelector('[data-screen="holodeck"].nav');
  await p.click('[data-screen="holodeck"].nav'); await p.waitForSelector('.hd-arch'); await p.click('[data-hdprog="visual"]'); await p.waitForSelector('#hdNow');
  await until(async () => !(await p.isDisabled('#hdPower')), 20000, 'ready to tune in');
  // every length measured first, as on Timothy's iPad, where they're kept: until then the lineup moves as each one comes in
  await until(async () => { const t = await p.textContent('#hdInfo1'); return /network/.test(t) && !/lengths \d+ of/.test(t); }, 30000, 'every length measured');
  // Lengths are kept to a tenth of a second, so about half of real files are stored a little longer than they play
  // (5.07 s kept as 5.1). These test files are all a few ms over a whole second (rounded down), so each is kept a tenth
  // longer here, as rounding up does: the case where UP NEXT named the programme on screen.
  await p.evaluate(() => { const L = JSON.parse(localStorage.getItem('tos.hololen.v1')); Object.keys(L).forEach(k => { if (k.includes('/Test Network/') && L[k].s > 0) L[k].s = Math.floor(L[k].s * 10) / 10 + .1; }); localStorage.setItem('tos.hololen.v1', JSON.stringify(L)); });
  await p.reload(); await p.waitForSelector('[data-screen="holodeck"].nav');
  await p.click('[data-screen="holodeck"].nav'); await p.waitForSelector('.hd-arch'); await p.click('[data-hdprog="visual"]'); await p.waitForSelector('#hdNow');
  await until(async () => !(await p.isDisabled('#hdPower')), 20000, 'ready to tune in again');

  // From here each video request answers 1.2 s late, and every frame the TV's state is written down.
  await p.route(u => /\.webm/.test(u.pathname), async r => { await new Promise(res => setTimeout(res, 1200)); r.continue().catch(() => {}); });
  await p.evaluate(() => {
    window.__vs = []; window.__up = [];
    const loop = () => {
      const v = document.getElementById('hdVideo'), u = document.getElementById('hdUpNext');
      if (v && v.getAttribute('src')) window.__vs.push({ src: v.getAttribute('src'), t: v.currentTime, shown: !v.classList.contains('hd-vwait') && getComputedStyle(v).opacity !== '0', seeking: v.seeking, rs: v.readyState });
      if (u && !u.hidden && v) { const s = u.innerText.replace(/\s+/g, ' ').trim(); if (!window.__up.length || window.__up[window.__up.length - 1].s !== s || window.__up[window.__up.length - 1].src !== v.getAttribute('src')) window.__up.push({ src: v.getAttribute('src'), s }); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    window.__chg = []; new MutationObserver(() => { const v = document.getElementById('hdVideo'); if (v) window.__chg.push(Math.round(performance.now()) + ' ' + decodeURIComponent((v.getAttribute('src') || '').split('?')[0]).split('/').pop()); }).observe(document.body, { attributes: true, attributeFilter: ['src'], subtree: true });
  });
  await p.click('#hdPower');
  const srcs = () => p.evaluate(() => [...new Set(window.__vs.map(x => x.src))]);
  await until(async () => (await srcs()).length >= 4, 60000, 'three changes of programme');

  const vs = await p.evaluate(() => window.__vs), up = await p.evaluate(() => window.__up), order = await srcs();
  const ep = src => decodeURIComponent(src.split('?')[0]).replace(/^.*\/Video\/Test Network\//, '');
  const SHOW = { angry_test: 'ANGRY TEST', show_two: 'SHOW TWO', third_show: 'THIRD SHOW' };

  console.log('order', order.map(ep).join(' → ')); console.log('changes', (await p.evaluate(() => window.__chg)).join(' | '));
  // 3 and 2: never shown while it jumps
  const bad = vs.filter(x => x.shown && x.seeking);
  assert.deepStrictEqual(bad.map(x => ep(x.src) + ' @' + x.t.toFixed(2)), [], 'the picture never shows while the video jumps');
  // 2: after tuning in, each next programme starts from the top: its first frames on screen are in its first second
  for (const src of order.slice(1, -1)) {   // the last had only just begun
    const firstShown = vs.find(x => x.src === src && x.shown && x.rs >= 2 && x.t > 0);
    assert.ok(firstShown && firstShown.t < 1, ep(src) + ' plays from the top: first shown at ' + (firstShown && firstShown.t.toFixed(2)));
  }
  // 1: UP NEXT over each programme names what plays next (the show, then MORE <show> · its episode for the same show)
  for (let i = 0; i + 1 < order.length; i++) {
    const said = up.filter(x => x.src === order[i]).map(x => x.s);
    if (!said.length) continue;
    const nextShow = SHOW[ep(order[i + 1]).split('/')[0]], nowShow = SHOW[ep(order[i]).split('/')[0]];
    said.forEach(s => assert.ok(s.startsWith('UP NEXT ' + (nextShow === nowShow ? 'MORE ' : '') + nextShow), 'over ' + ep(order[i]) + ', UP NEXT said "' + s + '"; then came ' + ep(order[i + 1])));
    assert.ok(!(nowShow !== nextShow && said.some(s => s.includes(nowShow))), 'never the show on screen: ' + said.join(' | '));
  }
  assert.ok(up.length >= 2, 'UP NEXT came up: ' + JSON.stringify(up));
  console.log('up next', up.map(x => ep(x.src) + ': ' + x.s).join(' | '));
  assert.deepStrictEqual(errs, []);
  await b.close();
  console.log('HOLODECK programme changes: UP NEXT names what follows, the next plays from the top, never shown mid-jump: ok');
})().catch(e => { console.error(e); process.exit(1); });
