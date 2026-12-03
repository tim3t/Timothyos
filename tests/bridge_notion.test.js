const A = require('assert');
const { bridge } = require('./lib/gas');
const br = bridge({ props: { ACCESS_KEY: null }, notion: { options: {
  tasks: { 'Life Area': ['🌿 Hollow Oak Farm', '🎯 Work Desk', '🏡 House Upkeep'] },
  dates: { 'Life Area': ['🌿 Hollow Oak Farm', '👨‍👩‍👧‍👦 Kin'], Type: ['⏰ Deadline', '🎂 Birthday', '🌦️ Window'] } } } });
const { ctx, props, cache, nx } = br;
const task = (id, title, status, priority, area, due, focus, edited = '2026-10-05T15:00:00.000Z') =>
  nx.add('tasks', { Task: title, Status: status, Priority: priority, 'Life Area': area, 'Due Date': due, 'Focus Date': focus }, { id, last_edited_time: edited });
task('a'.repeat(32), 'Order spring bulbs', '⬜ To Do', '🔴 High', '🌿 Hollow Oak Farm', '2026-10-04', '2026-10-05');
task('b'.repeat(32), 'Send Q4 deck', '🔄 In Progress', '🟡 Medium', '🎯 Work Desk', '2026-10-08', null);
task('c'.repeat(32), 'Renew registration', '✅ Done', '🟢 Low', '🏡 House Upkeep', '2026-10-01', '2026-10-06');
nx.add('dates', { Name: 'First frost risk', Date: '2026-10-12', 'Life Area': '🌿 Hollow Oak Farm', Type: '⏰ Deadline', 'Repeats Yearly': false }, { id: 'f'.repeat(32) });
nx.define('other', { columns: { Task: 'title' } });
nx.add('other', { Task: 'Private journal' }, { id: 'd'.repeat(32) });
const tasksN = () => nx.rows('tasks').length, datesN = () => nx.rows('dates').length, nPatch = () => nx.calls.filter(c => c.method === 'patch').length;
const writesN = () => nx.calls.filter(c => c.method === 'patch' || c.method === 'post' && c.path === '/pages').length;
const fetchAlls = [], fetchAll = ctx.UrlFetchApp.fetchAll;
ctx.UrlFetchApp.fetchAll = reqs => { fetchAlls.push(reqs.length); return fetchAll(reqs); };
const get = br.call, post = br.call;
console.log('setup without token:'); ctx.setup(); const key = props.ACCESS_KEY;
A.deepStrictEqual(get({ action: 'ping', key }).capabilities, ['read', 'create', 'holidays', 'science', 'profile', 'news', 'onthisday', 'backup'], 'no Notion token: no Notion capabilities (profile sync, headlines and backups to Drive need none)');
A.strictEqual(get({ action: 'tasks', key, day: '2026-10-06' }).error, 'notion_not_configured');
props.NOTION_TOKEN = 'ntn_wrong'; A.strictEqual(get({ action: 'ping', key }).notion.error, 'notion_unauthorized', 'a wrong token is reported, not hidden');
props.NOTION_TOKEN = 'ntn_test'; console.log('setup with token:'); ctx.setup();
const t = get({ action: 'tasks', key, day: '2026-10-06' });
console.log('tasks: focus', t.focus.map(x => x.title), '| open', t.open.map(x => x.title + '/' + x.focus), '| areas', t.areas.length, '| caps', JSON.stringify(get({ action: 'ping', key }).capabilities));
A.strictEqual(post({ action: 'focus', id: 'a'.repeat(32), day: '2026-10-06' }).error, 'no_key', 'a write without the key is refused');
const fa = post({ key, action: 'focus', id: 'a'.repeat(32), day: '2026-10-06' }); A.ok(fa.ok && fa.task.focus === '2026-10-06', JSON.stringify(fa));
const p0 = nPatch();
A.strictEqual(post({ key, action: 'focus', id: 'd'.repeat(32), day: '2026-10-06' }).error, 'not_writable', 'a page outside the task database is never written');
A.strictEqual(post({ key, action: 'status', id: 'a'.repeat(32), status: 'Deleted' }).error, 'bad_request', 'only known statuses');
A.strictEqual(nPatch(), p0, 'refused writes send nothing to Notion');
A.strictEqual(post({ key, action: 'status', id: 'a'.repeat(32), status: '✅ Done' }).task.status, '✅ Done');
A.strictEqual(post({ key, action: 'focus', id: 'a'.repeat(32), day: null }).task.focus, null, 'unfocus clears the Focus Date');
const add = { cid: 'task-0000-0001', title: 'Sugar syrup, Hive 2', area: '🌿 Hollow Oak Farm', priority: '🔴 High', day: '2026-10-06' };
const added = post({ key, action: 'addtask', task: add }).task, nPages = tasksN();
A.ok(added && added.title === 'Sugar syrup, Hive 2' && added.area === '🌿 Hollow Oak Farm' && added.focus === '2026-10-06', JSON.stringify(added));
const again = post({ key, action: 'addtask', task: add });
A.ok(again.duplicate === true && tasksN() === nPages, 'the same capture id twice makes one task: ' + JSON.stringify(again));
A.strictEqual(post({ key, action: 'addtask', task: Object.assign({}, add, { cid: 'task-0000-0002', area: '💣 Nope' }) }).error, 'bad_request', 'only known Life Areas');
A.strictEqual(tasksN(), nPages, 'no page for a refused task');
// 1.33: a due date (INBOX sorting), checked like the focus day
const withDue = post({ key, action: 'addtask', task: Object.assign({}, add, { cid: 'task-0000-0003', due: '2026-11-06', day: null }) });
require('assert').ok(withDue.ok && withDue.task.due === '2026-11-06', JSON.stringify(withDue));
require('assert').strictEqual(post({ key, action: 'addtask', task: Object.assign({}, add, { cid: 'task-0000-0004', due: '6 Nov' }) }).error, 'bad_request');
const t2 = get({ action: 'tasks', key, day: '2026-10-06' });
console.log('after writes: focus', t2.focus.map(x => x.title + '/' + x.status));
// bridge 1.18: the picks and the open list are fetched together, and give the same answer as one at a time
require('assert').ok(fetchAlls.includes(2), 'tasks asks for both lists at once');
const parallelT = JSON.stringify([t2.focus, t2.open]);
const saveFA = ctx.UrlFetchApp.fetchAll; delete ctx.UrlFetchApp.fetchAll; cache.tgen = String(Date.now());
const seqT = get({ action: 'tasks', key, day: '2026-10-06' }); ctx.UrlFetchApp.fetchAll = saveFA;
require('assert').strictEqual(JSON.stringify([seqT.focus, seqT.open]), parallelT, 'same lists either way');

