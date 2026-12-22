// LISTENING POST: the LIVE TUNER (2.114, D103; Timothy's mockup of 21 Dec). Replaces the 2.101 internet relay.
// Part one, SIMULATE THE STATION: not linked says so; the simulation tunes (typed, steps), STARs a station (kept in tos.lp.v1),
// refuses a frequency out of range, LISTENs (the waterfall draws, the small bar elsewhere in Bridge, STOP there),
// FINDs THE BEST GAIN, RECORDs and STOPs, lists the archive with a spectrogram (large with a tap),
// PLAYs with a progress bar (moved, paused in place, on the small bar elsewhere, given up to HOLODECK). Part two, the real service:
// pi/sdrd.py run here with the simulated receiver and sox (as sdrd.test.js does), linked by address and token:
// tune, LISTEN over the socket (real spectrum rows and sound), RECORD and STOP, the new recording PLAYs through a
// one-use ticket, the token never in an address, the terminal holding the receiver shows BUSY and Bridge starts nothing.
// Every size fits without sideways scroll; no rule from elsewhere reaches in (B2); no emoji.
const { chromium } = require('playwright');
const { reachIns } = require('./lib/classguard');
const assert = require('assert');
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net'), { spawn } = require('child_process');
const until = require('./lib/explain').until(10000, 150);
const K = 'k'.repeat(64), U = 'http://127.0.0.1:9/macros/s/test/exec';   // no bridge needed: nothing listens there
const PI = path.join(__dirname, '..', 'pi');

// ---- the real service's folders, all temporary and invented
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'e105-'));
const D = n => { const p = path.join(tmp, n); fs.mkdirSync(p, { recursive: true }); return p; };
const cap = D('captures'), nas = D('nas'), lockDir = D('run'), bin = D('bin');
D('nas/recordings');
const TOKEN = 'test-token-' + 'z'.repeat(40);
fs.writeFileSync(path.join(tmp, 'token'), TOKEN + '\n');
fs.writeFileSync(path.join(tmp, 'fmgain'), '8.7\n');
fs.symlinkSync(path.join(PI, 'sdr-hold'), path.join(bin, 'sdr-hold'));
const env = Object.assign({}, process.env, {
  SDRD_ORIGINS: 'http://localhost:8080', SDRD_TOKEN_FILE: path.join(tmp, 'token'), SDRD_CAPTURES: cap, SDRD_NAS: nas,
  SDRD_GAIN_FILE: path.join(tmp, 'fmgain'), SDRD_SOX: path.join(__dirname, 'lib/fake_sox.py'),
  SDRD_RELEASE_S: '3', SDRD_MOVER_S: '1', SDRD_SETTLE_S: '1', LP_LOCK_DIR: lockDir,
  LP_RTL_TCP: path.join(__dirname, 'lib/fake_rtl_tcp.py'), PATH: bin + ':' + process.env.PATH,
});
delete env.LP_LOCK_HELD;
const freePort = () => new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
let sd = null, sdOut = '';
const stopSd = () => new Promise(res => { if (!sd) return res(); sd.once('exit', () => res()); sd.kill('SIGTERM'); sd = null; });
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

