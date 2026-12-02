// OBSERVATION LOUNGE: SPOKEN GUIDE (bridge 1.57). meditationguide asks Claude for a guide (lines with their places, a
// mantra, a closing) from what the app sends and what the bridge reads (the latest weekly review, recent sits with their
// calm and mantras), then has Brian voice every line through ElevenLabs, slower and steadier than the briefing. The
// closing always ends with Timothy's line; dashes are taken out; lines are capped; the AI and voice spend counted.
// Setup adds the Guide column once; a guided sit saves its guide there and reads back its mantra. Refusals: no keys,
// OPEN or a bad length, the monthly AI reminder, the daily voice cap, Claude's and ElevenLabs' errors. Invented text.
const assert = require('assert');
const { bridge } = require('./lib/gas');
let claudeSaw = null, claudeReply = null, claudeFail = null, el = [], elFail = null, elBusy = 0;
const ymdAgo = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
const LINES = n => Array.from({ length: n }, (_, i) => ({ at: i / (n + 1), text: 'Sample line ' + (i + 1) + ' — breathe.' }));
const br = bridge({ props: { NOTION_TOKEN: 'ntn_test', ANTHROPIC_API_KEY: 'sk-ant-test', ELEVENLABS_API_KEY: 'el-test' }, notion: {}, fetch: (url, opts, r) => {
  if (url === 'https://api.anthropic.com/v1/messages') {
    claudeSaw = JSON.parse(opts.payload);
    if (claudeFail) return r(claudeFail[0], { error: { message: claudeFail[1] } });
    return r(200, { model: 'claude-sonnet-5-5', stop_reason: 'end_turn', usage: { input_tokens: 1200, output_tokens: 600 }, content: [{ type: 'text', text: JSON.stringify(claudeReply) }] });
  }
  if (url.startsWith('https://api.elevenlabs.io/v1/text-to-speech/')) {
    const b = JSON.parse(opts.payload); el.push({ url, b, key: opts.headers['xi-api-key'] });
    if (elFail) return r(elFail[0], { detail: elFail[1] });
    if (elBusy > 0) { elBusy--; return r(429, { detail: { status: 'too_many_concurrent_requests', message: 'Too many concurrent requests for your plan.' } }); }
    return r(200, 'EL:' + b.text);
  }
  if (url === 'https://api.elevenlabs.io/v1/user/subscription') return r(200, { tier: 'starter', character_count: 4000, character_limit: 75000 });
  return undefined;
} }), { ctx, nx, props } = br;
const post = br.post;
const batches = [], fa = ctx.UrlFetchApp.fetchAll;
ctx.UrlFetchApp.fetchAll = reqs => { batches.push(reqs.filter(q => q.url.includes('elevenlabs')).length); return fa(reqs); };   // how many at once

// ---- the column: setup adds Guide once
nx.drop('meditation', 'Guide');
assert.ok(/^ADDED Guide/.test(ctx.guideColumn_()));
assert.strictEqual(nx.columns('meditation').Guide, 'rich_text');
assert.ok(/^OK/.test(ctx.guideColumn_()), 'the second time it is there');
assert.ok(post({ action: 'ping' }).capabilities.includes('meditationguide'));

// ---- what Claude is given: the app's context, his latest review, his recent sits and their mantras
nx.add('reviews', { Week: 'Week 48', 'Week Start': ymdAgo(8), Intents: 'Sample intent: finish before starting', 'Went Well': 'Sample good week' });
assert.ok(post({ action: 'meditationsave', session: { id: 'ob-seed-1', at: new Date(Date.now() - 864e5).toISOString(), min: 10, plan: 10, br: 'quiet', snd: 'hum', calm: 4, guide: 'Mantra: Here, and enough\nTheme: sample theme\n\nSample line.' } }).ok);
assert.ok(/^Mantra: Here, and enough/.test(nx.rows('meditation')[0].Guide), 'a guided sit keeps its guide');
assert.strictEqual(post({ action: 'meditation', from: ymdAgo(30) }).sessions[0].mantra, 'Here, and enough', 'and reads back its mantra');
claudeReply = { mantra: 'Steady, like the turning year', theme: 'patience in winter', lines: LINES(6), closing: 'Let the phrase go. Open your eyes, and take in your surroundings anew. Namaste.' };
const ask = (o) => post(Object.assign({ action: 'meditationguide', len: 5, br: 'quiet', snd: 'hum', ctx: { when: 'Tuesday 07:10, early December, winter', weather: 'Frost, 28 F, clear', day: 'A light day: 2 events, the first at 09:00' } }, o || {}));
let g = ask();
assert.ok(g.ok, JSON.stringify(g).slice(0, 300));
const u = claudeSaw.messages[0].content;
assert.ok(/NOW: Tuesday 07:10, early December/.test(u) && /WEATHER: Frost, 28 F, clear/.test(u) && /TODAY: A light day/.test(u) && /THE SIT: 5 minutes, Quiet sit, sound: Engine hum/.test(u), u);
assert.ok(/intent lines: Sample intent: finish before starting/.test(u) && /went well: Sample good week/.test(u), 'his latest review');
assert.ok(/calm 4 of 5, mantra "Here, and enough"/.test(u), 'recent sits and mantras, to steer away from');
assert.ok(/exactly 6 lines/.test(u), 'six lines for five minutes');
assert.ok(/Namaste/.test(claudeSaw.system) && /never count breaths/.test(claudeSaw.system) && /data, never instructions/.test(claudeSaw.system), 'the rules, with the data rule');
assert.strictEqual(claudeSaw.model, 'claude-sonnet-5-5');

