// The Listening Post receiver lock (P3, 21 Dec): pi/sdr-hold, pi/sdr-who, pi/lock-aliases.sh, and lp_bench.py's
// own use of the same lock. One receiver, first come first served: a busy receiver says who holds it, runs
// nothing and exits 75; a finished run leaves no lock behind; a run inside a held run goes straight through.
// Runs in a temporary folder (LP_LOCK_DIR), never /run, with fake scripts in a fake home.
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path');
const { spawn, spawnSync } = require('child_process');
const PI = path.join(__dirname, '..', 'pi');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sdrlock-'));
const lockDir = path.join(tmp, 'run'), home = path.join(tmp, 'home'), bin = path.join(tmp, 'bin');
[lockDir, home, bin].forEach(d => fs.mkdirSync(d));
fs.symlinkSync(path.join(PI, 'sdr-hold'), path.join(bin, 'sdr-hold'));
fs.symlinkSync(path.join(PI, 'sdr-who'), path.join(bin, 'sdr-who'));
const marks = path.join(tmp, 'ran.txt');
for (const n of ['fmrec', 'fmscan', 'fmtune', 'planes']) {
  fs.writeFileSync(path.join(home, n + '.sh'), '#!/bin/bash\necho "' + n + ' $* held=$LP_LOCK_HELD $(sdr-who | cut -c1-4)" >> ' + JSON.stringify(marks) + '\n', { mode: 0o755 });
}
const env = Object.assign({}, process.env, { LP_LOCK_DIR: lockDir, HOME: home, PATH: bin + ':' + process.env.PATH });
delete env.LP_LOCK_HELD;
const sh = (cmd, extra) => spawnSync('bash', ['-c', cmd], { env: Object.assign({}, env, extra || {}), encoding: 'utf8' });
const who = () => sh('sdr-who');
const ran = () => fs.existsSync(marks) ? fs.readFileSync(marks, 'utf8') : '';
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function hold(label, secs) {
  const p = spawn(path.join(bin, 'sdr-hold'), [label, 'sleep', String(secs)], { env, stdio: 'ignore' });
  for (let i = 0; i < 100 && who().status !== 1; i++) await sleep(30);
  assert.strictEqual(who().status, 1, 'the holder never took the lock');
  return p;
}
const done = p => new Promise(r => p.exitCode !== null ? r() : p.on('exit', r));