(async () => {
  const PORT = await freePort(); env.SDRD_PORT = String(PORT);
  const ST = 'http://127.0.0.1:' + PORT;
  sd = spawn('python3', [path.join(PI, 'sdrd.py')], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  sd.stdout.on('data', d => { sdOut += d; }); sd.stderr.on('data', d => { sdOut += d; });

  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  const urls = []; p.on('request', r => urls.push(r.url())); p.on('websocket', w => urls.push(w.url()));
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, u]) => { localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: u, key: k })); localStorage.setItem('tos.briefoff.v1', 'true'); localStorage.setItem('tos.lpdir.v1', '{"fm":{}}'); localStorage.setItem('tos.lp.v1', '{"dur":60,"recent":[90200000,90100000]}'); }, [K, U]);
  await p.reload(); await p.waitForSelector('#allBtn');
  assert.strictEqual(await p.evaluate(() => localStorage.getItem('tos.lpdir.v1')), null, 'the relay\'s station lists are gone');
  const txt = async sel => (await p.innerText(sel)).replace(/\s+/g, ' ').trim();
  const ban = () => txt('#lpBan');
  const open = async () => { await p.click('#allBtn'); await p.click('[data-station="listening"]'); await p.waitForSelector('#lpBan'); };
  const drawn = () => p.evaluate(() => { const c = document.getElementById('lpWf'); if (!c || !c.width) return 0; const d = c.getContext('2d').getImageData(0, 0, c.width, 4).data; let n = 0; for (let i = 0; i < d.length; i += 4) n += d[i] + d[i + 1] + d[i + 2] > 60 ? 1 : 0; return n; });
  const clean = async what => {
    const t = (await p.innerText('#content')).replace(/[★☆]/g, ''); assert.ok(!EMOJI.test(t), 'no emoji: ' + what);
    assert.deepStrictEqual(await reachIns(p, 'listening'), [], 'no rule from elsewhere reaches into the tuner (B2): ' + what);
  };

  // ---- not linked
  await open();
  assert.ok((await ban()).startsWith('TUNER NOT LINKED'), await ban());
  assert.strictEqual(await txt('#eyebrow'), 'LIVE TUNER · NOT LINKED');
  assert.ok(await p.isDisabled('[data-lp="listen"]'), 'nothing to listen to');
  assert.ok((await txt('#lpVeil')).startsWith('Link the station'));

  // ---- SIMULATE THE STATION
  await p.evaluate(() => localStorage.setItem('tos.lpsim.v1', 'true'));
  await p.reload(); await p.waitForSelector('#allBtn'); await open();
  await until(async () => (await ban()).startsWith('RECEIVER IDLE'), 5000, 'the simulated tuner answers');
  assert.ok((await ban()).includes('SIMULATED'));
  assert.strictEqual(await txt('#eyebrow'), 'LIVE TUNER · SIMULATED');
  assert.strictEqual(await txt('#lpF'), '90.100');
  await until(async () => (await p.$$('.lp-rec')).length === 4, 5000, 'the simulated archive');
  assert.ok((await txt('.lp-rec >> nth=3')).startsWith('122.8 AM'), 'an old AM recording reads AM: ' + await txt('.lp-rec >> nth=3'));
  assert.ok((await txt('#lpRecs')).includes('from fmrec in the terminal'), await txt('#lpRecs'));
  await until(async () => !!(await p.$('#lpSpecBox img')), 5000, 'the first spectrogram');
  await clean('idle');
  // tune: typed, out of range, steps; stepping keeps nothing
  await p.fill('#lpTune', '12'); await p.press('#lpTune', 'Enter');
  await until(async () => (await txt('#toast')).includes('Tune from 24 to 1,766 MHz.'), 3000, 'out of range refused');
  await p.fill('#lpTune', '97.7'); await p.press('#lpTune', 'Enter');
  await until(async () => (await txt('#lpF')) === '97.700', 3000, 'tuned by typing');
  await p.click('[data-lpstep="100000"]');
  await until(async () => (await txt('#lpF')) === '97.800', 3000, 'a step up');
  const lpCfg = () => p.evaluate(() => JSON.parse(localStorage.getItem('tos.lp.v1')));
  const stars = () => p.$$eval('[data-lpstar]', e => e.map(x => x.textContent));
  assert.deepStrictEqual(await stars(), [], 'nothing starred by stepping');
  assert.ok((await txt('.lp-stars')).includes('Keeps the station you are on here, a tap away.'));
  // STAR: kept lowest first, tunes with a tap, STARRED lets it go
  await p.click('[data-lp="star"]');
  await until(async () => (await txt('[data-lp="star"]')) === '★ STARRED', 3000, 'starred');
  await p.fill('#lpTune', '97.7'); await p.press('#lpTune', 'Enter');
  await until(async () => (await txt('[data-lp="star"]')) === '☆ STAR', 3000, 'another station is not starred');
  await p.click('[data-lp="star"]');
  await until(async () => (await stars()).join() === '97.7,97.8', 3000, 'both, lowest first');
  assert.deepStrictEqual(await lpCfg(), { dur: 60, stars: [{ f: 97700000, m: 'wfm' }, { f: 97800000, m: 'wfm' }], fm: 97700000 }, 'stars kept; the old recent list gone');
  await p.click('[data-lpstar="97800000"]');
  await until(async () => (await txt('#lpF')) === '97.800', 3000, 'a star tunes');
  assert.strictEqual(await p.getAttribute('[data-lpstar="97800000"]', 'aria-current'), 'true');
  await p.click('[data-lp="star"]');
  await until(async () => (await stars()).join() === '97.7', 3000, 'STARRED lets it go');
  await p.click('[data-lpstar="97700000"]');
  await until(async () => (await txt('#lpF')) === '97.700', 3000, 'back on the starred one');
  // LISTEN: live here, the waterfall draws, the small bar elsewhere
  await p.click('[data-lp="listen"]');
  await until(async () => (await ban()).startsWith('LIVE · THIS IPAD'), 4000, 'live here');
  await until(async () => (await drawn()) > 50, 5000, 'the waterfall draws');
  assert.ok(await p.isHidden('#lpVeil'), 'nothing over the waterfall while listening');
  assert.strictEqual(await txt('[data-lp="listen"]'), 'STOP LISTENING');
  await until(async () => /\d+ DB/.test(await txt('#lpMeters')), 4000, 'the meters read');
  await p.screenshot({ path: path.join(__dirname, 'out', 'tuner-sim-live.png') });
  await clean('live');
  await p.click('#allBtn'); await p.click('[data-station="today"]');
  await p.waitForSelector('#lpMini:not([hidden])');
  assert.ok((await txt('#lpMini')).startsWith('LISTENING POST · 97.7 MHZ'), await txt('#lpMini'));
  await p.click('[data-lpm="stop"]');
  await until(async () => p.isHidden('#lpMini'), 3000, 'STOP on the small bar');
  await open();
  assert.strictEqual(await txt('[data-lp="listen"]'), 'LISTEN');
  // FIND BEST GAIN
  await p.click('[data-lp="find"]');
  await until(async () => (await ban()).startsWith('FINDING THE BEST GAIN'), 3000, 'the search shows');
  await until(async () => (await txt('.lp-c-gain')).includes('Found 8.7 dB'), 10000, 'the search ends');
  assert.ok((await txt('.lp-c-gain')).includes('overload from 19.7 dB'), await txt('.lp-c-gain'));
  // RECORD, then STOP: a new row on the Pi, first
  await p.click('[data-lpdur="60"]');
  assert.strictEqual(await txt('[data-lp="rec"]'), 'RECORD 1 MIN');
  await p.click('[data-lp="rec"]');
  await until(async () => /^RECORDING 0:0\d OF 1:00/.test(await ban()), 4000, 'recording');
  assert.ok(await p.isDisabled('[data-lpstep="10000"]'), 'no tuning while recording');
  await p.click('[data-lp="rec"]');
  await until(async () => (await p.$$('.lp-rec')).length === 5, 6000, 'the new recording listed');
  assert.ok((await txt('.lp-rec >> nth=0')).includes('97.7 WFM') && (await txt('.lp-rec >> nth=0')).includes('from Bridge · on the Pi, copying to the NAS'), await txt('.lp-rec >> nth=0'));
  // PLAY: the progress bar in its row (the simulated sound is 3 seconds); PAUSE keeps the place
  const row = '.lp-rec >> nth=1', at = () => p.$eval('.lp-prog input', i => +i.value), paused = async () => (await txt(row + ' >> [data-lpplay]')) === 'PLAY';
  assert.strictEqual(await p.locator('#lpRecs .lp-prog').count(), 0, 'no bar until something plays');
  await p.click(row + ' >> [data-lpplay]');
  await until(async () => (await txt(row + ' >> [data-lpplay]')) === 'PAUSE', 3000, 'playing');
  assert.strictEqual(await p.locator('.lp-rec').nth(1).locator('.lp-prog').count(), 1, 'the bar is in its own row');
  await until(async () => (await at()) > 0.3, 4000, 'the bar moves');
  await p.click(row + ' >> [data-lpplay]');
  await until(paused, 2000, 'paused');
  const held = await at(); assert.ok(held > 0.3 && held < 3, 'the place is kept: ' + held);
  assert.ok(/^0:0\d 0:03$/.test(await txt('.lp-prog')), await txt('.lp-prog'));
  // moved by hand while paused; PLAY goes on from there
  await p.$eval('.lp-prog input', i => { i.value = 1.5; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); });
  assert.ok(Math.abs((await at()) - 1.5) < 0.2, 'moved');
  await p.$eval('.lp-prog input', i => { i.value = 1.5; i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); });   // let go where it began: no change event
  await p.waitForTimeout(150);
  await p.click(row + ' >> [data-lpplay]');
  await until(async () => (await at()) > 1.6, 3000, 'plays on from there');
  await until(async () => !(await p.$('.lp-prog')), 5000, 'gone at the end');
  assert.ok(await paused());
  // the spectrogram, large, with the same player
  await p.click('.lp-rec >> nth=1 >> [data-lprow]');
  await p.waitForSelector('#lpSpecBox [data-lpbig]'); await p.click('#lpSpecBox [data-lpbig]');
  await p.waitForSelector('#detailScrim:not([hidden]) .lp-bigsg img');
  const wide = await p.evaluate(() => [document.querySelector('.lp-bigsg').getBoundingClientRect().width, document.querySelector('#lpSpecBox img').getBoundingClientRect().width, document.getElementById('detailSheet').getBoundingClientRect().bottom <= innerHeight]);
  assert.ok(wide[0] > 1000 && wide[0] > wide[1] * 1.8 && wide[2], 'large, and on the screen: ' + wide);
  assert.ok(/^◆ SPECTROGRAM 90\.1 WFM 90\.1 MHz · /.test(await txt('#detailSheet')), await txt('#detailSheet'));
  await p.click('#detailSheet [data-lpplay]');
  await until(async () => (await p.$$('.lp-prog')).length === 2 && (await txt('#detailSheet [data-lpplay]')) === 'PAUSE', 3000, 'plays in the sheet and its row');
  await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(__dirname, 'out', 'tuner-spectrogram.png') });
  await p.click('#detailSheet [data-lpplay]');
  await until(paused, 2000, 'paused from the sheet');
  await p.click('#detailClose'); await until(async () => p.isHidden('#detailScrim'), 2000, 'closed');
  await clean('paused');
  // elsewhere: the small bar, with its own PLAY and STOP; a station with sound of its own ends it
  await p.click('#allBtn'); await p.click('[data-station="today"]');
  await p.waitForSelector('#lpMini:not([hidden])');
  assert.ok(/^RECORDING · 90\.1 MHZ 0:0\d OF 0:03 PLAY STOP$/.test(await txt('#lpMini')), await txt('#lpMini'));
  await p.screenshot({ path: path.join(__dirname, 'out', 'tuner-mini.png') });
  await p.click('[data-lpm="play"]');
  await until(async () => (await txt('[data-lpm="play"]')) === 'PAUSE', 2000, 'plays from the small bar');
  await p.click('[data-lpm="stop"]');
  await until(async () => p.isHidden('#lpMini'), 2000, 'STOP ends it');
  await open(); assert.strictEqual(await p.locator('#lpRecs .lp-prog').count(), 0, 'no bar after STOP');
  await p.click('.lp-rec >> nth=1 >> [data-lpplay]'); await p.waitForSelector('#lpRecs .lp-prog');
  await p.click('#allBtn'); await p.click('[data-station="holodeck"]'); await p.waitForTimeout(300);
  assert.ok(await p.isHidden('#lpMini'), 'HOLODECK ends it');
  await open();
  await p.click('.lp-rec >> nth=1 >> [data-lpplay]'); await p.waitForSelector('#lpRecs .lp-prog');
  await p.click('.lp-rec >> nth=1 >> [data-lpplay]');   // paused: LISTEN ends it
  // AM (2.116, D105): AIRBAND picks it, the squelch waits between calls, its own gain, no gain search, its own steps
  assert.strictEqual(await txt('.lp-line button[aria-pressed="true"]'), 'WFM');
  await p.click('[data-lpband="air"]');
  await until(async () => (await txt('#lpF')) === '122.800', 3000, 'AIRBAND tunes');
  assert.strictEqual(await txt('.lp-line button[data-lpmode][aria-pressed="true"]'), 'AM');
  assert.strictEqual(await txt('#lpGv'), '28.0 DB', 'the airband gain');
  assert.ok(await p.isDisabled('[data-lp="find"]'), 'no gain search on signals that come and go');
  assert.ok(await p.isDisabled('[data-lpmode="nfm"]') && await p.isDisabled('[data-lpmode="usb"]'), 'the others wait');
  await p.click('[data-lpstep="25000"]');
  await until(async () => (await txt('#lpF')) === '122.825', 3000, 'a 25 kHz step');
  await p.click('[data-lpstep="-25000"]');
  await until(async () => (await txt('#lpF')) === '122.800', 3000, 'and back');
  await p.click('[data-lp="listen"]');
  await until(async () => (await ban()).includes('Quiet until someone speaks'), 9000, 'waiting for a voice');
  assert.ok((await txt('#lpMeters')).startsWith('SIGNAL WAITING'), await txt('#lpMeters'));
  await until(async () => !(await ban()).includes('Quiet until someone speaks'), 9000, 'a voice');
  await p.screenshot({ path: path.join(__dirname, 'out', 'tuner-sim-air.png') });
  await p.click('[data-lpsql="off"]');
  await until(async () => (await p.getAttribute('[data-lpsql="off"]', 'aria-pressed')) === 'true', 3000, 'squelch off');
  await p.click('[data-lpsql="on"]');
  await clean('airband');
  await p.click('[data-lp="rec"]');
  await until(async () => /^RECORDING/.test(await ban()), 4000, 'recording airband');
  await p.click('[data-lp="rec"]');
  await until(async () => (await txt('.lp-rec >> nth=0')).startsWith('122.8 AM'), 6000, 'the AM recording says so');
  // a star keeps its mode, inside a band or out of one (2.117)
  await p.click('[data-lp="star"]');
  await until(async () => (await stars()).join() === '97.7,122.8 AM', 3000, 'an airband star says AM');
  await p.fill('#lpTune', '243'); await p.press('#lpTune', 'Enter');
  await until(async () => (await txt('#lpF')) === '243.000', 3000, 'out of the bands, still AM');
  await p.click('[data-lp="star"]');
  await until(async () => (await stars()).join() === '97.7,122.8 AM,243 AM', 3000, 'starred there too');
  const md = () => txt('.lp-line button[data-lpmode][aria-pressed="true"]');
  await p.click('[data-lpstar="97700000"]');
  await until(async () => (await txt('#lpF')) === '97.700' && (await md()) === 'WFM', 3000, 'an FM star is WFM');
  await p.click('[data-lpstar="243000000"]');
  await until(async () => (await txt('#lpF')) === '243.000' && (await md()) === 'AM', 3000, 'and that one AM again');
  await p.screenshot({ path: path.join(__dirname, 'out', 'tuner-stars.png') });
  // RELEASE NOW: no 60 s hold
  await p.click('[data-lp="release"]');
  await until(async () => (await ban()).startsWith('RECEIVER IDLE'), 3000, 'released at once');
  assert.strictEqual(await p.$('[data-lp="release"]'), null, 'nothing left to release');
  for (const w of [820, 400]) {
    await p.setViewportSize({ width: w, height: 1000 }); await p.waitForTimeout(250);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'fits at ' + w);
    await p.screenshot({ path: path.join(__dirname, 'out', 'tuner-sim-' + w + '.png'), fullPage: true });
  }
  await p.setViewportSize({ width: 1180, height: 820 });

  // ---- the real service, linked
  await until(async () => { try { return (await fetch(ST + '/sdr/v1/status')).status === 401; } catch (e) { return false; } }, 15000, 'sdrd answers');
  await p.evaluate(st => { localStorage.removeItem('tos.lpsim.v1'); localStorage.setItem('tos.lpst.v1', JSON.stringify({ url: st, token: 'unused-' + 'q'.repeat(20) })); }, ST);
  await p.reload(); await p.waitForSelector('#allBtn'); await open();
  await until(async () => (await ban()).startsWith('TUNER OFFLINE'), 6000, 'a wrong token: offline');
  assert.ok((await ban()).includes('refused the token'), await ban());
  await p.evaluate(([st, t]) => localStorage.setItem('tos.lpst.v1', JSON.stringify({ url: st, token: t })), [ST, TOKEN]);
  await p.reload(); await p.waitForSelector('#allBtn'); await open();
  await until(async () => (await ban()).startsWith('RECEIVER IDLE'), 6000, 'the real tuner answers');
  assert.ok(!(await ban()).includes('SIMULATED'));
  assert.strictEqual(await txt('#eyebrow'), 'LIVE TUNER · ONLINE');
  assert.strictEqual(await txt('#lpGv'), '8.7 DB', 'the terminal\'s ~/.fmgain');
  await until(async () => (await txt('#lpRecs')).includes('No recordings yet'), 5000, 'an empty archive');
  await p.fill('#lpTune', '97.7'); await p.click('[data-lp="go"]');
  await until(async () => (await txt('#lpF')) === '97.700', 4000, 'tuned on the service');
  await p.click('[data-lp="listen"]');
  await until(async () => (await ban()).startsWith('LIVE · THIS IPAD'), 10000, 'live from the service');
  await until(async () => (await drawn()) > 50, 10000, 'real spectrum rows draw the waterfall');
  await until(async () => /SNR \d+ DB/.test(await txt('#lpMeters')), 6000, 'the service\'s meter');
  await p.screenshot({ path: path.join(__dirname, 'out', 'tuner-real-live.png') });
  await p.click('[data-lp="rec"]');
  await until(async () => /^RECORDING/.test(await ban()), 5000, 'recording on the service');
  await p.waitForTimeout(2500);
  await p.click('[data-lp="rec"]');
  await until(async () => (await p.$$('.lp-rec')).length === 1, 8000, 'the recording listed');
  assert.ok((await txt('.lp-rec')).startsWith('97.7 WFM'), await txt('.lp-rec'));
  assert.ok((await txt('.lp-rec')).includes('from Bridge'), await txt('.lp-rec'));
  await until(async () => !!(await p.$('#lpSpecBox img')), 8000, 'its spectrogram, fetched with the token');
  await p.click('[data-lp="listen"]');   // stop listening first: PLAY would stop it anyway
  await p.click('.lp-rec [data-lpplay]');
  await until(async () => (await txt('.lp-rec [data-lpplay]')) === 'PAUSE', 3000, 'playing the recording');
  await until(async () => urls.some(u => /\/recordings\/fm_97\.7_\d{8}_\d{6}\/audio\?ticket=/.test(u)), 5000, 'the audio asked for with a ticket');
  assert.ok(!urls.some(u => u.includes(TOKEN)), 'the token is never in an address');
  assert.ok(urls.some(u => /^ws:\/\/127\.0\.0\.1:\d+\/sdr\/v1\/live\?ticket=/.test(u)), 'the live socket used a ticket');
  await until(async () => (await p.$eval('.lp-prog input', i => +i.value)) > 0.3, 5000, 'the real recording\'s bar moves');
  assert.ok(Math.abs((await p.$eval('.lp-prog input', i => +i.max)) - 2.5) < 2.5, 'its length');
  await p.click('.lp-rec [data-lpplay]');
  await clean('real');

  // ---- AM on the real service: typed into the airband, heard, recorded, then released at once for the terminal
  await p.fill('#lpTune', '118.3'); await p.click('[data-lp="go"]');
  await until(async () => (await txt('#lpF')) === '118.300' && (await txt('.lp-line button[data-lpmode][aria-pressed="true"]')) === 'AM', 5000, 'the airband typed in is AM');
  await p.click('[data-lp="listen"]');
  await until(async () => (await ban()).startsWith('LIVE · THIS IPAD') && /SIGNAL -\d+ DBFS/.test(await txt('#lpMeters')), 10000, 'the AM voice opens the squelch');
  await p.click('[data-lpstep="1000000"]');
  await until(async () => (await txt('#lpF')) === '119.300' && (await txt('#lpMeters')).startsWith('SIGNAL WAITING'), 6000, 'silence on an empty channel');
  await p.click('[data-lpmode="wfm"]');
  await until(async () => (await txt('#lpGv')) === '8.7 DB', 4000, 'WFM has its own gain back');
  await p.click('[data-lpmode="am"]');
  await until(async () => (await txt('#lpGv')) === '28.0 DB', 4000, 'and AM its own');
  await p.click('[data-lp="release"]');
  await until(async () => (await ban()).startsWith('RECEIVER IDLE'), 2500, 'released without the hold');

  // ---- an older service lists no modes: AM asks for the update, FM still tunes
  await p.route('**/sdr/v1/status', async r => { const q = await r.fetch(); const j = await q.json(); delete j.modes; delete j.squelch; j.mode = 'wfm'; await r.fulfill({ response: q, json: j }); });
  await until(async () => (await txt('.lp-line button[data-lpmode][aria-pressed="true"]')) === 'WFM', 8000, 'the older service');
  await p.click('[data-lpband="air"]');
  await until(async () => (await txt('#toast')).includes('needs its update for AM'), 3000, 'it says what to do');
  await p.unroute('**/sdr/v1/status');

  // ---- the terminal takes the receiver: BUSY, and Bridge starts nothing
  await until(async () => (await ban()).startsWith('RECEIVER IDLE'), 12000, 'released after the hold');
  const term = spawn('sdr-hold', ['planes', 'sleep', '30'], { env, stdio: 'ignore' });
  await until(async () => (await ban()).startsWith('BUSY · HELD BY PLANES IN THE TERMINAL'), 8000, 'BUSY names the terminal');
  assert.ok(await p.isDisabled('[data-lp="listen"]'), 'LISTEN waits');
  assert.ok(await p.isDisabled('[data-lp="rec"]'), 'RECORD waits');
  assert.ok((await txt('#lpVeil')).includes('The terminal has the receiver (planes)'), await txt('#lpVeil'));
  await p.screenshot({ path: path.join(__dirname, 'out', 'tuner-real-busy.png') });
  term.kill('SIGTERM');
  await until(async () => (await ban()).startsWith('RECEIVER IDLE'), 10000, 'free again');

  assert.ok(!/Traceback/.test(sdOut), 'the service never failed: ' + sdOut.slice(-800));
  console.log('errors', errs);
  assert.deepStrictEqual(errs, []);
  await b.close(); await stopSd(); fs.rmSync(tmp, { recursive: true, force: true });
})().catch(async e => { console.error(e); console.error(sdOut.slice(-1500)); await stopSd(); process.exit(1); });
