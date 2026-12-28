// STORAGE (2.16.0): the NAS through its read-only relay (simulated on :8110). Set up in Systems
// (address + token, kept on the iPad), wrong token refused, folders listed with the relay's built-in
// placeholders left out, a folder opened in natural order, an episode played, skipped and paused,
// the place kept on the iPad and offered under CONTINUE LISTENING after a reload, a pill on other
// screens while it plays, MARK PLAYED moving to the next one, filters, phone width. Names invented.
const { chromium } = require('playwright');
const { quiet, settled } = require('./lib/settle');
const { lane, P8103 } = require('./lib/lane');   // this lane's copy of each simulated server (run.sh)
const assert = require('assert');
const deep = require('./lib/deep');   // 2.85 (A4): saved copies live in the deep store
const D = __dirname + '/out/', R = 'http://127.0.0.1:' + (process.env.RELAY_PORT || '8110');
const txt = async (p, sel) => (await p.innerText(sel)).replace(/\s+/g, ' ').trim();
const cur = p => p.evaluate(() => { const a = document.getElementById('nasAudio'); return a ? { t: a.currentTime, paused: a.paused, src: a.src } : null; });

const audio = async p => { await p.click('[data-screen="holodeck"].nav'); await p.waitForSelector('[data-hdprog="audio"]'); await p.click('[data-hdprog="audio"]'); await p.waitForFunction(() => !document.querySelector('.hd-arch')); };   // 2.47: STORAGE is HOLODECK → AUDIO, through the arch
const home = async p => { await audio(p); if (await p.$('.nas-now')) { await p.click('.nas-now [data-nasdir]'); await p.click('.nas-crumbs [data-nasdir="/"]'); } };   // the folders page (AUDIO opens the player while something plays)
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  await quiet(ctx);
  await lane(ctx);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8080/');
  await p.evaluate(() => { localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: 'http://127.0.0.1:' + P8103 + '/macros/s/test/exec', key: 'k'.repeat(64) })); localStorage.setItem('tos.pins.v1', JSON.stringify(['today', 'week', 'loom', 'review', 'log', 'library', 'storage'])); });
  await p.reload(); await settled(p, 1500);

  // ---- not set up yet: Storage points to Systems
  await home(p); await p.waitForTimeout(300);
  assert.ok((await txt(p, '#content')).includes('Add the relay address and token under NAS RELAY in Systems'));
  await p.click('[data-nas="systems"]'); await p.waitForSelector('#sec-storage');

  // ---- wrong token refused, then the right one
  await p.fill('#nasUrl', R); await p.fill('#nasTok', 'nope'); await p.click('[data-act="nassave"]');
  await p.waitForFunction(() => /refused the token/.test(document.getElementById('nasErr').textContent), null, { timeout: 5000 });
  await p.fill('#nasUrl', R); await p.fill('#nasTok', 'relay-test-token'); await p.click('[data-act="nassave"]');
  await p.waitForFunction(() => /Storage connected/.test(document.getElementById('toast').textContent), null, { timeout: 5000 });
  assert.ok((await txt(p, '#sec-storage')).includes('•••• oken'), 'token shown masked');
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('tos.nas.v1')));
  assert.strictEqual(saved.token, 'relay-test-token');

  // ---- front page: folders, not the placeholders or hidden ones
  await home(p); await p.waitForSelector('.nas-share');
  const shares = await p.$$eval('.nas-share b', n => n.map(x => x.textContent));
  assert.deepStrictEqual(shares, ['MUSIC', 'PODCASTS']);
  assert.ok((await txt(p, '.nas-status')).includes('ONLINE'));
  await p.screenshot({ path: D + 'storage-home.png' });

  // ---- a folder: natural order, non-audio can't play
  await p.click('.nas-share >> text=PODCASTS'); await p.waitForSelector('.nas-row');
  await p.click('.nas-row >> text=Show A'); await p.waitForSelector('[data-nasplay]');
  assert.strictEqual(await txt(p, '#title'), 'SHOW A');
  const names = await p.$$eval('.nas-row .nas-nm', n => n.map(x => x.childNodes[x.childNodes.length > 1 && x.firstChild.tagName === 'I' ? 1 : 0].textContent));
  assert.deepStrictEqual(names, ['ep 1', 'ep 2', 'ep 10', 'notes.txt'], 'numbers sort naturally');
  assert.ok((await txt(p, '.nas-row.other')).includes("CAN'T PLAY"));

  // ---- play, skip, pause: the place is kept on this iPad
  await p.click('[data-nasplay="/Podcasts/Show A/ep 1.wav"]');
  await p.waitForFunction(() => { const a = document.getElementById('nasAudio'); return a && a.currentTime > 0.5; }, null, { timeout: 8000 });
  let c = await cur(p);
  assert.ok(c.src.includes('k=relay-test-token') && c.src.includes('/Podcasts/Show%20A/ep%201.wav'));
  await p.waitForSelector('#nasBar'); assert.ok((await txt(p, '#nasBar')).includes('ep 1'));
  await p.click('#nasBar [data-nas="fwd"]'); await p.waitForTimeout(400);
  await p.click('#nasBar [data-nas="toggle"]'); await p.waitForTimeout(400);
  c = await cur(p); assert.ok(c.paused && c.t > 30, 'skipped 30 s and paused: ' + c.t);
  const pl = await p.evaluate(() => JSON.parse(localStorage.getItem('tos.plays.v1'))['/Podcasts/Show A/ep 1.wav']);
  assert.ok(pl.p > 30 && pl.d > 89 && !pl.done, 'place saved: ' + JSON.stringify(pl));
  assert.ok((await txt(p, '.nas-row.cur')).includes('LEFT'), 'row shows time left');

  // ---- other screens: a pill while it's playing
  await p.click('#nasBar [data-nas="toggle"]'); await p.waitForTimeout(300);
  await p.click('[data-screen="today"].nav'); await p.waitForTimeout(400);
  assert.ok(await p.isVisible('#nasMini'), 'pill on other screens');
  assert.ok((await txt(p, '#nasMini')).includes('ep 1'));
  await p.screenshot({ path: D + 'storage-pill.png' });
  // ---- the pill: room at the bottom of the page, minimize (remembered), close
  assert.strictEqual(await p.evaluate(() => getComputedStyle(document.getElementById('content')).paddingBottom), '96px', 'room for the pill');
  await p.click('#nasMini [data-nas="min"]'); await p.waitForTimeout(150);
  assert.ok(await p.evaluate(() => document.getElementById('nasMini').classList.contains('min')));
  assert.ok(!(await p.isVisible('#nasMini .nas-mt')) && await p.isVisible('#nasMini [data-nas="toggle"]'), 'just the play button');
  assert.strictEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('tos.naspref.v1')).mini), true);
  await p.click('[data-screen="week"].nav'); await p.waitForTimeout(300);
  assert.ok(await p.evaluate(() => document.getElementById('nasMini').classList.contains('min')), 'stays minimized across screens');
  await p.click('#nasMini [data-nas="max"]'); await p.waitForTimeout(150);
  await p.click('#nasMini [data-nas="close"]'); await p.waitForTimeout(200);
  assert.ok(!(await p.isVisible('#nasMini')) && (await cur(p)).paused, 'closed: paused and put away');
  assert.ok((await txt(p, '#toast')).includes('CONTINUE LISTENING'));
  assert.strictEqual(await p.evaluate(() => getComputedStyle(document.getElementById('content')).paddingBottom), '6px', 'room given back');
  await home(p); await p.waitForSelector('#nasBar');
  await p.click('#nasBar [data-nas="toggle"]'); await p.waitForTimeout(300);
  await p.click('[data-screen="today"].nav'); await p.waitForTimeout(300);
  assert.ok(await p.isVisible('#nasMini'), 'playing again brings it back');
  await p.click('#nasMini [data-nas="open"]'); await p.waitForSelector('.nas-now');
  assert.ok(!(await p.isVisible('#nasMini')), 'no pill on Storage itself');
  await p.screenshot({ path: D + 'storage-now.png' });
  await p.click('.nas-ctl.big [data-nas="toggle"]'); await p.waitForTimeout(300);

  // ---- after a reload: CONTINUE LISTENING picks up the place
  await p.reload(); await settled(p, 1200);
  await home(p); await p.waitForSelector('.nas-ep');
  assert.ok((await txt(p, '.nas-cont')).includes('ep 1'));
  await p.click('.nas-ep'); await p.waitForSelector('.nas-now');
  await p.waitForFunction(() => { const a = document.getElementById('nasAudio'); return a && a.currentTime > 30 && !a.paused; }, null, { timeout: 8000 });

  // ---- MARK PLAYED: on to the next one in the folder
  await p.waitForFunction(() => document.querySelectorAll('.nas-now ~ section .nas-row').length > 0, null, { timeout: 5000 });   // drawn as soon as the folder's list arrives (2.38: it used to wait for an unrelated redraw)
  assert.ok((await txt(p, '#content')).includes('UP NEXT'));
  await p.click('[data-nas="markplayed"]');
  await p.waitForFunction(() => { const h = document.querySelector('.nas-now h3'); return h && h.textContent === 'ep 2'; }, null, { timeout: 5000 });   // its file already read ahead (2.43.1), so the source may be in memory
  assert.ok((await txt(p, '.nas-now h3')) === 'ep 2');
  const p1 = await p.evaluate(() => JSON.parse(localStorage.getItem('tos.plays.v1'))['/Podcasts/Show A/ep 1.wav']);
  assert.ok(p1.done, 'ep 1 marked played');

  // ---- speed and sleep
  await p.click('[data-nasspeed="1.5"]'); assert.strictEqual(await p.evaluate(() => document.getElementById('nasAudio').playbackRate), 1.5);
  await p.click('[data-nassleep="15"]'); assert.ok((await txt(p, '#toast')).includes('Pauses in 15 minutes'));

  // ---- filters in the folder
  await p.click('.nas-now [data-nasdir]'); await p.waitForSelector('[data-nasfilter]');
  assert.ok((await txt(p, '.nas-list')).includes('PLAYED'));
  await p.click('[data-nasfilter="unplayed"]');
  let shown = await p.$$eval('[data-nasplay]', n => n.map(x => x.dataset.nasplay));
  assert.deepStrictEqual(shown, ['/Podcasts/Show A/ep 2.wav', '/Podcasts/Show A/ep 10.wav']);
  await p.fill('#nasQ', '10'); await p.waitForTimeout(200);
  shown = await p.$$eval('[data-nasplay]', n => n.map(x => x.dataset.nasplay));
  assert.deepStrictEqual(shown, ['/Podcasts/Show A/ep 10.wav'], 'search narrows');
  assert.strictEqual(await p.evaluate(() => document.activeElement.id), 'nasQ', 'keeps typing');
  await p.fill('#nasQ', ''); await p.click('[data-nasfilter="all"]');

  // ---- crumbs back to the folder, then to the front page (2.47: AUDIO from the arch opens the player while something plays)
  await p.click('.nas-crumbs >> text=PODCASTS'); await p.waitForSelector('text=Show A');
  await p.click('.nas-crumbs [data-nasdir="/"]'); await p.waitForSelector('.nas-share');

  // ---- phone width
  await p.setViewportSize({ width: 400, height: 860 });
  await p.click('.nas-share >> text=PODCASTS'); await p.click('.nas-row >> text=Show A'); await p.waitForSelector('[data-nasplay]');
  const w = await p.evaluate(() => [document.documentElement.scrollWidth, document.getElementById('content').scrollWidth, document.getElementById('content').clientWidth]);
  assert.ok(w[0] <= 400 && w[1] <= w[2] + 1, 'no sideways scroll at phone width: ' + w);
  await p.screenshot({ path: D + 'storage-phone.png', fullPage: false });
  await p.setViewportSize({ width: 1180, height: 820 });

  // ---- hide a folder (kept on this iPad), unhide from Systems
  await home(p); await p.waitForSelector('.nas-share');
  await p.click('.nas-share >> text=MUSIC'); await p.click('[data-nasdir="/Music/Album"]'); await p.waitForSelector('[data-nas="hide"]');
  await p.click('[data-nas="hide"]'); await p.waitForTimeout(300);
  assert.ok((await txt(p, '#toast')).includes('Hidden: Album'));
  assert.strictEqual(await txt(p, '#title'), 'MUSIC', 'back in the parent');
  assert.ok(!(await p.$('[data-nasdir="/Music/Album"]')), 'gone from the list');
  await p.click('#status'); await p.waitForSelector('#sec-storage');
  assert.ok((await txt(p, '#sec-storage')).includes('Music ▸ Album'));
  await p.click('[data-nasunhide="/Music/Album"]'); await p.waitForTimeout(200);
  assert.ok((await txt(p, '#sec-storage')).includes('HIDDEN FOLDERS None'));
  await home(p); await p.waitForSelector('.nas-share');
  await p.click('.nas-share >> text=MUSIC'); await p.waitForSelector('[data-nasdir="/Music/Album"]');

  // ---- art: a folder's own picture, and an episode's tags (title, show, artwork)
  const albumRow = await p.$eval('[data-nasdir="/Music/Album"] .nas-img', i => i.getAttribute('src'));
  assert.ok(/\/Music\/Album\/cover\.png\?k=relay-test-token$/.test(albumRow), 'folder uses its cover.png: ' + albumRow);
  await p.waitForFunction(() => { const i = document.querySelector('[data-nasdir="/Music/Album"] .nas-img'); return i && i.complete && i.naturalWidth === 64; }, null, { timeout: 5000 });
  await p.click('.nas-crumbs >> text=NAS'); await p.click('.nas-share >> text=PODCASTS'); await p.click('.nas-row >> text=Show B');
  await p.waitForSelector('[data-nasplay="/Podcasts/Show B/ep b1.mp3"]');
  await p.click('[data-nasplay="/Podcasts/Show B/ep b1.mp3"]');
  await p.waitForFunction(() => /The Quiet Barn/.test((document.getElementById('nasBar') || {}).textContent || ''), null, { timeout: 8000 });
  assert.ok((await txt(p, '#nasBar')).includes('SHOW B HOSTS'), 'show from the tags');
  await p.waitForFunction(() => { const i = document.querySelector('#nasBar .nas-img'); return i && /^blob:/.test(i.src); }, null, { timeout: 5000 });
  const art = JSON.parse(await deep.read(p, 'tos.nasart.v1'));
  assert.ok(/^data:image\/jpeg/.test(art['/Podcasts/Show B']), 'episode artwork becomes the folder art');
  assert.ok(/^f:\/Music\/Album\/cover\.png$/.test(art['/Music/Album']));
  assert.strictEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('tos.nastags.v1'))['/Podcasts/Show B/ep b1.mp3'].t), 'The Quiet Barn');
  await p.click('#nasBar [data-nas="open"]'); await p.waitForSelector('.nas-now');
  assert.strictEqual(await txt(p, '.nas-now h3'), 'The Quiet Barn');
  assert.ok((await txt(p, '.nas-by')).includes('Show B Hosts · Show B'));
  await p.screenshot({ path: D + 'storage-art.png' });
  await p.click('.nas-ctl.big [data-nas="toggle"]');
  await p.click('.nas-now [data-nasdir]'); await p.waitForSelector('.nas-row.cur');
  assert.ok((await txt(p, '.nas-row.cur')).includes('The Quiet Barn'), 'list shows the tag title');
  await p.click('.nas-crumbs >> text=PODCASTS'); await p.waitForSelector('[data-nasdir="/Podcasts/Show B"] .nas-img');

  // ---- TRACK #: tags read for the whole folder, sorted by disc then track, remembered per folder
  await p.click('.nas-crumbs >> text=NAS'); await p.click('.nas-share >> text=MUSIC'); await p.click('[data-nasdir="/Music/Album2"]');
  await p.waitForSelector('[data-nassort="track"]');
  assert.deepStrictEqual(await p.$$eval('[data-nasplay]', n => n.map(x => x.dataset.nasplay.split('/').pop())), ['0 bonus.mp3', 'a.mp3', 'b.mp3', 'c.mp3'], 'A TO Z first');
  await p.click('[data-nassort="track"]');
  await p.waitForFunction(() => !document.querySelector('.nas-scan') && document.querySelectorAll('.nas-tn').length === 4, null, { timeout: 8000 });
  assert.deepStrictEqual(await p.$$eval('[data-nasplay]', n => n.map(x => x.dataset.nasplay.split('/').pop())), ['b.mp3', 'c.mp3', 'a.mp3', '0 bonus.mp3'], 'disc 1 tracks 1 to 3, then disc 2');
  assert.deepStrictEqual(await p.$$eval('.nas-row .nas-nm', n => n.map(x => [...x.childNodes].filter(cc => cc.nodeName !== 'SMALL' && cc.textContent).map(cc => cc.textContent).join('|'))), ['01|Opening', '02|Middle', '03|Closing Time', '2·01|Bonus'], 'track numbers and tag titles');
  await p.screenshot({ path: D + 'storage-tracks.png' });
  await p.fill('#nasQ', 'clos'); await p.waitForTimeout(200);
  assert.deepStrictEqual(await p.$$eval('[data-nasplay]', n => n.map(x => x.dataset.nasplay.split('/').pop())), ['a.mp3'], 'search finds tag titles');
  await p.fill('#nasQ', '');
  await p.click('.nas-crumbs >> text=NAS'); await p.click('.nas-share >> text=PODCASTS'); await p.click('.nas-row >> text=Show A'); await p.waitForSelector('[data-nassort="name"]');
  assert.ok(!(await p.$('[data-nassort="track"]')), 'no TRACK # without MP3s');
  assert.strictEqual(await p.getAttribute('[data-nassort="name"]', 'aria-pressed'), 'true', 'sort is per folder');
  await p.click('.nas-crumbs >> text=NAS'); await p.click('.nas-share >> text=MUSIC'); await p.click('[data-nasdir="/Music/Album2"]');
  await p.waitForSelector('[data-nassort="track"][aria-pressed="true"]');

  // ---- PLAY THE NEXT ONE (2.43.1): the next track is read ahead in this one's last 90 s and handed over a moment before
  // the end, while still playing (iPadOS pauses a quiet background web app; a network wait there stalled the next track)
  const ahead = []; p.on('request', r => { const h = r.headers(); if (/\/Music\/Album2\//.test(r.url()) && h.authorization && !h.range) ahead.push(decodeURIComponent(r.url().split('/').pop())); });
  await p.evaluate(() => { window.__ends = 0; document.getElementById('nasAudio').addEventListener('ended', () => window.__ends++); });
  await p.click('[data-nasplay="/Music/Album2/b.mp3"]');
  await p.waitForFunction(() => { const a = document.getElementById('nasAudio'); return a.src.startsWith('blob:') && !a.paused; }, null, { timeout: 8000 });
  const b1 = (await cur(p)).src;
  await p.waitForFunction(b1x => { const a = document.getElementById('nasAudio'); return a.src.startsWith('blob:') && a.src !== b1x && !a.paused; }, b1, { timeout: 8000 });
  assert.deepStrictEqual(ahead.slice(0, 2), ['c.mp3', 'a.mp3'], 'each next one read ahead, in track order: ' + ahead.join(','));
  assert.strictEqual(await p.evaluate(() => window.__ends), 0, 'handed over before the end, never waiting on it');
  const done = await p.evaluate(() => JSON.parse(localStorage.getItem('tos.plays.v1')));
  assert.ok(done['/Music/Album2/b.mp3'].done && done['/Music/Album2/c.mp3'].done, 'each one marked played');
  await p.click('#nasBar [data-nas="toggle"]');

  // ---- ▲ TOP (2.119): a long folder, on its side, upright and at phone width; above the player; the last row clear of it
  const entry = (name, dir) => ({ name: name + (dir ? '/' : ''), size: 1000, url: './' + encodeURIComponent(name) + (dir ? '/' : ''), mod_time: '2026-08-01T10:00:00Z', mode: 420, is_dir: !!dir, is_symlink: false });
  const long = [...Array(30)].map((x, i) => entry('Sample set ' + (i + 1), true)).concat([...Array(80)].map((x, i) => entry('sample ' + (i + 1) + '.ogg')));
  await p.route(/\/Podcasts\/Show%20A\/(Sample%20set%20\d+\/)?$/, r => r.request().method() === 'OPTIONS' ? r.continue() : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(long) }));
  await p.reload(); await settled(p, 1200);
  await home(p); await p.waitForSelector('.nas-share');
  await p.click('.nas-share >> text=MUSIC'); await p.waitForSelector('.nas-row');
  assert.ok(!(await p.isVisible('#nasTop')), 'a short folder has no TOP');
  const at = () => p.evaluate(() => Math.max(document.getElementById('content').scrollTop, scrollY));
  const down = y => p.evaluate(v => { document.getElementById('content').scrollTop = v; window.scrollTo(0, v); }, y);
  const seen = want => p.waitForFunction(v => { const e = document.getElementById('nasTop'); return !!e && e.hidden !== v; }, want, { timeout: 3000 });
  for (const [wide, high, tag] of [[1180, 820, 'side'], [820, 1180, 'upright'], [400, 860, 'phone']]) {
    await p.setViewportSize({ width: wide, height: high });
    if (await p.$('.nas-crumbs')) await p.click('.nas-crumbs [data-nasdir="/"]');
    await p.click('.nas-share >> text=PODCASTS'); await p.click('.nas-row >> text=Show A'); await p.waitForSelector('[data-nasplay$="sample 80.ogg"]');
    await seen(false);
    await down(1500); await seen(true);
    assert.strictEqual(await txt(p, '#nasTop'), '▲ TOP');
    await p.screenshot({ path: D + 'storage-top-' + tag + '.png' });
    // the very end of the list (twice: the room under it is added once the tab shows)
    await p.evaluate(() => { document.getElementById('content').scrollTop = 1e6; window.scrollTo(0, 1e6); }); await p.waitForTimeout(200);
    await p.evaluate(() => { document.getElementById('content').scrollTop = 1e6; window.scrollTo(0, 1e6); }); await p.waitForTimeout(100);
    const g = await p.evaluate(() => { const r = e => e && e.getBoundingClientRect(), t = r(document.getElementById('nasTop')), l = r([...document.querySelectorAll('.nas-row')].pop()), pb = r(document.getElementById('nasBar')); return { h: t.height, right: innerWidth - t.right, last: l.bottom - t.top, bar: pb ? t.bottom - pb.top : null, wide: document.documentElement.scrollWidth - innerWidth }; });
    assert.ok(g.h >= 48 && Math.abs(g.right) < 1 && g.last <= 0 && (g.bar === null || g.bar <= 0) && g.wide <= 0, tag + ': clear of the last row and the player ' + JSON.stringify(g));
    await p.click('#nasTop'); assert.strictEqual(await at(), 0, tag + ': back at the top');
    assert.ok(!(await p.isVisible('#nasTop')) && await p.isVisible('#nasQ'), tag + ': the search is in view, the tab gone');
    // a folder opened from far down opens at its top
    await down(1200); await seen(true); await p.evaluate(() => document.querySelector('[data-nasdir$="Sample set 25"]').click());
    await p.waitForFunction(() => document.getElementById('title').textContent === 'SAMPLE SET 25'); assert.strictEqual(await at(), 0, tag + ': a folder opens at its top');
    if (tag === 'side') {   // and with the player up, from here on
      await p.click('.nas-crumbs [data-nasdir="/"]'); await p.waitForSelector('.nas-ep, .nas-share');
      await p.evaluate(() => { const e = document.createElement('button'); e.dataset.nasplay = '/Podcasts/Show A/ep 2.wav'; document.querySelector('#content .nas').appendChild(e); e.click(); });
      await p.waitForSelector('#nasBar', { state: 'attached' });
    }
  }
  assert.ok(await p.$('#nasBar'), 'the player was up for the last two');
  await p.click('.nas-crumbs >> text=SHOW A'); await p.waitForSelector('[data-nasplay$="sample 80.ogg"]'); await down(1500); await seen(true);
  await p.setViewportSize({ width: 1180, height: 820 }); await p.click('[data-screen="today"].nav'); await seen(false);
  await p.evaluate(() => { const a = document.getElementById('nasAudio'); if (a) a.pause(); });

  await p.click('#status'); await p.waitForSelector('#sec-storage');
  await p.click('[data-act="nasforget"]'); assert.ok((await txt(p, '#sec-storage')).includes('TAP AGAIN TO FORGET'));
  await p.click('[data-act="nasforget"]'); await p.waitForTimeout(200);
  assert.strictEqual(await p.evaluate(() => localStorage.getItem('tos.nas.v1')), null);
  assert.ok((await cur(p)).paused);

  console.log('errors', errs);
  assert.deepStrictEqual(errs, []);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
