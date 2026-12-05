// SOUND KIT (2.107): when a sound plays and when it stays silent, lifted out of js/app.js and run against a simulated
// Web Audio and fetch. QUIET (the default) at half the level, FULL at full, OFF silent; nothing before the first
// touch; silent while another station sounds, in Standby or in the background; the same sound never twice within
// 0.6 s, a different one within 0.15 s waits its turn; the Condition only when it rises, never its first reading or in the first
// 15 s; each file fetched once; a missing file stays silent. 2.108.1: a fresh engine at the touch after another
// station's sound ends, after Bridge comes back to the front, on renew(), or when iPadOS left the old one interrupted
// (logged); the old one closed, the decoded files carried over, never renewed while something else sounds.
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'app.js'), 'utf8');
const a = src.indexOf('  var LS_SFX = '), z = src.indexOf('  })();', a);
assert.ok(a > 0 && z > a, 'the SOUND KIT is where this test expects it');

let T = 1e12;
const store = {}, fetched = [], played = [], listeners = {}, ctxs = [], logged = [];
const env = { obl: false, holo: false, pl: false, rs: false, lp: false, br: false, as: false, sb: false, hidden: false, missing: '' };
class Ctx {
  constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; this.sampleRate = 48000; ctxs.push(this); }
  resume() { this.state = 'running'; }
  close() { this.state = 'closed'; return Promise.resolve(); }
  createGain() { return { gain: { value: 1 }, connect() {} }; }
  createBufferSource() { return { buffer: null, connect(v) { this.to = v; }, start(when) { played.push({ n: this.buffer.n, g: this.to.gain.value, at: T, w: +when.toFixed(3) }); } }; }
  decodeAudioData(ab, ok) { setImmediate(() => ok({ n: ab.n })); }
}
const document = { get hidden() { return env.hidden; }, addEventListener(t, fn) { listeners[t] = fn; } };
const fetchSim = (u) => { fetched.push(u); const n = u.split('/').pop().replace('.mp3', '');
  return Promise.resolve(n === env.missing ? { ok: false, status: 404 } : { ok: true, arrayBuffer: () => Promise.resolve({ n }) }); };
const sfx = new Function('lsGet', 'lsSet', 'obl', 'holo', 'pl', 'rs', 'lp', 'br', 'as', 'sb', 'document', 'fetch', 'window', 'Date', 'phead', 'errLog', 'navigator',
  src.slice(a, z + 7) + '; return { sfx, axLine };')(
  k => (k in store ? store[k] : null), (k, v) => { store[k] = v; },
  { busy: () => env.obl }, { onAir: () => env.holo }, { get el() { return env.pl ? { paused: false } : null; } }, { sounding: () => env.rs }, { on: () => env.lp },
  { get speaking() { return env.br; } }, { get speaking() { return env.as; } }, { get on() { return env.sb; } },
  document, fetchSim, { AudioContext: Ctx }, { now: () => T }, (t, m) => '<h2>' + t + '</h2><span>' + m + '</span>',
  (area, what, why, more) => logged.push([area, what, why, more].join(' | ')), { audioSession: { type: 'playback', state: 'active' } });
const { axLine } = sfx; Object.assign(sfx, sfx.sfx);
const flush = async () => { for (let i = 0; i < 6; i++) await new Promise(r => setImmediate(r)); };
const step = ms => { T += ms; };

