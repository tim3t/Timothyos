// AI voice in the bridge (1.30; ElevenLabs since 1.56). Before 1.56 the capability followed OPENAI_API_KEY and speak
// sent each paragraph to OpenAI's gpt-4o-mini-tts in Nova; that still holds until ELEVENLABS_API_KEY is set, and only
// until OpenAI's shutdown day (6 January 2027). With ELEVENLABS_API_KEY: eleven_v4, Matilda (or the voice in
// ELEVEN_VOICE_BRIEF, named by setup), one MP3 per paragraph, all at once; the plan's characters in the answer; its
// errors mapped. Checks its input, keeps a monthly estimate and a daily cap; setup checks without returning audio.
const fs = require('fs'); const vm = require('vm'); const assert = require('assert');
const props = {}, cache = {};
let sent = [], fail = null, headers = [], today = '2026-10-23', urls = [], elFail = null, quota = { tier: 'starter', character_count: 1234, character_limit: 75000, next_character_count_reset_unix: 1800000000 };
function speech(opts) {
  headers.push(opts.headers); const body = JSON.parse(opts.payload); sent.push(body);
  if (fail) return { getResponseCode: () => fail[0], getContentText: () => JSON.stringify({ error: fail[1] }), getContent: () => [] };
  const bytes = Array.from(Buffer.from('MP3:' + body.input));
  return { getResponseCode: () => 200, getContent: () => bytes, getContentText: () => '' };
}
function eleven(url, opts) {
  urls.push(url); headers.push(opts.headers); const body = JSON.parse(opts.payload); sent.push(body);
  if (elFail) return { getResponseCode: () => elFail[0], getContentText: () => JSON.stringify({ detail: elFail[1] }), getContent: () => [] };
  return { getResponseCode: () => 200, getContent: () => Array.from(Buffer.from('EL:' + body.text)), getContentText: () => '' };
}
const fetch = (url, opts) => {
  if (url === 'https://api.openai.com/v1/audio/speech') return speech(opts);
  if (url.startsWith('https://api.elevenlabs.io/v1/text-to-speech/')) return eleven(url, opts);
  if (url === 'https://api.elevenlabs.io/v1/user/subscription') return quota ? { getResponseCode: () => 200, getContentText: () => JSON.stringify(quota) } : { getResponseCode: () => 401, getContentText: () => '{}' };
  if (url === 'https://api.elevenlabs.io/v1/voices/SampleVoice123') return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ name: 'Sample Voice - Calm narrator' }) };
  return { getResponseCode: () => 400, getContentText: () => '{}' };
};
let fetchAlls = 0;
const ctx = {
  console: { log: (...a) => console.log('   log:', ...a) },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } }) },
  CacheService: { getScriptCache: () => ({ get: k => cache[k] || null, put: (k, v) => { cache[k] = v; }, remove: k => { delete cache[k]; } }) },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ text: t, setMimeType() { return this; } }) },
  Utilities: { getUuid: () => require('crypto').randomUUID(), base64Encode: b => Buffer.from(b).toString('base64'), sleep() {},
    formatDate: (d, tz, f) => f === 'yyyy-MM' ? today.slice(0, 7) : f === 'yyyy-MM-dd' ? today : d.toISOString().slice(0, 16).replace('T', ' '), parseDate: s => new Date(s + 'T05:00:00Z') },
  Session: { getScriptTimeZone: () => 'America/Chicago' }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  UrlFetchApp: { fetch, fetchAll: reqs => { fetchAlls++; return reqs.map(r => fetch(r.url, r)); } },
  CalendarApp: { GuestStatus: { NO: 'NO' }, getDefaultCalendar: () => ({ getName: () => 'me', getTimeZone: () => 'UTC', getEvents: () => [] }), getCalendarById: () => null, getAllCalendars: () => [] },
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(require('path').join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8'), ctx);
const logs = []; ctx.console.log = (...a) => logs.push(a.join(' '));
ctx.setup(); const key = props.ACCESS_KEY;
const voiceLine = () => logs.filter(l => l.startsWith('AI voice:')).pop();
const get = p => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(p) } }).text);
const post = b => JSON.parse(ctx.doPost({ postData: { contents: JSON.stringify(b) } }).text);
const speak = texts => post({ key, action: 'speak', texts });