console.log('--- key dates ---');
const ping = get({ action: 'ping', key });
console.log('caps', JSON.stringify(ping.capabilities), '| dates status', JSON.stringify(ping.notion.dates));
console.log('dates:', JSON.stringify(get({ action: 'dates', key }).dates.map(d => [d.title, d.start, d.end, d.area, d.type, d.yearly])));
const kd = { cid: 'date-0000-0001', title: "Mom's birthday", start: '2026-11-08', area: '👨‍👩‍👧‍👦 Kin', type: '🎂 Birthday', yearly: true, notes: 'Call in the morning' };
const bd = post({ key, action: 'adddate', date: kd }).date, nD = datesN();
A.ok(bd && bd.yearly === true && bd.type === '🎂 Birthday' && bd.notes === 'Call in the morning', JSON.stringify(bd));
const bd2 = post({ key, action: 'adddate', date: kd });
A.ok(bd2.duplicate === true && datesN() === nD, 'the same capture id twice makes one date');
const win = post({ key, action: 'adddate', date: { cid: 'date-0000-0002', title: 'Hardening-off window', start: '2027-03-15', end: '2027-04-05', type: '🌦️ Window' } }).date;
A.ok(win && win.start === '2027-03-15' && win.end === '2027-04-05', JSON.stringify(win));
A.strictEqual(post({ key, action: 'adddate', date: { cid: 'date-0000-0003', title: 'x', start: '2026-10-10', end: '2026-10-01' } }).error, 'bad_time', 'end before start is refused');
A.strictEqual(post({ key, action: 'adddate', date: { cid: 'date-0000-0004', title: 'x', start: '2026-10-10', type: 'Nope' } }).error, 'bad_request', 'only known types');
A.strictEqual(post({ action: 'adddate', date: kd }).error, 'no_key');
A.strictEqual(get({ action: 'dates', key }).dates.length, 3, 'one existing date plus the birthday and the window');

