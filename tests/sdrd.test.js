// The Live Tuner service (pi/sdrd.py, P4, 21 Dec), run for real against a simulated receiver (tests/lib/fake_rtl_tcp.py)
// and a simulated sox, in temporary folders: the token, the lock shared with the terminal (P3), the live socket
// (sound and spectrum, one listener), tune, gain, gain/find, tones/measure, filters, recording, the NAS mover
// (copied byte for byte, never overwritten, the Pi's copy removed after the keep window, #recycle ignored),
// audio tickets with ranges, the idle release, a receiver held outside the lock, and a clean stop mid-recording.
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const { spawn, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), PI = path.join(ROOT, 'pi');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sdrd-'));
const D = n => { const p = path.join(tmp, n); fs.mkdirSync(p, { recursive: true }); return p; };
const cap = D('captures'), nas = D('nas'), lockDir = D('run'), bin = D('bin');
D('nas/recordings/#recycle');
fs.writeFileSync(path.join(nas, 'recordings/#recycle/fm_88.5_20260101_000000.wav'), 'old');
const TOKEN = 'test-token-0123456789abcdef', ORIGIN = 'https://tim3t.github.io';
fs.writeFileSync(path.join(tmp, 'token'), TOKEN + '\n');
fs.writeFileSync(path.join(tmp, 'fmgain'), '20\n');
const FAIL = path.join(tmp, 'rtl-fail'), SLOW = path.join(tmp, 'rtl-slow');
fs.symlinkSync(path.join(PI, 'sdr-hold'), path.join(bin, 'sdr-hold'));
fs.symlinkSync(path.join(PI, 'sdr-who'), path.join(bin, 'sdr-who'));
const env = Object.assign({}, process.env, {
  SDRD_ORIGINS: ORIGIN, SDRD_TOKEN_FILE: path.join(tmp, 'token'), SDRD_CAPTURES: cap, SDRD_NAS: nas,
  SDRD_GAIN_FILE: path.join(tmp, 'fmgain'), SDRD_SOX: path.join(__dirname, 'lib/fake_sox.py'),
  SDRD_RELEASE_S: '2', SDRD_MOVER_S: '1', SDRD_SETTLE_S: '1', SDRD_KEEP_DAYS: String(25 / 86400),
  SDRD_FIND_SKIP: '1', SDRD_FIND_BLOCKS: '3', LP_LOCK_DIR: lockDir,
  LP_RTL_TCP: path.join(__dirname, 'lib/fake_rtl_tcp.py'), FAKE_RTL_FAIL_FILE: FAIL, FAKE_RTL_SLOW_FILE: SLOW, PATH: bin + ':' + process.env.PATH,
});
delete env.LP_LOCK_HELD;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const freePort = () => new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
let PORT, BASE, proc, out = '';
const api = async (method, p, body, opts = {}) => {
  const h = Object.assign({ Authorization: 'Bearer ' + (opts.token || TOKEN) }, opts.headers || {});
  if (opts.token === null) delete h.Authorization;
  const r = await fetch(BASE + p, { method, headers: h, body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)) });
  const ct = r.headers.get('content-type') || '';
  return { status: r.status, headers: r.headers, json: ct.includes('json') ? await r.json() : null, buf: ct.includes('json') ? null : Buffer.from(await r.arrayBuffer()) };
};
const status = async () => (await api('GET', 'status')).json;
async function until(fn, ms, what) {
  const end = Date.now() + ms; let last;
  while (Date.now() < end) { last = await fn(); if (last) return last; await sleep(150); }
  throw new Error('timed out waiting for ' + what + ' · saw: ' + JSON.stringify(await status()).slice(0, 600) + '\n' + out.slice(-800));
}
const who = () => spawnSync('sdr-who', { env, encoding: 'utf8' }).stdout.trim();
function goertzel(x, f, rate) { const w = 2 * Math.PI * f / rate, c = 2 * Math.cos(w); let a = 0, b = 0; for (const v of x) { const s = v + c * a - b; b = a; a = s; } return a * a + b * b - c * a * b; }
function open(ticket) {
  const ws = new WebSocket(BASE.replace('http', 'ws') + 'live?ticket=' + encodeURIComponent(ticket));
  ws.binaryType = 'arraybuffer';
  const box = { ws, blocks: [], texts: [], closed: false, error: false };
  ws.onmessage = e => typeof e.data === 'string' ? box.texts.push(JSON.parse(e.data)) : box.blocks.push(new Uint8Array(e.data));
  ws.onclose = () => { box.closed = true; };
  ws.onerror = () => { box.error = true; };
  return box;
}
async function startSdrd() {
  proc = spawn('python3', [path.join(PI, 'sdrd.py')], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  proc.stdout.on('data', d => { out += d; });
  proc.stderr.on('data', d => { out += d; });
  await until(async () => { try { return (await fetch(BASE + 'status')).status === 401; } catch (e) { return false; } }, 15000, 'sdrd to answer');
}

(async () => {
  PORT = await freePort();
  env.SDRD_PORT = String(PORT);
  BASE = 'http://127.0.0.1:' + PORT + '/sdr/v1/';
  await startSdrd();

  // The token on every request; wrong ones are refused, and too many in a minute stop being checked.
  assert.strictEqual((await api('GET', 'status', undefined, { token: null })).status, 401);
  assert.strictEqual((await api('GET', 'status', undefined, { token: 'nope' })).status, 401);
  let s = await status();
  assert.strictEqual(s.state, 'idle'); assert.strictEqual(s.holder, null);
  assert.strictEqual(s.freq_hz, 90100000); assert.strictEqual(s.mode, 'wfm');
  assert.strictEqual(s.gain_db, 19.7, 'the first gain is the terminal\'s ~/.fmgain, snapped to a step');
  assert.strictEqual(s.filters, false, 'notches off by default (21 Dec)');
  assert.strictEqual(s.gains.length, 29); assert.strictEqual(s.view.station_bin, 381);
  await until(async () => (await status()).nas.state === 'ok', 5000, 'the NAS seen');

  // CORS for Bridge's origin only.
  let r = await fetch(BASE + 'status', { method: 'OPTIONS', headers: { Origin: ORIGIN } });
  assert.strictEqual(r.status, 204); assert.strictEqual(r.headers.get('access-control-allow-origin'), ORIGIN);
  r = await fetch(BASE + 'status', { method: 'OPTIONS', headers: { Origin: 'https://evil.example' } });
  assert.strictEqual(r.headers.get('access-control-allow-origin'), null);

  // Inputs are checked; nothing outside the list of routes.
  for (const [p, b, code, err] of [
    ['tune', { freq_hz: 5000000 }, 400, 'freq_hz_24_to_1766_mhz'], ['tune', { freq_hz: '90100000' }, 400, 'freq_hz_24_to_1766_mhz'],
    ['tune', { freq_hz: 1800000000 }, 400, 'freq_hz_24_to_1766_mhz'], ['tune', { freq_hz: 90100000, mode: 'usb' }, 400, 'mode_not_available'], ['squelch', { enabled: 1 }, 400, 'enabled_true_or_false'],
    ['gain', { index: 29 }, 400, 'index_0_to_28'], ['gain', { index: 2.5 }, 400, 'index_0_to_28'], ['gain', { index: true }, 400, 'index_0_to_28'],
    ['filters', { enabled: 'yes' }, 400, 'enabled_true_or_false'], ['record/start', { seconds: 5 }, 400, 'seconds_10_to_3600'],
    ['record/start', { seconds: 3601 }, 400, 'seconds_10_to_3600'], ['session', { purpose: 'shell' }, 400, 'purpose_live_or_audio'],
    ['session', { purpose: 'audio', id: '../../etc/passwd' }, 404, 'no_recording'], ['run', {}, 404, 'not_found']]) {
    r = await api('POST', p, b);
    assert.strictEqual(r.status, code, p + ' ' + JSON.stringify(b)); assert.strictEqual(r.json.error, err, p);
  }
  assert.strictEqual((await api('POST', 'tune', 'x'.repeat(2000))).status, 413);
  assert.strictEqual((await api('POST', 'tune', '[1]')).status, 400);
  assert.strictEqual((await api('GET', 'recordings/..%2F..%2Fetc/audio?ticket=x')).status, 404);
  assert.strictEqual((await api('GET', 'recordings/fm_90.1_20261221_100348/spectrogram.png')).status, 404);

  // The terminal holds the receiver: Bridge sees who, and starts nothing.
  let term = spawn('sdr-hold', ['planes', 'sleep', '30'], { env, stdio: 'ignore' });
  s = await until(async () => { const x = await status(); return x.state === 'busy' && x; }, 5000, 'busy');
  assert.strictEqual(s.holder.who, 'terminal'); assert.strictEqual(s.holder.what, 'planes');
  r = await api('POST', 'session', { purpose: 'live' });
  assert.strictEqual(r.status, 409); assert.strictEqual(r.json.holder.what, 'planes');
  r = await api('POST', 'record/start', { seconds: 10 });
  assert.strictEqual(r.status, 409); assert.strictEqual(r.json.error, 'busy');
  r = await api('POST', 'gain/find');
  assert.strictEqual(r.status, 409);
  term.kill(); await new Promise(res => term.on('exit', res));
  await until(async () => (await status()).state === 'idle', 5000, 'idle after the terminal');

  // Settings while idle are kept for the next start.
  r = await api('POST', 'gain', { index: 6 });
  assert.strictEqual(r.status, 200); assert.strictEqual(r.json.gain_db, 8.7);

  // LISTEN: a ticket (one use, from an authorized request), then the socket: sound and spectrum.
  r = await api('POST', 'session', { purpose: 'live' });
  assert.strictEqual(r.status, 201); assert.strictEqual(r.json.expires_s, 30);
  const t1 = r.json.ticket;
  const a = open(t1);
  await until(async () => a.blocks.length >= 20, 15000, 'sound blocks');
  const blk = a.blocks[a.blocks.length - 1];
  assert.strictEqual(blk[0], 1); assert.strictEqual(blk.length, 2 + 512 + 3072 * 2);
  const row = blk.slice(2, 514);
  const peak = row.indexOf(Math.max(...row));
  assert.ok(Math.abs(peak - 381) <= 20, 'station near bin 381, saw ' + peak);
  const pcm = new Int16Array(blk.buffer, 514, 3072);   // the browser reads the sound in place
  assert.strictEqual(pcm.length, 3072);
  assert.ok(goertzel(pcm, 1000, 48000) > 100 * goertzel(pcm, 2500, 48000), 'the 1 kHz programme is heard');
  assert.ok(a.texts.some(x => x.type === 'status' && x.state === 'live' && x.listener), 'status over the socket');
  s = await status();
  assert.strictEqual(s.state, 'live'); assert.deepStrictEqual([s.holder.who, s.holder.what], ['bridge', 'listen']);
  assert.ok(s.meter.snr_db > 10, 'SNR ' + s.meter.snr_db);
  assert.match(who(), /^BUSY {2}listen \(bridge\)/);
  let t = spawnSync('sdr-hold', ['fmrec', 'true'], { env, encoding: 'utf8' });
  assert.strictEqual(t.status, 75); assert.match(t.stderr, /listen \(bridge\)[\s\S]*Stop it from Bridge/);
  const again = open(t1);
  await until(async () => again.closed || again.error, 5000, 'a reused ticket refused');
  assert.strictEqual(again.blocks.length, 0);

  // Tune: retuned without a restart; an empty frequency has no station.
  r = await api('POST', 'tune', { freq_hz: 97700000 });
  assert.strictEqual(r.status, 200); assert.strictEqual(r.json.view.lo_hz, 97700000 - 250000 - 512000);
  await sleep(800);
  assert.ok((await status()).meter.snr_db > 10);
  await api('POST', 'tune', { freq_hz: 101500000 });
  await until(async () => (await status()).meter.snr_db < 5, 5000, 'no station at 101.5');
  await api('POST', 'tune', { freq_hz: 90100000 });

  // FIND BEST GAIN: every step tried, the lowest clean one within 1 dB of the best chosen, saved for the terminal.
  r = await api('POST', 'gain/find');
  assert.strictEqual(r.status, 202); assert.strictEqual(r.json.job, 'gain-find');
  assert.strictEqual((await api('POST', 'gain/find')).status, 409);
  assert.strictEqual((await api('POST', 'gain', { index: 3 })).status, 409);
  s = await until(async () => { const x = await status(); return !x.job && x.job_result && x; }, 20000, 'gain/find');
  const g = s.job_result;
  assert.strictEqual(g.job, 'gain-find'); assert.ok(!g.error, g.error);
  assert.strictEqual(g.rows.length, 15);
  assert.ok(g.rows.some(x => x.clip_pct > 0.01), 'the top steps overload: ' + JSON.stringify(g.rows.slice(-3)));
  assert.ok(g.best_db < 26 && s.gain_db === g.best_db, 'best ' + g.best_db);
  const bi = g.rows.findIndex(x => x.gain_db === g.best_db);
  assert.ok(g.rows[bi].clip_pct === 0 && g.rows[bi + 1].clip_pct === 0, 'headroom: the step above the pick is clean too ' + JSON.stringify(g.rows.slice(bi, bi + 2)));
  assert.strictEqual(fs.readFileSync(path.join(tmp, 'fmgain'), 'utf8'), g.best_db + '\n');
  assert.strictEqual(g.saved_to_terminal, true);

  // MEASURE TONES: the steady 4 kHz whine is found and kept; FILTERS switches the notches live.
  r = await api('POST', 'tones/measure');
  assert.strictEqual(r.status, 202);
  s = await until(async () => { const x = await status(); return !x.job && x.job_result && x.job_result.job === 'tones' && x; }, 15000, 'tones');
  assert.ok(s.job_result.tones.some(f => Math.abs(f - 4000) < 10), 'tones ' + JSON.stringify(s.job_result.tones));
  assert.deepStrictEqual(s.tones, s.job_result.tones);
  const before = a.blocks.length;
  r = await api('POST', 'filters', { enabled: true });
  assert.strictEqual(r.json.filters, true);
  await until(async () => a.blocks.length > before + 10, 5000, 'sound after the filters');
  const f = a.blocks[a.blocks.length - 1];
  const p2 = new Int16Array(f.buffer, 514, 3072);
  assert.ok(goertzel(p2, 4000, 48000) < goertzel(p2, 1000, 48000) / 1000, 'the 4 kHz whine notched out');

  // One listener: a second LISTEN takes the sound, the first is told it moved.
  const b = open((await api('POST', 'session', { purpose: 'live' })).json.ticket);
  await until(async () => a.closed && b.blocks.length > 3, 8000, 'the second listener');
  assert.ok(a.texts.some(x => x.type === 'bye' && x.reason === 'moved'), JSON.stringify(a.texts.slice(-2)));

  // RECORD: written as fmrec names it, details beside it, latest.wav moved, a spectrogram made.
  r = await api('POST', 'record/start', { seconds: 10 });
  assert.strictEqual(r.status, 201, JSON.stringify(r.json)); assert.strictEqual(r.json.state, 'recording');
  const rid = r.json.recording.id;
  assert.match(rid, /^fm_90\.1_\d{8}_\d{6}$/);
  assert.strictEqual((await api('POST', 'record/start', { seconds: 10 })).status, 409);
  assert.strictEqual((await api('POST', 'tune', { freq_hz: 97700000 })).status, 409);
  assert.strictEqual((await api('POST', 'release')).status, 409);
  assert.strictEqual((await api('POST', 'gain/find')).status, 409);
  assert.strictEqual((await status()).holder.what, 'record');
  b.ws.close();                      // the recording carries on with nobody listening
  s = await until(async () => { const x = await status(); return x.state === 'live' && x.last_recording && x; }, 16000, 'the recording to end');
  assert.deepStrictEqual([s.last_recording.id, s.last_recording.seconds, s.last_recording.ended_by], [rid, 10, 'done']);
  const wav = path.join(cap, rid + '.wav');
  t = spawnSync('python3', ['-c', 'import wave,sys; w=wave.open(sys.argv[1]); print(w.getframerate(), w.getnchannels(), w.getnframes())', wav], { encoding: 'utf8' });
  assert.strictEqual(t.stdout.trim(), '48000 1 480000');
  assert.strictEqual(fs.readlinkSync(path.join(cap, 'latest.wav')), wav);
  const det = JSON.parse(fs.readFileSync(path.join(cap, '.lp', rid + '.json'), 'utf8'));
  assert.deepStrictEqual([det.source, det.freq_hz, det.seconds, det.filters], ['bridge', 90100000, 10, true]);
  await until(async () => fs.existsSync(path.join(cap, '.lp', rid + '.spec.png')), 5000, 'the spectrogram');

  // A terminal recording (fmrec's name, its header never finished) is archived too, with details and a spectrogram.
  const stamp = new Date(Date.now() - 3000), z = n => String(n).padStart(2, '0');
  const tid = 'fm_100.3_' + stamp.getFullYear() + z(stamp.getMonth() + 1) + z(stamp.getDate()) + '_' + z(stamp.getHours()) + z(stamp.getMinutes()) + z(stamp.getSeconds());
  const twav = path.join(cap, tid + '.wav');
  spawnSync('python3', ['-c', 'import wave,sys,os; w=wave.open(sys.argv[1],"wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(48000); w.writeframesraw(b"\\1\\0"*96000); w._file.flush(); f=open(sys.argv[1],"r+b"); f.seek(40); f.write(b"\\0\\0\\0\\0"); f.close(); os.utime(sys.argv[1], (0, 0))', twav]);
  fs.writeFileSync(path.join(cap, 'notes.wav'), 'not a recording');

  // The mover: each on the NAS under its year and month, byte for byte; the list says where each one is.
  const ym = id => { const d = id.split('_')[2]; return path.join(nas, 'recordings', d.slice(0, 4), d.slice(4, 6)); };
  let list = await until(async () => { const x = (await api('GET', 'recordings')).json; const m = x.recordings.filter(q => q.id === rid || q.id === tid); return m.length === 2 && m.every(q => q.where === 'both') && x; }, 10000, 'both on the NAS');
  for (const id of [rid, tid]) {
    for (const ext of ['.wav', '.json', '.spec.png']) assert.ok(fs.existsSync(path.join(ym(id), id + ext)), id + ext + ' on the NAS');
    assert.ok(fs.readFileSync(path.join(ym(id), id + '.wav')).equals(fs.readFileSync(path.join(cap, id + '.wav'))), id + ' copied byte for byte');
  }
  assert.deepStrictEqual(fs.readdirSync(ym(rid)).filter(n => n.endsWith('.part')), []);
  const term1 = list.recordings.find(q => q.id === tid);
  assert.deepStrictEqual([term1.source, term1.freq_hz, term1.seconds, term1.spectrogram], ['terminal', 100300000, 2, true]);
  assert.ok(!list.recordings.some(q => q.id.startsWith('fm_88.5')), '#recycle is not ours');
  assert.ok(!list.recordings.some(q => q.id === 'notes'));
  assert.strictEqual((await status()).nas.waiting, 0);
  const idx = JSON.parse(fs.readFileSync(path.join(cap, '.lp/archive.json'), 'utf8'));
  assert.ok(idx[rid] && idx[tid]);

  // Audio: a ticket for one recording, ranges for the player; the spectrogram with the token.
  r = await api('POST', 'session', { purpose: 'audio', id: rid });
  assert.strictEqual(r.status, 201); assert.strictEqual(r.json.expires_s, 900);
  const at = r.json.ticket;
  r = await api('GET', 'recordings/' + rid + '/audio?ticket=' + at, undefined, { token: null });
  assert.strictEqual(r.status, 200); assert.strictEqual(r.buf.length, 960044); assert.strictEqual(r.headers.get('accept-ranges'), 'bytes');
  r = await api('GET', 'recordings/' + rid + '/audio?ticket=' + at, undefined, { token: null, headers: { Range: 'bytes=0-99' } });
  assert.strictEqual(r.status, 206); assert.strictEqual(r.buf.length, 100); assert.strictEqual(r.headers.get('content-range'), 'bytes 0-99/960044');
  assert.strictEqual(r.buf.slice(0, 4).toString(), 'RIFF');
  r = await api('GET', 'recordings/' + rid + '/audio?ticket=' + at, undefined, { token: null, headers: { Range: 'bytes=-44' } });
  assert.strictEqual(r.status, 206); assert.strictEqual(r.buf.length, 44);
  assert.strictEqual((await api('GET', 'recordings/' + rid + '/audio?ticket=' + at, undefined, { headers: { Range: 'bytes=999999999-' } })).status, 416);
  assert.strictEqual((await api('GET', 'recordings/' + tid + '/audio?ticket=' + at, undefined, { token: null })).status, 401, 'a ticket is for one recording');
  assert.strictEqual((await api('GET', 'recordings/' + rid + '/audio?ticket=wrong', undefined, { token: null })).status, 401);
  assert.strictEqual((await api('GET', 'recordings/' + rid + '/audio')).status, 401, 'the token alone is not a ticket');
  r = await api('GET', 'recordings/' + rid + '/spectrogram.png');
  assert.strictEqual(r.status, 200); assert.strictEqual(r.headers.get('content-type'), 'image/png');
  assert.strictEqual((await api('GET', 'recordings/' + rid + '/spectrogram.png', undefined, { token: null })).status, 401);

  assert.strictEqual(list.recordings.find(q => q.id === rid).mode, 'wfm');

  // AM (2.116): airband with its own gain, a squelch, no gain search, a recording that names its mode; then released.
  const c0 = open((await api('POST', 'session', { purpose: 'live' })).json.ticket);
  await until(async () => c0.blocks.length > 3, 8000, 'listening again');
  const wfmGain = (await status()).gain_db;
  r = await api('POST', 'tune', { freq_hz: 118300000, mode: 'am' });
  assert.deepStrictEqual([r.status, r.json.mode, r.json.gain_db, r.json.squelch.enabled], [200, 'am', 28, true]);
  assert.deepStrictEqual(r.json.modes, ['wfm', 'am']);
  await api('POST', 'gain', { index: 10 });
  const heard = async () => { const n = c0.blocks.length; await until(async () => c0.blocks.length > n + 2, 5000, 'new blocks'); return new Int16Array(c0.blocks[c0.blocks.length - 1].buffer, 514, 3072); };
  await until(async () => { const q = await heard(); return goertzel(q, 600, 48000) > 100 * goertzel(q, 1500, 48000) && goertzel(q, 600, 48000) > 1e10; }, 8000, 'the AM voice');
  assert.strictEqual((await status()).squelch.open, true);
  r = await api('POST', 'gain/find');
  assert.deepStrictEqual([r.status, r.json.error], [409, 'needs_steady_station']);
  assert.strictEqual(fs.readFileSync(path.join(tmp, 'fmgain'), 'utf8'), g.best_db + '\n', 'the terminal\'s gain is the FM one');
  await api('POST', 'tune', { freq_hz: 119100000 });                       // no mode named: stays AM
  assert.strictEqual((await status()).mode, 'am');
  const silent = q => q.every(v => v === 0);
  await until(async () => !silent(await heard()), 8000, 'the call that comes and goes');
  await until(async () => silent(await heard()), 8000, 'silence between calls');
  await api('POST', 'squelch', { enabled: false });
  await api('POST', 'tune', { freq_hz: 120500000 });
  await until(async () => !silent(await heard()), 5000, 'hiss on an empty channel with the squelch off');
  await api('POST', 'squelch', { enabled: true });
  await until(async () => silent(await heard()), 5000, 'and none with it on');
  await api('POST', 'tune', { freq_hz: 118300000 });
  r = await api('POST', 'record/start', { seconds: 10 });
  assert.match(r.json.recording.id, /^fm_118\.3_\d{8}_\d{6}_am$/);
  await sleep(700);
  r = await api('POST', 'record/stop');
  const aid = r.json.last_recording.id;
  assert.strictEqual((await api('GET', 'recordings')).json.recordings.find(q => q.id === aid).mode, 'am');
  r = await api('POST', 'tune', { freq_hz: 90100000, mode: 'wfm' });
  assert.strictEqual(r.json.gain_db, wfmGain, 'FM keeps its own gain');
  await until(async () => { const q = await heard(); return goertzel(q, 1000, 48000) > 100 * goertzel(q, 2500, 48000); }, 6000, 'FM heard again');
  c0.ws.close();

  // Nobody listening, nothing recording: the receiver is released and the lock is free for the terminal.
  s = await until(async () => { const x = await status(); return x.state === 'idle' && x; }, 8000, 'the idle release');
  assert.strictEqual(s.holder, null); assert.strictEqual(who(), 'FREE');

  // Changes made while the receiver is still starting reach it (23 Dec): from an empty FM channel to AM, the
  // squelch on again, another gain. Before, status said AM while the old channel's FM hiss played on.
  await api('POST', 'tune', { freq_hz: 140000000, mode: 'wfm' });
  await api('POST', 'squelch', { enabled: false });
  fs.writeFileSync(SLOW, '');
  const c1 = open((await api('POST', 'session', { purpose: 'live' })).json.ticket);
  await until(async () => (await status()).state === 'starting', 5000, 'the slow start');
  await api('POST', 'tune', { freq_hz: 118300000, mode: 'am' });
  await api('POST', 'gain', { index: 10 });
  r = await api('POST', 'squelch', { enabled: true });
  assert.strictEqual(r.json.state, 'starting', 'all of it said before the receiver was up');
  const last1 = () => c1.blocks.length ? new Int16Array(c1.blocks[c1.blocks.length - 1].buffer, 514, 3072) : new Int16Array(1);
  await until(async () => { const q = last1(); return goertzel(q, 600, 48000) > 100 * goertzel(q, 1500, 48000) && goertzel(q, 600, 48000) > 1e10; }, 8000, 'the AM voice tuned to while starting');
  await api('POST', 'tune', { freq_hz: 125000000 });
  await until(async () => c1.blocks.length > 5 && silent(last1()), 5000, 'the squelch switched on while starting');
  fs.rmSync(SLOW);
  c1.ws.close();
  await until(async () => (await status()).state === 'idle', 8000, 'released again');

  // After the keep window the Pi's copy goes; the NAS copy stays and still plays.
  list = await until(async () => { const x = (await api('GET', 'recordings')).json; const q = x.recordings.find(y => y.id === rid); return q && q.where === 'nas' && x; }, 30000, 'the Pi copy removed');
  assert.ok(!fs.existsSync(path.join(cap, rid + '.wav')) && !fs.existsSync(path.join(cap, '.lp', rid + '.json')));
  assert.ok(fs.existsSync(path.join(ym(rid), rid + '.wav')));
  r = await api('POST', 'session', { purpose: 'audio', id: rid });
  r = await api('GET', 'recordings/' + rid + '/audio?ticket=' + r.json.ticket, undefined, { token: null, headers: { Range: 'bytes=0-3' } });
  assert.strictEqual(r.status, 206); assert.strictEqual(r.buf.toString(), 'RIFF');
  assert.strictEqual((await api('GET', 'recordings/' + rid + '/spectrogram.png')).status, 200, 'the NAS spectrogram');

  // A receiver held outside the lock (the kernel's USB claim): refused with the reason, the lock let go.
  fs.writeFileSync(FAIL, '1');
  const c = open((await api('POST', 'session', { purpose: 'live' })).json.ticket);
  await until(async () => c.closed, 12000, 'the refusal');
  const ref = c.texts.find(x => x.type === 'refused');
  assert.ok(ref && ref.error === 'receiver_failed' && /outside the lock/.test(ref.detail), JSON.stringify(c.texts));
  s = await status();
  assert.strictEqual(s.state, 'idle'); assert.match(s.error, /outside the lock/); assert.strictEqual(who(), 'FREE');
  fs.unlinkSync(FAIL);

  // Stopping the service mid-recording closes the file properly and frees the receiver.
  r = await api('POST', 'record/start', { seconds: 600 });
  assert.strictEqual(r.status, 201);
  const sid = r.json.recording.id;
  await sleep(1500);
  proc.kill('SIGTERM');
  const code = await new Promise(res => proc.on('exit', res));
  assert.strictEqual(code, 0, out.slice(-500));
  const sd = JSON.parse(fs.readFileSync(path.join(cap, '.lp', sid + '.json'), 'utf8'));
  assert.strictEqual(sd.ended_by, 'receiver stopped'); assert.ok(sd.seconds > 0.5 && sd.seconds < 5, String(sd.seconds));
  t = spawnSync('python3', ['-c', 'import wave,sys; w=wave.open(sys.argv[1]); print(w.getnframes())', path.join(cap, sid + '.wav')], { encoding: 'utf8' });
  assert.ok(Math.abs(Number(t.stdout.trim()) - sd.seconds * 48000) <= 2400, 'header frames match the details (to 0.05 s)');
  assert.strictEqual(who(), 'FREE');
  assert.doesNotMatch(out, new RegExp(TOKEN), 'the token never in the log');
  assert.doesNotMatch(out, /Traceback/);

  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('SDRD: token, lock, live sound and spectrum, tune, gain find, tones, filters, one listener, record, NAS mover, tickets, release, refusal, clean stop');
})().catch(e => { console.error(e); console.error(out.slice(-1500)); if (proc) proc.kill('SIGKILL'); process.exit(1); });