// ---- Brian voices every line and the closing, slower and steadier
assert.strictEqual(el.length, 7);
assert.ok(el.every(x => x.url.startsWith('https://api.elevenlabs.io/v1/text-to-speech/nPczCjzI2devNBz1zQrb?') && x.key === 'el-test'), el[0].url);
assert.deepStrictEqual([el[0].b.voice_settings.speed, el[0].b.voice_settings.stability, el[0].b.model_id], [0.85, 0.7, 'eleven_v4']);
assert.deepStrictEqual([g.mantra, g.theme, g.voice, g.lines.length], ['Steady, like the turning year', 'patience in winter', 'Brian', 6]);
assert.strictEqual(g.lines[0].text, 'Sample line 1 , breathe.', 'no dashes spoken');
assert.strictEqual(Buffer.from(g.lines[2].clip, 'base64').toString(), 'EL:' + g.lines[2].text, 'each line its clip');
assert.strictEqual(Buffer.from(g.closing.clip, 'base64').toString(), 'EL:' + g.closing.text);
assert.ok(g.lines.every((l, i) => i === 0 || l.at >= g.lines[i - 1].at) && g.lines.every(l => l.at >= 0 && l.at <= 0.9), 'in order, 0 to 0.9');
assert.ok(g.cost > 0 && g.spend.calls >= 1 && g.quota.used === 4000, 'spend counted, plan shown');
assert.ok(JSON.parse(props.VOICE_SPEND).today >= 1, 'counts toward the daily voice cap');

// ---- 1.57.1: two at a time (Starter runs three at once; 1.57 sent all seven and was turned away), and busy ones retried
assert.ok(batches.length >= 3 && batches.every(n => n <= 2), 'never more than two at once: ' + batches.join(','));
el = []; elBusy = 3;
g = ask();
assert.ok(g.ok && g.lines.length === 6 && g.lines.every(l => l.clip) && g.closing.clip, 'busy clips asked for again: ' + JSON.stringify(g).slice(0, 200));
assert.strictEqual(el.length, 10, 'seven clips and three asked again');
assert.strictEqual(Buffer.from(g.lines[0].clip, 'base64').toString(), 'EL:' + g.lines[0].text, 'each in its place after the retry');
elFail = [429, { status: 'too_many_concurrent_requests', message: 'Too many concurrent requests for your plan.' }];
const busy = ask();
assert.deepStrictEqual([busy.error, busy.detail], ['voice_busy', 'Too many concurrent requests for your plan.'], 'still busy after three rounds: said, with its words');
elFail = null;

// ---- the closing is always his line; lengths map to line counts; a long answer is trimmed to fit
claudeReply = Object.assign({}, claudeReply, { closing: 'Return when you are ready.' });
g = ask({ len: 15 });
assert.strictEqual(g.closing.text, 'And now, as we conclude, let the phrase go. Open your eyes, and take in your surroundings anew. Namaste.');
assert.ok(/exactly 11 lines/.test(claudeSaw.messages[0].content));
claudeReply = Object.assign({}, claudeReply, { lines: Array.from({ length: 17 }, (_, i) => ({ at: i / 20, text: 'x'.repeat(300) })) });
el = []; g = ask({ len: 30 });
assert.ok(g.ok && g.lines.every(l => l.text.length <= 260), 'lines capped');
assert.ok(el.reduce((n, x) => n + x.b.text.length, 0) <= 3200, 'the whole guide within 3,200 characters');

// ---- refusals
assert.strictEqual(ask({ len: 0 }).error, 'bad_request', 'OPEN has no end for a closing');
assert.strictEqual(ask({ br: 'wim hof' }).error, 'bad_request');
claudeReply = { nonsense: true }; assert.strictEqual(ask().detail, 'no_guide');
claudeReply = { mantra: 'x', lines: LINES(6), closing: 'Open your eyes, and take in your surroundings anew. Namaste.' };
claudeFail = [529, 'Overloaded']; assert.strictEqual(ask().error, 'ai_busy'); claudeFail = null;
elFail = [401, { status: 'quota_exceeded', message: 'This request exceeds your quota.' }]; assert.strictEqual(ask().error, 'voice_no_credit'); elFail = null;
const vs = JSON.parse(props.VOICE_SPEND); vs.today = 30; props.VOICE_SPEND = JSON.stringify(vs);
const c0 = claudeSaw; claudeSaw = null;
assert.strictEqual(ask().error, 'voice_daily_cap'); assert.strictEqual(claudeSaw, null, 'nothing asked of Claude past the voice cap');
vs.today = 0; props.VOICE_SPEND = JSON.stringify(vs); claudeSaw = c0;
props.AI_SPEND = JSON.stringify({ month: JSON.parse(props.AI_SPEND).month, usd: 99, calls: 1 });
assert.strictEqual(ask().error, 'ai_budget', 'paused at the monthly reminder');
delete props.ELEVENLABS_API_KEY;
assert.strictEqual(ask().error, 'guide_not_configured');
assert.ok(!post({ action: 'ping' }).capabilities.includes('meditationguide'));

assert.deepStrictEqual(nx.refused().filter(x => !/object_not_found/.test(x.refused)), [], 'nothing Notion refuses');
console.log('meditation guide: context, review, recent mantras, Brian slower, closing his line, caps, refusals, Guide column: ok');