(async () => {
  // ---- nothing before the first touch (iPadOS starts sound only from one), and no files fetched yet
  assert.strictEqual(sfx.mode(), 'quiet', 'QUIET unless set');
  assert.strictEqual(sfx.play('arrive'), false, 'silent before the first touch');
  assert.strictEqual(fetched.length, 0);
  listeners.pointerdown(); await flush();
  assert.strictEqual(fetched.length, 8, 'the eight files on the first touch');
  assert.deepStrictEqual(fetched.map(u => u.split('/').slice(-2).join('/')).sort(), ['ui/answer.mp3', 'ui/arrive.mp3', 'ui/condition.mp3', 'ui/done.mp3', 'ui/listen.mp3', 'ui/refused.mp3', 'ui/sent.mp3', 'ui/update.mp3']);

  // the Condition's first reading, and a rise within 15 s of opening (data still arriving): silent
  sfx.condition('green'); step(1000); sfx.condition('yellow');
  assert.strictEqual(played.length, 0, 'not within 15 s of opening');

  // ---- QUIET, FULL, OFF
  step(4000); assert.strictEqual(sfx.play('arrive'), true);
  assert.deepStrictEqual(played.pop(), { n: 'arrive', g: .5, at: T, w: .01 }, 'QUIET: half the level');
  step(100); assert.strictEqual(sfx.play('done'), true);
  assert.deepStrictEqual(played.pop(), { n: 'done', g: .5, at: T, w: .06 }, 'a second sound within 0.15 s waits its turn, not dropped');
  step(10); sfx.play('refused'); assert.strictEqual(played.pop().w, .2, 'and a third waits behind it');
  step(300); assert.strictEqual(sfx.play('done'), false, 'the same sound never twice within 0.6 s');
  step(400); assert.strictEqual(sfx.play('done'), true); assert.strictEqual(played.pop().w, .01, 'no wait once the last has had its turn');
  store['tos.sfx.v1'] = 'full'; step(1000); sfx.play('sent');
  assert.deepStrictEqual(played.pop(), { n: 'sent', g: 1, at: T, w: .01 }, 'FULL: the file\'s own level');
  store['tos.sfx.v1'] = 'off'; step(1000); assert.strictEqual(sfx.play('listen'), false, 'OFF: silent');
  store['tos.sfx.v1'] = 'bogus'; assert.strictEqual(sfx.mode(), 'quiet', 'anything else reads as QUIET');
  delete store['tos.sfx.v1'];

  // ---- silent while something else sounds, in Standby, in the background
  for (const k of ['obl', 'holo', 'pl', 'rs', 'lp', 'br', 'as', 'sb', 'hidden']) {
    env[k] = true; step(1000);
    assert.strictEqual(sfx.play('answer'), false, 'silent while ' + k);
    env[k] = false;
  }
  assert.strictEqual(played.length, 0);
  step(1000); assert.strictEqual(sfx.play('answer'), true); assert.strictEqual(played.pop().n, 'answer');

  // ---- the Condition, past 15 s: only when it rises
  sfx.condition('green'); step(1000); sfx.condition('yellow');
  assert.deepStrictEqual(played.map(x => x.n), ['condition'], 'GREEN to YELLOW'); played.length = 0;
  step(1000); sfx.condition('red'); assert.deepStrictEqual(played.map(x => x.n), ['condition'], 'YELLOW to RED'); played.length = 0;
  step(1000); sfx.condition('yellow'); step(1000); sfx.condition('green'); step(1000); sfx.condition('green');
  assert.strictEqual(played.length, 0, 'clearing, or staying the same, is silent');

  // ---- SYSTEMS: the chips, and a sample at the level picked
  assert.ok(/<h2>SOUNDS<\/h2><span>QUIET<\/span>/.test(sfx.section()), 'SYSTEMS → SOUNDS says QUIET');
  assert.ok(/data-sfx="quiet" aria-pressed="true"/.test(sfx.section()) && /data-sfx="off" aria-pressed="false"/.test(sfx.section()));
  sfx.set('full'); assert.deepStrictEqual(played.pop(), { n: 'arrive', g: 1, at: T, w: .01 }, 'picking FULL plays a sample at FULL');
  step(50); sfx.set('quiet'); assert.deepStrictEqual(played.pop(), { n: 'arrive', g: .5, at: T, w: .01 }, 'picking QUIET right after still plays its sample');
  step(50); sfx.set('off'); assert.strictEqual(played.length, 0, 'picking OFF is silent'); assert.strictEqual(store['tos.sfx.v1'], 'off');
  delete store['tos.sfx.v1'];
  assert.strictEqual(fetched.length, 8, 'each file fetched once');

  // ---- 2.108.1: a fresh engine when the old one may be silent
  const live = () => ctxs.filter(c => c.state !== 'closed');
  assert.strictEqual(ctxs.length, 1, 'one engine so far'); const first = ctxs[0];
  assert.strictEqual(axLine(), 'session playback, active · effects running 48 kHz', 'COPY DIAGNOSTICS: the session and each engine');
  first.state = 'interrupted'; step(1000);
  assert.strictEqual(sfx.play('done'), false, 'an interrupted engine plays nothing');
  listeners.pointerdown(); await flush();
  assert.strictEqual(ctxs.length, 2, 'the next touch makes a fresh one'); assert.strictEqual(first.state, 'closed', 'and closes the old');
  assert.strictEqual(logged.length, 1); assert.ok(/^sound \| Sound effects engine renewed \| it was interrupted \| session playback/.test(logged[0]), 'the ERROR LOG says why: ' + logged[0]);
  step(1000); assert.strictEqual(sfx.play('done'), true, 'and it plays'); assert.strictEqual(played.pop().n, 'done', 'the decoded files carried over');
  assert.strictEqual(fetched.length, 8, 'no file fetched again');
  // another station's sound ends (the Lounge here): a fresh one at the next touch, not while it sounds
  env.obl = true; listeners.pointerdown(); assert.strictEqual(ctxs.length, 2, 'never renewed while the Lounge sounds');
  env.obl = false; listeners.pointerdown(); assert.strictEqual(ctxs.length, 3, 'a fresh engine once the Lounge is quiet');
  listeners.pointerdown(); assert.strictEqual(ctxs.length, 3, 'and only once');
  sfx.renew(); listeners.pointerdown(); assert.strictEqual(ctxs.length, 4, 'renew(): at the next touch');
  listeners.visibilitychange(); listeners.pointerdown(); assert.strictEqual(ctxs.length, 5, 'back to the front: at the next touch');
  assert.strictEqual(live().length, 1, 'one engine open at a time');
  assert.strictEqual(logged.length, 1, 'renewals by plan are not errors');
  step(1000); assert.strictEqual(sfx.play('sent'), true); assert.strictEqual(played.pop().n, 'sent');
  console.log('SOUND KIT logic: QUIET/FULL/OFF, first touch, giving way, spacing, the Condition rising, SYSTEMS chips, fetched once, fresh engines: ok');
})().catch(e => { console.error(e); process.exit(1); });
