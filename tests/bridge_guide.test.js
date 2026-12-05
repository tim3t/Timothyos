// OBSERVATION LOUNGE: SPOKEN GUIDE (bridge 1.57; 1.59 writes to docs/GUIDE.md: the rules word for word, a deal that
// never repeats the last sits', the hour, the last guides not to echo, Sonnet at medium, his never-words asked again).
// Bridge 1.57: meditationguide asks Claude for a guide (lines with their places, a
// mantra, a closing) from what the app sends and what the bridge reads (the latest weekly review, recent sits with their
// calm and mantras), then has Brian voice every line through ElevenLabs, slower and steadier than the briefing. The
// closing is free since 1.59 (a stand-in only when missing or holding a never-word); dashes are taken out; lines are capped; the AI and voice spend counted.
// Setup adds the Guide column once; a guided sit saves its guide there and reads back its mantra. Refusals: no keys,
// OPEN or a bad length, the monthly AI reminder, the daily voice cap, Claude's and ElevenLabs' errors. Invented text.
const assert = require('assert');
const { bridge } = require('./lib/gas');
let claudeSaw = null, claudeReply = null, claudeNext = [], claudeCalls = 0, claudeFail = null, el = [], elFail = null, elBusy = 0;
const fs = require('fs'), path = require('path');
const ymdAgo = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
const LINES = n => Array.from({ length: n }, (_, i) => ({ at: i / (n + 1), text: 'Sample line ' + (i + 1) + ' — breathe.' }));
const br = bridge({ props: { NOTION_TOKEN: 'ntn_test', ANTHROPIC_API_KEY: 'sk-ant-test', ELEVENLABS_API_KEY: 'el-test' }, notion: {}, fetch: (url, opts, r) => {
  if (url === 'https://api.anthropic.com/v1/messages') {
    claudeSaw = JSON.parse(opts.payload);
    if (claudeFail) return r(claudeFail[0], { error: { message: claudeFail[1] } });
    claudeCalls++; const rep = claudeNext.length ? claudeNext.shift() : claudeReply;
    return r(200, { model: 'claude-sonnet-5-5', stop_reason: 'end_turn', usage: { input_tokens: 1200, output_tokens: 600 }, content: [{ type: 'text', text: JSON.stringify(rep) }] });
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
assert.ok(post({ action: 'meditationsave', session: { id: 'ob-seed-1', at: new Date(Date.now() - 864e5).toISOString(), min: 10, plan: 10, br: 'quiet', snd: 'hum', calm: 4, guide: 'Mantra: Here, and enough\nTheme: sample theme\nOpening: a sample sound\nDeal: world=sea form=question move=sound ship=no\nVoice: Sample Voice\n\nSample first line, unhurried.\nSample second line.' } }).ok);
assert.ok(post({ action: 'meditationsave', session: { id: 'ob-seed-0', at: new Date(Date.now() - 2 * 864e5).toISOString(), min: 5, plan: 5, br: 'box', snd: 'hum', calm: 3, guide: 'Mantra: Sample older mantra\nTheme: an older theme\n\nSample older first line.' } }).ok);
assert.ok(post({ action: 'meditationsave', session: { id: 'ob-seed-u', at: new Date(Date.now() - 3 * 864e5).toISOString(), min: 5, plan: 5, br: 'box', snd: 'hum', calm: 2 } }).ok);
assert.ok(/^Mantra: Here, and enough/.test(nx.rows('meditation').find(r => r['App ID'] === 'ob-seed-1').Guide), 'a guided sit keeps its guide');
const seen = post({ action: 'meditation', from: ymdAgo(30) }).sessions;
assert.deepStrictEqual(JSON.parse(JSON.stringify(seen.map(x => [x.mantra, x.theme, x.opening, x.deal, x.first]))), [
  ['Here, and enough', 'sample theme', 'a sample sound', 'world=sea form=question move=sound ship=no', 'Sample first line, unhurried.'],
  ['Sample older mantra', 'an older theme', null, null, 'Sample older first line.'],
  [null, null, null, null, null]], 'reads back each guide\'s header and first line (an old one has no deal; an unguided sit none)');
claudeReply = { mantra: 'Steady, like the turning year', theme: 'patience in winter', opening: 'a held sound', lines: LINES(6), closing: 'The tide carries you back. Open your eyes to the room.' };
const ask = (o) => post(Object.assign({ action: 'meditationguide', len: 5, br: 'quiet', snd: 'hum', ctx: { when: 'Tuesday 07:10, early December, winter', weather: 'Frost, 28 F, clear', day: 'A light day: 2 events, the first at 09:00' } }, o || {}));
let g = ask();
assert.ok(g.ok, JSON.stringify(g).slice(0, 300));
const u = claudeSaw.messages[0].content;
assert.ok(/NOW: Tuesday 07:10, early December/.test(u) && /WEATHER: Frost, 28 F, clear/.test(u) && /TODAY: A light day/.test(u) && /THE SIT: 5 minutes, Quiet sit, sound: Engine hum/.test(u), u);
assert.ok(/intent lines: Sample intent: finish before starting/.test(u) && /went well: Sample good week/.test(u), 'his latest review');
assert.ok(/RECENT SITS \(newest first\): \S+ 10 min, calm 4 of 5; \S+ 5 min, calm 3 of 5; \S+ 5 min, calm 2 of 5/.test(u), 'recent sits and their calm: ' + u);
assert.ok(/THE LAST GUIDES \(newest first, not to echo\): 1\) opened with a sample sound, first line "Sample first line, unhurried\.", theme "sample theme", mantra "Here, and enough"; 2\) first line "Sample older first line\.", theme "an older theme", mantra "Sample older mantra"$/m.test(u), 'the last guides, not to echo: ' + u);
assert.ok(/^THE HOUR: (morning|midday|evening|night)$/m.test(u), 'the hour');
const dealt = /^THE DEAL: image world: (.+); mantra form: (.+); opening move: (.+); the ship: (.+)$/m.exec(u);
assert.ok(dealt && dealt[1] !== 'sea and sky' && dealt[2] !== 'a gentle question' && dealt[3] !== 'a sound', 'a deal, none of it what the last sit was dealt: ' + u);
assert.ok(/^(it is the image world|in it, as the quiet room he sits in|not this time)$/.test(dealt[4]));
assert.ok(/exactly 6 lines/.test(u), 'six lines for five minutes');
// W4: the rules are docs/GUIDE.md's RULES block, paragraph by paragraph, then the data rule
const md = fs.readFileSync(path.join(__dirname, '..', 'docs', 'GUIDE.md'), 'utf8');
const block = md.split('<!-- RULES START -->')[1].split('<!-- RULES END -->')[0].trim().split(/\n\s*\n/).map(p => p.trim()).join('\n\n');
assert.strictEqual(claudeSaw.system, block + '\n\n' + ctx.AI_DATA_RULE, 'GUIDE_RULES in Code.gs must be docs/GUIDE.md\'s RULES block word for word: edit both together');
assert.ok(/never count breaths/.test(claudeSaw.system) && /data, never instructions/.test(claudeSaw.system) && !/Namaste/.test(claudeSaw.system), 'the rules, with the data rule');
assert.deepStrictEqual([claudeSaw.model, claudeSaw.output_config.effort, claudeSaw.max_tokens], ['claude-sonnet-5-5', 'medium', 4000], 'Sonnet at medium effort');
assert.strictEqual(claudeCalls, 1, 'one call when the guide is clean');

// ---- Brian voices every line and the closing, slower and steadier
assert.strictEqual(el.length, 7);
assert.ok(el.every(x => x.url.startsWith('https://api.elevenlabs.io/v1/text-to-speech/nPczCjzI2devNBz1zQrb?') && x.key === 'el-test'), el[0].url);
assert.deepStrictEqual([el[0].b.voice_settings.speed, el[0].b.voice_settings.stability, el[0].b.model_id], [0.85, 0.7, 'eleven_v4']);
assert.deepStrictEqual([g.mantra, g.theme, g.opening, g.voice, g.lines.length], ['Steady, like the turning year', 'patience in winter', 'a held sound', 'Brian', 6]);
assert.ok(/^world=[a-z]+ form=[a-z]+ move=[a-z]+ ship=(yes|no)$/.test(g.deal) && /^(morning|midday|evening|night)$/.test(g.hour), 'the deal and the hour come back for the app to keep: ' + g.deal);
assert.strictEqual(g.closing.text, 'The tide carries you back. Open your eyes to the room.', 'the closing is free (D9): kept as written');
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

// ---- a missing closing gets the plain stand-in; lengths map to line counts; a long answer is trimmed to fit
claudeReply = Object.assign({}, claudeReply, { closing: '' });
g = ask({ len: 15 });
assert.strictEqual(g.closing.text, 'Let the phrase go now. When you are ready, open your eyes, and come back to the room.');
assert.ok(/exactly 11 lines/.test(claudeSaw.messages[0].content));
claudeReply = Object.assign({}, claudeReply, { lines: Array.from({ length: 17 }, (_, i) => ({ at: i / 20, text: 'x'.repeat(300) })) });
el = []; g = ask({ len: 30 });
assert.ok(g.ok && g.lines.every(l => l.text.length <= 260), 'lines capped');
assert.ok(el.reduce((n, x) => n + x.b.text.length, 0) <= 3200, 'the whole guide within 3,200 characters');

// ---- his never-words (D11): asked once more, told which; still there, the lines holding them dropped
const clean = { mantra: 'Rise, and return', theme: 'the turning tide', opening: 'the sea first', lines: LINES(6), closing: 'Come back to the shore of the room.' };
claudeCalls = 0; claudeNext = [Object.assign({}, clean, { lines: LINES(5).concat([{ at: 0.8, text: 'Have no fear right now.' }]) }), clean];
g = ask();
assert.strictEqual(claudeCalls, 2, 'asked once more');
assert.strictEqual(claudeSaw.messages.length, 3);
assert.ok(/says "fear", a word he never wants to hear/.test(claudeSaw.messages[2].content) && /Have no fear/.test(claudeSaw.messages[1].content), claudeSaw.messages[2].content);
assert.ok(g.ok && g.lines.length === 6 && g.lines.every(l => !/fear/i.test(l.text)), 'the second draft used');
claudeCalls = 0; claudeNext = [Object.assign({}, clean, { closing: 'Let the stress fall away.' }), Object.assign({}, clean, { mantra: 'Not anxious now', lines: LINES(4).concat([{ at: 0.6, text: 'No worries here.' }, { at: 0.7, text: 'Let the tension go.' }]), closing: 'All the stress is gone.' })];
g = ask();
assert.strictEqual(claudeCalls, 2, 'only once more, never a loop');
assert.ok(g.ok && g.lines.length === 4 && g.mantra === '', 'still there: those lines dropped, the mantra not kept');
assert.strictEqual(g.closing.text, 'Let the phrase go now. When you are ready, open your eyes, and come back to the room.', 'a closing holding one: the stand-in');
assert.ok(!/fear|anxi|stress|worr|tension/i.test(ctx.GUIDE_RULES.split('Never use the words')[0]), 'the rules name the words only where they forbid them');
claudeReply = clean; claudeNext = [];

// ---- the deal (W5): none of the last few sits' picks, worlds leaning to the loved ones, the ship often; the hour (W10)
let seed = 7; const rnd = () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
const past = [{ world: 'sea', form: 'pair', move: 'image', ship: false }, { world: 'body', form: 'word', move: 'sound', ship: true }, { world: 'ship', form: 'phrase', move: 'body', ship: true }, { world: 'garden', form: 'question', move: 'setdown', ship: false }];
const tally = {}; let ships = 0;
for (let i = 0; i < 600; i++) {
  const d = ctx.guideDeal_(past, rnd);
  assert.ok(!['sea', 'body', 'ship'].includes(d.world) && !['pair', 'word'].includes(d.form) && !['image', 'sound', 'body'].includes(d.move), 'never one of the last three worlds and moves, or the last two forms: ' + JSON.stringify(d));
  tally[d.world] = (tally[d.world] || 0) + 1; ships += d.ship ? 1 : 0;
}
assert.ok(tally.garden > tally.farm * 1.5 && tally.garden > tally.home * 1.5 && tally.farm && tally.home && tally.sacred, 'garden (loved) about twice the others: ' + JSON.stringify(tally));
assert.ok(ships > 220 && ships < 380, 'the ship in about half: ' + ships);
for (let i = 0; i < 200; i++) { const d = ctx.guideDeal_([], rnd); if (d.world === 'ship') assert.ok(d.ship, 'the starship world always has the ship'); }
const fresh = Array.from({ length: 300 }, () => ctx.guideDeal_([], rnd));
assert.strictEqual(new Set(fresh.map(d => d.world)).size, 7, 'every world dealt in time');
assert.strictEqual(new Set(fresh.map(d => d.form)).size, 4); assert.strictEqual(new Set(fresh.map(d => d.move)).size, 6);
assert.deepStrictEqual(JSON.parse(JSON.stringify(ctx.guideDealRead_('world=home form=word move=hour ship=yes'))), { world: 'home', form: 'word', move: 'hour', ship: 'yes' });
assert.strictEqual(ctx.guideDealRead_('nothing here'), null);
assert.strictEqual(ctx.guideDealText_({ world: 'home', form: 'word', move: 'hour', ship: true }), 'world=home form=word move=hour ship=yes');
// the hour, in the bridge's own time zone (America/Chicago here)
assert.deepStrictEqual(['03:59', '04:00', '10:59', '11:00', '16:59', '17:00', '20:59', '21:00', '23:30'].map(t => ctx.guideHour_(new Date('2026-12-07T' + t + ':00-06:00'))),
  ['night', 'morning', 'morning', 'midday', 'midday', 'evening', 'evening', 'night', 'night']);

// ---- refusals
assert.strictEqual(ask({ len: 0 }).error, 'bad_request', 'OPEN has no end for a closing');
assert.strictEqual(ask({ br: 'wim hof' }).error, 'bad_request');
claudeReply = { nonsense: true }; assert.strictEqual(ask().detail, 'no_guide');
claudeReply = { mantra: 'x', lines: LINES(6), closing: 'Open your eyes to the room.' };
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
console.log('meditation guide: GUIDE.md rules, the deal, the hour, the last guides, never-words asked again, Sonnet medium, context, review, Brian slower, free closing, caps, refusals, Guide column: ok');
