  /* ---------- TEN FORWARD (2.103, D93): people ----------
     Timothy's mockup and picks (3 Dec 2026): every use, built in phases with a gate after each (T8). Phase 1 is CREW
     (his address book, built by hand with intention, no contacts import: T4) and OCCASIONS. People live in Notion's
     🍸 Ten Forward (bridge 1.58, T1), one page each; names never in the repo. Birthdays and anniversaries stay in Key
     Dates (T5): a person links to theirs, and their age or year count comes from the date's first year. The gift
     locker is his own list per person (T6: never the Replicator Queue). KEEP IN TOUCH: a rhythm per person and LOG
     CONTACT; who is due shows here and as one line in the Morning Briefing (T7), nothing on the Bridge screen.
     Writes go through tos.tfq.v1 until they land, applied here at once. tos.tf.v1 is the copy read back (deep store);
     tos.tfcfg.v1 = { tab, circle } (PROFILE SYNC row "tenforward", and backups). */
  var LS_TF = "tos.tf.v1", LS_TFQ = "tos.tfq.v1", LS_TFCFG = "tos.tfcfg.v1";
  var tfw = (function () {
    var CIRCLES = ["Family", "Friends", "Farm", "Service"];
    var CIRC_C = { Family: "personal", Friends: "hero", Farm: "chrome-d", Service: "chrome-c" };
    var RHYTHMS = { "Weekly": 7, "Every 2 weeks": 14, "Monthly": 30, "Every 3 months": 91, "Every 6 months": 182, "Yearly": 365 };
    var HOW = ["Call", "Text", "Visit", "Email", "Letter", "Video"];
    var TEXTS = ["relation", "household", "phones", "emails", "addresses", "ideas", "given", "food", "notes"];
    var AHEAD = 60, BRIEF_AHEAD = 14, FRESH = 120000;
    var cfg = Object.assign({ tab: "crew", circle: "" }, lsGet(LS_TFCFG) || {});
    if (["crew", "occasions", "lineage"].indexOf(cfg.tab) < 0) cfg.tab = "crew";
    if (cfg.circle && CIRCLES.indexOf(cfg.circle) < 0) cfg.circle = "";
    var X = { data: lsGet(LS_TF), q: Array.isArray(lsGet(LS_TFQ)) ? lsGet(LS_TFQ) : [], err: null, inflight: false, flushing: false, retryT: 0,
      sel: null, ed: null, edN: 0, ct: null, arm: null, find: "" };

    function can() { return state.caps.indexOf("tenforward") > -1; }
    function keep() { lsSet(LS_TFCFG, cfg); }
    function nid(s) { return String(s || "").replace(/-/g, "").toLowerCase(); }
    function tfToday() { return ymd(new Date()); }

    /* ---- the people: Notion's copy with every write still on its way applied on top ---- */
    function applyOp(list, op) {
      if (op.op === "save") {
        var have = list.filter(function (p) { return p.id === op.person.id; })[0];
        if (have) Object.assign(have, op.person); else list.push(Object.assign({ last: null, log: "", dates: [] }, op.person));
      } else if (op.op === "contact") {
        list.forEach(function (p) {
          if (p.id !== op.contact.id) return;
          var c = op.contact, line = c.day + " · " + c.how + (c.note ? " · " + c.note : "");
          if (String(p.log || "").split("\n")[0] !== line) p.log = line + (p.log ? "\n" + p.log : "");
          if (!p.last || c.day > p.last) p.last = c.day;
        });
      } else if (op.op === "remove") return list.filter(function (p) { return p.id !== op.id; });
      return list;
    }
    function people() {
      var list = ((X.data && X.data.people) || []).map(function (p) { return Object.assign({}, p); });
      X.q.forEach(function (op) { list = applyOp(list, op); });
      return list.sort(function (a, b) { return a.name.localeCompare(b.name); });
    }
    function person(id) { return people().filter(function (p) { return p.id === id; })[0] || null; }
    function errText(err) {
      var code = err && (err.code || err.message);
      if (code === "notion_not_shared") return "Notion won't share Ten Forward with the bridge yet. In Notion open Ten Forward → ••• → Connections → add TimothyOS, then come back.";
      if (code === "unknown_action") return "The bridge is out of date. Update the Google bridge (steps in the README under Updating the Google bridge).";
      return describe(err);
    }
    function tfLoad(force) {
      if (!state.conn || !can() || X.inflight) return;
      if (!force && X.data && Date.now() - X.data.fetched < FRESH) return;
      if (!force && X.err && !X.err.write && Date.now() - X.err.at < FRESH_MS) return;
      X.inflight = true;
      api({ action: "tenforward" }).then(function (j) {
        X.data = { fetched: Date.now(), people: j.people || [], url: j.url || "" };
        lsSet(LS_TF, X.data);
        if (!X.err || !X.err.write) X.err = null;
        tfFlush();
      }).catch(function (err) { X.err = { at: Date.now(), msg: errText(err) }; }).then(function () {
        X.inflight = false;
        if (state.screen === "tenforward") render(true);
      });
    }
    function put(op) {
      if (op.op === "save") X.q = X.q.filter(function (x) { return !(x.op === "save" && x.person.id === op.person.id); });   /* a later save of the same person replaces the earlier one */
      X.q.push(op);
      lsSet(LS_TFQ, X.q);
      tfFlush();
    }
    function tfFlush() {
      if (X.flushing || !state.conn || !can() || !X.q.length) return;
      var op = X.q[0], body = op.op === "save" ? { action: "tfsave", person: op.person } : op.op === "contact" ? { action: "tfcontact", contact: op.contact } : { action: "tfremove", id: op.id };
      X.flushing = true;
      apiPost(body).then(function (j) {
        X.flushing = false;
        if (!j.ok && j.error !== "not_found") throw { code: j.error || "bridge_error" };
        if (!X.data) X.data = { fetched: 0, people: [], url: "" };
        if (j.person) X.data.people = X.data.people.filter(function (p) { return p.id !== j.person.id; }).concat([j.person]);
        else if (op.op === "remove" || j.error === "not_found") X.data.people = applyOp(X.data.people, { op: "remove", id: op.id || (op.contact && op.contact.id) });
        lsSet(LS_TF, X.data);
        if (X.q[0] === op) X.q.shift(); else X.q = X.q.filter(function (x) { return x !== op; });
        lsSet(LS_TFQ, X.q);
        X.err = null;
        if (X.q.length) tfFlush(); else if (state.screen === "tenforward") render(true);
      }).catch(function (err) {
        X.flushing = false;
        X.err = { at: Date.now(), msg: errText(err), write: true };
        clearTimeout(X.retryT); X.retryT = setTimeout(tfFlush, 30000);   /* kept on the iPad; tried again shortly */
        if (state.screen === "tenforward") render(true);
      });
    }

    /* ---- worked out ---- */
    function lines(s) { return String(s || "").split("\n").map(function (l) { return l.trim(); }).filter(Boolean); }
    function labelled(l) { var m = /^([^:]{1,20}):\s*(.+)$/.exec(l); return m ? [m[1].trim(), m[2].trim()] : ["", l]; }
    function initialsOf(n) { var w = String(n).split(/\s+/).filter(Boolean); return ((w[0] || "?")[0] + (w.length > 1 ? w[w.length - 1][0] : "")).toUpperCase(); }
    function kdById() { var m = {}; ((state.dates && state.dates.dates) || []).forEach(function (d) { m[nid(d.id)] = d; }); return m; }
    function kind(d) { var t = bare(d.type).toLowerCase(); return /birthday/.test(t) ? "birthday" : /anniversary/.test(t) ? "anniversary" : "other"; }
    function ord(n) { var s = n % 100 > 10 && n % 100 < 14 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" })[n % 10] || "th"; return n + s; }
    /* The next time a yearly date comes round (today counts), and how many years it will be. */
    function nextOf(d, today) {
      var y = +today.slice(0, 4), s = shiftYear(d.start, y - +d.start.slice(0, 4));
      if (s < today) s = shiftYear(d.start, y + 1 - +d.start.slice(0, 4));
      var yrs = +s.slice(0, 4) - +d.start.slice(0, 4);
      return { day: s, yrs: yrs > 0 && yrs < 130 ? yrs : 0, inD: daysBetween(today, s) };
    }
    function occWords(d, n) {
      var k = kind(d);
      if (k === "birthday") return "Birthday" + (n.yrs ? " · turns " + n.yrs : "");
      if (k === "anniversary") return "Anniversary" + (n.yrs ? " · " + ord(n.yrs) : "");
      return bare(d.type) || "Key date";
    }
    function inWords(n) { return n === 0 ? "TODAY" : n === 1 ? "TOMORROW" : "IN " + n + " DAYS"; }
    /* KEEP IN TOUCH: how far through their rhythm (1 = due), and words for it. */
    function touch(p, today) {
      var every = RHYTHMS[p.rhythm];
      if (!every) return null;
      if (!p.last) return { r: 1, due: true, txt: "NOT YET LOGGED", every: every };
      var since = daysBetween(p.last, today), r = since / every;
      return { r: r, due: r >= 1, since: since, every: every, txt: since === 0 ? "TODAY" : since === 1 ? "YESTERDAY" : since + " DAYS AGO" };
    }
    /* Every yearly Key Date in the next `ahead` days that is a birthday or anniversary, or is linked to someone. */
    function occasions(ahead) {
      var today = tfToday(), byKd = {}, out = [];
      people().forEach(function (p) { (p.dates || []).forEach(function (id) { byKd[nid(id)] = p; }); });
      ((state.dates && state.dates.dates) || []).forEach(function (d) {
        if (!d.yearly || !d.start) return;
        var who = byKd[nid(d.id)] || null;
        if (!who && kind(d) === "other") return;
        var n = nextOf(d, today);
        if (n.inD <= ahead) out.push({ d: d, n: n, who: who });
      });
      return out.sort(function (a, b) { return a.n.inD - b.n.inD || a.d.title.localeCompare(b.d.title); });
    }
    function nextFor(p) {
      var today = tfToday(), m = kdById(), best = null;
      (p.dates || []).forEach(function (id) { var d = m[nid(id)]; if (!d || !d.yearly || !d.start) return; var n = nextOf(d, today); if (!best || n.inD < best.n.inD) best = { d: d, n: n }; });
      return best;
    }
    function giftWord(p) { var n = lines(p.ideas).length; return n ? n + (n === 1 ? " GIFT IDEA" : " GIFT IDEAS") : "NO GIFT IDEA YET"; }

    /* ---- the screen ---- */
    function tabs() {
      return '<div class="tf-tabs">' + [["crew", "CREW"], ["occasions", "OCCASIONS"], ["lineage", "LINEAGE"]].map(function (t, i, a) {
        return '<button type="button" class="tf-tab' + (i === 0 ? " tf-l" : "") + (i === a.length - 1 ? " tf-r" : "") + '" data-tftab="' + t[0] + '" aria-pressed="' + (cfg.tab === t[0]) + '">' + t[1] + "</button>";
      }).join("") + "</div>";
    }
    function rosterRows() {
      var q = X.find.trim().toLowerCase(), today = tfToday();
      var list = people().filter(function (p) { return (!cfg.circle || p.circle === cfg.circle) && (!q || [p.name, p.relation, p.household, p.addresses, p.circle].join(" ").toLowerCase().indexOf(q) > -1); });
      if (!list.length) return '<p class="tf-none">' + (people().length ? "Nobody here matches." : "Nobody aboard yet. Add the first with + NEW CREW.") + "</p>";
      return list.map(function (p) {
        var t = touch(p, today), nx = nextFor(p), flag = nx && nx.n.inD <= 14 ? [inWords(nx.n.inD).replace("IN ", ""), "tf-soon"] : t && t.due ? ["IN TOUCH", "tf-due"] : ["", ""];
        var sub = [p.relation, (labelled(lines(p.addresses)[0] || "")[1] || "").split(",").slice(-2, -1)[0]].filter(Boolean).map(function (x) { return x.trim(); }).join(" · ");
        return '<button type="button" class="tf-who' + (X.sel === p.id ? " tf-on" : "") + '" data-tfp="' + esc(p.id) + '"><i class="tf-dot" style="--c: var(--' + (CIRC_C[p.circle] || "line") + ')"></i>' +
          '<span class="tf-wn"><b>' + esc(p.name) + "</b>" + (sub ? "<small>" + esc(sub) + "</small>" : "") + "</span>" + (flag[0] ? '<small class="tf-flag ' + flag[1] + '">' + flag[0] + "</small>" : "") + "</button>";
      }).join("");
    }
    function roster() {
      return '<section class="tf-roster"><label class="tf-lab" for="tfFind">FIND ABOARD</label><input id="tfFind" type="search" autocomplete="off" placeholder="Name, town, circle" value="' + esc(X.find) + '">' +
        '<div class="tf-circles">' + [["", "ALL"]].concat(CIRCLES.map(function (c) { return [c, c.toUpperCase()]; })).map(function (c) {
          return '<button type="button" class="chip sm tf-chip" data-tfcircle="' + c[0] + '" aria-pressed="' + (cfg.circle === c[0]) + '">' + c[1] + "</button>";
        }).join("") + '</div><div class="tf-list" id="tfRows">' + rosterRows() + "</div>" +
        '<button type="button" class="tf-btn tf-go" data-tfact="new">+ NEW CREW</button></section>';
    }
    function card(title, c, body, foot) {
      return '<div class="tf-card" style="--c: var(--' + c + ')"><h3>' + title + "</h3>" + body + (foot ? '<div class="tf-foot">' + foot + "</div>" : "") + "</div>";
    }
    function personHtml(p) {
      var today = tfToday(), nx = nextFor(p), t = touch(p, today), m = kdById();
      var h = '<div class="tf-hero" style="--c: var(--' + (CIRC_C[p.circle] || "chrome-a") + ')"><div class="tf-init" aria-hidden="true">' + esc(initialsOf(p.name)) + '</div><div class="tf-hn">' +
        '<div class="tf-lab">' + esc([p.circle ? p.circle.toUpperCase() : "NO CIRCLE", (p.relation || "").toUpperCase()].filter(Boolean).join(" · ")) + "</div><h2>" + esc(p.name) + "</h2>" +
        (p.household ? '<div class="tf-hh">' + esc(p.household) + "</div>" : "") + '</div><div class="tf-hs">' +
        (nx ? '<span class="tf-soon">' + esc((kind(nx.d) === "anniversary" ? "ANNIVERSARY " : kind(nx.d) === "birthday" ? "BIRTHDAY " : bare(nx.d.title).toUpperCase() + " ") + inWords(nx.n.inD) + (nx.n.yrs ? kind(nx.d) === "birthday" ? " · TURNS " + nx.n.yrs : " · " + ord(nx.n.yrs).toUpperCase() : "")) + "</span>" : "") +
        '<span class="' + (t && t.due ? "tf-due" : "tf-dim") + '">' + (p.last ? "LAST CONTACT " + (t ? t.txt : daysBetween(p.last, today) + " DAYS AGO") : "NO CONTACT LOGGED") + "</span></div></div>";
      var hail = lines(p.phones).map(function (l) {
        var x = labelled(l), dial = x[1].replace(/[^0-9+]/g, "");
        return '<div class="tf-line"><span class="tf-k">' + esc((x[0] || "PHONE").toUpperCase()) + '</span><span class="tf-v">' + esc(x[1]) + "</span>" +
          (dial.length >= 3 ? '<a class="tf-a" href="tel:' + esc(dial) + '">CALL</a><a class="tf-a" href="sms:' + esc(dial) + '">TEXT</a>' : "") + "</div>";
      }).concat(lines(p.emails).map(function (l) {
        var x = labelled(l);
        return '<div class="tf-line"><span class="tf-k">' + esc((x[0] || "EMAIL").toUpperCase()) + '</span><span class="tf-v">' + esc(x[1]) + "</span>" +
          (/@/.test(x[1]) ? '<a class="tf-a" href="mailto:' + esc(x[1]) + '">MAIL</a>' : "") + "</div>";
      })).join("");
      var addr = lines(p.addresses).map(function (l) {
        var x = labelled(l);
        return '<div class="tf-addr"><span>' + esc(x[1]) + '</span><a class="tf-a" href="https://maps.apple.com/?q=' + encodeURIComponent(x[1]) + '" target="_blank" rel="noopener">' + esc((x[0] || "ADDRESS").toUpperCase()) + " · MAPS ›</a></div>";
      }).join("");
      var dates = (p.dates || []).map(function (id) {
        var d = m[nid(id)];
        if (!d) return '<div class="tf-p tf-dim">A Key Date not loaded yet</div>';
        var n = d.yearly ? nextOf(d, today) : null;
        return '<div class="tf-p"><b>' + esc(d.title) + "</b> " + esc(shortDay(d.start)) + (d.yearly ? " " + d.start.slice(0, 4) : "") + (n ? ' <span class="tf-dim">· ' + esc(occWords(d, n)) + "</span>" : "") + "</div>";
      }).join("");
      var given = lines(p.given);
      var gifts = lines(p.ideas).map(function (g, i) {
        return '<div class="tf-gift"><span>◆ ' + esc(g) + '</span><button type="button" class="tf-mini" data-tfgave="' + i + '" aria-label="Mark as given this year">GIVEN</button></div>';
      }).join("") + (given.length ? '<div class="tf-dim tf-small">GIVEN · ' + esc(given.slice(0, 3).join(" · ").toUpperCase()) + "</div>" : "");
      var log = lines(p.log).slice(0, 3).map(function (l) { return '<div class="tf-p tf-small">' + esc(l) + "</div>"; }).join("");
      h += '<div class="tf-cards">' +
        card("HAILING FREQUENCIES", "chrome-b", hail || '<p class="tf-dim tf-small">No phone or email yet. EDIT to add them, one per line ("Mobile: 555 0100").</p>') +
        card("COORDINATES", "chrome-c", addr || '<p class="tf-dim tf-small">No address yet.</p>') +
        card("DATES", "hero", dates || '<p class="tf-dim tf-small">Link their birthday or anniversary from Key Dates with EDIT.</p>', "FROM KEY DATES") +
        card("GIFT LOCKER", "chrome-d", gifts || '<p class="tf-dim tf-small">No gift ideas yet.</p>') +
        card("AT THE TABLE", "personal", (p.food ? '<div class="tf-p">' + esc(p.food) + "</div>" : '<p class="tf-dim tf-small">No food notes.</p>') + (p.notes ? '<div class="tf-p tf-dim">' + esc(p.notes) + "</div>" : "")) +
        card("KEEP IN TOUCH", "chrome-a", '<div class="tf-p">' + (p.rhythm ? esc(p.rhythm) + (t ? ' <span class="' + (t.due ? "tf-due" : "tf-dim") + '">· ' + (t.due ? "DUE" : "NEXT IN " + Math.max(1, Math.ceil(t.every - t.since)) + " DAYS") + "</span>" : "") : '<span class="tf-dim">No rhythm set</span>') + "</div>" + log) +
        lin.crewCard(p) + "</div>";
      if (X.ct && X.ct.id === p.id) h += contactForm();
      h += '<div class="tf-acts"><button type="button" class="tf-btn tf-go" data-tfact="contact">LOG CONTACT</button><button type="button" class="tf-btn" data-tfact="edit">EDIT</button>' +
        (p.url ? '<a class="tf-btn" href="' + esc(p.url) + '" target="_blank" rel="noopener">IN NOTION</a>' : "") + "</div>";
      return h;
    }
    function contactForm() {
      return '<div class="tf-form tf-ct"><div class="tf-lab">LOG CONTACT</div><div class="tf-circles">' + HOW.map(function (h) {
        return '<button type="button" class="chip sm tf-chip" data-tfhow="' + h + '" aria-pressed="' + (X.ct.how === h) + '">' + h.toUpperCase() + "</button>";
      }).join("") + '</div><div class="tf-row2"><label class="tf-fl"><span class="tf-lab">DAY</span><input id="tfCDay" type="date" value="' + esc(X.ct.day) + '" max="' + tfToday() + '"></label>' +
        '<label class="tf-fl tf-grow"><span class="tf-lab">A LINE (OPTIONAL)</span><input id="tfCNote" type="text" maxlength="300" autocomplete="off" value=""></label></div>' +
        '<div class="tf-acts"><button type="button" class="tf-btn tf-go" data-tfact="ctsave">SAVE CONTACT</button><button type="button" class="tf-btn" data-tfact="ctcancel">CANCEL</button></div></div>';
    }
    function fid(k) { return "tfE" + X.edN + k; }
    function field(k, label, area, hint) {
      var v = X.ed.p[k] || "";
      return '<label class="tf-fl' + (area ? " tf-wide" : "") + '"><span class="tf-lab">' + label + "</span>" + (area ? '<textarea id="' + fid(k) + '" rows="2" placeholder="' + esc(hint || "") + '">' + esc(v) + "</textarea>" :
        '<input id="' + fid(k) + '" type="text" autocomplete="off" maxlength="' + (k === "name" ? 200 : 2000) + '" placeholder="' + esc(hint || "") + '" value="' + esc(v) + '">') + "</label>";
    }
    function editHtml() {
      var e = X.ed, linked = {}, kds = ((state.dates && state.dates.dates) || []).filter(function (d) { return d.yearly && d.start; });
      e.p.dates.forEach(function (id) { linked[nid(id)] = 1; });
      kds.sort(function (a, b) { var ka = kind(a) === "other" ? 1 : 0, kb = kind(b) === "other" ? 1 : 0; return (linked[nid(b.id)] || 0) - (linked[nid(a.id)] || 0) || ka - kb || a.title.localeCompare(b.title); });
      var h = '<div class="tf-form"><div class="tf-lab">' + (e.isNew ? "NEW CREW" : "EDIT · " + esc(e.p.name.toUpperCase())) + "</div>" +
        '<div class="tf-grid">' + field("name", "NAME", false, "As you say it") + field("relation", "RELATION", false, "Cousin, neighbour, vet") + field("household", "HOUSEHOLD", false, "Partner, children, pets") + "</div>" +
        '<div class="tf-fl"><span class="tf-lab">CIRCLE</span><div class="tf-circles">' + CIRCLES.map(function (c) { return '<button type="button" class="chip sm tf-chip" data-tfecircle="' + c + '" aria-pressed="' + (e.p.circle === c) + '">' + c.toUpperCase() + "</button>"; }).join("") + "</div></div>" +
        '<div class="tf-grid">' + field("phones", "PHONES · ONE PER LINE", true, "Mobile: 555 0100") + field("emails", "EMAILS", true, "Home: name@example.com") + field("addresses", "ADDRESSES", true, "Home: 12 Elm St, Town, ST 00000") + "</div>" +
        '<div class="tf-fl"><span class="tf-lab">KEEP IN TOUCH</span><div class="tf-circles">' + [""].concat(Object.keys(RHYTHMS)).map(function (r) {
          return '<button type="button" class="chip sm tf-chip" data-tferhythm="' + esc(r) + '" aria-pressed="' + ((e.p.rhythm || "") === r) + '">' + (r ? r.toUpperCase() : "NO REMINDER") + "</button>";
        }).join("") + "</div></div>" +
        '<div class="tf-fl"><span class="tf-lab">THEIR DATES IN KEY DATES · TAP TO LINK</span><div class="tf-kds">' + (kds.length ? kds.slice(0, 80).map(function (d) {
          var on = !!linked[nid(d.id)];
          return '<button type="button" class="chip sm tf-chip" data-tfkd="' + esc(d.id) + '" aria-pressed="' + on + '">' + (on ? "✓ " : "") + esc(d.title) + " · " + esc(shortDay(d.start)) + "</button>";
        }).join("") : '<span class="tf-dim tf-small">No yearly Key Dates yet. Add the birthday in DATES (Repeats Yearly, Type Birthday), then link it here.</span>') + "</div></div>" +
        '<div class="tf-grid">' + field("ideas", "GIFT IDEAS · ONE PER LINE", true) + field("given", "GIFTS GIVEN", true, "2025: what you gave") + field("food", "AT THE TABLE", true, "Vegetarian, no walnuts") + "</div>" +
        field("notes", "NOTES", true) +
        '<div class="tf-acts"><button type="button" class="tf-btn tf-go" data-tfact="save">SAVE</button><button type="button" class="tf-btn" data-tfact="cancel">CANCEL</button>' +
        (e.isNew ? "" : '<button type="button" class="tf-btn tf-rm' + (X.arm === "rm" ? " tf-armed" : "") + '" data-tfact="remove">' + (X.arm === "rm" ? "TAP AGAIN TO REMOVE" : "REMOVE") + "</button>") + "</div></div>";
      return h;
    }
    function crewHtml() {
      var p = X.sel && person(X.sel);
      var right = X.ed ? editHtml() : p ? personHtml(p) : '<div class="tf-empty"><p>Choose someone aboard, or add them with <b>+ NEW CREW</b>.</p><p class="tf-dim tf-small">Phones, addresses and dates are kept in Notion\'s Ten Forward. Birthdays and anniversaries stay in Key Dates: link them to each person.</p></div>';
      return '<div class="tf-crew">' + roster() + '<section class="tf-main">' + right + "</section></div>";
    }
    function occasionsHtml() {
      var today = tfToday(), occ = occasions(AHEAD);
      var rows = occ.map(function (o) {
        var dd = parseYmd(o.n.day), who = o.who;
        return '<button type="button" class="tf-occ"' + (who ? ' data-tfp="' + esc(who.id) + '"' : ' data-tfkdnew="' + esc(o.d.id) + '"') + '><span class="tf-od"><b>' + dd.getDate() + "</b><small>" + MON[dd.getMonth()].toUpperCase() + "</small></span>" +
          '<span class="tf-wn"><b>' + esc(who ? who.name : o.d.title) + "</b><small>" + esc(occWords(o.d, o.n) + " · " + inWords(o.n.inD).toLowerCase()) + "</small></span>" +
          '<small class="tf-flag ' + (who ? (lines(who.ideas).length ? "tf-ok" : "tf-soon") : "tf-dim") + '">' + (who ? giftWord(who) : "NOT LINKED") + "</small></button>";
      }).join("");
      var kit = people().map(function (p) { return { p: p, t: touch(p, today) }; }).filter(function (x) { return x.t; }).sort(function (a, b) { return b.t.r - a.t.r; });
      var kitHtml = kit.map(function (x) {
        var pc = Math.round(Math.min(1, x.t.r) * 100);
        return '<button type="button" class="tf-kit" data-tfp="' + esc(x.p.id) + '"><span class="tf-kn"><b>' + esc(x.p.name) + '</b><small class="' + (x.t.due ? "tf-due" : "tf-dim") + '">' + esc(x.p.rhythm.toLowerCase() + " · " + (x.t.due ? "due" : "last " + x.t.txt.toLowerCase())) + "</small></span>" +
          '<span class="tf-bar"><i class="' + (x.t.due ? "tf-bdue" : "") + '" style="width: ' + pc + '%"></i></span></button>';
      }).join("");
      return '<div class="tf-occs"><section class="tf-card tf-occcard" style="--c: var(--hero)"><h3>OCCASIONS · NEXT ' + AHEAD + " DAYS</h3>" + (rows || '<p class="tf-dim">No birthdays or anniversaries in the next ' + AHEAD + " days. They come from Key Dates (Repeats Yearly, Type Birthday or Anniversary).</p>") +
        '<div class="tf-foot">FROM KEY DATES · AGES FROM THE FIRST YEAR</div></section>' +
        '<section class="tf-card" style="--c: var(--personal)"><h3>KEEP IN TOUCH</h3>' + (kitHtml || '<p class="tf-dim">Give someone a rhythm (EDIT → KEEP IN TOUCH) and they show here, fuller as they come due.</p>') +
        '<div class="tf-foot">LOG CONTACT ON THEIR CARD RESETS THE BAR</div></section></div>';
    }
    function draw() {
      tfLoad(false);
      loadDates(false);
      var h = '<div class="tf">' + tabs();
      if (cfg.tab === "lineage") { $("content").innerHTML = h + lin.html() + "</div>"; return; }   /* 2.104: the tree is on this iPad, no bridge needed */
      if (!state.conn || !can()) h += '<p class="tf-msg">' + (state.conn ? "TEN FORWARD keeps its people in Notion. Update the Google bridge to 1.58 and connect Ten Forward. Steps are in the README under <b>TEN FORWARD</b>." : "Connect the bridge to keep people in Notion.") + "</p>";
      if (X.err) h += '<p class="tf-msg">' + esc(X.err.msg) + (X.err.write ? " Your changes are kept on this iPad and sent when it can." : "") + "</p>";
      if (X.q.length && !X.err) h += '<p class="tf-dim tf-small">Saving ' + X.q.length + (X.q.length === 1 ? " change" : " changes") + " to Notion…</p>";
      h += cfg.tab === "occasions" ? occasionsHtml() : crewHtml();
      if (X.data && X.data.url) h += '<p class="tf-dim tf-small">Kept in Notion · <a href="' + esc(X.data.url) + '" target="_blank" rel="noopener">OPEN TEN FORWARD IN NOTION</a></p>';
      $("content").innerHTML = h + "</div>";
    }
    function val(k) { var el = $(fid(k)); return el ? el.value : X.ed.p[k] || ""; }
    function grab() { ["name"].concat(TEXTS).forEach(function (k) { X.ed.p[k] = val(k); }); }   /* the typed text, before a chip redraws the form */
    function clean(p) {
      var out = { id: p.id, name: String(p.name || "").trim().slice(0, 200), circle: CIRCLES.indexOf(p.circle) > -1 ? p.circle : "", rhythm: RHYTHMS[p.rhythm] ? p.rhythm : "", dates: (p.dates || []).slice(0, 12) };
      TEXTS.forEach(function (k) { out[k] = String(p[k] || "").replace(/\r/g, "").trim().slice(0, 2000); });
      return out;
    }
    function tfClick(b) {
      var d = b.dataset;
      if (d.tftab) { cfg.tab = d.tftab; keep(); X.ct = null; if (cfg.tab === "lineage") lin.enter(); render(true); return true; }
      if (d.tfcircle !== undefined) { cfg.circle = d.tfcircle; keep(); render(true); return true; }
      if (d.tfp) { cfg.tab = "crew"; keep(); X.sel = d.tfp; X.ed = null; X.ct = null; X.arm = null; render(true); var m = document.querySelector(".tf-main"); if (m && window.innerWidth < 900) m.scrollIntoView({ block: "start" }); return true; }
      if (d.tfkdnew) { cfg.tab = "crew"; keep(); X.sel = null; X.edN++; X.ed = { isNew: true, p: clean({ id: "tf-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: "", dates: [d.tfkdnew] }) }; render(true); return true; }
      if (d.tfecircle) { grab(); X.ed.p.circle = X.ed.p.circle === d.tfecircle ? "" : d.tfecircle; render(true); return true; }
      if (d.tferhythm !== undefined) { grab(); X.ed.p.rhythm = d.tferhythm; render(true); return true; }
      if (d.tfkd) { grab(); var k = nid(d.tfkd), had = X.ed.p.dates.some(function (x) { return nid(x) === k; }); X.ed.p.dates = had ? X.ed.p.dates.filter(function (x) { return nid(x) !== k; }) : X.ed.p.dates.concat([d.tfkd]); render(true); return true; }
      if (d.tfhow) { X.ct.how = d.tfhow; X.ct.day = ($("tfCDay") || {}).value || X.ct.day; render(true); return true; }
      if (d.tfgave !== undefined) {
        var p = X.sel && person(X.sel); if (!p) return true;
        var ideas = lines(p.ideas), g = ideas.splice(+d.tfgave, 1)[0]; if (!g) return true;
        var np = clean(Object.assign({}, p, { ideas: ideas.join("\n"), given: [new Date().getFullYear() + ": " + g].concat(lines(p.given)).join("\n") }));
        put({ op: "save", person: np }); toast("Moved to GIFTS GIVEN"); render(true); return true;
      }
      if (lin.click(b)) return true;
      var a = d.tfact;
      if (!a) return false;
      if (a === "new") { X.sel = null; X.ct = null; X.arm = null; X.edN++; X.ed = { isNew: true, p: clean({ id: "tf-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: "", dates: [] }) }; render(true); var f = $(fid("name")); if (f) f.focus(); return true; }
      if (a === "edit") { var pe = person(X.sel); if (!pe) return true; X.ct = null; X.arm = null; X.edN++; X.ed = { isNew: false, p: clean(pe) }; render(true); return true; }
      if (a === "cancel") { X.ed = null; X.arm = null; render(true); return true; }
      if (a === "save") {
        grab();
        var sp = clean(X.ed.p);
        if (!sp.name) { toast("A name first"); var fn = $(fid("name")); if (fn) fn.focus(); return true; }
        put({ op: "save", person: sp }); X.sel = sp.id; X.ed = null; X.arm = null; toast("Saved"); render(true); return true;
      }
      if (a === "remove") {
        if (X.arm !== "rm") { grab(); X.arm = "rm"; render(true); return true; }
        put({ op: "remove", id: X.ed.p.id }); X.ed = null; X.sel = null; X.arm = null; toast("Removed (in Notion's trash)"); render(true); return true;
      }
      if (a === "contact") { X.ct = { id: X.sel, how: "Call", day: tfToday() }; render(true); var cn = $("tfCNote"); if (cn) cn.focus(); return true; }
      if (a === "ctcancel") { X.ct = null; render(true); return true; }
      if (a === "ctsave") {
        var day = ($("tfCDay") || {}).value || tfToday(), line = (($("tfCNote") || {}).value || "").replace(/\s+/g, " ").trim().slice(0, 300);
        if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > tfToday()) day = tfToday();
        put({ op: "contact", contact: { id: X.ct.id, day: day, how: X.ct.how, note: line } }); X.ct = null; toast("Contact logged"); render(true); return true;
      }
      return false;
    }
    function head() {
      var ps = people(), today = tfToday(), due = ps.filter(function (p) { var t = touch(p, today); return t && t.due; }).length;
      return { e: "PEOPLE · " + (X.data || X.q.length ? ps.length + " ABOARD" + (due ? " · " + due + " TO BE IN TOUCH WITH" : "") : "NOTION"), t: "TEN FORWARD" };
    }
    /* T7: one part of the snapshot for the Morning Briefing (and ASK): who is due, and the next two weeks' occasions. */
    function brief() {
      if (!can() || !(X.data || X.q.length)) return "";
      var today = tfToday(), due = people().map(function (p) { return { p: p, t: touch(p, today) }; }).filter(function (x) { return x.t && x.t.due; }).sort(function (a, b) { return b.t.r - a.t.r; });
      var occ = occasions(BRIEF_AHEAD);
      if (!due.length && !occ.length) return "";
      return "PEOPLE (TEN FORWARD):\n" + (due.length ? "- Keep in touch, due: " + due.slice(0, 6).map(function (x) { return x.p.name + " (" + x.p.rhythm.toLowerCase() + ", " + (x.p.last ? "last " + x.t.txt.toLowerCase() : "never logged") + ")"; }).join("; ") + "\n" : "") +
        occ.map(function (o) { return "- " + o.n.day + " · " + (o.who ? o.who.name + ": " : "") + o.d.title + " · " + occWords(o.d, o.n) + (o.who ? " · " + giftWord(o.who).toLowerCase() : ""); }).join("\n");
    }
    function onInput(e) {
      if (e.target && e.target.id === "tfFind") { X.find = e.target.value.slice(0, 60); var el = $("tfRows"); if (el) el.innerHTML = rosterRows(); }
    }
    document.addEventListener("input", onInput);
    return { render: draw, head: head, click: function (b) { return state.screen === "tenforward" && tfClick(b); }, load: tfLoad, flush: tfFlush, brief: brief,
      enter: function () { tfLoad(false); loadDates(false); if (cfg.tab === "lineage") lin.enter(); },
      toLineage: function () { cfg.tab = "lineage"; keep(); },
      openCrew: function (id) { cfg.tab = "crew"; keep(); X.sel = id; X.ed = null; X.ct = null; render(true); }, home: function () { cfg.tab = "crew"; keep(); X.sel = null; X.ed = null; X.ct = null; X.arm = null; X.find = ""; } };
  })();
  function renderTenForward() { tfw.render(); }
