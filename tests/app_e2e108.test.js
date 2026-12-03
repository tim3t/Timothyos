// TEN FORWARD · LINEAGE (2.104; invented family, after e107 on the same lane). IMPORT: no GED Files share yet, then an
// export appears on the simulated NAS and is loaded; a file from Files that isn't GEDCOM is refused. TREE: FIND,
// THIS IS ME, the four-generation chart (paternal and maternal sides, gaps), a person's card (relation, facts, life in
// events, family chips), CENTRE TREE and BACK TO YOU. Relationships in words (sister, aunt, 1st cousin, great-grand-
// mother). DESCENDANTS, PLACES (expanding a place), RESEARCH (dead ends, one parent, missing facts). A crew card links
// to the tree (L8) and opens it; ON THIS DAY on the Bridge shows a direct ancestor born on this date (L6 A) and opens
// LINEAGE. A newer export with every id renumbered: the Bridge notices it, WHAT CHANGED counts what's new, KEEP THE OLD
// then KEEP THE NEW TREE, and the home person and the crew link survive (matched by name and birth year). The tree
// lives in the deep store and survives a reload; nothing from it reaches the bridge (L2). Phone width. The page clock
// starts at 08:00 today, Chicago, and runs.
const { chromium } = require('playwright');
const { lane, P8105 } = require('./lib/lane');
const { reachIns } = require('./lib/classguard');
const assert = require('assert');
const until = require('./lib/explain').until(10000, 150);
const K = 'k'.repeat(64), U = 'http://127.0.0.1:' + P8105 + '/macros/s/test/exec', B = U + '?key=' + K;
const R = 'http://127.0.0.1:' + (process.env.RELAY_PORT || '8110');
const txt = async (p, sel) => (await p.innerText(sel)).replace(/\s+/g, ' ').trim();
const tf = q => fetch(B + '&action=tfmode&' + (q || '')).then(r => r.json());
const put = (path, body, mod) => fetch(R + '/__put?p=' + encodeURIComponent(path) + '&mod=' + encodeURIComponent(mod), { method: 'POST', body }).then(r => r.json());
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date());
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const TD = +TODAY.slice(8) + ' ' + MON[+TODAY.slice(5, 7) - 1];   // today's day and month, GEDCOM style