const assertB = require('assert');
// several reads in one request: each answers on its own, a bad one doesn't stop the rest
const bt = get({ action: 'batch', key, calls: JSON.stringify([{ action: 'tasks', day: '2026-10-06' }, { action: 'dates' }, { action: 'ping' }, { action: 'nope' }]) });
assertB.ok(bt.ok); assertB.strictEqual(bt.results.length, 4);
assertB.ok(bt.results[0].ok && Array.isArray(bt.results[0].focus)); assertB.ok(bt.results[1].ok && Array.isArray(bt.results[1].dates));
assertB.strictEqual(bt.results[2].error, 'bad_request', 'only everyday reads'); assertB.strictEqual(bt.results[3].error, 'bad_request');
assertB.strictEqual(get({ action: 'batch', key, calls: 'not json' }).error, 'bad_request');
assertB.strictEqual(get({ action: 'batch', key, calls: JSON.stringify(new Array(9).fill({ action: 'dates' })) }).error, 'bad_request');
assertB.strictEqual(get({ action: 'batch', calls: '[]' }).error, 'no_key');
// refusals (2.50): the Captain's Log and every write stay out of a batch; a write sent as GET does nothing
const lb = get({ action: 'batch', key, calls: JSON.stringify([{ action: 'logday', day: '2026-10-06' }, { action: 'logunlock', pin: '0000' }, { action: 'logsave', day: '2026-10-06' }, { action: 'focus', id: 'a'.repeat(32), day: '2026-10-06' }, { action: 'addtask', task: {} }]) });
assertB.ok(lb.ok && lb.results.every(r => r.error === 'bad_request'), 'no log reads or writes through batch: ' + JSON.stringify(lb.results));
const pG = writesN();
const getRaw = p => JSON.parse(ctx.doGet({ parameter: p }).text);   /* 1.38: nothing at all is done by GET */
assertB.strictEqual(getRaw({ action: 'focus', key, id: 'a'.repeat(32), day: '2026-10-06' }).error, 'use_post', 'a write sent as GET is refused');
assertB.strictEqual(getRaw({ action: 'addtask', key, task: '{}' }).error, 'use_post');
assertB.strictEqual(writesN(), pG, 'and nothing was written to Notion');
console.log('--- the done read is gone (1.53) ---');
const assert = require('assert');
assert.strictEqual(get({ action: 'done', key, days: '30' }).error, 'unknown_action', 'Balance\'s read, unused since app 2.88');
assert.deepStrictEqual(get({ action: 'ping', key }).capabilities, ['read', 'create', 'holidays', 'science', 'profile', 'news', 'onthisday', 'backup', 'tasks', 'dates', 'reviews', 'reviewlog', 'queue', 'log', 'habits', 'library', 'tarot', 'tarotbooks', 'apiary', 'schema', 'year', 'inbox', 'sciencelog', 'sessions', 'upkeep', 'meals', 'recipes', 'mealimg', 'export', 'sickbay', 'meditation', 'tenforward', 'healthkey', 'logsearch']);