// without a key: no capability, a plain refusal, and setup says how to turn it on
assert.ok(!get({ action: 'ping', key }).capabilities.includes('voice'));
assert.strictEqual(speak(['Hello.']).error, 'voice_not_configured');
assert.strictEqual(sent.length, 0);
assert.ok(/^AI voice: OFF\. Add ELEVENLABS_API_KEY/.test(voiceLine()), voiceLine());

// with the key: setup checks it once (no audio kept), then the capability is listed
props.OPENAI_API_KEY = 'sk-test';
ctx.setup();
assert.strictEqual(sent.length, 1, 'setup made one short check'); assert.strictEqual(sent[0].input, 'Bridge voice check.');
assert.ok(get({ action: 'ping', key }).capabilities.includes('voice') && !get({ action: 'ping', key }).capabilities.includes('voiceel'));
assert.ok(/^AI voice: OK \(OpenAI, nova, gpt-4o-mini-tts, until 6 January 2027; add ELEVENLABS_API_KEY/.test(voiceLine()), voiceLine());

// a briefing: one MP3 per paragraph, all asked for at once, Nova with his style line
sent = []; headers = [];
const paras = ['Good morning, Captain. Friday 23 October.', 'TODAY. Four meetings, the first at 09:00.', "RECOMMENDED Pick today's priorities before 10:00."];
const r = speak(paras);
assert.ok(r.ok, JSON.stringify(r));
assert.strictEqual(sent.length, 3); assert.strictEqual(fetchAlls >= 1, true, 'in parallel');
sent.forEach((b, i) => {
  assert.strictEqual(b.model, 'gpt-4o-mini-tts'); assert.strictEqual(b.voice, 'nova'); assert.strictEqual(b.response_format, 'mp3'); assert.strictEqual(b.input, paras[i]);
  assert.ok(b.instructions.startsWith('Calm, measured starship computer') && b.instructions.includes('South African accent'));
});
assert.strictEqual(headers[0].Authorization, 'Bearer sk-test');
assert.strictEqual(Buffer.from(r.clips[1], 'base64').toString(), 'MP3:' + paras[1], 'clips in order, base64');
assert.strictEqual(r.voice, 'Nova'); assert.strictEqual(r.provider, 'openai');
const chars = paras.join('').length;
assert.ok(Math.abs(r.est - chars * 0.015 / 900) < 1e-5, 'estimate from characters');
assert.strictEqual(r.spend.calls, 2, 'the setup check and this one');

// input is checked: empty, too many, too long
assert.strictEqual(speak([]).error, 'bad_request');
assert.strictEqual(speak(['  ']).error, 'bad_request');
assert.strictEqual(speak(new Array(13).fill('x')).error, 'bad_request');
assert.strictEqual(speak(['x'.repeat(4001)]).error, 'bad_request');

// OpenAI's errors, mapped
fail = [401, { message: 'Incorrect API key provided' }]; assert.strictEqual(speak(['Hi.']).error, 'voice_unauthorized');
fail = [429, { message: 'You exceeded your current quota', code: 'insufficient_quota' }]; assert.strictEqual(speak(['Hi.']).error, 'voice_no_credit');
fail = [429, { message: 'Rate limit reached' }]; assert.strictEqual(speak(['Hi.']).error, 'voice_busy');
fail = [500, { message: 'oops' }]; assert.strictEqual(speak(['Hi.']).error, 'voice_busy');
fail = [400, { message: 'bad voice' }]; const e4 = speak(['Hi.']); assert.strictEqual(e4.error, 'voice_error'); assert.strictEqual(e4.detail, 'bad voice');
fail = null;

// the daily cap: 30 requests a day
const sp = JSON.parse(props.VOICE_SPEND); sp.today = 30; props.VOICE_SPEND = JSON.stringify(sp);
sent = [];
assert.strictEqual(speak(['Hi.']).error, 'voice_daily_cap'); assert.strictEqual(sent.length, 0, 'nothing sent past the cap');
sp.day = '2026-10-22'; props.VOICE_SPEND = JSON.stringify(sp);
assert.ok(speak(['Hi.']).ok, 'a new day resets the count');

// ---- 1.56: ElevenLabs once its key is set: eleven_v4, Matilda, one MP3 per paragraph, all at once
props.ELEVENLABS_API_KEY = 'el-test'; sp.today = 0; props.VOICE_SPEND = JSON.stringify(sp);
const caps = get({ action: 'ping', key }).capabilities;
assert.ok(caps.includes('voice') && caps.includes('voiceel'), caps.join());
sent = []; headers = []; urls = []; const n0 = fetchAlls;
const r2 = speak(paras);
assert.ok(r2.ok, JSON.stringify(r2));
assert.strictEqual(sent.length, 3); assert.ok(fetchAlls > n0, 'in parallel');
assert.ok(urls.every(u => u === 'https://api.elevenlabs.io/v1/text-to-speech/XrExE9yKIg1WjnnlVkGX?output_format=mp3_44100_64'), urls[0]);
sent.forEach((b, i) => { assert.strictEqual(b.text, paras[i]); assert.strictEqual(b.model_id, 'eleven_v4'); assert.strictEqual(b.voice_settings.speed, 1); });
assert.strictEqual(headers[0]['xi-api-key'], 'el-test'); assert.ok(!headers[0].Authorization, 'no OpenAI key sent');
assert.strictEqual(Buffer.from(r2.clips[2], 'base64').toString(), 'EL:' + paras[2], 'clips in order, base64');
assert.deepStrictEqual([r2.provider, r2.voice, r2.model, r2.est], ['elevenlabs', 'Matilda', 'eleven_v4', 0]);
assert.deepStrictEqual(JSON.parse(JSON.stringify(r2.quota)), { tier: 'starter', used: 1234, limit: 75000, reset: 1800000000000 }, 'the plan\'s characters');
quota = null; assert.strictEqual(speak(['Hi.']).quota, null, 'a key that may not read the plan: no quota, still speaks'); quota = { tier: 'starter', character_count: 1300, character_limit: 75000 };
// its errors, mapped
elFail = [401, { status: 'invalid_api_key', message: 'Invalid API key' }]; assert.strictEqual(speak(['Hi.']).error, 'voice_unauthorized');
elFail = [401, { status: 'quota_exceeded', message: 'This request exceeds your quota of 75000.' }]; const q = speak(['Hi.']); assert.strictEqual(q.error, 'voice_no_credit'); assert.ok(/quota/.test(q.detail));
elFail = [429, { status: 'too_many_concurrent_requests', message: 'Too many' }]; assert.strictEqual(speak(['Hi.']).error, 'voice_busy');
elFail = [404, { status: 'voice_not_found', message: 'A voice with that id was not found.' }]; const v4 = speak(['Hi.']); assert.strictEqual(v4.error, 'voice_error'); assert.ok(/not found/.test(v4.detail));
elFail = null;
// setup: ElevenLabs, Matilda; a voice of his own in ELEVEN_VOICE_BRIEF is looked up by name and used
ctx.setup();
assert.ok(/^AI voice: OK \(ElevenLabs, Matilda, eleven_v4; the Lounge guide in Brian, once ANTHROPIC_API_KEY is set\)\. 1300 of 75000 characters used this period$/.test(voiceLine()), voiceLine());
props.ELEVEN_VOICE_BRIEF = 'SampleVoice123'; sp.today = 0; props.VOICE_SPEND = JSON.stringify(sp);
ctx.setup();
assert.strictEqual(props.ELEVEN_VOICE_BRIEF_NAME, 'Sample Voice');
assert.ok(/^AI voice: OK \(ElevenLabs, Sample Voice, eleven_v4;/.test(voiceLine()), voiceLine());
urls = []; assert.strictEqual(speak(['Hi.']).voice, 'Sample Voice'); assert.ok(urls[0].includes('/text-to-speech/SampleVoice123?'));
props.ELEVEN_VOICE_BRIEF = '../bad'; urls = []; speak(['Hi.']); assert.ok(urls[0].includes('/XrExE9yKIg1WjnnlVkGX?'), 'a malformed id falls back to Matilda');
delete props.ELEVEN_VOICE_BRIEF;

// ---- OpenAI's shutdown day: without ElevenLabs, no voice (and setup says why); with it, unaffected
today = '2027-01-06';
assert.ok(speak(['Hi.']).ok, 'ElevenLabs reads on');
delete props.ELEVENLABS_API_KEY;
assert.ok(!get({ action: 'ping', key }).capabilities.includes('voice'), 'OpenAI no longer offered');
sent = []; assert.strictEqual(speak(['Hi.']).error, 'voice_retired'); assert.strictEqual(sent.length, 0, 'nothing sent to OpenAI');
ctx.setup(); assert.ok(/^AI voice: OFF\. OpenAI's voice model shut down on 6 January 2027; add ELEVENLABS_API_KEY/.test(voiceLine()), voiceLine());

console.log('ALL VOICE CHECKS PASSED');