// An invented family. n shifts every id (a later export from Ancestry may number people differently).
function ged(n, more) {
  const I = k => '@I' + (k + n) + '@', F = k => '@F' + (k + n) + '@';
  const ind = (k, name, sex, extra) => ['0 ' + I(k) + ' INDI', '1 NAME ' + name, '1 SEX ' + sex].concat(extra || []);
  const ev = (tag, date, place) => ['1 ' + tag].concat(date ? ['2 DATE ' + date] : [], place ? ['2 PLAC ' + place] : []);
  return ['0 HEAD', '1 SOUR Ancestry.com Family Trees', '1 GEDC', '2 VERS 5.5.1', '1 CHAR UTF-8']
    .concat(ind(1, 'Casey /Rowe/', 'M', [...ev('BIRT', '12 JUN 1979', 'Lakeview, Ohio, USA'), '1 FAMC ' + F(1)]))
    .concat(ind(10, 'Nell /Rowe/', 'F', [...ev('BIRT', '2 FEB 1982', 'Lakeview, Ohio, USA'), '1 FAMC ' + F(1)]))
    .concat(ind(2, 'James /Rowe/', 'M', [...ev('BIRT', '1951', 'Millbrook, Ohio, USA'), '1 FAMS ' + F(1), '1 FAMC ' + F(2)]))
    .concat(ind(3, 'Lorna /Adler/', 'F', [...ev('BIRT', '1954', 'Lakeview, Ohio, USA'), '1 FAMS ' + F(1), '1 FAMC ' + F(3)]))
    .concat(ind(4, 'Walter /Rowe/', 'M', [...ev('BIRT', '3 MAY 1922', 'Millbrook, Ohio, USA'), ...ev('DEAT', '1990', more ? 'Millbrook, Ohio, USA' : ''), '1 FAMS ' + F(2), '1 FAMC ' + F(4), '1 SOUR @S1@']))
    .concat(ind(5, 'Iris /Kemp/', 'F', [...ev('BIRT', '1925', 'Cork, Ireland'), ...ev('DEAT', '2011', 'Lakeview, Ohio, USA'), '1 FAMS ' + F(2)]))
    .concat(ind(11, 'Delia /Rowe/', 'F', [...ev('BIRT', '1955', 'Millbrook, Ohio, USA'), '1 FAMC ' + F(2), '1 FAMS ' + F(6)]))
    .concat(ind(14, 'Pete /Okondo/', 'M', [...ev('BIRT', '1953'), '1 FAMS ' + F(6)]))
    .concat(ind(12, 'Mara /Okondo/', 'F', [...ev('BIRT', '9 SEP 1985', 'Millbrook, Ohio, USA'), '1 FAMC ' + F(6)]))
    .concat(ind(6, 'Henry /Adler/', 'M', [...ev('BIRT', '1924', 'Lemberg, Galicia'), ...ev('DEAT', '1979', 'Lakeview, Ohio, USA'), '1 FAMS ' + F(3)]))
    .concat(ind(7, 'Ruth /Harrow/', 'F', [...ev('BIRT', '1928', 'Dunmore, Pennsylvania, USA'), '1 FAMS ' + F(3), '1 FAMC ' + F(5)]))
    .concat(ind(8, 'Abel /Harrow/', 'M', [...ev('BIRT', '1898', 'Dunmore, Pennsylvania, USA'), ...ev('DEAT', '1972', 'Lakeview, Ohio, USA'), '1 FAMS ' + F(5)]))
    .concat(ind(9, 'Elsie Mae /Pryce/', 'F', [...ev('BIRT', TD + ' 1902', 'Dunmore, Pennsylvania, USA'), '2 SOUR @S1@', ...ev('CENS', '1910', 'Dunmore, Pennsylvania, USA'),
      ...ev('RESI', '1930', 'Lakeview, Ohio, USA'), ...ev('DEAT', '19 JAN 1988', 'Lakeview, Ohio, USA'), '1 FAMS ' + F(5), '1 _UID ELSIE-UID-0001'].concat(more ? ['1 FAMC ' + F(7)] : [])))
    .concat(ind(13, 'Amos /Rowe/', 'M', [...ev('BIRT', 'ABT 1890'), '1 FAMS ' + F(4)]))
    .concat(more ? ind(15, 'Owen /Pryce/', 'M', [...ev('BIRT', '1871', 'Merthyr Tydfil, Wales'), '1 FAMS ' + F(7)]).concat(ind(16, 'Hannah /Moss/', 'F', [...ev('BIRT', 'BET 1872 AND 1875'), '1 FAMS ' + F(7)])) : [])
    .concat(['0 ' + F(1) + ' FAM', '1 HUSB ' + I(2), '1 WIFE ' + I(3), '1 CHIL ' + I(1), '1 CHIL ' + I(10), '1 MARR', '2 DATE 1977', '2 PLAC Lakeview, Ohio, USA'])
    .concat(['0 ' + F(2) + ' FAM', '1 HUSB ' + I(4), '1 WIFE ' + I(5), '1 CHIL ' + I(2), '1 CHIL ' + I(11)])
    .concat(['0 ' + F(3) + ' FAM', '1 HUSB ' + I(6), '1 WIFE ' + I(7), '1 CHIL ' + I(3)])
    .concat(['0 ' + F(4) + ' FAM', '1 HUSB ' + I(13), '1 CHIL ' + I(4)])
    .concat(['0 ' + F(5) + ' FAM', '1 HUSB ' + I(8), '1 WIFE ' + I(9), '1 CHIL ' + I(7), '1 MARR', '2 DATE 1923', '2 PLAC Dunmore, Pennsylvania, USA'])
    .concat(['0 ' + F(6) + ' FAM', '1 HUSB ' + I(14), '1 WIFE ' + I(11), '1 CHIL ' + I(12)])
    .concat(more ? ['0 ' + F(7) + ' FAM', '1 HUSB ' + I(15), '1 WIFE ' + I(16), '1 CHIL ' + I(9)] : [])
    .concat(['0 @S1@ SOUR', '1 TITL 1910 Census', '0 TRLR']).join('\r\n');
}

