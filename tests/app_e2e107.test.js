// TEN FORWARD (2.103, bridge 1.58; simulated on :8105 after e106, invented people). CREW: the roster (circles, the
// search, who is due), a person's card (phones with CALL and TEXT, email, the address with MAPS, their Key Dates with
// the age, the gift locker, food, the keep-in-touch rhythm), LOG CONTACT (sent, and the card and header follow), GIVEN
// (an idea moves to the gifts given), + NEW CREW (typed text kept while chips are tapped; a Key Date linked), EDIT,
// REMOVE (tap twice); OCCASIONS: birthdays and anniversaries from Key Dates in the next 60 days with ages and gift
// ideas, an unlinked one offers a new person, KEEP IN TOUCH bars; the Morning Briefing's PEOPLE part (T7); a failed
// save kept on the iPad; phone width. The page clock starts at 08:00 today, Chicago, and runs (Key Dates in the
// simulated bridge are set from the real date).
const { chromium } = require('playwright');
const { lane, P8105 } = require('./lib/lane');
const { reachIns } = require('./lib/classguard');
const assert = require('assert');
const until = require('./lib/explain').until(10000, 150);
const K = 'k'.repeat(64), U = 'http://127.0.0.1:' + P8105 + '/macros/s/test/exec', B = U + '?key=' + K;
const txt = async (p, sel) => (await p.innerText(sel)).replace(/\s+/g, ' ').trim();
const tf = q => fetch(B + '&action=tfmode&' + (q || '')).then(r => r.json());
const brief = q => fetch(B + '&action=briefmode&' + q).then(r => r.json());
const post = body => fetch(U, { method: 'POST', body: JSON.stringify(Object.assign({ key: K }, body)) }).then(r => r.json());
const TODAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(new Date());
const shift = (ymd, n) => { const d = new Date(ymd + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const between = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);
function nextOf(start) {   // the next time a yearly date comes round, today counting
  const y = +TODAY.slice(0, 4), md = start.slice(5);
  let s = y + '-' + md; if (s < TODAY) s = (y + 1) + '-' + md;
  return { day: s, inD: between(TODAY, s), yrs: +s.slice(0, 4) - +start.slice(0, 4) };
}

(async () => {
  await brief('cap=0&reset=1');
  const kd = (await fetch(B + '&action=dates').then(r => r.json())).dates;
  const mom = kd.find(d => d.title === "Mom's birthday"), momN = nextOf(mom.start);
  const annDay = shift(TODAY, 3), ann = await post({ action: 'adddate', date: { cid: 'tf-e107-ann-' + Date.now(), title: 'Arlo and June anniversary', start: '2011-' + annDay.slice(5), type: '💍 Anniversary', yearly: true } });
  assert.ok(ann.ok, JSON.stringify(ann));
  await tf('cap=1&fail=none&reset=1&seed=' + encodeURIComponent(JSON.stringify([
    { id: 'tf-mara', page: 'tf-mara', url: 'https://www.notion.so/tf-mara', name: 'Mara Okondo', circle: 'Family', rhythm: 'Monthly', last: shift(TODAY, -47), log: shift(TODAY, -47) + ' · Visit', dates: [mom.id],
      relation: 'Cousin', household: 'Jun; Tess and Ollie', phones: 'Mobile: (555) 014-2290\nHome: (555) 014-7781', emails: 'Home: mara@example.com', addresses: 'Home: 418 Larkspur Lane, Millbrook, OH 45000',
      ideas: 'Beeswax candles\nHawk field guide', given: '2025: Honey', food: 'Vegetarian. No walnuts.', notes: '', card: false, hosted: null, served: '', lineage: '' },
    { id: 'tf-otis', page: 'tf-otis', name: 'Otis Vale', circle: 'Farm', rhythm: null, last: null, log: '', dates: [], relation: 'Bee club', household: '', phones: '', emails: '', addresses: '', ideas: '', given: '', food: '', notes: '' },
    { id: 'tf-delia', page: 'tf-delia', name: 'Delia Crane', circle: 'Family', rhythm: 'Weekly', last: null, log: '', dates: [], relation: 'Aunt', household: '', phones: '', emails: '', addresses: 'Home: 9 Mill Rd, Rivertown, OH 45001', ideas: '', given: '', food: '', notes: '' }])));

  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1180, height: 900 }, timezoneId: 'America/Chicago', serviceWorkers: 'block' });
  await lane(ctx);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.clock.install({ time: new Date(TODAY + 'T08:00:00-06:00') }); await p.clock.resume();
  await p.goto('http://localhost:8080/');
  await p.evaluate(([k, u]) => { localStorage.clear(); localStorage.setItem('tos.conn.v1', JSON.stringify({ url: u, key: k })); localStorage.setItem('tos.start.v1', JSON.stringify('bridge')); }, [K, U]);
  await p.reload(); await p.waitForSelector('.ov-cond', { timeout: 10000 });
  await until(async () => (await p.locator('#allBtn').count()) === 1, 10000, 'the bar');
  await p.click('#allBtn'); await p.click('[data-station="tenforward"]');
  await until(async () => (await p.locator('.tf-who').count()) === 3, 10000, 'the crew read back');

  // ---- CREW: the roster, by name, who is due, the circles and the search
  assert.deepStrictEqual(await p.$$eval('.tf-who .tf-wn b', e => e.map(x => x.textContent)), ['Delia Crane', 'Mara Okondo', 'Otis Vale']);
  assert.strictEqual(await txt(p, '#eyebrow'), 'PEOPLE · 3 ABOARD · 2 TO BE IN TOUCH WITH');
  assert.deepStrictEqual(await p.$$eval('.tf-who .tf-flag', e => e.map(x => x.textContent)), ['IN TOUCH', 'IN TOUCH']);
  assert.ok((await txt(p, '.tf-who:has-text("Delia Crane")')).includes('Aunt · Rivertown'), 'relation and town');
  await p.click('[data-tfcircle="Farm"]');
  assert.deepStrictEqual(await p.$$eval('.tf-who .tf-wn b', e => e.map(x => x.textContent)), ['Otis Vale']);
  await p.click('[data-tfcircle=""]');
  await p.fill('#tfFind', 'mill');
  assert.deepStrictEqual(await p.$$eval('.tf-who .tf-wn b', e => e.map(x => x.textContent)), ['Delia Crane', 'Mara Okondo'], 'search reaches addresses');
  await p.fill('#tfFind', '');
  assert.deepStrictEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('tos.tfcfg.v1'))), { tab: 'crew', circle: '' });

  // ---- a person's card
  await p.click('[data-tfp="tf-mara"]');
  await p.waitForSelector('.tf-hero');
  const hero = await txt(p, '.tf-hero');
  assert.ok(hero.includes('FAMILY · COUSIN') && hero.includes('Mara Okondo') && hero.includes('Jun; Tess and Ollie'), hero);
  assert.ok(hero.includes('BIRTHDAY IN ' + momN.inD + ' DAYS · TURNS ' + momN.yrs) && hero.includes('LAST CONTACT 47 DAYS AGO'), hero);
  assert.deepStrictEqual(await p.$$eval('.tf-card:has(h3:text-is("HAILING FREQUENCIES")) a', e => e.map(a => a.getAttribute('href'))), ['tel:5550142290', 'sms:5550142290', 'tel:5550147781', 'sms:5550147781', 'mailto:mara@example.com']);
  assert.strictEqual(await p.getAttribute('.tf-addr a', 'href'), 'https://maps.apple.com/?q=418%20Larkspur%20Lane%2C%20Millbrook%2C%20OH%2045000');
  const dates = await txt(p, '.tf-card:has(h3:text-is("DATES"))');
  assert.ok(dates.includes("Mom's birthday") && dates.includes('1958') && dates.includes('Birthday · turns ' + momN.yrs), dates);
  assert.ok((await txt(p, '.tf-card:has(h3:text-is("GIFT LOCKER"))')).includes('◆ Beeswax candles GIVEN ◆ Hawk field guide GIVEN GIVEN · 2025: HONEY'));
  assert.ok((await txt(p, '.tf-card:has(h3:text-is("KEEP IN TOUCH"))')).startsWith('KEEP IN TOUCH Monthly · DUE'));
  assert.strictEqual(await p.getAttribute('.tf-acts a', 'href'), 'https://www.notion.so/tf-mara');
  assert.deepStrictEqual(await reachIns(p, 'tenforward'), [], 'no rule from elsewhere reaches into TEN FORWARD (B2)');

  // ---- LOG CONTACT
  await p.click('[data-tfact="contact"]');
  await p.fill('#tfCNote', 'Sent garden  photos');
  await p.click('[data-tfhow="Text"]');
  assert.strictEqual(await p.inputValue('#tfCNote'), 'Sent garden  photos', 'the line kept while a chip is tapped');
  await p.click('[data-tfact="ctsave"]');
  await until(async () => (await tf()).contacts.length === 1, 10000, 'the contact sent');
  assert.deepStrictEqual((await tf()).contacts[0], { id: 'tf-mara', day: TODAY, how: 'Text', note: 'Sent garden photos' });
  await until(async () => (await txt(p, '.tf-hero')).includes('LAST CONTACT TODAY'), 10000, 'the card follows');
  assert.ok((await txt(p, '.tf-card:has(h3:text-is("KEEP IN TOUCH"))')).includes(TODAY + ' · Text · Sent garden photos'));
  assert.strictEqual(await txt(p, '#eyebrow'), 'PEOPLE · 3 ABOARD · 1 TO BE IN TOUCH WITH');

  // ---- GIVEN: the idea moves to the gifts given, this year
  await p.click('[data-tfgave="0"]');
  await until(async () => (await tf()).saves.length === 1, 10000, 'the gift saved');
  let sv = (await tf()).saves[0];
  assert.deepStrictEqual([sv.id, sv.ideas, sv.given], ['tf-mara', 'Hawk field guide', new Date().getFullYear() + ': Beeswax candles\n2025: Honey']);
  assert.deepStrictEqual(sv.dates, [mom.id], 'everything else sent as it was');

  // ---- + NEW CREW: typed text kept across chip taps, a Key Date linked, saved
  await p.click('[data-tfact="new"]');
  const f = async k => '#' + await p.$eval('.tf-form [id$="' + k + '"]', e => e.id);
  await p.fill(await f('name'), 'Nell Parks');
  await p.fill(await f('phones'), 'Mobile: 555 0100');
  await p.click('[data-tfecircle="Friends"]');
  await p.click('[data-tferhythm="Every 2 weeks"]');
  await p.click('[data-tfkd="' + ann.date.id + '"]');
  assert.strictEqual(await p.inputValue(await f('name')), 'Nell Parks', 'the name kept');
  assert.strictEqual(await p.getAttribute('[data-tfkd="' + ann.date.id + '"]', 'aria-pressed'), 'true');
  await p.fill(await f('food'), 'Gluten free');
  await p.click('[data-tfact="save"]');
  await until(async () => (await tf()).saves.length === 2, 10000, 'the new person saved');
  sv = (await tf()).saves[1];
  assert.deepStrictEqual([sv.name, sv.circle, sv.rhythm, sv.phones, sv.food, sv.dates], ['Nell Parks', 'Friends', 'Every 2 weeks', 'Mobile: 555 0100', 'Gluten free', [ann.date.id]]);
  assert.ok(/^tf-[a-z0-9]+$/.test(sv.id), sv.id);
  await until(async () => (await p.locator('.tf-who').count()) === 4, 10000, 'four aboard');
  assert.ok((await txt(p, '.tf-hero')).includes('Nell Parks') && (await txt(p, '.tf-hero')).includes('ANNIVERSARY IN 3 DAYS · 15TH'));

  // ---- OCCASIONS: the next 60 days from Key Dates, with ages and gift ideas; KEEP IN TOUCH
  await p.click('[data-tftab="occasions"]');
  const occ = await p.$$eval('.tf-occ', e => e.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
  const annRow = occ.find(r => r.includes('Nell Parks')), momRow = occ.find(r => r.includes('Mara Okondo'));
  assert.ok(annRow && annRow.includes('Anniversary · 15th · in 3 days') && annRow.endsWith('NO GIFT IDEA YET'), occ.join(' | '));
  assert.ok(momN.inD > 60 || (momRow && momRow.includes('Birthday · turns ' + momN.yrs) && momRow.endsWith('1 GIFT IDEA')), occ.join(' | '));
  assert.ok(occ.indexOf(annRow) < (momRow ? occ.indexOf(momRow) : 99), 'soonest first');
  const kit = await p.$$eval('.tf-kit', e => e.map(x => x.innerText.replace(/\s+/g, ' ').trim()));
  assert.deepStrictEqual(kit.map(k => k.split(' ').slice(0, 2).join(' ')), ['Delia Crane', 'Nell Parks', 'Mara Okondo'], kit.join(' | '));
  assert.ok(kit[0].includes('weekly · due') && kit[1].includes('every 2 weeks · due') && kit[2].includes('monthly · last today'), 'never logged counts as due; fullest first: ' + kit.join(' | '));
  assert.deepStrictEqual(await reachIns(p, 'tenforward'), []);

  // ---- EDIT and REMOVE (tap twice); the anniversary is then not linked, and offers a new person
  await p.click('.tf-occ:has-text("Nell Parks")');
  await p.waitForSelector('.tf-hero:has-text("Nell Parks")');
  await p.click('[data-tfact="edit"]');
  await p.click('[data-tfact="remove"]');
  assert.strictEqual(await txt(p, '[data-tfact="remove"]'), 'TAP AGAIN TO REMOVE');
  assert.strictEqual(await p.inputValue(await f('name')), 'Nell Parks');
  await p.click('[data-tfact="remove"]');
  await until(async () => (await tf()).removes.length === 1, 10000, 'the removal sent');
  assert.strictEqual((await tf()).removes[0], sv.id);
  await p.click('[data-tftab="occasions"]');
  assert.ok((await txt(p, '.tf-occ:has-text("Arlo and June anniversary")')).endsWith('NOT LINKED'));
  await p.click('.tf-occ:has-text("Arlo and June anniversary")');
  assert.strictEqual(await p.getAttribute('[data-tfkd="' + ann.date.id + '"]', 'aria-pressed'), 'true', 'a new person with the date linked');
  await p.click('[data-tfact="cancel"]');

  // ---- a save that fails stays on the iPad and is sent later
  await tf('fail=server_error');
  await p.click('[data-tfp="tf-otis"]'); await p.click('[data-tfact="edit"]');
  await p.fill(await f('notes'), 'Swarm list');
  await p.click('[data-tfact="save"]');
  await until(async () => (await txt(p, '.tf')).includes('Your changes are kept on this iPad'), 10000, 'the failure said');
  assert.strictEqual((await p.evaluate(() => JSON.parse(localStorage.getItem('tos.tfq.v1')))).length, 1);
  assert.ok((await txt(p, '.tf-card:has(h3:text-is("AT THE TABLE"))')).includes('Swarm list'), 'shown at once');
  await tf('fail=none');
  await until(async () => { await p.clock.runFor(16000); return (await p.evaluate(() => JSON.parse(localStorage.getItem('tos.tfq.v1')))).length === 0; }, 15000, 'sent on the retry (every 30 s)');
  assert.strictEqual((await tf()).people.find(x => x.id === 'tf-otis').notes, 'Swarm list');

  // ---- phone width: no sideways scroll, the card under the roster
  await p.setViewportSize({ width: 400, height: 860 });
  await p.click('[data-tfp="tf-mara"]');
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= 400), 'no horizontal scroll at phone width');
  const small = await p.$$eval('.tf button, .tf a.tf-btn, .tf-tab', e => e.filter(x => x.offsetParent && x.getBoundingClientRect().height < 44).map(x => x.textContent));
  assert.deepStrictEqual(small, [], 'touch targets');
  await p.setViewportSize({ width: 1180, height: 900 });

  // ---- T7: the Morning Briefing's PEOPLE part
  await brief('cap=1&fail=0&shape=0&reset=1');
  await p.reload(); await p.waitForSelector('.ov-cond', { timeout: 10000 });
  await until(async () => { await p.clock.runFor(4000); return (await fetch(B + '&action=briefstats').then(r => r.json())).n === 1; }, 20000, 'the briefing compiled');
  const st = await fetch(B + '&action=briefstats').then(r => r.json());
  assert.ok(st.ctx.includes('PEOPLE (TEN FORWARD):\n- Keep in touch, due: Delia Crane (weekly, never logged)'), st.ctx.slice(st.ctx.indexOf('PEOPLE'), st.ctx.indexOf('PEOPLE') + 300));
  assert.ok(st.ctx.includes(annDay + ' · Arlo and June anniversary · Anniversary · 15th'), 'the next two weeks of occasions');
  assert.ok(!st.ctx.includes('Mara Okondo (monthly'), 'Mara was just in touch');
  assert.ok(st.ask.includes('If PEOPLE lists anyone due'), st.ask);

  assert.deepStrictEqual(errs, []);
  await brief('cap=0&reset=1'); await tf('cap=0&reset=1');
  await b.close();
  console.log('TEN FORWARD: crew, card, log contact, given, new crew, occasions, keep in touch, edit and remove, failed save kept, phone, briefing: ok');
})().catch(e => { console.error(e); process.exit(1); });