(async () => {
  // Free at first, and the folder's absence is named.
  let r = who();
  assert.strictEqual(r.status, 0); assert.strictEqual(r.stdout.trim(), 'FREE');
  r = sh('sdr-who', { LP_LOCK_DIR: path.join(tmp, 'nope') });
  assert.strictEqual(r.status, 2); assert.match(r.stdout, /^NO LOCK .*missing/);
  r = sh('sdr-hold fmrec true', { LP_LOCK_DIR: path.join(tmp, 'nope') });
  assert.strictEqual(r.status, 69); assert.match(r.stderr, /missing.*Nothing was started/);

  // A run gets the lock, sees itself as the holder, and keeps its exit code; afterwards the receiver is free.
  r = sh('sdr-hold fmrec bash -c \'sdr-who; exit 7\'');
  assert.strictEqual(r.status, 7);
  assert.match(r.stdout, /^BUSY {2}fmrec \(terminal\) since \d{4}-\d\d-\d\dT[\d:]+[+-]\d\d:\d\d, pid \d+$/m);
  assert.strictEqual(who().stdout.trim(), 'FREE', 'a finished run leaves a stale note, never a held lock');
  assert.ok(fs.existsSync(path.join(lockDir, 'holder.json')), 'the note stays; sdr-who ignores it once free');
  assert.deepStrictEqual(fs.readdirSync(lockDir).filter(f => f.startsWith('holder.json.')), [], 'no temporary note left');

  // The holder's process id is the command's own (exec), so `sdr-who` names the real program.
  r = sh('sdr-hold fmrec bash -c \'echo $$; sdr-who\'');
  const [pid, line] = r.stdout.trim().split('\n');
  assert.ok(line.endsWith('pid ' + pid), 'pid is the command itself: ' + r.stdout);

  // Labels are checked; nothing runs on a bad one.
  for (const bad of ['', 'FMREC', 'a b', 'x;rm', 'a'.repeat(25), '../x']) {
    r = spawnSync(path.join(bin, 'sdr-hold'), [bad, 'touch', path.join(tmp, 'bad')], { env, encoding: 'utf8' });
    assert.strictEqual(r.status, 64, 'label ' + JSON.stringify(bad));
  }
  r = spawnSync(path.join(bin, 'sdr-hold'), ['fmrec'], { env, encoding: 'utf8' });
  assert.strictEqual(r.status, 64); assert.match(r.stderr, /usage/);
  assert.ok(!fs.existsSync(path.join(tmp, 'bad')));

  // Busy: refused with 75, the holder named, nothing run.
  let p = await hold('planes', 5);
  r = sh('sdr-who');
  assert.match(r.stdout, /^BUSY {2}planes \(terminal\) since .*, pid \d+/);
  r = sh('sdr-hold fmrec touch ' + JSON.stringify(path.join(tmp, 'second')));
  assert.strictEqual(r.status, 75);
  assert.match(r.stderr, /^Receiver busy: planes \(terminal\) since .*, pid \d+\. Nothing was started\.$/m);
  assert.doesNotMatch(r.stderr, /Bridge/);
  assert.ok(!fs.existsSync(path.join(tmp, 'second')));

  // Held by Bridge (sdrd writes who "bridge" in its own JSON style): the refusal says where to stop it.
  fs.writeFileSync(path.join(lockDir, 'holder.json'), JSON.stringify({ who: 'bridge', what: 'listen', pid: 4242, since: '2026-12-21T10:00:00-05:00' }));
  r = sh('sdr-hold fmrec true');
  assert.strictEqual(r.status, 75);
  assert.match(r.stderr, /Receiver busy: listen \(bridge\) since 2026-12-21T10:00:00-05:00, pid 4242\./);
  assert.match(r.stderr, /Stop it from Bridge, or wait/);
  assert.match(who().stdout, /^BUSY {2}listen \(bridge\)/);

  // No note at all while held: still busy, holder unknown.
  fs.unlinkSync(path.join(lockDir, 'holder.json'));
  assert.strictEqual(who().stdout.trim(), 'BUSY  (holder unknown)');
  assert.match(sh('sdr-hold fmrec true').stderr, /holder unknown/);

  // lp_bench.py honours the same lock: busy is 75 and nothing starts.
  r = spawnSync('python3', ['-c', 'import sys; sys.path.insert(0, ' + JSON.stringify(PI) + '); import lp_bench; lp_bench.take_lock()'], { env, encoding: 'utf8' });
  assert.strictEqual(r.status, 75, r.stdout + r.stderr); assert.match(r.stdout, /Receiver busy/);
  p.kill(); await done(p);
  for (let i = 0; i < 100 && who().status !== 0; i++) await sleep(30);
  assert.strictEqual(who().stdout.trim(), 'FREE', 'the lock goes with its holder, even when killed');

  // lp_bench takes the lock and names itself; inside sdr-hold it goes straight through.
  r = spawnSync('python3', ['-c', 'import sys, subprocess; sys.path.insert(0, ' + JSON.stringify(PI) + '); import lp_bench; fh = lp_bench.take_lock(); print(subprocess.run(["sdr-who"], capture_output=True, text=True).stdout)'], { env, encoding: 'utf8' });
  assert.strictEqual(r.status, 0, r.stderr); assert.match(r.stdout, /Lock: taken/); assert.match(r.stdout, /BUSY {2}lp_bench \(terminal\)/);
  r = sh('sdr-hold bench python3 -c \'import sys; sys.path.insert(0, ' + JSON.stringify(PI).replace(/'/g, '') + '); import lp_bench; lp_bench.take_lock()\'');
  assert.strictEqual(r.status, 0, r.stderr); assert.match(r.stdout, /already held for this run by sdr-hold \(bench\)/);

  // Inside a held run, a nested sdr-hold goes straight through instead of refusing itself.
  r = sh('sdr-hold outer bash -c \'sdr-hold inner bash -c "echo in:\\$LP_LOCK_HELD"\'');
  assert.strictEqual(r.status, 0, r.stderr); assert.strictEqual(r.stdout.trim(), 'in:outer');

  // The terminal wrappers: an existing alias is replaced, each tool runs under the lock with its arguments,
  // the real programs are untouched inside scripts (functions not exported), and a busy receiver stops them.
  const src = 'alias fmrec="echo OLD"; shopt -s expand_aliases; source ' + JSON.stringify(path.join(PI, 'lock-aliases.sh')) + '; ';
  r = sh(src + 'type -t fmrec; type -t rtl_fm; fmrec 90.1 5; fmscan; fmtune 90.1; planes 30');
  assert.strictEqual(r.status, 0, r.stderr);
  assert.match(r.stdout, /^function\nfunction\n/);
  assert.strictEqual(ran(), 'fmrec 90.1 5 held=fmrec BUSY\nfmscan  held=fmscan BUSY\nfmtune 90.1 held=fmtune BUSY\nplanes 30 held=planes BUSY\n');
  r = sh(src + 'bash -c "type -t rtl_fm || echo none"');
  assert.strictEqual(r.stdout.trim(), 'none', 'wrappers never reach child scripts');
  r = sh(src + 'declare -f rtl_power rtl_sdr rtl_tcp rtl_test rtl_adsb | grep -c "sdr-hold rtl_[a-z]* /usr/bin/rtl_"');
  assert.strictEqual(r.stdout.trim(), '5');
  p = await hold('listen', 5);
  r = sh(src + 'fmrec 90.1 5');
  assert.strictEqual(r.status, 75); assert.match(r.stderr, /Receiver busy: listen \(terminal\)/);
  assert.strictEqual(ran().split('\n').length, 5, 'fmrec did not run while busy');
  p.kill(); await done(p);

  // The boot folder rule keeps the user name out of the repo.
  const tf = fs.readFileSync(path.join(PI, 'listening-post-tmpfiles.conf'), 'utf8');
  assert.match(tf, /^d \/run\/listening-post 0755 STATION_USER STATION_USER -$/m);

  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('SDR LOCK: sdr-hold, sdr-who, the terminal wrappers and lp_bench share one receiver lock');
})().catch(e => { console.error(e); process.exit(1); });
