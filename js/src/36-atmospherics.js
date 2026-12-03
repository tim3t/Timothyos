  /* ---------- ATMOSPHERICS (2.102, D92): farm weather with memory ----------
     Timothy's mockup and postulates A1 to A6 (3 Dec). The weather the Bridge shows is today only; this keeps the season:
     rain by month against the farm's own normal, frost nights, soil temperature at four depths, growing degree days
     and bee flying hours. All from Open-Meteo, read by the iPad directly (no key, no bridge, rounded coordinates):
     - the archive (archive-api) for every finished day of the season year, daily plus hourly (for flying hours), read
       once and then only the days since; it runs about five days behind, so the forecast's past days fill the gap;
     - the forecast (api) for the last 14 days and the next 7: soil temperatures, tonight's low, NEXT 7 DAYS;
     - the last five years, daily (YEARS, and "ahead of last year"), and the 1991 to 2020 rain normal, each read once.
     The place is the Bridge's location unless a FARM PLACE is set here. The season starts on the 1st of a month
     (March unless changed); its year runs from 1 Jan of the year it started (so the spring's last frost is in it).
     A flying hour: daylight, 55°F or warmer, wind under 15 mph, no rain. GDD: base 50°F, the day's high capped at
     86 and low raised to 50. APIARY (the yard and each hive), ARBORETUM (QUICK GLANCE) borrow lines; the Bridge's
     FROST WATCH links here. tos.atmcfg.v1 = { farm, start, tab } (PROFILE SYNC, backups); tos.atm.v1 the data (a
     copy, in the deep store: read again from Open-Meteo if dropped). */
  var LS_ATM = "tos.atm.v1", LS_ATMCFG = "tos.atmcfg.v1";
  var atm = (function () {
    var HOUR = 36e5, WAIT = 20000, RETRY = 6e5;
    var MO3 = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
    var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    var ARC = "https://archive-api.open-meteo.com/v1/archive", FCU = "https://api.open-meteo.com/v1/forecast", GEO = "https://geocoding-api.open-meteo.com/v1/search";
    var OMU = "&temperature_unit=fahrenheit&wind_speed_unit=mph&precipitation_unit=inch&timezone=auto";
    var DLY = "temperature_2m_max,temperature_2m_min,precipitation_sum", HRS = "temperature_2m,wind_speed_10m,precipitation,is_day";
    var SOIL = ["soil_temperature_0cm", "soil_temperature_6cm", "soil_temperature_18cm", "soil_temperature_54cm"], DEPTH = ["SURFACE", "2 IN", "7 IN", "21 IN"];
    var TABS = [["season", "SEASON"], ["years", "YEARS"], ["next", "NEXT 7 DAYS"]];
    var cfg = Object.assign({ farm: null, start: 3, tab: "season" }, lsGet(LS_ATMCFG) || {});
    var D = lsGet(LS_ATM) || {};   /* { key, sy, days: { ymd: [hi, lo, rain, fly, fromForecast] }, arcTo, at, nrm: [12], yrs: { d0, hi, lo, rain }, fc } */
    var X = { busy: false, errs: [], errAt: 0, q: "", found: null, msg: "" };

    function saveCfg() { lsSet(LS_ATMCFG, cfg); }
    function keep() { lsSet(LS_ATM, D); }
    function where() {
      var f = cfg.farm, b = lsGet(LS_PLACE);
      if (f && isFinite(f.lat) && isFinite(f.lon)) return { lat: f.lat, lon: f.lon, name: f.name || "", farm: true };
      return b && isFinite(b.lat) && isFinite(b.lon) ? { lat: b.lat, lon: b.lon, name: b.name || "", farm: false } : null;
    }
    function key(w) { return w.lat + "," + w.lon; }
    function today() { return ymd(new Date()); }
    function yday() { return ymd(addDays(new Date(), -1)); }
    function seasonYear() { var n = new Date(); return n.getMonth() + 1 >= cfg.start ? n.getFullYear() : n.getFullYear() - 1; }
    function seasonFrom(sy) { return sy + "-" + p2(cfg.start) + "-01"; }
    function nextDay(s) { return ymd(addDays(parseYmd(s), 1)); }
    function span(a, b) { return Math.round((parseYmd(b) - parseYmd(a)) / 864e5); }
    function each(a, b, fn) { for (var d = parseYmd(a), e = parseYmd(b); d <= e; d = addDays(d, 1)) fn(ymd(d)); }
    function backYears(s, n) { var y = +s.slice(0, 4) - n, md = s.slice(5); if (md === "02-29" && !(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0))) md = "02-28"; return y + "-" + md; }
    function r1(v) { return v == null ? null : Math.round(v * 10) / 10; }
    function r2(v) { return v == null ? null : Math.round(v * 100) / 100; }
    function nfmt(v) { return Math.round(v).toLocaleString("en-US"); }
    function inch(v) { return (Math.round(v * 10) / 10).toFixed(1); }
    function dm(s) { return s ? +s.slice(8) + " " + MO3[+s.slice(5, 7) - 1] : "–"; }

    /* ---- reading Open-Meteo ---- */
    function fetchJson(u) {
      var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, WAIT);
      var o = { cache: "no-store" }; if (ctl) o.signal = ctl.signal;
      return fetch(u, o).then(function (r) { clearTimeout(t); if (!r.ok) throw new Error("http_" + r.status); return r.json(); }, function (e) { clearTimeout(t); throw e; });
    }
    function q(w) { return "?latitude=" + w.lat + "&longitude=" + w.lon; }
    function flyOf(h) {   /* { ymd: flying hours } from an hourly block */
      var out = {}; if (!h || !h.time) return out;
      h.time.forEach(function (t, i) {
        var d = t.slice(0, 10); if (!(d in out)) out[d] = 0;
        if (h.is_day[i] === 1 && h.temperature_2m[i] != null && h.temperature_2m[i] >= 55 && h.wind_speed_10m[i] != null && h.wind_speed_10m[i] < 15 && h.precipitation[i] === 0) out[d]++;
      });
      return out;
    }
    function loadNormals(w) {   /* the 1991 to 2020 average rain of each month, read once for a place */
      return fetchJson(ARC + q(w) + "&start_date=1991-01-01&end_date=2020-12-31&daily=precipitation_sum" + OMU).then(function (j) {
        var tot = {}, yrs = {}; (j.daily.time || []).forEach(function (t, i) { var v = j.daily.precipitation_sum[i]; if (v == null) return; var m = +t.slice(5, 7) - 1; tot[m] = (tot[m] || 0) + v; (yrs[m] = yrs[m] || {})[t.slice(0, 4)] = 1; });
        var out = []; for (var m = 0; m < 12; m++) out.push(yrs[m] ? r2(tot[m] / Object.keys(yrs[m]).length) : null);
        D.nrm = out;
      });
    }
    function loadYears(w, sy) {   /* the five years before the season's, daily */
      var a = (sy - 5) + "-01-01", b = (sy - 1) + "-12-31";
      return fetchJson(ARC + q(w) + "&start_date=" + a + "&end_date=" + b + "&daily=" + DLY + OMU).then(function (j) {
        var d = j.daily; D.yrs = { d0: a, hi: d.temperature_2m_max.map(r1), lo: d.temperature_2m_min.map(r1), rain: d.precipitation_sum.map(r2) };
      });
    }
    function loadArchive(w) {   /* the season year's finished days not yet kept from the archive */
      var from = D.arcTo ? nextDay(D.arcTo) : D.sy + "-01-01", to = yday(); if (from > to) return Promise.resolve();
      return fetchJson(ARC + q(w) + "&start_date=" + from + "&end_date=" + to + "&daily=" + DLY + "&hourly=" + HRS + OMU).then(function (j) {
        var d = j.daily, fl = flyOf(j.hourly), whole = true;
        d.time.forEach(function (t, i) {
          var hi = d.temperature_2m_max[i], lo = d.temperature_2m_min[i], rn = d.precipitation_sum[i];
          if (hi == null || lo == null || rn == null) { whole = false; return; }   /* not in the archive yet */
          D.days[t] = [r1(hi), r1(lo), r2(rn), fl[t] || 0]; if (whole) D.arcTo = t;
        });
      });
    }
    function loadForecast(w) {   /* the last 14 days and the next 7 */
      return fetchJson(FCU + q(w) + "&daily=" + DLY + "&hourly=" + HRS + "," + SOIL.join(",") + OMU + "&past_days=14&forecast_days=8").then(function (j) {
        var d = j.daily, h = j.hourly, fl = flyOf(h), now = new Date(), td = ymd(now), ahead = [], ix = {};
        d.time.forEach(function (t, i) {
          var row = [r1(d.temperature_2m_max[i]), r1(d.temperature_2m_min[i]), r2(d.precipitation_sum[i]), fl[t] || 0];
          if (t >= td) ahead.push([t].concat(row));
          else if (t > (D.arcTo || "") && row[0] != null && row[1] != null && row[2] != null) D.days[t] = row.concat(1);   /* until the archive has it */
        });
        h.time.forEach(function (t, i) { ix[t] = i; });
        var nowS = td + "T" + p2(now.getHours()) + ":00", six = []; for (var k = 13; k >= 0; k--) six.push(ymd(addDays(now, -k)) + "T06:00");
        var soil = SOIL.map(function (soilKey) {
          var arr = h[soilKey] || [], cur = null; h.time.forEach(function (t, i) { if (t <= nowS && arr[i] != null) cur = arr[i]; });
          return { now: r1(cur), spark: six.map(function (t) { return t in ix ? r1(arr[ix[t]]) : null; }) };
        });
        var end = ymd(addDays(now, 1)) + "T09:00", low = null;
        h.time.forEach(function (t, i) { var v = h.temperature_2m[i]; if (t >= nowS && t <= end && v != null && (!low || v < low.v)) low = { v: v, t: t }; });
        D.fc = { at: Date.now(), ahead: ahead, soil: soil, night: low ? { low: r1(low.v), at: low.t.slice(11, 16) } : null };
      });
    }
    function load(force) {   /* from entering a station that shows the season, or a tap: never from drawing */
      var w = where(); if (!w || X.busy || navigator.onLine === false) return;
      if (!force && Date.now() - X.errAt < RETRY) return;
      var sy = seasonYear(), now = Date.now(), jobs = [], errs = [];
      if (D.key !== key(w)) D = { key: key(w) };
      if (D.sy !== sy) { D.sy = sy; D.days = {}; D.arcTo = ""; D.at = {}; }
      D.days = D.days || {}; D.at = D.at || {};
      var job = function (name, fn) { jobs.push(fn(w, sy).then(function () { D.at[name] = Date.now(); }, function (e) { errs.push(name + " (" + describe(e) + ")"); })); };
      if (!D.nrm) job("nrm", loadNormals);
      if (!D.yrs || D.yrs.d0 !== (sy - 5) + "-01-01") job("yrs", loadYears);
      if ((D.arcTo || "") < yday() && (force || now - (D.at.arc || 0) > 6 * HOUR)) job("arc", loadArchive);
      if (force || !D.fc || now - D.fc.at > HOUR) job("fc", loadForecast);
      if (!jobs.length) return;
      X.busy = true; if (state.screen === "atmospherics") render(true);
      Promise.all(jobs).then(function () {
        X.busy = false; X.errs = errs; X.errAt = errs.length ? Date.now() : 0; keep();
        if (state.screen === "atmospherics" || state.screen === "apiary" || state.screen === "arboretum") render(true);
      });
    }
    function enter() { load(false); }

    /* ---- the season, worked out ---- */
    function day(d) {   /* [hi, lo, rain, fly] for a date, from the season year or the five before */
      if (D.days && D.days[d]) return D.days[d];
      var y = D.yrs; if (!y) return null; var i = span(y.d0, d);
      return i >= 0 && i < y.hi.length && y.hi[i] != null && y.lo[i] != null && y.rain[i] != null ? [y.hi[i], y.lo[i], y.rain[i], null] : null;
    }
    function gddOf(r) { return Math.max(0, (Math.min(r[0], 86) + Math.max(r[1], 50)) / 2 - 50); }
    function sums(a, b) {
      var s = { rain: 0, gdd: 0, fly: 0, n: 0 }; if (a > b) return s;
      each(a, b, function (d) { var r = day(d); if (!r) return; s.n++; s.rain += r[2]; s.gdd += gddOf(r); s.fly += r[3] || 0; });
      return s;
    }
    function frostYear(y, upTo) {   /* the spring's last frost (to 30 Jun) and the autumn's first (from 1 Jul), up to a date */
      var last = null, first = null, n = 0, hard = 0, sp = y + "-06-30", au = (y + 1) + "-06-30";
      each(y + "-01-01", sp < upTo ? sp : upTo, function (d) { var r = day(d); if (r && r[1] <= 32) last = d; });
      if (upTo >= y + "-07-01") each(y + "-07-01", au < upTo ? au : upTo, function (d) { var r = day(d); if (r && r[1] <= 32) { n++; if (r[1] <= 28) hard++; if (!first) first = d; } });
      return { last: last, first: first, n: n, hard: hard, len: last && first ? span(last, first) - 1 : null };
    }
    function normalTo(a, b) {   /* the normal rain from a to b, a month's share by its days */
      if (!D.nrm || a > b) return null; var tot = 0, d = parseYmd(a), e = parseYmd(b);
      while (d <= e) {
        var m = d.getMonth(), dim = new Date(d.getFullYear(), m + 1, 0).getDate(), lastIn = d.getFullYear() === e.getFullYear() && m === e.getMonth() ? e.getDate() : dim;
        if (D.nrm[m] == null) return null; tot += D.nrm[m] * (lastIn - d.getDate() + 1) / dim; d = new Date(d.getFullYear(), m + 1, 1);
      }
      return tot;
    }
    function season() {   /* everything the SEASON tab and the borrowers show; null until the season's first days are in */
      if (!D.days || !D.sy) return null;
      var ss = seasonFrom(D.sy), y = yday(), s = sums(ss, y); if (!s.n) return null;
      var w7 = sums(ymd(addDays(new Date(), -7)), y), ly = backYears(y, 1), lys = sums(backYears(ss, 1), ly), fr = frostYear(D.sy, y), lfr = frostYear(D.sy - 1, (D.sy - 1) + "-12-31");
      var months = [], d = parseYmd(ss), e = parseYmd(y);
      while (d <= e && months.length < 12) {
        var m = d.getMonth(), endM = new Date(d.getFullYear(), m + 1, 0), last = endM < e ? ymd(endM) : y, ms = sums(ymd(d), last);
        months.push({ m: m, rain: ms.rain, nrm: D.nrm ? D.nrm[m] : null, part: endM > e });
        d = new Date(d.getFullYear(), m + 1, 1);
      }
      var weeks = []; for (var wk = parseYmd(ss); ymd(wk) <= y; wk = addDays(wk, 7)) { var we = ymd(addDays(wk, 6)); weeks.push({ from: ymd(wk), fly: sums(ymd(wk), we < y ? we : y).fly }); }
      var grid = []; for (var k = 55; k >= 0; k--) { var gd = ymd(addDays(new Date(), -1 - k)), gr = day(gd); grid.push({ d: gd, lo: gr ? gr[1] : null }); }
      var nt = normalTo(ss, y);
      return { ss: ss, y: y, rain: s.rain, rain7: w7.rain, nrm: nt, gdd: s.gdd, gddLast: lys.n ? lys.gdd : null, fly: s.fly, fly7: w7.fly, fr: fr, lfr: lfr, months: months, weeks: weeks, grid: grid, soil: D.fc ? D.fc.soil : null, night: D.fc ? D.fc.night : null };
    }
    function flySince(d) { if (!D.days || !d) return null; var s = sums(nextDay(d), yday()); return s.n ? s.fly : null; }

    /* ---- drawing ---- */
    function bar(pct, cls, title) { return '<i class="' + cls + '" style="height: ' + Math.max(2, Math.min(100, pct)).toFixed(1) + '%"' + (title ? ' title="' + esc(title) + '"' : "") + "></i>"; }
    function tile(c, lab, big, unit, sub) { return '<div class="atm-tile" style="--c: var(' + c + ')"><span class="atm-lab">' + lab + '</span><span class="atm-big"><b class="tnum">' + big + "</b>" + (unit ? "<span>" + unit + "</span>" : "") + "</span><small>" + sub + "</small></div>"; }
    function seasonHtml(S) {
      var under = S.nrm == null ? "" : Math.abs(S.rain - S.nrm) < 0.05 ? "right at normal" : inch(Math.abs(S.rain - S.nrm)) + " in " + (S.rain < S.nrm ? "under" : "over") + " normal";
      var soil2 = S.soil && S.soil[1].now != null ? S.soil[1] : null, sp = soil2 ? soil2.spark.filter(function (v) { return v != null; }) : [];
      var trend = sp.length > 1 ? (sp[sp.length - 1] < sp[0] ? "cooling" : sp[sp.length - 1] > sp[0] ? "warming" : "steady") + " over 14 days" : "the last reading";
      var gl = S.gddLast == null ? "the season so far" : Math.abs(S.gdd - S.gddLast) < 1 ? "level with last year" : nfmt(Math.abs(S.gdd - S.gddLast)) + (S.gdd > S.gddLast ? " ahead of" : " behind") + " last year";
      var h = '<div class="atm-tiles">' +
        tile("--chrome-c", "RAIN THIS SEASON", inch(S.rain), "IN", esc([under, inch(S.rain7) + " this week"].filter(Boolean).join(" · "))) +
        tile("--atm-frost", "FROST NIGHTS", String(S.fr.n), S.fr.n === 1 ? "NIGHT" : "NIGHTS", S.fr.first ? S.fr.hard + (S.fr.hard === 1 ? " hard freeze" : " hard freezes") + " · first " + dm(S.fr.first) : S.y >= D.sy + "-07-01" ? "none yet this autumn" : "the autumn's count starts 1 Jul") +
        tile("--chrome-d", "SOIL AT 2 IN", soil2 ? String(Math.round(soil2.now)) : "–", "°F", soil2 ? trend : "reading…") +
        tile("--personal", "GROWING DEGREE DAYS", nfmt(S.gdd), "GDD", esc(gl)) +
        tile("--hero", "BEE FLYING HOURS", nfmt(S.fly), "HRS", nfmt(S.fly7) + " this week") + "</div>";
      /* rain by month, with the normal as a line */
      var top = Math.max(1, Math.max.apply(null, S.months.map(function (m) { return Math.max(m.rain, m.nrm || 0); }))) * 1.1;
      h += '<div class="atm-two"><section class="atm-card" style="--c: var(--chrome-c)"><div class="atm-ch"><h2>RAIN BY MONTH</h2><span>BAR THIS YEAR' + (D.nrm ? " · LINE NORMAL" : "") + "</span></div>" +
        '<div class="atm-bars atm-rain" style="--n: ' + S.months.length + '">' + S.months.map(function (m) {
          return '<div class="atm-mb">' + bar(m.rain / top * 100, "atm-b" + (m.part ? " atm-part" : ""), MO3[m.m] + ": " + inch(m.rain) + " in" + (m.nrm != null ? ", normal " + inch(m.nrm) : "")) + (m.nrm != null ? '<i class="atm-norm" style="bottom: ' + (m.nrm / top * 100).toFixed(1) + '%"></i>' : "") + "</div>";
        }).join("") + '</div><div class="atm-axis" style="--n: ' + S.months.length + '">' + S.months.map(function (m) { return "<span><b class=\"tnum\">" + inch(m.rain) + "</b>" + MO3[m.m] + "</span>"; }).join("") + "</div>" +
        '<p class="atm-p">' + (S.nrm != null ? "Normal to date <b>" + inch(S.nrm) + " in</b>, from the farm's 1991 to 2020 average. " : "") + dryLine(S) + "</p></section>";
      /* soil */
      h += '<section class="atm-card" style="--c: var(--chrome-d)"><div class="atm-ch"><h2>SOIL TEMPERATURE</h2><span>06:00 · 14 DAYS</span></div>' +
        (S.soil ? S.soil.map(function (s, i) {
          var vs = s.spark.filter(function (v) { return v != null; }), lo = Math.min.apply(null, vs.concat([s.now == null ? 99 : s.now])) - 2, hi = Math.max.apply(null, vs.concat([s.now == null ? -99 : s.now])) + 2;
          return '<div class="atm-soil"><span class="atm-lab">' + DEPTH[i] + '</span><b class="tnum">' + (s.now == null ? "–" : Math.round(s.now) + "°") + '</b><span class="atm-spark" aria-hidden="true">' +
            s.spark.map(function (v, k) { return v == null ? "<i></i>" : bar((v - lo) / Math.max(1, hi - lo) * 100, k === s.spark.length - 1 ? "atm-now" : "atm-b"); }).join("") + "</span></div>";
        }).join("") + '<p class="atm-p">' + soilLine(S.soil) + "</p>" : '<div class="empty">Reading the soil…</div>') + "</section></div>";
      /* frost */
      h += '<div class="atm-two atm-r2"><section class="atm-card" style="--c: var(--atm-frost)"><div class="atm-ch"><h2>FROST NIGHTS</h2><span>LAST 8 WEEKS</span></div><div class="atm-grid">' +
        S.grid.map(function (g) { var k = g.lo == null ? "atm-nd" : g.lo <= 28 ? "atm-hard" : g.lo <= 32 ? "atm-fr" : ""; return '<i class="' + k + '" title="' + esc(dm(g.d) + (g.lo == null ? ": no reading" : ": low " + Math.round(g.lo) + "°F")) + '"></i>'; }).join("") + "</div>" +
        '<div class="atm-key"><span><i class="atm-fr"></i>FROST 32°F</span><span><i class="atm-hard"></i>HARD FREEZE 28°F</span><span><i></i>CLEAR</span></div><p class="atm-p">' + frostLine(S) + "</p></section>";
      /* bees */
      var best = S.weeks.reduce(function (a, w) { return !a || w.fly > a.fly ? w : a; }, null), wtop = Math.max(1, best ? best.fly : 1);
      h += '<section class="atm-card" style="--c: var(--hero)"><div class="atm-ch"><h2>BEE FLYING HOURS BY WEEK</h2><span>55°F+ · WIND UNDER 15 MPH · DRY · DAYLIGHT</span></div>' +
        '<div class="atm-bars atm-bees" style="--n: ' + S.weeks.length + '">' + S.weeks.map(function (w, i) { return bar(w.fly / wtop * 100, i === S.weeks.length - 1 ? "atm-now" : "atm-b", "Week of " + dm(w.from) + ": " + w.fly + " h"); }).join("") + "</div>" +
        '<div class="atm-months">' + S.months.map(function (m) { return "<span>" + MO3[m.m] + "</span>"; }).join("") + "</div>" +
        '<p class="atm-p">' + (best && best.fly ? "Best week <b>" + best.fly + " hours</b> (week of " + dm(best.from) + "). " : "") + "<b>" + S.fly7 + (S.fly7 === 1 ? " hour" : " hours") + "</b> in the last 7 days." + nextFly() + "</p></section></div>";
      return h + '<p class="atm-p muted">Growing degree days count each day\'s average above 50°F (the high capped at 86, the low raised to 50), from ' + dm(S.ss) + ".</p>";
    }
    function dryLine(S) {   /* the longest run without a tenth of an inch, and the wettest day */
      var run = 0, best = null, start = null, wet = null;
      each(S.ss, S.y, function (d) { var r = day(d); if (r && r[2] < 0.1) { if (!run) start = d; run++; if (!best || run > best.n) best = { n: run, a: start, b: d }; } else run = 0; if (r && (!wet || r[2] > wet.v)) wet = { v: r[2], d: d }; });
      return (best && best.n >= 7 ? "Driest stretch: <b>" + best.n + " days</b> without a tenth of an inch, " + dm(best.a) + " to " + dm(best.b) + ". " : "") + (wet && wet.v > 0 ? "Wettest day: <b>" + wet.v.toFixed(1) + " in</b> on " + dm(wet.d) + "." : "");
    }
    function soilLine(soil) {
      var s2 = soil[1].now, s0 = soil[0].now; if (s2 == null) return "";
      return s2 >= 50 ? "2 in is at <b>" + Math.round(s2) + "°F</b>: warm enough for most seeds to come up." : s2 >= 40 ? "2 in is at <b>" + Math.round(s2) + "°F</b>: cool-season seeds (peas, lettuce, spinach) still sprout; warm-season ones wait for 50." :
        "2 in is below <b>40°F</b>: the ground is resting." + (s0 != null && s0 <= 32 ? " The surface is frozen." : "");
    }
    function frostLine(S) {
      var f = S.fr, l = S.lfr, out = [];
      if (f.last) out.push("Last spring frost <b>" + dm(f.last) + "</b>");
      if (f.first) out.push("first autumn frost <b>" + dm(f.first) + "</b>" + (f.len != null ? ": a <b>" + f.len + "-day</b> season" + (l && l.len != null && l.len !== f.len ? ", " + Math.abs(f.len - l.len) + (f.len > l.len ? " days longer" : " days shorter") + " than last year" : "") : ""));
      var t = out.join(", "); t = t ? t.charAt(0).toUpperCase() + t.slice(1) + ". " : "";
      var n = S.night; if (n && n.low <= 32) t += '<b class="atm-warn">Tonight ' + Math.round(n.low) + "°F: " + (n.low <= 28 ? "hard freeze" : "frost") + ".</b>";
      else if (n) t += "Tonight's low " + Math.round(n.low) + "°F.";
      return t;
    }
    function nextFly() {   /* the next day with flying hours, from the forecast */
      var a = D.fc && D.fc.ahead; if (!a) return ""; var hit = null;
      a.forEach(function (r) { if (!hit && r[0] > today() && r[4] > 0) hit = r; });
      return hit ? " Next flying day: <b>" + esc(parseYmd(hit[0]).toLocaleDateString("en-US", { weekday: "long" })) + "</b>, " + Math.round(hit[1]) + "°F, " + hit[4] + (hit[4] === 1 ? " hour." : " hours.") : " No flying hours in the next week.";
    }
    function yearsHtml() {
      var y = yday(), rows = [];
      for (var n = 0; n <= 5; n++) {
        var sy = D.sy - n, ss = backYears(seasonFrom(D.sy), n), to = backYears(y, n), s = sums(ss, to), f = frostYear(sy, n ? sy + "-12-31" : y);
        rows.push('<tr' + (n ? "" : ' class="atm-cur"') + "><th scope=\"row\">" + sy + (n ? "" : " · NOW") + '</th><td class="tnum">' + (s.n ? inch(s.rain) + " in" : "–") + '</td><td class="tnum">' + (s.n ? nfmt(s.gdd) : "–") + "</td><td>" + dm(f.last) + "</td><td>" + dm(f.first) + '</td><td class="tnum">' + (f.len != null ? f.len : "–") + "</td></tr>");
      }
      return '<section class="atm-card" style="--c: var(--personal)"><div class="atm-ch"><h2>THIS SEASON AGAINST THE LAST FIVE</h2><span>TO ' + dm(y) + ' EACH YEAR</span></div><div class="atm-tw"><table class="atm-t"><thead><tr><th scope="col">SEASON</th><th scope="col">RAIN TO DATE</th><th scope="col">GDD TO DATE</th><th scope="col">LAST FROST</th><th scope="col">FIRST FROST</th><th scope="col">FROST-FREE DAYS</th></tr></thead><tbody>' + rows.join("") + "</tbody></table></div>" +
        '<p class="atm-p">Rain and growing degree days run from ' + dm(seasonFrom(D.sy)) + " to " + dm(y) + " in each year, so the rows compare like with like; the frost dates are each year's whole spring and autumn.</p></section>";
    }
    function nextHtml() {
      var a = D.fc && D.fc.ahead; if (!a || !a.length) return '<div class="empty">Reading the forecast…</div>';
      return '<section class="atm-card" style="--c: var(--atm-frost)"><div class="atm-ch"><h2>NEXT 7 DAYS</h2><span>FROST · RAIN · FLYING HOURS</span></div><div class="atm-tw"><table class="atm-t"><thead><tr><th scope="col">DAY</th><th scope="col">HIGH</th><th scope="col">LOW</th><th scope="col">RAIN</th><th scope="col">FLYING HOURS</th></tr></thead><tbody>' +
        a.slice(0, 7).map(function (r, i) {
          var lo = r[2], tag = lo == null ? "" : lo <= 28 ? ' <b class="atm-tag atm-hardt">HARD FREEZE</b>' : lo <= 32 ? ' <b class="atm-tag">FROST</b>' : "";
          return "<tr><th scope=\"row\">" + (i ? esc(parseYmd(r[0]).toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" }).toUpperCase()) : "TODAY") + '</th><td class="tnum">' + (r[1] == null ? "–" : Math.round(r[1]) + "°") + '</td><td class="tnum">' + (lo == null ? "–" : Math.round(lo) + "°") + tag + '</td><td class="tnum">' + (r[3] == null ? "–" : r[3].toFixed(2) + " in") + '</td><td class="tnum">' + r[4] + "</td></tr>";
        }).join("") + "</tbody></table></div></section>";
    }
    function placeHtml(w) {
      var opts = MONTHS.map(function (m, i) { return '<option value="' + (i + 1) + '"' + (cfg.start === i + 1 ? " selected" : "") + ">1 " + m + "</option>"; }).join("");
      return '<section class="atm-card atm-set" style="--c: var(--chrome-b)"><div class="atm-ch"><h2>PLACE AND SEASON</h2></div>' +
        '<p class="atm-p">' + (w ? (w.farm ? "The farm: <b>" + esc(w.name || w.lat + ", " + w.lon) + "</b>." : "The Bridge's location" + (w.name ? ", <b>" + esc(w.name) + "</b>" : "") + ". If the farm is somewhere else, find it here.") : "No place yet: set the Bridge's location in SYSTEMS, or find the farm here.") + " Only the rounded coordinates go to Open-Meteo.</p>" +
        '<div class="atm-find"><label class="atm-lab" for="atmFarmQ">FARM PLACE</label><input id="atmFarmQ" type="text" autocomplete="off" spellcheck="false" placeholder="A town near the farm" value="' + esc(X.q) + '"><button type="button" class="btn" data-atm="find">FIND</button>' +
        (cfg.farm ? '<button type="button" class="btn ghost" data-atm="bridgeplace">USE THE BRIDGE\'S</button>' : "") + "</div>" +
        (X.msg ? '<p class="atm-p muted" role="status">' + esc(X.msg) + "</p>" : "") +
        (X.found && X.found.length ? '<div class="atm-found">' + X.found.map(function (r, i) { return '<button type="button" class="chip" data-atmpick="' + i + '">' + esc(r.name + (r.sub ? ", " + r.sub : "")) + "</button>"; }).join("") + "</div>" : "") +
        '<div class="atm-find"><label class="atm-lab" for="atmStart">SEASON FROM</label><select id="atmStart">' + opts + "</select></div></section>";
    }
    function statusLine() {
      var w = where(); if (!w) return "";
      if (X.busy) return '<p class="atm-st" role="status">Reading the season from Open-Meteo…</p>';
      if (X.errs.length) return '<p class="atm-st atm-warn" role="status">Open-Meteo didn\'t answer for ' + esc(X.errs.join(", ")) + '. The figures kept from before stay. <button type="button" class="btn ghost sm" data-atm="again">TRY AGAIN</button></p>';
      return "";
    }
    function html() {
      var w = where(), S = w && D.key === key(w) ? season() : null;
      var h = '<div class="atm"><div class="atm-tabs" role="group" aria-label="ATMOSPHERICS view">' + TABS.map(function (t, i) { return '<button type="button" class="atm-tab' + (i === 0 ? " atm-l" : i === TABS.length - 1 ? " atm-r" : "") + '" data-atmtab="' + t[0] + '" aria-pressed="' + (cfg.tab === t[0]) + '">' + t[1] + "</button>"; }).join("") + "</div>" + statusLine();
      if (!w) h += '<div class="stubbox"><span class="pill">SETUP</span><span>ATMOSPHERICS needs a place: the Bridge\'s location (SYSTEMS) or a farm place below.</span></div><div class="btnrow"><button type="button" class="btn ghost" data-act="systems">SET LOCATION</button></div>';
      else if (cfg.tab === "next") h += nextHtml();
      else if (!S) h += '<div class="empty">' + (X.busy ? "Reading the season so far. The first time takes a few seconds: every day since 1 January." : "No days in yet. They come from Open-Meteo when you're online.") + "</div>";
      else if (cfg.tab === "years") h += yearsHtml();
      else h += seasonHtml(S);
      return h + placeHtml(w) + "</div>";
    }
    function draw() {
      $("content").innerHTML = html();
      var st = $("atmStart"); if (st) st.addEventListener("change", function () { cfg.start = +st.value || 3; saveCfg(); load(true); render(true); });
      var fq = $("atmFarmQ"); if (fq) { fq.addEventListener("input", function () { X.q = fq.value; }); fq.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); find(); } }); }
    }
    function head() {
      var w = where(), up = D.fc && D.fc.at ? " · UPDATED " + hm(new Date(D.fc.at)) : "";
      return { e: "SCIENCE · ATMOSPHERICS · SEASON FROM 1 " + MO3[cfg.start - 1] + (w && w.farm ? " · FARM PLACE" : "") + up, t: "ATMOSPHERICS" };
    }
    function find() {
      var v = (X.q || "").trim(); if (!v) return;
      X.msg = "Looking…"; X.found = null; render(true);
      fetchJson(GEO + "?count=8&format=json&name=" + encodeURIComponent(v)).then(function (j) {
        X.found = (j.results || []).map(function (r) { return { name: r.name, sub: [r.admin1, r.country_code].filter(Boolean).join(", "), lat: r.latitude, lon: r.longitude }; });
        X.msg = X.found.length ? "Choose the one nearest the farm." : "Nothing called that. Try the nearest town.";
      }).catch(function (e) { X.msg = "The place search didn't answer (" + describe(e) + ")."; })
        .then(function () { if (state.screen === "atmospherics") render(true); });
    }
    function click(b) {
      var d = b.dataset;
      if (d.act === "atmo") { go("atmospherics"); return true; }
      if (state.screen !== "atmospherics") return false;
      if (d.atmtab) { cfg.tab = d.atmtab; saveCfg(); render(true); return true; }
      if (d.atm === "find") { var fq = $("atmFarmQ"); X.q = fq ? fq.value : X.q; find(); return true; }
      if (d.atm === "again") { X.errAt = 0; load(true); return true; }
      if (d.atm === "bridgeplace") { cfg.farm = null; saveCfg(); X.found = null; X.msg = ""; load(true); render(true); return true; }
      if (d.atmpick !== undefined) {
        var r = (X.found || [])[+d.atmpick]; if (!r) return true;
        cfg.farm = { lat: Math.round(r.lat * 100) / 100, lon: Math.round(r.lon * 100) / 100, name: r.name + (r.sub ? ", " + r.sub : "") }; saveCfg();
        X.found = null; X.msg = ""; X.q = ""; load(true); render(true); return true;
      }
      return false;
    }
    /* ---- lines other stations borrow ---- */
    function apiaryLine() { var S = season(); return S ? "<span>FLYING HOURS <b>" + nfmt(S.fly7) + " THIS WEEK · " + nfmt(S.fly) + " SEASON</b></span>" : ""; }
    function flyHive(lastDay) { var n = flySince(lastDay); return n == null ? "" : " · " + nfmt(n) + (n === 1 ? " flying hour since" : " flying hours since"); }
    function glance() {
      var S = season(); if (!S) return "";
      var s2 = S.soil && S.soil[1].now != null ? Math.round(S.soil[1].now) + "°" : "–";
      return '<button type="button" class="atm-gl" data-act="atmo" aria-label="Open ATMOSPHERICS"><span><small>GDD</small><b class="tnum">' + nfmt(S.gdd) + "</b></span><span><small>LAST FROST</small><b>" + dm(S.fr.last) + "</b></span><span><small>FIRST FROST</small><b>" + dm(S.fr.first) +
        '</b></span><span><small>SOIL 2 IN</small><b class="tnum">' + s2 + '</b></span><span><small>RAIN 7 DAYS</small><b class="tnum">' + inch(S.rain7) + " IN</b></span></button>";
    }
    return { render: draw, head: head, enter: enter, click: click, apiaryLine: apiaryLine, hiveLine: flyHive, glance: glance };
  })();
  function renderAtmospherics() { atm.render(); }