(async () => {
  await fetch(R + '/__reset');
  await tf('cap=1&fail=none&reset=1&seed=' + encodeURIComponent(JSON.stringify([
    { id: 'tf-mara', page: 'tf-mara', name: 'Mara Okondo', circle: 'Family', rhythm: null, last: null, log: '', dates: [], relation: 'Cousin', household: '', phones: '', emails: '', addresses: '', ideas: '', given: '', food: '', notes: '' }])));

  const b = await chromium.launch(); const errs = [], sent = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 900 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  await lane(ctx);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  p.on('request', r => { if (r.url().indexOf(':' + P8105 + '/') > -1) sent.push(r.url() + ' ' + (r.postData() || '')); });
  await p.clock.install({ time: new Date(TODAY + 'T08:00:00-06:00') }); await p.clock.resume();
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, u, r]) => {
    localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: u, key: k })); localStorage.setItem('tos.start.v1', JSON.stringify('bridge'));
    localStorage.setItem('tos.nas.v1', JSON.stringify({ url: r, token: 'relay-test-token' })); localStorage.setItem('tos.tfcfg.v1', JSON.stringify({ tab: 'lineage', circle: '' }));
  }, [K, U, R]);
  await p.reload(); await p.waitForSelector('.ov-cond', { timeout: 10000 });
  assert.strictEqual(await p.locator('.otd-fam').count(), 0, 'no tree yet: no family line on the Bridge');
  await p.click('#allBtn'); await p.click('[data-station="tenforward"]');

  // ---- IMPORT: no share yet, then an export appears on the NAS
  await until(async () => (await p.locator('.ln-imp').count()) === 1 && /no GED Files share/.test(await txt(p, '.ln-imp')), 10000, 'no share yet');
  assert.ok((await txt(p, '.ln-imp')).includes('No tree loaded on this iPad yet.'));
  await put('/GED Files/Rowe Tree.ged', ged(0, false), '2026-11-28T10:00:00Z');
  await p.click('[data-lnact="look"]');
  await until(async () => (await txt(p, '.ln-imp')).includes('Rowe Tree.ged'), 10000, 'the export listed');
  assert.ok((await txt(p, '.ln-imp')).includes('READY TO LOAD'));
  await p.click('[data-lnact="nas"]');
  await until(async () => (await p.locator('.ln-empty').count()) === 1, 10000, 'the tree loaded');
  assert.ok((await txt(p, '.ln-wrap')).includes('Loaded 14 people from Rowe Tree.ged.'), await txt(p, '.ln-wrap'));
  assert.ok((await txt(p, '.ln-empty')).includes('THIS IS ME'), 'asks who you are');

  // ---- before THIS IS ME, everyone is listed to tap (2.104.1: 2.104.0 showed only words); FIND narrows it
  const names = await p.$$eval('#lnMain .ln-list .ln-row b', e => e.map(x => x.textContent));
  assert.strictEqual(names.length, 14, 'everyone listed: ' + names);
  assert.deepStrictEqual(names.slice(0, 4), ['Abel Harrow', 'Amos Rowe', 'Casey Rowe', 'Delia Rowe'], 'A to Z');
  assert.ok((await txt(p, '#lnMain .ln-list h3')).includes('EVERYONE · 14'));
  await p.screenshot({ path: __dirname + '/out/e108-everyone.png' });
  await p.fill('#lnFind', 'casey');
  await until(async () => (await p.locator('#lnMain .ln-row').count()) === 1, 5000, 'casey found');
  await p.fill('#lnFind', '');
  await until(async () => (await p.locator('#lnMain .ln-row').count()) === 14, 5000, 'everyone again');
  await p.click('#lnMain .ln-row:has-text("Casey Rowe")');
  await p.waitForSelector('.ln-person h2');
  assert.strictEqual(await txt(p, '.ln-person h2'), 'CASEY ROWE');
  await p.click('[data-lnact="me"]');
  await p.click('[data-lnview="tree"]');
  await p.waitForSelector('.ln-tree');
  assert.ok((await txt(p, '.ln-wrap')).includes('14 IN THE TREE · 4 GENERATIONS · EXPORT OF 28 NOV'), await txt(p, '.ln-wrap'));
  assert.deepStrictEqual(await p.$$eval('.ln-c1 .ln-pc b', e => e.map(x => x.textContent)), ['JAMES ROWE', 'LORNA ADLER']);
  assert.deepStrictEqual(await p.$$eval('.ln-c2 .ln-pc b', e => e.map(x => x.textContent)), ['WALTER ROWE', 'IRIS KEMP', 'HENRY ADLER', 'RUTH HARROW']);
  assert.deepStrictEqual(await p.$$eval('.ln-c3 .ln-pc b', e => e.map(x => x.textContent)), ['AMOS ROWE', 'NOT IN THE TREE', 'NOT IN THE TREE', 'NOT IN THE TREE', 'NOT IN THE TREE', 'NOT IN THE TREE', 'ABEL HARROW', 'ELSIE MAE PRYCE']);
  assert.ok((await txt(p, '.ln-c2 [data-lnp]:has-text("RUTH HARROW")')).includes('b. 1928 · living'), 'living shown in full (L5)');
  const sides = await p.$$eval('.ln-c3 [data-lnp]', e => e.map(x => x.getAttribute('style')));
  assert.ok(/chrome-d/.test(sides[0]) && /chrome-c/.test(sides[2]), 'paternal and maternal colours: ' + sides);

  // ---- a person's card
  await p.click('.ln-c3 [data-lnp]:has-text("ELSIE MAE PRYCE")');
  await until(async () => (await txt(p, '.ln-person h2')) === 'ELSIE MAE PRYCE', 5000, 'Elsie open');
  const card = await txt(p, '.ln-person');
  const md = (+TODAY.slice(8)) + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+TODAY.slice(5, 7) - 1];
  for (const want of ['GREAT-GRANDMOTHER · MATERNAL', '1902 to 1988', 'BORN ' + md + ' 1902 · Dunmore, Pennsylvania, USA', 'DIED 19 Jan 1988 · Lakeview, Ohio, USA',
    'MARRIED 1923 · Abel Harrow · Dunmore, Pennsylvania', '1910 Census · Dunmore, Pennsylvania', '1930 Residence · Lakeview, Ohio', 'CHILDREN Ruth Harrow · b. 1928 · living', '1 SOURCE'])
    assert.ok(card.includes(want), want + ' in ' + card);
  await p.click('.ln-person [data-lnp]:has-text("Ruth Harrow")');
  await until(async () => (await txt(p, '.ln-person .tf-lab >> nth=0')) === 'GRANDMOTHER · MATERNAL', 5000, 'Ruth through the chip');

  // ---- relationships in words, through FIND
  const rel = async (q) => { await p.fill('#lnFind', q); await until(async () => (await p.locator('#lnMain .ln-row').count()) >= 1, 5000, q); return txt(p, '#lnMain .ln-row >> nth=0'); };
  assert.ok((await rel('nell')).endsWith('sister'), 'sister');
  assert.ok((await rel('delia')).endsWith('aunt'), 'aunt');
  assert.ok((await rel('mara')).endsWith('1st cousin'), '1st cousin');
  { const r = await rel('pete'); assert.ok(r.endsWith('spouse of your aunt'), 'spouse of an aunt: ' + r); }
  assert.ok((await rel('amos')).includes('about 1890') === false && (await rel('amos')).endsWith('great-grandfather · paternal'), 'Amos');
  assert.ok((await rel('dunmore 1898')).startsWith('Abel Harrow'), 'find by place and year');
  await p.fill('#lnFind', '');

  // ---- CENTRE TREE, DESCENDANTS, BACK TO YOU
  await p.click('.ln-c2 [data-lnp]:has-text("WALTER ROWE")'); await p.click('[data-lnact="centre"]');
  await until(async () => (await txt(p, '.ln-c0 .ln-pc')).includes('WALTER ROWE'), 5000, 'centred on Walter');
  assert.ok((await txt(p, '.ln-c0')).includes('CENTRED') && (await txt(p, '.ln-c0')).includes('BACK TO YOU'));
  await p.click('[data-lnview="desc"]');
  assert.deepStrictEqual(await p.$$eval('.ln-list .ln-row b', e => e.map(x => x.textContent)), ['Walter Rowe', 'James Rowe', 'Casey Rowe', 'Nell Rowe', 'Delia Rowe', 'Mara Okondo']);
  assert.deepStrictEqual(await p.$$eval('.ln-list .ln-row', e => e.map(x => x.style.getPropertyValue('--d').trim())), ['0', '1', '2', '2', '1', '2']);
  await p.click('[data-lnview="tree"]'); await p.click('[data-lnact="home"]');
  await until(async () => (await txt(p, '.ln-c0 .ln-pc')).includes('CASEY ROWE'), 5000, 'back to you');

  // ---- PLACES and RESEARCH
  await p.click('[data-lnview="places"]');
  const places = await p.$$eval('.ln-pl > .ln-row b', e => e.map(x => x.textContent));
  assert.strictEqual(places[0], 'LAKEVIEW, OHIO, USA', places.join(' | '));
  assert.ok(places.includes('DUNMORE, PENNSYLVANIA, USA') && places.includes('LEMBERG, GALICIA') && places.includes('CORK, IRELAND'));
  assert.ok((await txt(p, '.ln-pl >> nth=0')).includes('8 events · 6 people'), await txt(p, '.ln-pl >> nth=0'));
  await p.click('.ln-pl >> nth=0 >> .ln-row');
  await until(async () => (await p.locator('.ln-plx').count()) === 1, 5000, 'a place open');
  assert.ok((await txt(p, '.ln-plx')).includes('MAPS'));
  await p.click('[data-lnview="research"]');
  const res = await txt(p, '.ln-list');
  for (const want of ['ELSIE MAE PRYCE DEAD END', 'WALTER ROWE ONE PARENT', 'AMOS ROWE DEAD END', 'AMOS ROWE NO BIRTH PLACE', 'IRIS KEMP NO SOURCE'])
    assert.ok(res.includes(want), want + ' in ' + res);
  assert.ok(!res.includes('ELSIE MAE PRYCE NO SOURCE'), 'a source on an event counts');

  // ---- a file from Files that isn't GEDCOM
  await p.click('[data-lnview="import"]');
  await p.setInputFiles('#lnFile', { name: 'notes.ged', mimeType: 'text/plain', buffer: Buffer.from('just some notes') });
  await until(async () => (await txt(p, '.ln-wrap')).includes("That isn't a GEDCOM file"), 5000, 'refused');
  assert.ok((await txt(p, '.ln-imp')).includes('The tree in use is this file.'));

  // ---- a crew card linked to the tree (L8)
  await p.click('[data-tftab="crew"]');
  await until(async () => (await p.locator('[data-tfp="tf-mara"]').count()) === 1, 10000, 'crew');
  await p.click('[data-tfp="tf-mara"]');
  await p.waitForSelector('.ln-crew');
  assert.ok((await txt(p, '.ln-crew')).includes('Not linked to the family tree.'));
  await p.click('[data-lnlk="tf-mara"]');
  assert.ok((await txt(p, '.ln-crew')).includes('Mara Okondo · b. 1985 · living · 1st cousin'), await txt(p, '.ln-crew'));
  await p.click('.ln-crew [data-lnlink]');
  await until(async () => (await txt(p, '.ln-crew')).startsWith('LINEAGE 1st cousin'), 5000, 'linked');
  assert.ok((await txt(p, '.ln-crew')).includes('child of Pete Okondo and Delia Rowe'));
  await p.click('.ln-crew [data-lnsee]');
  await until(async () => (await p.locator('.ln-person h2').count()) === 1 && (await txt(p, '.ln-person h2')) === 'MARA OKONDO', 5000, 'seen in the tree');
  assert.ok((await txt(p, '.ln-person .tf-foot')).includes('ON CREW'));
  const cfg = await p.evaluate(() => JSON.parse(localStorage.getItem('tos.lncfg.v1')));
  assert.deepStrictEqual([cfg.home.n, cfg.home.b, cfg.links['tf-mara'].n, cfg.links['tf-mara'].b], ['Casey Rowe', 1979, 'Mara Okondo', 1985]);
  assert.deepStrictEqual(reachIns ? await reachIns(p, 'tenforward') : [], [], 'no rule from elsewhere reaches into LINEAGE');
  await p.click('[data-lncrew="tf-mara"]');
  await until(async () => (await p.locator('.tf-hero').count()) === 1, 5000, 'back on the crew card');

  // ---- ON THIS DAY on the Bridge (L6 A)
  await p.click('#allBtn'); await p.click('[data-station="bridge"]');
  await until(async () => (await p.locator('.otd-fam').count()) === 1, 10000, 'the family line');
  assert.ok((await txt(p, '.otd-fam')).includes('IN THE FAMILY 1902 Elsie Mae Pryce born, Dunmore, Pennsylvania · great-grandmother'), await txt(p, '.otd-fam'));
  await p.click('.otd-fam [data-lnotd]');
  await until(async () => (await p.locator('.ln-person h2').count()) === 1 && (await txt(p, '.ln-person h2')) === 'ELSIE MAE PRYCE', 10000, 'ON THIS DAY opens LINEAGE');

  // ---- the tree is kept in the deep store, across a reload
  assert.strictEqual(await p.evaluate(() => localStorage.getItem('tos.lin.v1')), null, 'not in the 5 MB store');
  await p.reload(); await p.waitForSelector('.ov-cond', { timeout: 10000 }); await p.click('#allBtn'); await p.click('[data-station="tenforward"]'); await p.waitForSelector('.ln-tree', { timeout: 10000 });
  assert.ok((await txt(p, '.ln-wrap')).includes('14 IN THE TREE'));

  // ---- a newer export, every id renumbered: what changed, keep the old, then the new
  await put('/GED Files/Rowe Tree 2026-12-10.ged', ged(100, true), '2026-12-10T09:00:00Z');
  await p.click('[data-lnview="research"]');   /* a fresh look at the share happens on entering IMPORT or the station */
  await p.click('#allBtn'); await p.click('[data-station="bridge"]'); await p.click('#allBtn'); await p.click('[data-station="tenforward"]');
  await p.click('[data-tftab="lineage"]');
  await until(async () => (await p.locator('.ln-note').count()) === 1, 10000, 'a newer export noticed');
  assert.ok((await txt(p, '.ln-note')).includes('Rowe Tree 2026-12-10.ged'));
  await p.click('.ln-note [data-lnview="import"]');
  await until(async () => (await txt(p, '.ln-imp')).includes('NEWER THAN WHAT IS LOADED'), 10000, 'newer');
  await p.click('[data-lnact="nas"]');
  await until(async () => (await p.locator('.ln-chg').count()) === 4, 10000, 'what changed');
  assert.deepStrictEqual(await p.$$eval('.ln-chg', e => e.map(x => x.innerText.replace(/\s+/g, ' ').trim())), ['+2 people added', '2 people with new or changed facts', '0 people gone', '1/1 crew links kept']);
  assert.ok((await txt(p, '.ln-imp')).includes('◆ Owen Pryce · b. 1871') && (await txt(p, '.ln-imp')).includes('◆ Hannah Moss · b. 1872'));
  await p.click('[data-lnact="keepold"]');
  await until(async () => (await txt(p, '.ln-wrap')).includes('Kept the tree you had.'), 5000, 'kept the old');
  assert.ok((await txt(p, '.ln-wrap')).includes('14 IN THE TREE'));
  await p.click('[data-lnact="nas"]');
  await until(async () => (await p.locator('[data-lnact="keepnew"]').count()) === 1, 10000, 'asked again');
  await p.click('[data-lnact="keepnew"]');
  await until(async () => (await txt(p, '.ln-wrap')).includes('16 IN THE TREE · 5 GENERATIONS · EXPORT OF 10 DEC'), 5000, 'the new tree');
  const cfg2 = await p.evaluate(() => JSON.parse(localStorage.getItem('tos.lncfg.v1')));
  assert.deepStrictEqual([cfg2.home.x, cfg2.links['tf-mara'].x], ['@I101@', '@I112@'], 'home and link re-keyed to the new ids');
  await p.click('[data-lnview="research"]');
  assert.ok(!(await txt(p, '.ln-list')).includes('ELSIE MAE PRYCE DEAD END') && (await txt(p, '.ln-list')).includes('OWEN PRYCE DEAD END'), 'the dead end moved up a generation');
  await p.click('[data-tftab="crew"]'); await p.click('[data-tfp="tf-mara"]');
  await until(async () => (await txt(p, '.ln-crew')).startsWith('LINEAGE 1st cousin'), 5000, 'the crew link survived');

  // ---- L2: nothing from the tree reached the bridge
  assert.deepStrictEqual(sent.filter(s => /Elsie|Pryce|Harrow|Rowe Tree/.test(s)), [], 'tree data never sent to the bridge');

  // ---- phone width
  await p.click('[data-tftab="lineage"]'); await p.click('[data-lnview="tree"]');
  await p.click('.ln-c3 [data-lnp]:has-text("ELSIE MAE PRYCE")'); await p.setViewportSize({ width: 1180, height: 820 }); await p.screenshot({ path: __dirname + '/out/e108-ipad.png' });
  await p.setViewportSize({ width: 400, height: 860 });
  await p.waitForSelector('.ln-tree');
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 400), 'no sideways scroll at 400 px');
  await p.screenshot({ path: __dirname + '/out/e108-phone.png' });

  await fetch(R + '/__reset');
  console.log('errors', errs);
  await b.close();
  if (errs.length) process.exit(1);
  console.log('lineage: import, tree, relations, places, research, crew link, on this day, re-import, privacy, phone: ok');
})().catch(e => { console.error(e); process.exit(1); });
