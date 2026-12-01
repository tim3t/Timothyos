// OBSERVATION LOUNGE's sessions (bridge 1.55): meditationsave writes one page per session, keyed by the app's id, so
// the calm and note given afterwards land on the same page and a repeat is harmless; meditation reads them back,
// newest first, from a day (at most 400 days back); meditationremove moves one to Notion's trash; nonsense refused;
// the capability, setup's line and the schema spec. Invented sessions.
const assert = require('assert');
const { bridge } = require('./lib/gas');
const br = bridge({ props: { NOTION_TOKEN: 'ntn_test' }, notion: {} }), { ctx, nx } = br;
const post = br.post;
const ago = (d, h) => new Date(Date.now() - d * 864e5 - (h || 0) * 36e5).toISOString();
const ymdAgo = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);

assert.ok(post({ action: 'ping' }).capabilities.includes('meditation'));
const logs = []; ctx.console.log = l => logs.push(String(l)); ctx.setup();
assert.ok(logs.includes('Notion meditation: OK (0 sessions)'), logs.filter(l => /meditation/i.test(l)).join(' | '));

// ---- saved at the end of a session, then again with the calm and note: one page
const s1 = { id: 'ol-test-1', at: ago(0, 1), min: 15, plan: 15, br: 'box', snd: 'hum', calm: null, note: '' };
let r = post({ action: 'meditationsave', session: s1 });
assert.ok(r.ok, JSON.stringify(r));
assert.deepStrictEqual([r.session.id, r.session.min, r.session.br, r.session.snd, r.session.calm], ['ol-test-1', 15, 'box', 'hum', null]);
r = post({ action: 'meditationsave', session: Object.assign({}, s1, { calm: 4, note: 'A quiet start' }) });
assert.ok(r.ok && r.session.calm === 4 && r.session.note === 'A quiet start');
let rows = nx.rows('meditation');
assert.strictEqual(rows.length, 1, 'the second save changed the same page');
assert.deepStrictEqual([rows[0].Session, rows[0].Minutes, rows[0].Planned, rows[0].Breathing, rows[0].Sound, rows[0].Calm, rows[0].Note, rows[0]['App ID']],
  ['Box · 15 min', 15, 15, 'Box', 'Engine hum', 4, 'A quiet start', 'ol-test-1']);

// an open session ended at 7 minutes; an old one
assert.ok(post({ action: 'meditationsave', session: { id: 'ol-test-2', at: ago(2), min: 7, plan: 0, br: 'quiet', snd: 'rain', calm: 5, note: '' } }).ok);
assert.ok(post({ action: 'meditationsave', session: { id: 'ol-test-3', at: ago(200), min: 10, plan: 10, br: '478', snd: 'none', calm: null } }).ok);

// ---- read: newest first, from a day
let m = post({ action: 'meditation', from: ymdAgo(30) });
assert.ok(m.ok && /notion\.so\/42993ad5/.test(m.url));
assert.deepStrictEqual(m.sessions.map(x => [x.id, x.min, x.plan, x.br, x.snd, x.calm]), [['ol-test-1', 15, 15, 'box', 'hum', 4], ['ol-test-2', 7, 0, 'quiet', 'rain', 5]]);
m = post({ action: 'meditation', from: ymdAgo(370) });
assert.deepStrictEqual(m.sessions.map(x => x.id), ['ol-test-1', 'ol-test-2', 'ol-test-3']);

assert.ok(post({ action: 'meditation', from: '2000-01-01' }).from >= ymdAgo(401));

// ---- nonsense refused, nothing written
const n0 = nx.rows('meditation').length;
[{ id: 'bad id!', at: ago(0), min: 5, plan: 5, br: 'box', snd: 'hum' }, { id: 'x1', at: 'yesterday', min: 5, plan: 5, br: 'box', snd: 'hum' },
  { id: 'x2', at: ago(0), min: -1, plan: 5, br: 'box', snd: 'hum' }, { id: 'x3', at: ago(0), min: 5.5, plan: 5, br: 'box', snd: 'hum' },
  { id: 'x4', at: ago(0), min: 5, plan: 5, br: 'wim hof', snd: 'hum' }, { id: 'x5', at: ago(0), min: 5, plan: 5, br: 'box', snd: 'jazz' },
  { id: 'x6', at: ago(0), min: 5, plan: 5, br: 'box', snd: 'hum', calm: 9 }, { id: 'x7', at: ago(0), min: 5, plan: 5, br: 'box', snd: 'hum', note: 'x'.repeat(1001) }]
  .forEach(s => assert.strictEqual(post({ action: 'meditationsave', session: s }).error, 'bad_request', JSON.stringify(s).slice(0, 80)));
assert.strictEqual(nx.rows('meditation').length, n0);

// ---- remove: to Notion's trash, and gone from the read
r = post({ action: 'meditationremove', id: 'ol-test-2' });
assert.ok(r.ok && r.removed === 'ol-test-2');
assert.ok(nx.rows('meditation', { trash: true }).find(p => p['App ID'] === 'ol-test-2').in_trash);
assert.deepStrictEqual(post({ action: 'meditation', from: ymdAgo(30) }).sessions.map(x => x.id), ['ol-test-1']);
assert.strictEqual(post({ action: 'meditationremove', id: '../x' }).error, 'bad_request');

// ---- the schema spec and the export know it
assert.ok(ctx.schemaSpec_().some(d => d.key === 'meditation' && d.name === 'Meditation'));
assert.deepStrictEqual(nx.refused(), []);
console.log('meditation: save, save again in place, read newest first, 400 days, refusals, remove, setup line: ok');
