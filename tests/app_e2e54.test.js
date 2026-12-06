// UPDATE READY (2.43.2): the app installed with its service worker, then two new versions published one after the
// other. Tapping UPDATE READY must bring each one up whole: its version in the top bar, its styles applied, the
// screen drawn, and only its own cache left. The new version waits instead of taking over on install, so it never
// swaps in while the page is mid-reload (that left a header over a black screen, or unstyled HTML, on the iPad).
// A copy of the app is served from a scratch folder on :8125 so the test can publish versions to it (with the build
// tool since 2.73.1: bump_version.py rebuilds js/app.js from js/src/).
const { chromium } = require('playwright');
const { quiet, settled } = require('./lib/settle');
const assert = require('assert');
const fs = require('fs'), path = require('path'), os = require('os'), { spawn, execFileSync } = require('child_process');
const R = path.join(__dirname, '..'), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'tos-upd-')), PORT = 8125, URL0 = 'http://localhost:' + PORT + '/';
for (const f of ['index.html', 'sw.js', 'manifest.webmanifest', 'version.json', 'css', 'js', 'icons', 'fonts', 'sound', 'tools/bump_version.py', 'tools/build_app.py']) fs.cpSync(path.join(R, f), path.join(DIR, f), { recursive: true });
let stamp = Date.now() / 1000;
const publish = v => {   // the test server dates files to the second: move them on, or a same-second change reads as "not modified"
  execFileSync('python3', [path.join(DIR, 'tools/bump_version.py'), v]);
  stamp += 60; for (const f of ['sw.js', 'index.html', 'version.json', 'js/app.js', 'css/app.css']) fs.utimesSync(path.join(DIR, f), stamp, stamp);
};
// a static server that answers 500 to everything while a file named __fail exists (a hosting hiccup, 2.50)
const SRV = "import http.server, os\nclass H(http.server.SimpleHTTPRequestHandler):\n    def log_message(self, *a): pass\n    def do_GET(self):\n        if os.path.exists('__fail'): self.send_response(500); self.send_header('Content-Length', '5'); self.end_headers(); self.wfile.write(b'oops!'); return\n        return super().do_GET()\nhttp.server.ThreadingHTTPServer(('127.0.0.1', %d), H).serve_forever()\n";
const server = spawn('python3', ['-c', SRV.replace('%d', String(PORT))], { cwd: DIR, stdio: 'ignore', detached: true });
const until = require('./lib/explain').until(15000, 200, true);   // B3: a timeout says what the page showed; a check that throws is "not yet"
const whole = p => p.evaluate(() => ({
  bar: document.querySelector('.topbar span').textContent,
  css: getComputedStyle(document.documentElement).getPropertyValue('--hero').trim(),
  font: getComputedStyle(document.getElementById('title')).fontFamily,
  drawn: document.getElementById('content').children.length > 0,
  ctl: !!navigator.serviceWorker.controller
}));

(async () => {
  await until(() => fetch(URL0).then(r => r.ok));
  publish('9.9.0');
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 820 }, serviceWorkers: 'allow' });
  await quiet(ctx);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto(URL0);
  await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 });
  let w = await whole(p);
  assert.ok(w.bar === 'TIMOTHYOS 9.9' && w.css && w.drawn, JSON.stringify(w));

  for (const v of ['9.10.0', '9.11.0']) {
    publish(v);
    const mm = v.split('.').slice(0, 2).join('.');
    await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));   // coming back to the app checks version.json
    await p.waitForSelector('#updateBtn:not([hidden])', { timeout: 8000 });
    if (v === '9.10.0') {   // found before the tap (iPadOS checks on its own): it installs, then waits instead of taking over
      const old = await p.evaluate(() => caches.keys());
      await until(() => p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.waiting && r.waiting.state === 'installed' ? true : r.installing ? false : r.update().then(() => false))));
      await new Promise(r => setTimeout(r, 1000));
      assert.ok(await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => !!r.waiting)), 'still waiting');
      assert.ok(await p.evaluate(oldVal => caches.keys().then(k => oldVal.every(x => k.includes(x))), old), 'the running version keeps its files');
    }   // 9.11.0: found only when tapped
    await Promise.all([p.waitForNavigation({ timeout: 20000 }), p.click('#updateBtn')]);
    await p.waitForFunction(mmv => document.querySelector('.topbar span').textContent === 'TIMOTHYOS ' + mmv, mm, { timeout: 10000 });
    w = await whole(p);
    assert.ok(w.css && w.drawn && w.ctl && /Antonio/.test(w.font), v + ' came up whole: ' + JSON.stringify(w));
    assert.deepStrictEqual((await p.evaluate(() => caches.keys())).sort(), ['tos-shell-' + v, 'tos-sound-2'], 'only the new version cached, and the sounds (2.106, 2.107; tos-sound-2 since 2.109), kept across versions');
    assert.strictEqual(await p.evaluate(() => caches.open('tos-sound-2').then(c => c.keys()).then(k => k.length)), 19, 'all nineteen sound files: the Lounge\'s eleven and the SOUND KIT\'s eight');
    assert.ok(await p.evaluate(val => fetch('sw.js').then(r => r.text()).then(t => t.includes('"' + val + '"')), v));
    assert.ok(await p.evaluate(() => navigator.serviceWorker.getRegistration().then(r => !r.waiting && !r.installing)), 'nothing left waiting');
  }

  // ---- offline (2.50): the app opens from its saved copy; a hosting error never replaces that copy
  await ctx.setOffline(true); await p.reload(); await settled(p, 800);
  w = await whole(p); assert.ok(w.bar === 'TIMOTHYOS 9.11' && w.drawn && w.css, 'opens offline: ' + JSON.stringify(w));
  await ctx.setOffline(false);
  fs.writeFileSync(path.join(DIR, '__fail'), '1');   // the host answers 500 to everything
  await p.reload(); await settled(p, 800);
  w = await whole(p); assert.ok(w.bar === 'TIMOTHYOS 9.11' && w.drawn && w.css, 'a 500 from the host shows the saved app: ' + JSON.stringify(w));
  fs.rmSync(path.join(DIR, '__fail'));
  await ctx.setOffline(true); await p.reload(); await settled(p, 800);
  w = await whole(p); assert.ok(w.bar === 'TIMOTHYOS 9.11' && w.drawn, 'the saved copy is still the app, not the error page: ' + JSON.stringify(w));
  await ctx.setOffline(false);
  const cached = await p.evaluate(() => caches.keys().then(ks => Promise.all(ks.map(k => caches.open(k).then(c => c.keys())))).then(rs => [].concat(...rs).map(r => r.url)));
  assert.ok(cached.length && cached.every(u => u.startsWith(URL0)), 'nothing from another site is cached (the bridge, with its key in the address, never is): ' + cached.filter(u => !u.startsWith(URL0)));

  console.log('errors', errs);
  await b.close(); try { process.kill(-server.pid); } catch (e) { server.kill(); } fs.rmSync(DIR, { recursive: true, force: true });
  if (errs.length) process.exit(1);
})().catch(e => { try { process.kill(-server.pid); } catch (x) { server.kill(); } fs.rmSync(DIR, { recursive: true, force: true }); console.error(e); process.exit(1); });
