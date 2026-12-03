// TEN FORWARD's people (bridge 1.58): tfsave writes one page per person, keyed by the app's id (a page made by hand
// in Notion goes by its page id), and never touches the contact columns; tfcontact moves Last Contact forward (never
// back) and adds a line to the top of the Contact Log, trimmed past 1,800 characters; tenforward reads everyone by
// name; tfremove sends one to Notion's trash; nonsense refused; the capability, setup's line and the schema spec.
// Invented people only.
const assert = require('assert');
const { bridge } = require('./lib/gas');
const br = bridge({ props: { NOTION_TOKEN: 'ntn_test' }, notion: {} }), { ctx, nx } = br;
const post = br.post;
const ymdAgo = d => new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
const KD1 = '11111111-2222-3333-4444-555555555555', KD2 = '66666666-7777-8888-9999-aaaaaaaaaaaa';

assert.ok(post({ action: 'ping' }).capabilities.includes('tenforward'));
const logs = []; ctx.console.log = l => logs.push(String(l)); ctx.setup();
assert.ok(logs.includes('Notion ten forward: OK (0 people)'), logs.filter(l => /ten forward/i.test(l)).join(' | '));

// ---- a new person, then the same person edited: one page
const p1 = { id: 'tf-test-1', name: 'Mara Okondo', circle: 'Family', rhythm: 'Monthly', dates: [KD1, KD2], relation: 'Cousin', household: 'Jun; Tess, Ollie',
  phones: 'Mobile: (555) 014-2290\nHome: (555) 014-7781', emails: 'Home: mara@example.com', addresses: 'Home: 418 Larkspur Lane, Millbrook, OH 45000',
  ideas: 'Beeswax candles\nHawk field guide', given: '2025: Honey', food: 'Vegetarian. No walnuts.', notes: '' };
let r = post({ action: 'tfsave', person: p1 });
assert.ok(r.ok, JSON.stringify(r));
assert.deepStrictEqual([r.person.id, r.person.name, r.person.circle, r.person.rhythm, r.person.dates.length, r.person.ideas], ['tf-test-1', 'Mara Okondo', 'Family', 'Monthly', 2, 'Beeswax candles\nHawk field guide']);
r = post({ action: 'tfsave', person: Object.assign({}, p1, { rhythm: '', dates: [KD1], notes: 'Plays fiddle' }) });
assert.ok(r.ok && r.person.rhythm === null && r.person.notes === 'Plays fiddle');
let rows = nx.rows('tenforward');
assert.strictEqual(rows.length, 1, 'the second save changed the same page');
assert.deepStrictEqual([rows[0].Name, rows[0].Circle, rows[0].Rhythm, rows[0]['Key Dates'], rows[0].Phones, rows[0]['Gift Ideas'], rows[0]['App ID']],
  ['Mara Okondo', 'Family', null, [KD1], 'Mobile: (555) 014-2290\nHome: (555) 014-7781', 'Beeswax candles\nHawk field guide', 'tf-test-1']);

// ---- a person made by hand in Notion: read by page id, saved in place (no second page)
const hand = nx.add('tenforward', { Name: 'Otis Vale', Circle: 'Farm', Food: 'Anything' });
let t = post({ action: 'tenforward' });
const otis = t.people.find(x => x.name === 'Otis Vale');
assert.ok(otis && otis.id === otis.page && otis.food === 'Anything');
assert.ok(post({ action: 'tfsave', person: { id: otis.id, name: 'Otis Vale', circle: 'Farm', relation: 'Bee club' } }).ok);
assert.strictEqual(nx.rows('tenforward').length, 2);
assert.strictEqual(nx.row(hand.id || hand).Relation, 'Bee club');