console.log('--- weekly review ---');
task('i'.repeat(32), 'Picked and finished', '✅ Done', '🔴 High', '🎯 Work Desk', null, '2026-10-07', '2026-10-07T18:00:00.000Z');
task('j'.repeat(32), 'Picked, slipped', '⬜ To Do', '🟡 Medium', '🌿 Hollow Oak Farm', null, '2026-10-09', '2026-10-01T18:00:00.000Z');
task('k'.repeat(32), 'Done Sunday night, local time', '✅ Done', null, '🏥 Health', null, null, '2026-10-12T03:30:00.000Z');
task('l'.repeat(32), 'Done next Monday', '✅ Done', null, '🏥 Health', null, null, '2026-10-12T06:00:00.000Z');
const W = { action: 'week', key, week: '2026-10-05', from: '2026-10-05T00:00:00-05:00', to: '2026-10-12T00:00:00-05:00' };
const wk = get(W);
console.log('week: done', wk.done.map(tt => tt.title), '| picked', wk.picked.map(tt => tt.title + '/' + tt.status), '| review', wk.review);
assert.ok(wk.ok);
assert.ok(wk.done.some(tt => tt.title === 'Done Sunday night, local time'), 'Sunday 22:30 local counts in the week');
assert.ok(!wk.done.some(tt => tt.title === 'Done next Monday'));
assert.deepStrictEqual(wk.picked.map(tt => tt.title).sort(), ['Picked and finished', 'Picked, slipped', 'Renew registration', 'Sugar syrup, Hive 2']);
assert.strictEqual(wk.review, null);
assert.strictEqual(get(Object.assign({}, W, { from: 'yesterday' })).error, 'bad_request');
const R = { week: '2026-10-05', title: 'Week 41 · 05 to 11 Oct', wentWell: 'Shipped the deck', drained: 'Too many evening calls', nextFocus: 'Hive winter prep', bearing: '', intents: 'MON One line\nTUE Another', byArea: 'Work Desk 2 · Health 1', hoursWork: 31.25, hoursPersonal: 6, hoursFarm: null, hoursHobbies: null, tasksDone: 3, picked: 2, pickedDone: 1 };
const s1 = post({ key, action: 'savereview', review: R });
console.log('save:', JSON.stringify(s1).slice(0, 200));
assert.ok(s1.ok && s1.created);
assert.strictEqual(s1.review.hoursWork, 31.3); assert.strictEqual(s1.review.hoursFarm, null); assert.strictEqual(s1.review.intents, 'MON One line\nTUE Another');
const s2 = post({ key, action: 'savereview', review: Object.assign({}, R, { nextFocus: 'Hive winter prep, then rest' }) });
assert.ok(s2.ok && !s2.created, 'second save updates the same page'); assert.strictEqual(nx.rows('reviews').length, 1);
assert.strictEqual(get(W).review.nextFocus, 'Hive winter prep, then rest', 'week returns the saved review (cache refreshed)');
assert.strictEqual(post({ key, action: 'savereview', review: { week: 'oops' } }).error, 'bad_request');
assert.strictEqual(post({ action: 'savereview', review: R }).error, 'no_key', 'refused without a key');
assert.ok(get({ action: 'ping', key }).capabilities.includes('reviews') && get({ action: 'ping', key }).capabilities.includes('reviewlog'));
post({ key, action: 'savereview', review: { week: '2026-09-28', title: 'Week 40', wentWell: 'Quiet week', hoursWork: 30 } });
const list = get({ action: 'reviews', key });
console.log('reviews list:', list.reviews.map(r => r.week + ' ' + r.title));
assert.deepStrictEqual(list.reviews.map(r => r.week), ['2026-10-05', '2026-09-28'], 'newest first');
assert.strictEqual(list.reviews[0].nextFocus, 'Hive winter prep, then rest');
nx.unshare('reviews'); { const sp = ctx.PropertiesService.getScriptProperties(), m = JSON.parse(sp.getProperty('NOTION_SOURCES') || '{}'); delete m.NOTION_REVIEWS_SOURCE; sp.setProperty('NOTION_SOURCES', JSON.stringify(m)); } cache['rgen'] = 'x';
const ns = get(W);
console.log('reviews not connected -> week still works:', ns.ok, ns.reviewsError, '| save:', post({ key, action: 'savereview', review: R }).error);
assert.ok(ns.ok && ns.reviewsError === 'notion_not_shared');
console.log('setup log with reviews:'); nx.share('reviews'); ctx.setup();

// rotateKey (2.50 check): a new key works at once and the old one is refused, for reads and writes
const oldKey = props.ACCESS_KEY; ctx.rotateKey();
assert.ok(props.ACCESS_KEY && props.ACCESS_KEY !== oldKey, 'a new key');
assert.strictEqual(get({ action: 'ping', key: oldKey }).error, 'unauthorized', 'the old key no longer reads');
assert.strictEqual(post({ key: oldKey, action: 'focus', id: 'a'.repeat(32), day: '2026-10-06' }).error, 'unauthorized', 'or writes');
assert.ok(get({ action: 'ping', key: props.ACCESS_KEY }).ok, 'the new key does');
console.log('refusal checks passed');
assert.deepStrictEqual([...new Set(nx.refused().map(c => c.refused.slice(0, 3)))].sort(), ['401', '404'], 'Notion refused only the wrong token and the unshared Weekly Reviews: every request the bridge built was valid');
