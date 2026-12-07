  /* ---------- TEN FORWARD · LINEAGE (2.104, D94): the family tree from a GEDCOM file ----------
     Phase 2 of TEN FORWARD (Timothy's mockup and picks L1 to L10, 3 Dec 2026). The tree comes from Ancestry's GEDCOM
     export, kept as its own file: from the NAS relay's "GED Files" share, where Bridge notices a newer export, or from
     the iPad's Files (L1 C). It is read and kept on this iPad only (L2): never Notion, never the bridge, never Claude,
     never a backup (the file is the backup). A new export shows what changed before it replaces the tree (L3); people
     are matched by the file's own id, then its UID, then name and birth year, so the links survive whichever of them
     Ancestry keeps. THIS IS ME sets the home person (L4); living people show in full (L5). Direct ancestors' births,
     marriages and deaths on today's date join ON THIS DAY on the Bridge (L6 A), never the briefing. Views: TREE,
     DESCENDANTS, PLACES, RESEARCH, IMPORT and FIND (L7). A crew card links to its person in the tree and shows how
     you are related (L8). No ON ANCESTRY link (L9 dropped). A tab inside TEN FORWARD (L10).
     2.105 (G1, G3): TREE is a fan chart (4, 6 or 8 generations, coloured by place, side or found) and a card's FOLLOW
     THIS LINE lays one line across the years.
     tos.lin.v1 = the tree as read (deep store; a droppable copy, read again from the file); tos.lncfg.v1 = { home,
     links, view, focus, fan } (PROFILE SYNC and backups: the same home person and links on both iPads). Names never in
     the repo: tests use invented families. */
  var LS_LIN = "tos.lin.v1", LS_LNCFG = "tos.lncfg.v1";
  var lin = (function () {
    var DIR = "/GED Files", VIEWS = [["tree", "TREE"], ["desc", "DESCENDANTS"], ["places", "PLACES"], ["research", "RESEARCH"], ["import", "IMPORT"]];
    var MONT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var GM = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };
    var EV = { BIRT: "Born", CHR: "Christened", BAPM: "Baptised", DEAT: "Died", BURI: "Buried", CREM: "Cremated", MARR: "Married", DIV: "Divorced", RESI: "Residence",
      CENS: "Census", IMMI: "Arrived", EMIG: "Left", NATU: "Naturalised", OCCU: "Occupation", EDUC: "Education", GRAD: "Graduated", MILI: "Military", _MILT: "Military",
      RETI: "Retired", PROB: "Probate", WILL: "Will", RELI: "Religion", EVEN: "Event", ENGA: "Engaged", ARVL: "Arrived", DPRT: "Departed" };
    var cfg = Object.assign({ home: null, links: {}, view: "tree", focus: null }, lsGet(LS_LNCFG) || {});
    if (!cfg.links || typeof cfg.links !== "object") cfg.links = {};
    if (!VIEWS.some(function (v) { return v[0] === cfg.view; })) cfg.view = "tree";
    var T = null;   /* the tree in use: { file, at, P: {xref: person}, F: {xref: family}, order: [xref] } */
    var X = { sel: null, line: null, find: "", pend: null, nas: null, nasErr: "", busy: false, msg: "", place: null, lk: null };

    function keep() { lsSet(LS_LNCFG, cfg); }

    /* ---- reading a GEDCOM file (5.5.1, as Ancestry writes it) ---- */
    function parse(text) {
      var lines = String(text || "").replace(/^\uFEFF/, "").split(/\r\n|\r|\n/), recs = [], stack = [];
      for (var i = 0; i < lines.length; i++) {
        var m = /^\s*(\d+)\s+(?:(@[^@]+@)\s+)?([A-Za-z0-9_]+)(?: (.*))?$/.exec(lines[i]);
        if (!m) continue;
        var lv = +m[1], node = { t: m[3].toUpperCase(), v: m[4] || "", x: m[2] || "", k: [] };
        if (node.t === "CONC" || node.t === "CONT") { var up = stack[lv - 1]; if (up) up.v += (node.t === "CONT" ? "\n" : "") + node.v; continue; }
        if (lv === 0) { recs.push(node); stack = [node]; continue; }
        var parent = stack[lv - 1]; if (!parent) continue;
        parent.k.push(node); stack[lv] = node; stack.length = lv + 1;
      }
      if (!recs.length || recs[0].t !== "HEAD") throw { code: "not_gedcom" };
      var P = {}, F = {}, order = [];
      function kid(n, t) { for (var j = 0; j < n.k.length; j++) if (n.k[j].t === t) return n.k[j]; return null; }
      function kids(n, t) { return n.k.filter(function (c) { return c.t === t; }); }
      function evOf(n) {
        var out = [];
        n.k.forEach(function (c) {
          if (!EV[c.t]) return;
          var d = kid(c, "DATE"), plc = kid(c, "PLAC"), ty = kid(c, "TYPE");
          out.push([c.t, d ? d.v.trim() : "", plc ? plc.v.trim() : "", (c.t === "EVEN" && ty ? ty.v.trim() + (c.v ? ": " : "") : "") + (c.v && c.v !== "Y" ? c.v.trim() : "")]);
        });
        return out;
      }
      recs.forEach(function (r) {
        if (r.t === "INDI" && r.x) {
          var nm = kid(r, "NAME"), raw = nm ? nm.v : "", gv = nm && kid(nm, "GIVN"), sn = nm && kid(nm, "SURN");
          var g = (gv ? gv.v : raw.replace(/\/.*\/?/, "")).trim(), s = (sn ? sn.v : (/\/([^/]*)\//.exec(raw) || [])[1] || "").trim();
          var sx = kid(r, "SEX"), uid = kid(r, "_UID") || kid(r, "UID");
          P[r.x] = { x: r.x, g: g, s: s, n: (g + " " + s).replace(/\s+/g, " ").trim() || "Unnamed", sex: sx ? sx.v.trim().toUpperCase().charAt(0) : "", ev: evOf(r),
            c: kids(r, "FAMC").map(function (c) { return c.v.trim(); }), f: kids(r, "FAMS").map(function (c) { return c.v.trim(); }),
            u: uid ? uid.v.trim() : "", src: kids(r, "SOUR").length + r.k.reduce(function (a, c) { return a + (EV[c.t] ? kids(c, "SOUR").length : 0); }, 0), nt: kids(r, "NOTE").length };
          order.push(r.x);
        } else if (r.t === "FAM" && r.x) {
          var h = kid(r, "HUSB"), w = kid(r, "WIFE");
          F[r.x] = { x: r.x, h: h ? h.v.trim() : "", w: w ? w.v.trim() : "", ch: kids(r, "CHIL").map(function (c) { return c.v.trim(); }), ev: evOf(r) };
        }
      });
      if (!order.length) throw { code: "no_people" };
      return { P: P, F: F, order: order };
    }

    /* ---- dates ---- */
    function pdate(s) {   /* "4 MAR 1902", "ABT 1812", "BET 1900 AND 1905", "BEF 1900" → { y, m, d, q } */
      s = String(s || "").toUpperCase().trim();
      if (!s) return null;
      var q = (/^(ABT|ABOUT|CIRCA|CA|EST|CAL|BEF|AFT|BET|FROM|TO|INT)\b\.?/.exec(s) || [])[1] || "";
      var m = /(?:(\d{1,2})\s+)?(?:(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\s+)?(\d{3,4})/.exec(s);
      if (!m) return null;
      var y2 = q === "BET" || q === "FROM" ? (/(?:AND|TO)\s+.*?(\d{3,4})\s*$/.exec(s) || [])[1] : null;
      return { y: +m[3], m: m[2] ? GM[m[2]] : 0, d: m[1] && m[2] ? +m[1] : 0, q: q === "ABOUT" || q === "CIRCA" || q === "CA" ? "ABT" : q, y2: y2 ? +y2 : 0 };
    }
    function dword(raw) {
      var d = pdate(raw);
      if (!d) return raw ? String(raw) : "";
      var core = (d.d ? d.d + " " : "") + (d.m ? MONT[d.m - 1] + " " : "") + d.y;
      if (d.q === "ABT" || d.q === "EST" || d.q === "CAL") return "about " + core;
      if (d.q === "BEF") return "before " + core;
      if (d.q === "AFT") return "after " + core;
      if ((d.q === "BET" || d.q === "FROM") && d.y2) return "between " + d.y + " and " + d.y2;
      return core;
    }
    function evYear(e) { var d = pdate(e[1]); return d ? d.y : 0; }
    function first(p, tags) { for (var i = 0; i < tags.length; i++) for (var j = 0; j < p.ev.length; j++) if (p.ev[j][0] === tags[i]) return p.ev[j]; return null; }
    function born(p) { return first(p, ["BIRT", "CHR", "BAPM"]); }
    function died(p) { return first(p, ["DEAT", "BURI", "CREM"]); }
    function byear(p) { var b = born(p); return b ? evYear(b) : 0; }
    function dyear(p) { var dd = died(p); return dd ? evYear(dd) || -1 : 0; }
    function living(p) { var by = byear(p); return !died(p) && (!by || new Date().getFullYear() - by < 105); }
    function span(p) {
      var by = byear(p), dy = dyear(p);
      if (dy) return (by || "?") + " to " + (dy > 0 ? dy : "?");
      if (living(p)) return by ? "b. " + by + " · living" : "living";
      return by ? "b. " + by : "dates unknown";
    }
    function town(where) { return String(where || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 2).join(", "); }

    /* ---- family ---- */
    function parentsOf(x) {
      var p = T && T.P[x]; if (!p) return { fa: null, mo: null };
      for (var i = 0; i < p.c.length; i++) { var f = T.F[p.c[i]]; if (f && (f.h || f.w)) return { fa: T.P[f.h] ? f.h : null, mo: T.P[f.w] ? f.w : null }; }
      return { fa: null, mo: null };
    }
    function spouses(x) {
      var p = T.P[x], out = [];
      p.f.forEach(function (fx) { var f = T.F[fx]; if (!f) return; var o = f.h === x ? f.w : f.h; out.push({ x: T.P[o] ? o : null, fam: f }); });
      return out;
    }
    function children(x) { var out = []; T.P[x].f.forEach(function (fx) { var f = T.F[fx]; if (f) f.ch.forEach(function (c) { if (T.P[c] && out.indexOf(c) < 0) out.push(c); }); }); return out; }
    function siblings(x) {
      var out = [];
      T.P[x].c.forEach(function (fx) { var f = T.F[fx]; if (f) f.ch.forEach(function (c) { if (c !== x && T.P[c] && out.indexOf(c) < 0) out.push(c); }); });
      return out;
    }
    /* every ancestor of x: { xref: { g: generations up, side: "F"|"M" (through the father or the mother) } } */
    function ancestors(x, max) {
      var out = {}, q = [[x, 0, ""]];
      while (q.length) {
        var it = q.shift(), pa = parentsOf(it[0]);
        if (it[1] >= (max || 30)) continue;
        [["fa", "F"], ["mo", "M"]].forEach(function (k) {
          var a = pa[k[0]]; if (!a || out[a] || a === x) return;
          out[a] = { g: it[1] + 1, side: it[2] || k[1] }; q.push([a, it[1] + 1, it[2] || k[1]]);
        });
      }
      return out;
    }
    var REL = null;   /* the home person's ancestors, worked out once per tree and home */
    function homeX() { return T && cfg.home && T.P[cfg.home.x] ? cfg.home.x : null; }
    function homeAnc() { var h = homeX(); if (!h) return {}; if (!REL || REL.h !== h || REL.t !== T) REL = { h: h, t: T, a: ancestors(h) }; return REL.a; }
    function gword(sex, m, f, n) { return sex === "M" ? m : sex === "F" ? f : n; }
    function greats(g, base) { return g <= 1 ? base : g === 2 ? "grand" + base : g === 3 ? "great-grand" + base : ordn(g - 2) + " great-grand" + base; }
    function ordn(n) { var s = n % 100 > 10 && n % 100 < 14 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" })[n % 10] || "th"; return n + s; }
    /* How x is related to the home person, in words ("great-grandmother · maternal", "1st cousin once removed"). */
    function relation(x, blood) {
      var h = homeX(); if (!h || !T.P[x]) return "";
      if (x === h) return "you";
      var p = T.P[x], sx = p.sex, ha = homeAnc();
      if (ha[x]) return greats(ha[x].g, gword(sx, "father", "mother", "parent")) + " · " + (ha[x].side === "F" ? "paternal" : "maternal");
      var xa = ancestors(x);
      if (xa[h]) return greats(xa[h].g, gword(sx, "son", "daughter", "child"));
      var best = null;
      Object.keys(xa).forEach(function (a) { var up = a === h ? 0 : ha[a] && ha[a].g; if (up && (!best || up + xa[a].g < best.u + best.d)) best = { u: up, d: xa[a].g }; });
      if (best) {
        if (best.u === 1 && best.d === 1) return gword(sx, "brother", "sister", "sibling");
        if (best.u === 1) return greats(best.d - 1, gword(sx, "nephew", "niece", "sibling's child"));
        if (best.d === 1) return greats(best.u - 1, gword(sx, "uncle", "aunt", "parent's sibling"));
        var deg = Math.min(best.u, best.d) - 1, rm = Math.abs(best.u - best.d);
        return ordn(deg) + " cousin" + (rm ? " " + (rm === 1 ? "once" : rm === 2 ? "twice" : rm + " times") + " removed" : "");
      }
      if (blood) return "";
      /* married into the family: the spouse of you or of any blood relative */
      var sr = "", sp = spouses(x).filter(function (s) { return s.x && (s.x === h || (sr = relation(s.x, true))); })[0];
      if (sp) return sp.x === h ? gword(sx, "husband", "wife", "spouse") : "spouse of your " + sr.split(" · ")[0];
      return "in the tree";
    }
    /* L8: the person a crew card is linked to, matched again in a new tree (id, then UID, then name and birth year) */
    function keyOf(x) { var p = T.P[x]; return { x: x, u: p.u || "", n: p.n, b: byear(p) }; }
    function findKey(k, tree) {
      tree = tree || T; if (!k || !tree) return null;
      var P = tree.P;
      if (k.x && P[k.x] && lnNorm(P[k.x].n) === lnNorm(k.n)) return k.x;
      if (k.u) for (var i = 0; i < tree.order.length; i++) if (P[tree.order[i]].u === k.u) return tree.order[i];
      var hit = tree.order.filter(function (x) { var q = P[x]; return lnNorm(q.n) === lnNorm(k.n) && (!k.b || byearIn(q) === k.b); });
      return hit.length === 1 ? hit[0] : null;
    }
    function byearIn(p) { var b = first(p, ["BIRT", "CHR", "BAPM"]); return b ? evYear(b) : 0; }
    function lnNorm(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9À-ɏ]+/g, " ").trim(); }
    function linkOf(crewId) { var k = cfg.links[crewId]; return k ? findKey(k) : null; }
    function crewOf(x) { var out = null; Object.keys(cfg.links).forEach(function (id) { if (!out && findKey(cfg.links[id]) === x) out = id; }); return out; }

    /* ---- loading: the NAS share, or a file from Files ---- */
    function nasLook(force) {
      if (!nasConf() || X.nasBusy) return;
      X.nasBusy = true;
      nasList(DIR, force).then(function (l) {
        var geds = l.items.filter(function (x) { return !x.dir && /\.ged$/i.test(x.name); }).sort(function (a, b) { return b.mod - a.mod || a.name.localeCompare(b.name); });
        X.nas = geds[0] || null; X.nasN = geds.length; X.nasErr = geds.length ? "" : "No .ged file in the GED Files share yet.";
      }, function (err) { X.nas = null; X.nasErr = err && err.code === "http_404" ? "The relay has no GED Files share yet (README → TEN FORWARD, Lineage)." : nasErrText(err); })
        .then(function () { X.nasBusy = false; if (state.screen === "tenforward") render(true); });
    }
    function nasNewer() { return !!X.nas && (!T || !T.file || X.nas.mod > (T.file.mod || 0)); }   /* by save time alone: a tree taken from Files is not "older" just for coming from elsewhere */
    function loadNas() {
      var c = nasConf(); if (!c || !X.nas || X.busy) return;
      var f = X.nas; X.busy = true; X.msg = "Reading " + f.name + "…"; render(true);
      fetch(nasBase() + encPath(f.path), { headers: { Authorization: "Bearer " + c.token }, cache: "no-store" })
        .then(function (r) { if (!r.ok) throw { code: "http_" + r.status }; return r.text(); })
        .then(function (txt) { take(txt, { name: f.name, size: f.size, mod: f.mod, from: "nas" }); }, function (err) { X.msg = ""; X.err = nasErrText(err); })
        .then(function () { X.busy = false; render(true); });
    }
    function loadFile(file) {
      if (!file) return;
      X.busy = true; X.msg = "Reading " + file.name + "…"; render(true);
      var rd = new FileReader();
      rd.onload = function () { take(String(rd.result || ""), { name: file.name, size: file.size, mod: file.lastModified || Date.now(), from: "files" }); X.busy = false; render(true); };
      rd.onerror = function () { X.busy = false; X.msg = ""; X.err = "That file couldn't be read."; render(true); };
      rd.readAsText(file);
    }
    /* A file read: the first tree is kept at once; a later one waits for KEEP THE NEW TREE with what changed (L3). */
    function take(txt, file) {
      var t;
      try { t = parse(txt); } catch (e) { X.msg = ""; X.err = e && e.code === "no_people" ? "That file has no people in it." : "That isn't a GEDCOM file (it should start with 0 HEAD). Export it again from Ancestry."; return; }
      t.file = file; t.at = Date.now(); X.err = ""; X.msg = "";
      if (!T) { use(t); X.msg = "Loaded " + t.order.length + " people from " + file.name + "."; cfg.view = "tree"; keep(); return; }
      X.pend = { t: t, d: diff(T, t) }; cfg.view = "import"; keep();
    }
    function sig(p) { return JSON.stringify([p.n, p.sex, p.ev, p.c.length, p.f.length]); }
    function diff(a, b) {
      var add = 0, chg = 0, seen = {}, news = [];
      b.order.forEach(function (x) {
        var k = { x: x, u: b.P[x].u, n: b.P[x].n, b: byearIn(b.P[x]) }, ox = findKey(k, a);
        if (!ox) { add++; if (news.length < 8) news.push(x); return; }
        seen[ox] = 1; if (sig(a.P[ox]) !== sig(b.P[x])) chg++;
      });
      var gone = a.order.filter(function (x) { return !seen[x]; }).length, ids = Object.keys(cfg.links), kept = ids.filter(function (id) { return findKey(cfg.links[id], b); }).length;
      return { add: add, chg: chg, gone: gone, links: [kept, ids.length], home: !cfg.home || !!findKey(cfg.home, b), news: news, n: b.order.length };
    }
    function use(t) {
      T = t; REL = null;
      /* the links and the home person, re-keyed to this tree so the next export matches on its ids too */
      if (cfg.home) { var hx = findKey(cfg.home); if (hx) cfg.home = keyOf(hx); }
      Object.keys(cfg.links).forEach(function (id) { var lx = findKey(cfg.links[id]); if (lx) cfg.links[id] = keyOf(lx); });
      if (cfg.focus && !T.P[cfg.focus]) cfg.focus = null;
      if (X.sel && !T.P[X.sel]) X.sel = null;
      keep();
      lsSet(LS_LIN, { file: t.file, at: t.at, P: t.P, F: t.F, order: t.order });
    }
    (function restore() { var s = lsGet(LS_LIN); if (s && s.P && s.order) T = s; })();

    /* ---- worked out for the screens ---- */
    function gens() { var a = homeAnc(), g = 0; Object.keys(a).forEach(function (k) { if (a[k].g > g) g = a[k].g; }); return g + 1; }
    function fileDay(f) { var d = new Date(f.mod || f.at || Date.now()); return d.getDate() + " " + MON[d.getMonth()]; }
    function placesOf() {   /* direct ancestors' events by place, most first */
      var a = homeAnc(), by = {};
      Object.keys(a).forEach(function (x) {
        var p = T.P[x];
        var evs = p.ev.slice();
        p.f.forEach(function (fx) { var f = T.F[fx]; if (f) f.ev.forEach(function (e) { evs.push(e); }); });
        evs.forEach(function (e) {
          if (!e[2]) return;
          var k = e[2], y = evYear(e), r = by[k] = by[k] || { n: k, c: 0, who: {}, y0: 0, y1: 0, ev: [] };
          r.c++; r.who[x] = 1; if (y) { r.y0 = r.y0 ? Math.min(r.y0, y) : y; r.y1 = Math.max(r.y1, y); }
          if (r.ev.length < 30) r.ev.push([x, e]);
        });
      });
      return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a2, b2) { return b2.c - a2.c || a2.n.localeCompare(b2.n); });
    }
    function research() {   /* direct ancestors first: dead ends, then what's missing */
      var a = homeAnc(), out = [], nowY = new Date().getFullYear();
      Object.keys(a).sort(function (p, q) { return a[p].g - a[q].g; }).forEach(function (x) {
        var p = T.P[x], pa = parentsOf(x), b = born(p), why = [];
        if (!pa.fa && !pa.mo) why.push(["DEAD END", "chrome-d", "No parents in the tree yet"]);
        else if (!pa.fa || !pa.mo) why.push(["ONE PARENT", "chrome-d", "Only the " + (pa.fa ? "father" : "mother") + " is in the tree"]);
        if (!b || !b[1]) why.push(["NO BIRTH DATE", "warn", "Born when?"]);
        else if (!b[2]) why.push(["NO BIRTH PLACE", "warn", "Born " + dword(b[1]) + ", place blank"]);
        var by = byear(p);
        if (!died(p) && by && nowY - by >= 105) why.push(["NO DEATH", "dim", "Would be " + (nowY - by) + " today: add when and where they died"]);
        if (!p.src) why.push(["NO SOURCE", "chrome-c", "Nothing cited yet"]);
        why.forEach(function (w) { out.push({ x: x, k: w[0], c: w[1], t: greats(a[x].g, gword(p.sex, "father", "mother", "parent")) + " · " + w[2], g: a[x].g }); });
      });
      return out;
    }
    /* L6 A: direct ancestors' births, marriages and deaths on this date (exact days only) */
    function today() {
      if (!T || !homeX()) return [];
      var now = new Date(), m = now.getMonth() + 1, d = now.getDate(), a = homeAnc(), out = [], famSeen = {};
      function hit(e) { var p = pdate(e[1]); return p && !p.q && p.m === m && p.d === d ? p : null; }
      Object.keys(a).forEach(function (x) {
        var p = T.P[x];
        p.ev.forEach(function (e) {
          if (["BIRT", "DEAT"].indexOf(e[0]) < 0) return;
          var h = hit(e); if (!h) return;
          out.push({ y: h.y, x: x, t: p.n + (e[0] === "BIRT" ? " born" : " died") + (e[2] ? ", " + town(e[2]) : "") + " · " + relation(x).split(" · ")[0] });
        });
        p.f.forEach(function (fx) {
          var f = T.F[fx]; if (!f || famSeen[fx]) return; famSeen[fx] = 1;
          f.ev.forEach(function (e) {
            if (e[0] !== "MARR") return; var h = hit(e); if (!h) return;
            var o = f.h === x ? f.w : f.h, on = T.P[o] ? T.P[o].n : "";
            out.push({ y: h.y, x: x, t: p.n + (on ? " and " + on : "") + " married" + (e[2] ? ", " + town(e[2]) : "") });
          });
        });
      });
      return out.sort(function (p, q) { return p.y - q.y; }).slice(0, 4);
    }

    /* ---- drawing ---- */
    /* Before THIS IS ME: everyone in the tree, A to Z, so there is someone to tap (2.104.1; 2.104.0 showed only words) */
    function everyoneHtml() {
      var all = T.order.slice().sort(function (a, b) { return T.P[a].n.localeCompare(T.P[b].n); }), MAX = 400;
      return '<div class="ln-empty"><p>Who are you in this tree? Tap your name below (or type it in <b>FIND IN TREE</b>), then tap <b>THIS IS ME</b> on your card.</p><p class="tf-dim tf-small">Relationships, the chart and ON THIS DAY all start from you.</p></div>' +
        '<section class="ln-list"><h3>EVERYONE · ' + all.length + "</h3>" + all.slice(0, MAX).map(function (x) {
          var ep = T.P[x], b = born(ep); return '<button type="button" class="ln-row" data-lnp="' + esc(x) + '"><b>' + esc(ep.n) + "</b><small>" + esc([span(ep), b && b[2] ? town(b[2]) : ""].filter(Boolean).join(" · ")) + "</small></button>";
        }).join("") + (all.length > MAX ? '<p class="tf-dim tf-small">The first ' + MAX + " by name: FIND IN TREE reaches everyone.</p>" : "") + "</section>";
    }
    /* ---- G1 (2.105): the fan. The centre person in the middle, each ring one generation out; slot k's father is 2k,
       its mother 2k+1 (Ahnentafel), so the father's side fills the left half. Every slot is drawn: the empty ones
       are where the research is. 4, 6 or 8 rings; coloured by country of birth, by side or by found. ---- */
    var FAN_N = [4, 6, 8], FAN_BY = [["place", "PLACE"], ["side", "SIDE"], ["found", "FOUND"]];
    var PLACE_C = ["--hero", "--personal", "--chrome-c", "--chrome-d", "--chrome-a", "--chrome-b", "--water", "--hobby"];
    var US = "alabama|alaska|arizona|arkansas|california|colorado|connecticut|delaware|florida|georgia|hawaii|idaho|illinois|indiana|iowa|kansas|kentucky|louisiana|maine|maryland|massachusetts|michigan|minnesota|mississippi|missouri|montana|nebraska|nevada|new hampshire|new jersey|new mexico|new york|north carolina|north dakota|ohio|oklahoma|oregon|pennsylvania|rhode island|south carolina|south dakota|tennessee|texas|utah|vermont|virginia|washington|west virginia|wisconsin|wyoming|district of columbia".split("|");
    function fanCfg() { var c = cfg.fan || {}; return { n: FAN_N.indexOf(c.n) > -1 ? c.n : 6, by: FAN_BY.some(function (v) { return v[0] === c.by; }) ? c.by : "place" }; }
    function country(p) {
      var b = born(p), w = b && b[2] ? b[2] : "";
      if (!w) p.ev.some(function (e) { return e[2] ? (w = e[2]) : false; });
      var parts = String(w).split(",").map(function (v) { return v.trim(); }).filter(Boolean), last = parts.length ? parts[parts.length - 1] : "", lo = last.toLowerCase().replace(/\./g, "");
      if (!last) return "";
      if (/^(usa|us|united states( of america)?|america)$/.test(lo) || US.indexOf(lo) > -1) return "USA";
      return last;
    }
    function fanSlots(f, n) { var sl = [null, f]; for (var k = 1; k < (1 << n); k++) { var pa = sl[k] ? parentsOf(sl[k]) : { fa: null, mo: null }; sl[2 * k] = pa.fa; sl[2 * k + 1] = pa.mo; } return sl; }
    function fanRadii(n) { var w = 360 / (n <= 4 ? n + 1 : 5 + (n - 4) * 0.55), r = [0, w]; for (var g = 1; g <= n; g++) r.push(r[g] + (g <= 4 ? w : w * 0.55)); return r; }
    function genWord(g) { return g === 1 ? "PARENTS" : g === 2 ? "GRANDPARENTS" : g === 3 ? "GREAT-GRANDPARENTS" : (ordn(g - 2) + " GREAT").toUpperCase(); }
    function fit(cands, max) { for (var i = 0; i < cands.length; i++) if (cands[i] && cands[i].length <= max) return cands[i]; var l = cands[cands.length - 1] || ""; return max >= 3 ? l.slice(0, max - 1) + "." : ""; }
    function treeHtml() {
      var f = cfg.focus && T.P[cfg.focus] ? cfg.focus : homeX();
      if (!f) return everyoneHtml();
      var fc = fanCfg(), n = fc.n, sl = fanSlots(f, n), R = fanRadii(n), CX = 370, CY = 366, h = homeX();
      var cnt = {}, cmap = {}, legend = [];
      if (fc.by === "place") {
        for (var k0 = 1; k0 < (1 << (n + 1)); k0++) if (sl[k0]) { var cn = country(T.P[sl[k0]]); if (cn) cnt[cn] = (cnt[cn] || 0) + 1; }
        Object.keys(cnt).sort(function (a2, b2) { return cnt[b2] - cnt[a2] || a2.localeCompare(b2); }).forEach(function (c, i) { cmap[c] = i < PLACE_C.length ? "var(" + PLACE_C[i] + ")" : "var(--fg)"; if (i < PLACE_C.length) legend.push([c, cmap[c]]); });
        if (Object.keys(cnt).length > PLACE_C.length) legend.push(["elsewhere", "var(--fg)"]);
        for (var k1 = 1; k1 < (1 << (n + 1)); k1++) if (sl[k1] && !country(T.P[sl[k1]])) { legend.push(["place not recorded", "var(--dim)"]); break; }
      } else legend = fc.by === "side" ? [["father's side", "var(--chrome-d)"], ["mother's side", "var(--chrome-c)"]] : [["found", "var(--personal)"]];
      function pt(r, a) { return [(CX + r * Math.cos(a * Math.PI / 180)).toFixed(1), (CY + r * Math.sin(a * Math.PI / 180)).toFixed(1)]; }
      var svg = "", txt = "";
      for (var g = 1; g <= n; g++) {
        var cnum = 1 << g, r0 = R[g], r1 = R[g + 1], rm = (r0 + r1) / 2, step = 180 / cnum;
        for (var i = 0; i < cnum; i++) {
          var k = cnum + i, x = sl[k], a0 = 180 + i * step, a1 = a0 + step, am = a0 + step / 2;
          var q1 = pt(r1, a0), q2 = pt(r1, a1), q3 = pt(r0, a1), q4 = pt(r0, a0);
          var d = "M" + q1 + " A" + r1 + " " + r1 + " 0 0 1 " + q2 + " L" + q3 + " A" + r0 + " " + r0 + " 0 0 0 " + q4 + " Z";
          if (!x) { svg += '<path class="ln-wgap" d="' + d + '"></path>'; continue; }
          var q = T.P[x], fill = fc.by === "side" ? (i < cnum / 2 ? "var(--chrome-d)" : "var(--chrome-c)") : fc.by === "found" ? "var(--personal)" : country(q) ? cmap[country(q)] || "var(--fg)" : "var(--dim)";
          var lab = q.n + " · " + span(q) + (h ? " · " + (relation(x) || "in the tree") : "");
          svg += '<path class="ln-w' + (X.sel === x ? " ln-wsel" : "") + '" d="' + d + '" style="fill: ' + fill + '" data-lnw="' + esc(x) + '" tabindex="0" role="button" aria-label="' + esc(lab) + '"><title>' + esc(lab) + "</title></path>";
          var tang = g <= 2, fs = g === 1 ? 13 : g === 2 ? 12 : g === 3 ? 11 : g === 4 ? 10 : 9, arc = Math.PI * rm * step / 180;
          var room = tang ? arc * 0.86 : r1 - r0 - 8, max = Math.floor(room / (fs * 0.5));
          if ((tang ? r1 - r0 : arc) < fs + 3 || max < 3) continue;
          var word = fit(tang ? [q.n, (q.g.split(" ")[0] + " " + q.s).trim(), q.s || q.g] : [q.s || q.g, (q.g.split(" ")[0] || "").trim()], max).toUpperCase();
          var c = pt(rm, am), rot = tang ? am + 90 : am < 270 ? am - 180 : am;
          txt += '<text class="ln-wt" x="' + c[0] + '" y="' + c[1] + '" transform="rotate(' + rot.toFixed(1) + " " + c[0] + " " + c[1] + ')" style="font-size: ' + fs + 'px">' + esc(word) + "</text>";
        }
      }
      var hc = pt(R[1], 180), hd = pt(R[1], 360), fp = T.P[f];
      svg = '<path class="ln-w ln-wc' + (X.sel === f ? " ln-wsel" : "") + '" d="M' + hc + " A" + R[1] + " " + R[1] + " 0 0 1 " + hd + ' Z" data-lnw="' + esc(f) + '" tabindex="0" role="button" aria-label="' + esc(fp.n) + '"><title>' + esc(fp.n) + "</title></path>" + svg;
      var cfs = n === 8 ? 12 : 14, cw = Math.floor(R[1] * 1.7 / (cfs * 0.5));
      txt += '<text class="ln-wt" x="' + CX + '" y="' + (CY - R[1] * 0.52) + '" style="font-size: ' + cfs + 'px">' + esc(fit([fp.g.split(" ")[0] || fp.n], cw).toUpperCase()) + "</text>" +
        '<text class="ln-wt" x="' + CX + '" y="' + (CY - R[1] * 0.52 + cfs + 2) + '" style="font-size: ' + cfs + 'px">' + esc(fit([fp.s], cw).toUpperCase()) + "</text>";
      var strip = "", further = 0, anc = ancestors(f);
      Object.keys(anc).forEach(function (a3) { if (anc[a3].g > n) further++; });
      for (var g2 = 1; g2 <= n; g2++) {
        var tot = 1 << g2, got = 0; for (var k2 = tot; k2 < 2 * tot; k2++) if (sl[k2]) got++;
        strip += '<div class="ln-fg"><b>' + genWord(g2) + '</b><span class="ln-fgbar"><i style="width: ' + Math.round(got / tot * 100) + "%" + (got === tot ? "; background: var(--personal)" : "") + '"></i></span><span>' + got + " / " + tot + "</span></div>";
      }
      var pill = function (attr, v, t, on) { return '<button type="button" class="chip sm tf-chip" ' + attr + '="' + v + '" aria-pressed="' + on + '">' + t + "</button>"; };
      return '<section class="ln-fanbox">' +
        '<div class="ln-fanbar"><span class="tf-lab">' + (f === h ? "YOU AT THE CENTRE" : "CENTRED ON " + esc(fp.n.toUpperCase())) + "</span>" +
        (f !== h && h ? '<button type="button" class="tf-mini" data-lnact="home">BACK TO YOU</button>' : "") +
        '<span class="ln-fansp"></span><span class="tf-lab">GENERATIONS</span><div class="tf-circles">' + FAN_N.map(function (v) { return pill("data-lnfan", v, v, fc.n === v); }).join("") + "</div>" +
        '<span class="tf-lab">COLOUR BY</span><div class="tf-circles">' + FAN_BY.map(function (v) { return pill("data-lnby", v[0], v[1], fc.by === v[0]); }).join("") + "</div></div>" +
        '<svg class="ln-fan" viewBox="0 0 740 372" role="group" aria-label="Fan chart: ' + esc(fp.n) + ' at the centre, father\'s side on the left">' + svg + txt + "</svg>" +
        '<div class="ln-leg">' + legend.map(function (l) { return '<span><i style="background: ' + l[1] + '"></i>' + esc(l[0]) + "</span>"; }).join("") + '<span><i class="ln-legap"></i>not found yet</span></div>' +
        '<p class="tf-dim tf-small">Tap a wedge for their card; tap it again to put them at the centre. Father\'s side on the left, mother\'s on the right.' +
        (further ? " " + further + (further === 1 ? " more ancestor goes" : " more ancestors go") + " further back than these rings." : "") + "</p>" +
        '<div class="ln-fgs"><h3>FOUND, GENERATION BY GENERATION</h3>' + strip + "</div></section>";
    }
    /* ---- G3 (2.105): FOLLOW THIS LINE. From you up to the person on the card, then on up their own line (the parent
       who shares their surname, else the father, else the mother), each life as a bar across the years. ---- */
    var BANDS = [["REVOLUTION", 1775, 1783], ["WAR OF 1812", 1812, 1815], ["CIVIL WAR", 1861, 1865], ["GREAT WAR", 1914, 1918], ["DEPRESSION", 1929, 1939], ["WORLD WAR II", 1939, 1945], ["MOON LANDING", 1969, 1969]];
    function pathUp(from, to) {
      var seen = {}, q = [[from]];
      while (q.length) {
        var path = q.shift(), y = path[path.length - 1]; if (y === to) return path; if (seen[y] || path.length > 40) continue; seen[y] = 1;
        var pa = parentsOf(y); [pa.fa, pa.mo].forEach(function (z) { if (z) q.push(path.concat([z])); });
      }
      return null;
    }
    function lineOf(x) {
      var h = homeX(), down = h && h !== x ? pathUp(h, x) : null, chain = down || [x], cur = x, guard = 0;
      while (guard++ < 40) {
        var pa = parentsOf(cur), p = T.P[cur], nx = null;
        [pa.fa, pa.mo].forEach(function (z) { if (!nx && z && p.s && lnNorm(T.P[z].s) === lnNorm(p.s)) nx = z; });
        nx = nx || pa.fa || pa.mo; if (!nx || chain.indexOf(nx) > -1) break;
        chain.push(nx); cur = nx;
      }
      return chain;
    }
    function lineHtml(x) {
      var ch = lineOf(x), now = new Date().getFullYear(), h = homeX(), q = T.P[x], top = T.P[ch[ch.length - 1]];
      var ys = ch.map(function (y) { return byear(T.P[y]); }).filter(Boolean), y0 = Math.floor((Math.min.apply(null, ys.length ? ys : [now - 100]) - 8) / 25) * 25, y1 = now + 5, sp = y1 - y0;
      var pc = function (y) { return ((y - y0) / sp * 100).toFixed(2) + "%"; }, step = sp > 150 ? 50 : 25, ticks = "";
      for (var t = Math.ceil(y0 / step) * step; t <= y1; t += step) ticks += '<span style="left: ' + pc(t) + '">' + t + "</span>";
      var bl = BANDS.filter(function (b) { return b[2] >= y0; });
      var bands = bl.map(function (b) { return '<div class="ln-lband" style="left: ' + pc(b[1]) + "; width: calc(" + ((b[2] - b[1] + 1) / sp * 100).toFixed(2) + '% + 2px)"></div>'; }).join("");
      var blabs = bl.map(function (b, i) { return '<span class="' + (i % 2 ? "ln-lbl2" : "") + '" style="left: ' + pc(b[1]) + '">' + b[0] + "</span>"; }).join("");   /* under the lives, on two alternating lines so neighbours don't collide */
      var rows = ch.map(function (y) {
        var p = T.P[y], b = byear(p), dd = dyear(p), liv = living(p), e = dd > 0 ? dd : liv ? now : b ? Math.min(now, b + 60) : 0, bpd = born(p) && pdate(born(p)[1]);
        var lbl = (b ? (bpd && bpd.q ? "about " : "") + b : "?") + (dd > 0 ? " to " + dd : liv ? " to now" : ", death not recorded");
        return '<div class="ln-lrow"><button type="button" class="ln-lwho" data-lnp="' + esc(y) + '"><small>' + esc((y === h ? "you" : relation(y) || "in the tree").split(" · ")[0].toUpperCase()) + "</small><b>" + esc(p.n.toUpperCase()) + "</b></button>" +
          '<div class="ln-ltrack">' + (b ? '<div class="ln-lbar' + (liv ? " ln-lliv" : dd > 0 ? "" : " ln-lunk") + '" style="left: ' + pc(b) + "; width: " + ((e - b) / sp * 100).toFixed(2) + '%"><span>' + esc(lbl) + "</span></div>" : '<span class="tf-dim tf-small ln-lnone">dates not in the tree</span>') + "</div></div>";
      }).join("");
      var notes = [];
      if (h && ch.indexOf(h) > -1 && byear(T.P[h])) {
        var hby = byear(T.P[h]), alive = ch.filter(function (y) { var p = T.P[y], b = byear(p), dd = dyear(p); return b && b <= hby && (dd > 0 ? dd >= hby : living(p)); });
        var eldest = alive[alive.length - 1];
        if (alive.length >= 3 && eldest !== h) notes.push(T.P[eldest].n + " was " + (hby - byear(T.P[eldest])) + " when you were born: " + alive.length + " generations alive at once in " + hby + ".");
      }
      for (var i = ch.length - 1; i > 0 && notes.length < 2; i--) {
        var ca = country(T.P[ch[i]]), cb = country(T.P[ch[i - 1]]);
        if (ca && cb && ca !== cb) { notes.push("The line moved from " + ca + " to " + cb + ": " + T.P[ch[i]].n + " was born in " + ca + ", " + T.P[ch[i - 1]].n + " in " + cb + "."); break; }
      }
      var tpa = parentsOf(ch[ch.length - 1]), tb = born(top), tq = tb && pdate(tb[1]);
      notes.push("The line stops at " + top.n + (byear(top) ? " (b. " + (tq && tq.q ? "about " : "") + byear(top) + ")" : "") + ": " + (tpa.fa || tpa.mo ? "one parent in the tree, no further line." : "no parents in the tree yet, the next research step on this line."));
      return '<section class="ln-line"><div class="ln-fanbar"><span class="tf-lab">THE ' + esc((q.s || q.g).toUpperCase()) + " LINE · " + ch.length + " GENERATIONS · " + esc(T.P[ch[0]].n.toUpperCase()) + " TO " + esc(top.n.toUpperCase()) + "</span>" +
        '<span class="ln-fansp"></span><button type="button" class="tf-mini" data-lnact="unline">BACK TO THE TREE</button></div>' +
        '<div class="ln-lax">' + ticks + "</div>" +
        '<div class="ln-lrows"><div class="ln-lbands">' + bands + "</div>" + rows + "</div>" +
        '<div class="ln-lbls">' + blabs + "</div>" +
        '<div class="ln-lnotes">' + notes.map(function (t2) { return "<p>" + esc(t2) + "</p>"; }).join("") + "</div></section>";
    }
    function chips(list) { return list.length ? list.map(function (x) { return '<button type="button" class="chip sm tf-chip" data-lnp="' + esc(x) + '">' + esc(T.P[x].n) + " · " + esc(span(T.P[x])) + "</button>"; }).join("") : '<span class="tf-dim tf-small">None in the tree</span>'; }
    function personHtml(x) {
      var p = T.P[x], rel = relation(x), b = born(p), d = died(p), pa = parentsOf(x), sp = spouses(x), kids = children(x), sib = siblings(x), crew = crewOf(x);
      var facts = [["BORN", b ? [dword(b[1]), b[2]].filter(Boolean).join(" · ") : ""], ["DIED", d ? (d[0] === "BURI" ? "buried " : "") + [dword(d[1]), d[2]].filter(Boolean).join(" · ") : living(p) ? "living" : ""]]
        .concat(sp.map(function (s) { var m = first(s.fam, ["MARR"]); return ["MARRIED", [m && dword(m[1]), s.x ? T.P[s.x].n : "", m && m[2] ? town(m[2]) : ""].filter(Boolean).join(" · ") || "spouse unknown"]; }));
      var life = p.ev.filter(function (e) { return ["BIRT", "DEAT", "BURI", "CHR", "BAPM", "CREM"].indexOf(e[0]) < 0; }).map(function (e) { return { y: evYear(e), e: e }; })
        .sort(function (a2, b2) { return (a2.y || 9999) - (b2.y || 9999); }).slice(0, 12);
      return '<section class="ln-person" style="--c: var(--' + (homeAnc()[x] ? (homeAnc()[x].side === "F" ? "chrome-d" : "chrome-c") : "hero") + ')">' +
        '<div class="tf-lab">' + esc((rel || "IN THE TREE").toUpperCase()) + "</div><h2>" + esc(p.n.toUpperCase()) + "</h2>" +
        '<div class="tf-dim">' + esc(span(p)) + (p.sex ? " · " + (p.sex === "M" ? "male" : p.sex === "F" ? "female" : "") : "") + "</div>" +
        '<dl class="ln-facts">' + facts.filter(function (f) { return f[1]; }).map(function (f) { return "<dt>" + f[0] + "</dt><dd>" + esc(f[1]) + "</dd>"; }).join("") + "</dl>" +
        (life.length ? '<h3>LIFE IN EVENTS</h3><div class="ln-life">' + life.map(function (l) {
          return '<div><b>' + (l.y || "") + "</b><span>" + esc([EV[l.e[0]] || l.e[0], l.e[3], l.e[2] ? town(l.e[2]) : "", l.y ? "" : dword(l.e[1])].filter(Boolean).join(" · ")) + "</span></div>";
        }).join("") + "</div>" : "") +
        "<h3>FAMILY</h3>" +
        '<div class="ln-fam"><span class="tf-lab">PARENTS</span><div class="tf-circles">' + chips([pa.fa, pa.mo].filter(Boolean)) + "</div>" +
        (sib.length ? '<span class="tf-lab">BROTHERS AND SISTERS</span><div class="tf-circles">' + chips(sib) + "</div>" : "") +
        (sp.some(function (s) { return s.x; }) ? '<span class="tf-lab">SPOUSES</span><div class="tf-circles">' + chips(sp.map(function (s) { return s.x; }).filter(Boolean)) + "</div>" : "") +
        '<span class="tf-lab">CHILDREN</span><div class="tf-circles">' + chips(kids) + "</div></div>" +
        '<div class="tf-foot">' + p.src + (p.src === 1 ? " SOURCE" : " SOURCES") + (p.nt ? " · " + p.nt + (p.nt === 1 ? " NOTE" : " NOTES") : "") + (crew ? " · ON CREW" : "") + "</div>" +
        '<div class="tf-acts"><button type="button" class="tf-btn tf-go" data-lnact="centre">CENTRE TREE</button><button type="button" class="tf-btn" data-lnact="line">FOLLOW THIS LINE</button>' +
        (homeX() === x ? "" : '<button type="button" class="tf-btn" data-lnact="me">THIS IS ME</button>') +
        (crew ? '<button type="button" class="tf-btn" data-lncrew="' + esc(crew) + '">CREW CARD</button>' : "") + "</div></section>";
    }
    function descHtml() {
      var f = cfg.focus && T.P[cfg.focus] ? cfg.focus : homeX() || X.sel;
      if (!f) return '<div class="ln-empty"><p>Choose someone (FIND IN TREE), then DESCENDANTS lists their children, grandchildren and on down.</p></div>';
      var rows = [], n = 0;
      (function walk(x, depth) {
        if (n > 400 || depth > 6) return; n++;
        var p = T.P[x], sp = spouses(x).map(function (s) { return s.x ? T.P[s.x].n : ""; }).filter(Boolean);
        rows.push('<button type="button" class="ln-row" style="--d: ' + depth + '" data-lnp="' + esc(x) + '"><b>' + esc(p.n) + "</b><small>" + esc(span(p) + (sp.length ? " · with " + sp.join(", ") : "")) + "</small></button>");
        children(x).sort(function (a2, b2) { return (byear(T.P[a2]) || 9999) - (byear(T.P[b2]) || 9999); }).forEach(function (c) { walk(c, depth + 1); });
      })(f, 0);
      return '<section class="ln-list"><h3>DESCENDANTS OF ' + esc(T.P[f].n.toUpperCase()) + "</h3>" + rows.join("") + (n > 400 ? '<p class="tf-dim tf-small">The first 400 shown.</p>' : "") + "</section>";
    }
    function placesHtml() {
      if (!homeX()) return '<div class="ln-empty"><p>PLACES lists where your direct ancestors were born, married, lived and died. Set yourself first with <b>THIS IS ME</b>.</p></div>';
      var pls = placesOf(), top = pls[0] ? pls[0].c : 1;
      if (!pls.length) return '<div class="ln-empty"><p>No places on your direct ancestors yet.</p></div>';
      return '<section class="ln-list"><h3>ANCESTRAL PLACES · ' + pls.length + "</h3>" + pls.slice(0, 40).map(function (r, i) {
        var open = X.place === r.n, nw = Object.keys(r.who).length;
        return '<div class="ln-pl"><button type="button" class="ln-row" data-lnplace="' + i + '" aria-expanded="' + open + '"><b>' + esc(r.n.toUpperCase()) + "</b><small>" + r.c + (r.c === 1 ? " event · " : " events · ") + nw + (nw === 1 ? " person" : " people") + (r.y0 ? " · " + (r.y0 === r.y1 ? r.y0 : r.y0 + " to " + r.y1) : "") + "</small>" +
          '<span class="tf-bar"><i style="width: ' + Math.max(4, Math.round(r.c / top * 100)) + '%"></i></span></button>' +
          (open ? '<div class="ln-plx">' + r.ev.map(function (it) { return '<button type="button" class="ln-row" data-lnp="' + esc(it[0]) + '"><b>' + esc(T.P[it[0]].n) + "</b><small>" + esc((EV[it[1][0]] || it[1][0]) + (it[1][1] ? " · " + dword(it[1][1]) : "")) + "</small></button>"; }).join("") +
            '<a class="tf-a" href="https://maps.apple.com/?q=' + encodeURIComponent(r.n) + '" target="_blank" rel="noopener">MAPS ›</a></div>' : "") + "</div>";
      }).join("") + "</section>";
    }
    function researchHtml() {
      if (!homeX()) return '<div class="ln-empty"><p>RESEARCH lists where your direct line stops and what is missing. Set yourself first with <b>THIS IS ME</b>.</p></div>';
      var r = research(), cnt = {};
      r.forEach(function (x) { cnt[x.k] = (cnt[x.k] || 0) + 1; });
      return '<section class="ln-list"><h3>RESEARCH · YOUR DIRECT LINE</h3><div class="tf-foot">' + Object.keys(cnt).map(function (k) { return k + " " + cnt[k]; }).join(" · ") + "</div>" +
        (r.length ? r.slice(0, 80).map(function (x) {
          return '<button type="button" class="ln-row" data-lnp="' + esc(x.x) + '"><b>' + esc(T.P[x.x].n.toUpperCase()) + ' <span class="ln-k" style="--c: var(--' + x.c + ')">' + x.k + "</span></b><small>" + esc(x.t) + "</small></button>";
        }).join("") : '<p class="tf-dim">Nothing missing on your direct line. Remarkable.</p>') + "</section>";
    }
    function importHtml() {
      var h = '<div class="ln-imp">';
      h += '<section class="tf-card" style="--c: var(--hero)"><h3>THE GEDCOM FILE</h3>' +
        (T && T.file ? '<p class="tf-p">In use: <b>' + esc(T.file.name) + "</b> · " + T.order.length + " people · " + (T.file.from === "nas" ? "from the NAS" : "from Files") + ", saved " + esc(fileDay(T.file)) + "</p>" : '<p class="tf-p">No tree loaded on this iPad yet.</p>') +
        '<span class="tf-lab">FROM THE NAS · THE GED FILES SHARE</span>' +
        (!nasConf() ? '<p class="tf-dim tf-small">The NAS relay isn\'t set up on this iPad (SYSTEMS → NAS RELAY).</p>' :
          X.nas ? '<p class="tf-p">' + esc(X.nas.name) + " · " + (X.nas.size >= 1e6 ? (X.nas.size / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(X.nas.size / 1e3)) + " KB") + " · saved " + esc(fileDay(X.nas)) + "</p>" +
            (nasNewer() ? '<p class="ln-new">' + (T ? "NEWER THAN WHAT IS LOADED" : "READY TO LOAD") + '</p><button type="button" class="tf-btn tf-go" data-lnact="nas">LOAD THIS EXPORT</button>' : '<p class="tf-dim tf-small">The tree in use is this file.</p>') :
          '<p class="tf-dim tf-small">' + esc(X.nasBusy ? "Looking…" : X.nasErr || "Looking…") + '</p><button type="button" class="tf-btn" data-lnact="look">LOOK AGAIN</button>') +
        '<span class="tf-lab">OR FROM THE IPAD\'S FILES</span><label class="tf-btn" for="lnFile">CHOOSE A FILE</label>' +
        '<div class="tf-foot">THE TREE STAYS ON THIS IPAD · NEVER IN NOTION OR SENT ANYWHERE</div></section>';
      if (X.pend) {
        var d = X.pend.d;
        h += '<section class="tf-card" style="--c: var(--personal)"><h3>WHAT CHANGED</h3><div class="tf-lab">' + esc(X.pend.t.file.name.toUpperCase()) + " AGAINST THE TREE IN USE</div>" +
          [["+" + d.add, "people added", "personal"], [d.chg, "people with new or changed facts", "hero"], [d.gone, "people gone", "dim"], [d.links[0] + "/" + d.links[1], "crew links kept", "chrome-c"]].map(function (r) {
            return '<div class="ln-chg"><b style="color: var(--' + r[2] + ')">' + r[0] + "</b><span>" + r[1] + "</span></div>";
          }).join("") + (d.home ? "" : '<p class="tf-msg">You (the home person) weren\'t found in the new file. Set THIS IS ME again after keeping it.</p>') +
          (d.news.length ? '<span class="tf-lab">NEW SINCE LAST TIME</span>' + d.news.map(function (x) { var q = X.pend.t.P[x]; return '<div class="tf-p">◆ ' + esc(q.n) + " · " + esc(span(q)) + "</div>"; }).join("") : "") +
          '<div class="tf-acts"><button type="button" class="tf-btn tf-go" data-lnact="keepnew">KEEP THE NEW TREE</button><button type="button" class="tf-btn" data-lnact="keepold">KEEP THE OLD</button></div></section>';
      }
      h += '<section class="tf-card" style="--c: var(--chrome-b)"><h3>A FRESH EXPORT FROM ANCESTRY</h3><ol class="ln-steps"><li>Open the tree, then <b>Tree Settings</b></li><li><b>Export tree</b>, and wait while it is made</li><li><b>Download your GEDCOM file</b></li><li>Save it in the GED Files folder on the NAS, or keep it in Files and use CHOOSE A FILE</li></ol>' +
        '<div class="tf-foot">STEPS ARE IN THE README UNDER TEN FORWARD</div></section>';
      return h + "</div>";
    }
    function findHtml() {
      var q = lnNorm(X.find), out = [];
      if (q.length < 2) return "";
      for (var i = 0; i < T.order.length && out.length < 60; i++) {
        var p = T.P[T.order[i]], hay = lnNorm(p.n + " " + byear(p) + " " + p.ev.map(function (e) { return e[2]; }).join(" "));
        if (q.split(" ").every(function (w) { return hay.indexOf(w) > -1; })) out.push(T.order[i]);
      }
      return '<section class="ln-list"><h3>FOUND · ' + out.length + (out.length === 60 ? "+" : "") + "</h3>" + (out.length ? out.map(function (x) {
        var fp = T.P[x], b = born(fp); return '<button type="button" class="ln-row" data-lnp="' + esc(x) + '"><b>' + esc(fp.n) + "</b><small>" + esc([span(fp), b && b[2] ? town(b[2]) : "", relation(x)].filter(Boolean).join(" · ")) + "</small></button>";
      }).join("") : '<p class="tf-dim">Nobody in the tree matches.</p>') + "</section>";
    }
    function mainHtml() { return X.find && lnNorm(X.find).length > 1 ? findHtml() : X.line && T.P[X.line] ? lineHtml(X.line) : cfg.view === "desc" ? descHtml() : cfg.view === "places" ? placesHtml() : cfg.view === "research" ? researchHtml() : treeHtml(); }
    function lnHtml() {
      var h = '<div class="ln-wrap">';
      h += '<div class="ln-bar"><div class="tf-circles">' + VIEWS.map(function (v) { return '<button type="button" class="chip sm tf-chip" data-lnview="' + v[0] + '" aria-pressed="' + (cfg.view === v[0] && !X.find) + '">' + v[1] + "</button>"; }).join("") + "</div>" +
        (T ? '<label class="tf-lab" for="lnFind">FIND IN TREE</label><input id="lnFind" type="search" autocomplete="off" placeholder="Name, place, year" value="' + esc(X.find) + '">' : "") + "</div>";
      if (X.err) h += '<p class="tf-msg">' + esc(X.err) + "</p>";
      if (X.msg) h += '<p class="tf-dim tf-small">' + esc(X.msg) + "</p>";
      if (T && nasNewer() && cfg.view !== "import" && !X.pend) h += '<p class="tf-msg ln-note">A newer export is on the NAS: ' + esc(X.nas.name) + '. <button type="button" class="tf-mini" data-lnview="import">IMPORT</button></p>';
      if (T) h += '<div class="tf-lab">' + T.order.length + " IN THE TREE" + (homeX() ? " · " + gens() + " GENERATIONS" : "") + " · EXPORT OF " + esc(fileDay(T.file || {})) + "</div>";
      if (!T || cfg.view === "import") return h + importHtml() + "</div>";
      var main = mainHtml();
      var side = X.sel && T.P[X.sel] ? personHtml(X.sel) : '<section class="ln-person ln-hint"><p class="tf-dim">Tap anyone for their card.' + (homeX() ? "" : " Tap your own name, then THIS IS ME, to start the chart.") + "</p></section>";
      return h + '<div class="ln-split"><div class="ln-main" id="lnMain">' + main + "</div>" + side + "</div></div>";
    }

    /* ---- the crew card's LINEAGE piece (L8) ---- */
    function crewCard(p) {
      if (!T) return "";
      var x = linkOf(p.id);
      if (x) {
        var q = T.P[x], pa = parentsOf(x);
        return '<div class="tf-card ln-crew" style="--c: var(--chrome-c)"><h3>LINEAGE</h3><div class="tf-p">' + esc(cap1(relation(x) || "in the tree")) + "</div>" +
          '<div class="tf-p tf-dim">' + esc([q.n + ", " + span(q), pa.fa || pa.mo ? "child of " + [pa.fa, pa.mo].filter(Boolean).map(function (y) { return T.P[y].n; }).join(" and ") : ""].filter(Boolean).join(" · ")) + "</div>" +
          '<div class="tf-acts"><button type="button" class="tf-btn tf-go" data-lnsee="' + esc(x) + '">SEE IN TREE</button><button type="button" class="tf-mini" data-lnunlink="' + esc(p.id) + '">UNLINK</button></div></div>';
      }
      if (X.lk !== p.id) return '<div class="tf-card ln-crew" style="--c: var(--chrome-c)"><h3>LINEAGE</h3><p class="tf-dim tf-small">Not linked to the family tree.</p><div class="tf-acts"><button type="button" class="tf-btn" data-lnlk="' + esc(p.id) + '">LINK TO TREE</button></div></div>';
      var sug = suggest(p);
      return '<div class="tf-card ln-crew" style="--c: var(--chrome-c)"><h3>LINK TO TREE</h3>' + (sug.length ? sug.map(function (s) {
        return '<div class="tf-gift"><span>' + esc(T.P[s].n + " · " + span(T.P[s]) + (homeX() ? " · " + relation(s) : "")) + '</span><button type="button" class="tf-mini" data-lnlink="' + esc(s) + '" data-lnfor="' + esc(p.id) + '">LINK</button></div>';
      }).join("") : '<p class="tf-dim tf-small">No one in the tree with that name. Check the spelling in Ancestry or here.</p>') +
        '<div class="tf-acts"><button type="button" class="tf-mini" data-lnlk="">CANCEL</button></div></div>';
    }
    function cap1(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
    /* names that share the crew card's words, a matching birth year (from their linked birthday) first */
    function suggest(p) {
      var words = lnNorm(p.name).split(" ").filter(function (w) { return w.length > 1; }), by = 0;
      ((state.dates && state.dates.dates) || []).forEach(function (d) { if ((p.dates || []).some(function (id) { return String(id).replace(/-/g, "") === String(d.id).replace(/-/g, ""); }) && /birthday/i.test(d.type || "")) by = +String(d.start || "").slice(0, 4) || by; });
      return T.order.map(function (x) {
        var q = T.P[x], hay = lnNorm(q.n).split(" "), score = words.filter(function (w) { return hay.indexOf(w) > -1; }).length;
        if (by && byear(q) === by) score += 2;
        return { x: x, score: score };
      }).filter(function (r) { return r.score >= Math.min(2, words.length); }).sort(function (a2, b2) { return b2.score - a2.score || T.P[a2.x].n.localeCompare(T.P[b2.x].n); }).slice(0, 5).map(function (r) { return r.x; });
    }

    function click(b) {
      var d = b.dataset;
      if (d.lnfan) { cfg.fan = Object.assign(fanCfg(), { n: +d.lnfan }); keep(); render(true); return true; }
      if (d.lnby) { cfg.fan = Object.assign(fanCfg(), { by: d.lnby }); keep(); render(true); return true; }
      if (d.lnview) { cfg.view = d.lnview; X.find = ""; X.line = null; keep(); if (cfg.view === "import") nasLook(true); render(true); return true; }
      if (d.lnp) { X.sel = d.lnp; render(true); var pp = document.querySelector(".ln-person"); if (pp && window.innerWidth < 900) pp.scrollIntoView({ block: "start" }); return true; }
      if (d.lnplace !== undefined) { var r = placesOf()[+d.lnplace]; X.place = r && X.place !== r.n ? r.n : null; render(true); return true; }
      if (d.lnsee) { tfw.toLineage(); X.sel = d.lnsee; cfg.focus = d.lnsee; cfg.view = "tree"; X.find = ""; X.line = null; keep(); render(true); return true; }
      if (d.lnlk !== undefined) { X.lk = d.lnlk || null; render(true); return true; }
      if (d.lnlink) { cfg.links[d.lnfor] = keyOf(d.lnlink); X.lk = null; keep(); toast("Linked to the family tree"); render(true); return true; }
      if (d.lnunlink) { delete cfg.links[d.lnunlink]; keep(); toast("Unlinked"); render(true); return true; }
      if (d.lncrew) { tfw.openCrew(d.lncrew); return true; }
      var a = d.lnact;
      if (!a) return false;
      if (a === "line") { X.line = X.sel; X.find = ""; render(true); var lm2 = $("lnMain"); if (lm2) lm2.scrollIntoView({ block: "start" }); return true; }
      if (a === "unline") { X.line = null; render(true); return true; }
      if (a === "centre") { cfg.focus = X.sel; cfg.view = "tree"; X.find = ""; X.line = null; keep(); render(true); return true; }
      if (a === "home") { cfg.focus = null; keep(); render(true); return true; }
      if (a === "me") { cfg.home = keyOf(X.sel); cfg.focus = null; REL = null; keep(); toast("Home person set"); render(true); return true; }
      if (a === "nas") { loadNas(); return true; }
      if (a === "look") { X.nasErr = ""; nasLook(true); render(true); return true; }
      if (a === "keepnew") { var pd = X.pend; X.pend = null; use(pd.t); X.msg = "Now using " + pd.t.file.name + " (" + pd.t.order.length + " people)."; cfg.view = "tree"; keep(); render(true); return true; }
      if (a === "keepold") { X.pend = null; X.msg = "Kept the tree you had."; render(true); return true; }
      return false;
    }
    document.addEventListener("input", function (e) {
      if (!e.target || e.target.id !== "lnFind") return;
      X.find = e.target.value.slice(0, 60);
      var m = $("lnMain"); if (m && T) m.innerHTML = mainHtml();
    });
    /* One file input for good, outside #content: a redraw while the iPad's file picker is open would otherwise
       replace it, and the chosen file would land on an input no longer on the page (2.104). */
    (function () {
      var fi = document.createElement("input"); fi.type = "file"; fi.id = "lnFile"; fi.className = "ln-file"; document.body.appendChild(fi);
      fi.addEventListener("change", function () { var f = fi.files && fi.files[0]; if (f) loadFile(f); fi.value = ""; });
    })();
    /* The fan's wedges are SVG paths, not buttons, so the shell's button handler never sees them: a tap opens the
       card, a second tap on the same wedge puts them at the centre (G1). Enter or Space does the same from a keyboard. */
    function wedge(w) {
      var x = w.getAttribute("data-lnw"); if (!T || !T.P[x]) return;
      var f = cfg.focus && T.P[cfg.focus] ? cfg.focus : homeX();
      if (X.sel === x && x !== f) { cfg.focus = x; keep(); } else X.sel = x;
      render(true);
      var pp = document.querySelector(".ln-person"); if (pp && window.innerWidth < 900 && X.sel === x && cfg.focus !== x) pp.scrollIntoView({ block: "start" });
    }
    document.addEventListener("click", function (e) { var w = e.target.closest && e.target.closest("[data-lnw]"); if (w) wedge(w); });
    document.addEventListener("keydown", function (e) { var w = e.target.closest && e.target.closest("[data-lnw]"); if (w && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); wedge(w); } });
    /* ON THIS DAY's family lines open the person in LINEAGE */
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("[data-lnotd]"); if (!b) return;
      if (b.closest("#detailSheet")) closeDetail();   /* 2.110: the line sits in ON THIS DAY's sheet now */
      cfg.view = "tree"; X.sel = b.dataset.lnotd; X.find = ""; X.line = null; keep(); tfw.toLineage(); go("tenforward");
    });
    return { html: lnHtml, click: click, crewCard: crewCard, today: today, enter: function () { if (nasConf()) nasLook(true); }, has: function () { return !!T; },
      _parse: parse, _rel: function (x) { return relation(x); } };
  })();