// ---- LOG CONTACT: forward only, newest line first, trimmed
r = post({ action: 'tfcontact', contact: { id: 'tf-test-1', day: ymdAgo(10), how: 'Call', note: 'Talked about the  garden' } });
assert.ok(r.ok && r.person.last === ymdAgo(10) && r.person.log === ymdAgo(10) + ' · Call · Talked about the garden', JSON.stringify(r));
r = post({ action: 'tfcontact', contact: { id: 'tf-test-1', day: ymdAgo(20), how: 'Text' } });
assert.ok(r.ok && r.person.last === ymdAgo(10), 'an older contact never moves Last Contact back');
assert.strictEqual(r.person.log.split('\n')[0], ymdAgo(20) + ' · Text');
for (let i = 0; i < 12; i++) post({ action: 'tfcontact', contact: { id: 'tf-test-1', day: ymdAgo(5), how: 'Visit', note: 'n'.repeat(290) } });
const log = nx.rows('tenforward').find(x => x['App ID'] === 'tf-test-1')['Contact Log'];
assert.ok(log.length <= 1800 && log.split('\n').length < 14 && log.startsWith(ymdAgo(5) + ' · Visit'));
assert.strictEqual(nx.rows('tenforward').find(x => x['App ID'] === 'tf-test-1')['Last Contact'], ymdAgo(5));
// a save keeps the contact columns as they are
assert.ok(post({ action: 'tfsave', person: p1 }).ok);
assert.strictEqual(nx.rows('tenforward').find(x => x['App ID'] === 'tf-test-1')['Last Contact'], ymdAgo(5));
assert.strictEqual(post({ action: 'tfcontact', contact: { id: 'tf-nobody', day: ymdAgo(1), how: 'Call' } }).error, 'not_found');

// ---- read: by name, with every field
t = post({ action: 'tenforward' });
assert.ok(t.ok && /notion\.so\/42b93ad5/.test(t.url));
assert.deepStrictEqual(t.people.map(x => x.name), ['Mara Okondo', 'Otis Vale']);
assert.deepStrictEqual(Object.keys(t.people[0]).sort(), ['addresses', 'card', 'circle', 'dates', 'emails', 'food', 'given', 'household', 'hosted', 'id', 'ideas', 'last', 'lineage', 'log', 'name', 'notes', 'page', 'phones', 'relation', 'rhythm', 'served', 'url'].sort());

// ---- nonsense refused, nothing written
const n0 = nx.rows('tenforward').length;
[{ id: 'bad id!', name: 'X' }, { id: 'x1', name: '' }, { id: 'x2', name: 'X', circle: 'Crew' }, { id: 'x3', name: 'X', rhythm: 'Hourly' },
  { id: 'x4', name: 'X', dates: ['not-a-page'] }, { id: 'x5', name: 'X', notes: 'x'.repeat(2001) }, { id: 'x6', name: 'X'.repeat(201) }]
  .forEach(s => assert.strictEqual(post({ action: 'tfsave', person: s }).error, 'bad_request', JSON.stringify(s).slice(0, 80)));
[{ id: 'tf-test-1', day: 'today', how: 'Call' }, { id: 'tf-test-1', day: ymdAgo(1), how: 'Telegram' }, { id: 'tf-test-1', day: ymdAgo(500), how: 'Call' },
  { id: 'tf-test-1', day: ymdAgo(1), how: 'Call', note: 'x'.repeat(301) }]
  .forEach(c => assert.strictEqual(post({ action: 'tfcontact', contact: c }).error, 'bad_request', JSON.stringify(c).slice(0, 80)));
assert.strictEqual(nx.rows('tenforward').length, n0);
// a page id from another database is never edited
const other = nx.add('meditation', { Session: 'Box · 5 min', Minutes: 5 });
assert.ok(post({ action: 'tfsave', person: { id: String(other.id || other), name: 'Intruder' } }).ok);
assert.strictEqual(nx.rows('meditation')[0].Session, 'Box · 5 min');
assert.strictEqual(nx.rows('tenforward').length, n0 + 1, 'a new person instead');

// ---- remove: to Notion's trash, and gone from the read
r = post({ action: 'tfremove', id: 'tf-test-1' });
assert.ok(r.ok && r.removed === 'tf-test-1');
assert.ok(nx.rows('tenforward', { trash: true }).find(p => p['App ID'] === 'tf-test-1').in_trash);
assert.ok(!post({ action: 'tenforward' }).people.some(x => x.id === 'tf-test-1'));
assert.strictEqual(post({ action: 'tfremove', id: '../x' }).error, 'bad_request');

assert.ok(ctx.schemaSpec_().some(d => d.key === 'tenforward' && d.name === 'Ten Forward'));
assert.deepStrictEqual(nx.refused(), []);
console.log('tenforward: save, save in place, hand-made page, contact forward only and trimmed, read by name, refusals, remove, setup line: ok');
