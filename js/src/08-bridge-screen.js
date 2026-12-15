  /* ---------- Bridge (overview) ---------- */
  /* One screen above the calendars: what needs you now and what's coming. Everything here is read from data
     the app already loads, plus weather (Open-Meteo). */
  var HEAVY_HOURS = 7, KD_WARN_DAYS = 3, PICK_BY_HOUR = 10, STALE_SYNC_MS = 6 * 3600 * 1000;
  var HIGH = "🔴 High";
  var HIVE = { minF: 60, maxWind: 12, maxRain: 30, from: 10, to: 17 };
  var WX_FRESH_MS = 30 * 60 * 1000;

  function durLabel(min) {
    min = Math.max(0, Math.round(min));
    var h = Math.floor(min / 60), m = min % 60;
    return h && m ? h + "H " + m + "M" : h ? h + "H" : m + "M";
  }
  function hrsLabel(h) { return (Math.round(h * 10) / 10) + "H"; }
  /* Hours covered by events between hours a and b of one day (overlaps counted once). */
  function unionHours(timed, day, a, b) {
    var d0 = sod(day), tot = 0, cs = null, ce = null;
    timed.map(function (ev) { return [Math.max(a, posInDay(ev._s, d0)), Math.min(b, posInDay(ev._e, d0))]; })
      .filter(function (x) { return x[1] > x[0]; })
      .sort(function (x, y) { return x[0] - y[0]; })
      .forEach(function (x) {
        if (ce === null || x[0] > ce) { if (ce !== null) tot += ce - cs; cs = x[0]; ce = x[1]; } else if (x[1] > ce) ce = x[1];
      });
    if (ce !== null) tot += ce - cs;
    return tot;
  }
  function titles(list) {
    var t = list.slice(0, 2).map(function (x) { return esc(x.title); }).join(" · ");
    return t + (list.length > 2 ? " · +" + (list.length - 2) + " more" : "");
  }
  function bridgeRange() { var t = sod(new Date()); return { from: addDays(t, -6), to: addDays(t, 7) }; }
  /* 2.110 (W4): clashes grouped by the event that is yours (the one that isn't Work), over the whole day, so the key stays the
     same as the day goes on and an acknowledgement holds. `ahead`: something in it hasn't ended yet. */
  var LS_CLASHACK = "tos.clashack.v1";   /* { day, keys }: this iPad only, today only */
  function clashGroups(list, now) {
    var g = {}, order = [];
    clashes(list, sod(now)).forEach(function (c) {
      var own = c[1], other = c[0];
      if (!g[own.id]) { g[own.id] = { own: own, others: [] }; order.push(own.id); }
      if (g[own.id].others.indexOf(other) < 0) g[own.id].others.push(other);
    });
    return order.map(function (id) {
      var x = g[id];
      x.others.sort(function (a, b) { return a._s - b._s; });
      x.key = id + ">" + x.others.map(function (o) { return o.id; }).sort().join(",");
      x.ahead = x.own._e > now && x.others.some(function (o) { return o._e > now; });
      return x;
    });
  }
  function clashAcked(today) { var a = lsGet(LS_CLASHACK); return a && a.day === today && Array.isArray(a.keys) ? a.keys : []; }
  function clashAck(key) {
    var today = ymd(new Date()), keys = clashAcked(today).slice();
    if (keys.indexOf(key) < 0) keys.push(key);
    lsSet(LS_CLASHACK, { day: today, keys: keys });
    toast("Acknowledged for today. The ribbon still marks it.");
    render(true);
  }
  /* Work and Personal events that overlap later today (all calendars, even hidden ones). */
  function clashes(list, now) {
    var timed = dayEvents(list, now).timed.filter(function (e) { return e._e > now && !e.pending; }), out = [];
    timed.forEach(function (a, i) {
      timed.slice(i + 1).forEach(function (b) {
        if (a.area !== b.area && a._s < b._e && b._s < a._e) out.push(a.area === "work" ? [a, b] : [b, a]);
      });
    });
    return out;
  }

  /* --- condition: GREEN, YELLOW or RED, with every item that needs you --- */
  function conditions(now, today, list) {
    var items = [], data = canPlan() ? state.tasks[today] : null;
    var unsaved = lsFull();   /* 2.77: a write that didn't fit, even after making room */
    if (unsaved.length) items.push({ lvl: "bad", ic: "✕", txt: "This iPad's storage is full", sub: unsaved.length + (unsaved.length === 1 ? " thing isn't" : " things aren't") + " saved on this iPad yet. Keep Bridge open, and make room in SYSTEMS.", act: "systems", fix: "store", go: "SYSTEMS" });
    if (data) {
      var picked = {};
      data.focus.forEach(function (t) { picked[t.id] = 1; });
      var overdue = rankTasks(data.open.filter(function (t) { return t.due && t.due < today && t.status !== DONE; }));
      var hi = overdue.filter(function (t) { return t.priority === HIGH; }), lo = overdue.filter(function (t) { return t.priority !== HIGH; });
      if (hi.length) items.push({ lvl: "bad", ic: "▲", txt: hi.length === 1 ? "Overdue, High priority" : hi.length + " High-priority tasks overdue", sub: titles(hi), act: "plan", go: "PLAN DAY" });
      if (lo.length) items.push({ lvl: "warn", ic: "▲", txt: lo.length === 1 ? "1 task overdue" : lo.length + " tasks overdue", sub: titles(lo), act: "plan", go: "PLAN DAY" });
      var dueNow = rankTasks(data.open.filter(function (t) { return t.due === today && !picked[t.id] && t.status !== DONE; }));
      if (dueNow.length) items.push({ lvl: "warn", ic: "▲", txt: "Due today, not in your picks", sub: titles(dueNow), act: "plan", go: "PLAN DAY" });
      if (!data.focus.length && now.getHours() >= PICK_BY_HOUR) items.push({ lvl: "warn", ic: "▲", txt: "No priorities picked yet", sub: "Plan Day takes a minute.", act: "plan", go: "PLAN DAY", nopick: true });
    }
    if (hasData(bridgeRange())) {   /* 2.110 (W4): one line per event of yours, YELLOW, until acknowledged for the day */
      var acked = clashAcked(today);
      clashGroups(list, now).filter(function (g) { return g.ahead && acked.indexOf(g.key) < 0; }).slice(0, 3).forEach(function (g) {
        var o = g.others, same = o.every(function (x) { return x.area === o[0].area; });
        items.push({ lvl: "warn", ic: "✕", clash: g.key, day: today, go: "TODAY",
          txt: esc(g.own.title) + " (" + areaName(g.own.area) + ") overlaps " + (o.length === 1 ? esc(o[0].title) + " (" + areaName(o[0].area) + ")" : o.length + " " + (same ? areaName(o[0].area) + " " : "") + "events"),
          sub: o.map(function (x) { return esc(x.title) + " " + hm(x._s) + " to " + hm(x._e); }).join(" · ") });
      });
    }
    if (canDates() && state.dates) {
      occurrences(today, ymd(addDays(now, KD_WARN_DAYS))).filter(function (o) { return o.s >= today; }).forEach(function (o) {
        var n = daysBetween(today, o.s);
        items.push({ lvl: "warn", ic: "◆", txt: n === 0 ? "Key date today" : n === 1 ? "Key date tomorrow" : "Key date in " + n + " days", sub: esc(o.d.title) + " · " + dLabel(parseYmd(o.s)), kd: o.id, go: "DETAILS" });
      });
    }
    items.push.apply(items, vacConditions());   /* 2.92: a vacuum reporting a problem (read every 2 minutes while the Bridge is open) */
    items.push.apply(items, skConditions(now));   /* SICKBAY (2.74): no health data for two days; resting heart rate up two mornings */
    var upOver = upkeepOverdue(today);
    if (upOver.length) items.push({ lvl: "warn", ic: "▲", txt: upOver.length === 1 ? "Upkeep overdue" : upOver.length + " upkeep items overdue", sub: upOver.slice(0, 3).map(function (u) { return esc(u.name) + (u.cat ? " (" + esc(u.cat) + ")" : ""); }).join(" · ") + (upOver.length > 3 ? " · …" : ""), act: "engineering", go: "UPKEEP" });
    var rdue = reviewDue(now);
    if (rdue && canReviews() && !reviewSaved(ymd(rdue))) items.push({ lvl: "warn", ic: "◆", txt: "Weekly review due", sub: weekLabel(rdue) + " · about 5 minutes", act: "review", go: "REVIEW" });
    var fr = frost(now);
    if (fr && fr.low <= 32) items.push({ lvl: "warn", ic: "▼", txt: "Frost tonight", sub: "Low " + Math.round(fr.low) + "°F around " + fr.at, act: "none", go: "" });
    var st = state.sync;
    if (state.conn && (st.status === "error" || st.status === "offline") && (!st.at || Date.now() - st.at > STALE_SYNC_MS)) {
      items.push({ lvl: "bad", ic: "◌", txt: "Sync failing for over 6 hours", sub: st.at ? "Showing data from " + esc(stamp(st.at)) + "." : "No data loaded yet.", act: "systems", fix: "sync", go: "SYSTEMS" });
    }
    var sp = schemaProblems();
    if (sp.length) {
      var sl = schemaText(sp, 2), n = schemaText(sp).length;
      items.push({ lvl: "warn", ic: "▲", txt: n === 1 ? "A Notion column changed" : n + " Notion columns changed", sub: esc(sl.join(" · ")), act: "systems", fix: "schema", go: "SYSTEMS" });
    }
    var exc = exportCondition(); if (exc) items.push(exc);
    if (bridgeBehind()) {
      var miss = bridgeMissing();
      items.push({ lvl: "warn", ic: "▲", txt: "Google bridge out of date", sub: "Deployed " + esc(state.bridgeVersion) + ", this app needs " + BRIDGE_WANT + "." + (miss.length ? " Missing: " + esc(miss.slice(0, 3).join(", ") + (miss.length > 3 ? " and " + (miss.length - 3) + " more" : "")) + "." : ""), act: "systems", fix: "bridge", go: "SYSTEMS" });
    }
    var stuck = state.queue.filter(function (q) { return q.failed || (q.attempts || 0) >= 2; });
    if (stuck.length) items.push({ lvl: "warn", ic: "▲", txt: stuck.length === 1 ? "1 capture not saved yet" : stuck.length + " captures not saved yet", sub: titles(stuck), act: "systems", fix: "queue", go: "SYSTEMS" });
    if (canPlan() && state.tasksErr && !data) items.push({ lvl: "warn", ic: "◌", txt: "Task list didn't load", sub: esc(state.tasksErr.msg), act: "systems", fix: "tasks", go: "SYSTEMS" });
    items.sort(function (a, b) { return (a.lvl === "bad" ? 0 : 1) - (b.lvl === "bad" ? 0 : 1); });
    return items;
  }


  /* --- now / next --- */


  /* --- priorities + what's due outside them --- */


  /* --- the next seven days --- */


  /* --- key dates: the next three --- */


  /* --- environment (Open-Meteo, no key needed; only rounded coordinates are sent) --- */
  function place() { return lsGet(LS_PLACE); }
  function placeKey(pl) { return pl.lat + "," + pl.lon; }
  function loadWeather(force) {
    var pl = place();
    if (!pl || state.wxInflight || navigator.onLine === false) return;
    if (!force && state.wx && state.wx.key === placeKey(pl) && Date.now() - state.wx.fetched < WX_FRESH_MS) return;
    if (!force && state.wxErr && Date.now() - state.wxErr < FRESH_MS) return;
    state.wxInflight = true;
    var u = "https://api.open-meteo.com/v1/forecast?latitude=" + pl.lat + "&longitude=" + pl.lon +
      "&current=temperature_2m,weather_code,wind_speed_10m" +
      "&hourly=temperature_2m,precipitation_probability,wind_speed_10m,weather_code" +
      "&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max" +
      "&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&forecast_days=3";
    fetch(u, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("http_" + r.status);
      return r.json();
    }).then(function (j) {
      if (!j || !j.hourly || !j.daily) throw new Error("bad_json");
      state.wx = { fetched: Date.now(), key: placeKey(pl), data: j };
      state.wxErr = null;
      lsSet(LS_WX, state.wx);
    }).catch(function () { state.wxErr = Date.now(); })
      .then(function () { state.wxInflight = false; if (state.screen === "bridge") render(true); });
  }
  function wxData() { var pl = place(); return pl && state.wx && state.wx.key === placeKey(pl) ? state.wx.data : null; }
  function wxText(c) {
    if (c === 0) return "CLEAR"; if (c === 1) return "MOSTLY CLEAR"; if (c === 2) return "PARTLY CLOUDY"; if (c === 3) return "OVERCAST";
    if (c === 45 || c === 48) return "FOG"; if (c >= 51 && c <= 57) return "DRIZZLE"; if (c >= 61 && c <= 67) return "RAIN";
    if (c >= 71 && c <= 77) return "SNOW"; if (c >= 80 && c <= 82) return "SHOWERS"; if (c === 85 || c === 86) return "SNOW SHOWERS";
    if (c >= 95) return "THUNDERSTORMS"; return "";
  }
  function wxHours(j) {
    var h = j.hourly;
    return h.time.map(function (t, i) {
      return { t: t, day: t.slice(0, 10), hr: +t.slice(11, 13), temp: h.temperature_2m[i], wind: h.wind_speed_10m[i], rain: h.precipitation_probability[i], code: h.weather_code[i] };
    });
  }
  /* Best stretch for opening hives: warm, calm and dry, between 10:00 and 17:00. */
  /* 2.56: the hive rhythm. Checks happen every 10 days at most in the active season and less often as it cools, so the
     weather's hive window only matters when a check is due. From the newest check on any hive (APIARY) and the days
     between checks for the season (tos.hiverhythm.v1, set in APIARY → THIS YEAR; PROFILE SYNC carries it): due means
     within 2 days or overdue. Winter has no inspections, only an outside look about monthly, so the window doesn't apply.
     Without APIARY (or with no hives) there is no rhythm and the hive check shows as before. */
  var LS_HIVERHYTHM = "tos.hiverhythm.v1";   /* { active, shoulder, winter }: days between checks */
  var HIVE_SEASON = ["winter", "winter", "shoulder", "active", "active", "active", "active", "active", "active", "shoulder", "shoulder", "winter"];   /* Jan to Dec */
  var HIVE_SEASON_NAME = { active: "active season, April to September", shoulder: "shoulder season, March, October and November", winter: "winter, December to February" };
  function hiveRhythm() { return Object.assign({ active: 10, shoulder: 21, winter: 30 }, lsGet(LS_HIVERHYTHM) || {}); }
  function hiveDue(now) {
    if (!canApiary() || !ap.data) return null;
    var hs = apHives();
    if (!hs.length) return null;
    var last = "";
    hs.forEach(function (h) { var c = apChecks(h.id)[0]; if (c && c.day > last) last = c.day; });
    var today = ymd(now), season = HIVE_SEASON[now.getMonth()], every = hiveRhythm()[season], winter = season === "winter";
    if (!last) return { due: true, over: false, winter: winter, season: season, every: every, last: null, next: today, n: 0, ago: null };
    var next = ymd(addDays(parseYmd(last), every)), n = daysBetween(today, next);
    return { due: n <= 2, over: n < 0, winter: winter, season: season, every: every, last: last, next: next, n: n, ago: daysBetween(last, today) };
  }
  /* For Claude: one line, always, so it knows the rhythm and doesn't treat the hives as daily work. */
  function hiveLine(now) {
    var r = hiveDue(now);
    if (!r) return "";
    var when = r.n < 0 ? (-r.n) + (r.n === -1 ? " day" : " days") + " overdue" : r.n === 0 ? "today" : r.n === 1 ? "tomorrow" : "in " + r.n + " days";
    return "HIVES: " + (r.last ? "last checked " + r.last + " (" + r.ago + (r.ago === 1 ? " day" : " days") + " ago)" : "no check on record") + "; " +
      (r.winter ? "winter: no inspections, an outside look about every " + r.every + " days" : "a check every " + r.every + " days in the " + HIVE_SEASON_NAME[r.season]) + "; " +
      (r.due ? (r.winter ? "an outside look is due " : "a check is due ") + (r.last ? when : "now") + "." : "next due about " + r.next + ". Nothing to do for the hives today.");
  }
  function hiveCheck(now) {
    var j = wxData();
    if (!j) return null;
    var hours = wxHours(j), today = ymd(now), start = now.getHours() + (now.getMinutes() ? 1 : 0), label = "TODAY", day = today;
    if (Math.max(start, HIVE.from) >= HIVE.to) { day = ymd(addDays(now, 1)); start = 0; label = "TOMORROW"; }
    var slotAt = hours.filter(function (x) { return x.day === day && x.hr >= Math.max(start, HIVE.from) && x.hr < HIVE.to; });
    if (!slotAt.length) return null;
    var why = { cool: 0, wind: 0, rain: 0 }, best = null, run = null, hiT = -99;
    slotAt.forEach(function (x) {
      hiT = Math.max(hiT, x.temp);
      var wet = x.code >= 51 || (x.rain != null && x.rain > HIVE.maxRain);
      var ok = x.temp >= HIVE.minF && x.wind <= HIVE.maxWind && !wet;
      if (!ok) { if (x.temp < HIVE.minF) why.cool++; else if (x.wind > HIVE.maxWind) why.wind++; else why.rain++; run = null; return; }
      if (!run) run = { from: x.hr, to: x.hr + 1, lo: x.temp, hi: x.temp }; else { run.to = x.hr + 1; run.lo = Math.min(run.lo, x.temp); run.hi = Math.max(run.hi, x.temp); }
      if (!best || run.to - run.from > best.to - best.from) best = { from: run.from, to: run.to, lo: run.lo, hi: run.hi };
    });
    if (best) return { go: true, label: label, text: "Best window " + p2(best.from) + ":00 to " + p2(best.to) + ":00", sub: (Math.round(best.lo) === Math.round(best.hi) ? "" : Math.round(best.lo) + " to ") + Math.round(best.hi) + "°F, light wind, dry" };
    var reason = why.cool >= why.wind && why.cool >= why.rain ? "Too cool, high " + Math.round(hiT) + "°F" : why.wind >= why.rain ? "Too windy" : "Rain likely";
    return { go: false, label: label, text: reason, sub: "Needs " + HIVE.minF + "°F+, wind under " + HIVE.maxWind + " mph, dry" };
  }
  /* Lowest temperature from now until 09:00 tomorrow. */
  function frost(now) {
    var j = wxData();
    if (!j) return null;
    var end = ymd(addDays(now, 1)) + "T09:00", from = ymd(now) + "T" + p2(now.getHours()) + ":00", low = null;
    wxHours(j).forEach(function (x) { if (x.t >= from && x.t <= end && (low === null || x.temp < low.temp)) low = x; });
    return low ? { low: low.temp, at: low.t.slice(11, 16) } : null;
  }
  /* The hive and frost rows (2.112, D101): one row each in the weather sheet, and in SHIP'S STATUS when there's a call to
     make (2.110, W7). Their chips say the state in words (B3). */
  function hiveBits(now) {
    var hv = hiveCheck(now), rh = hiveDue(now), last = rh && rh.last ? "last checked " + shortDay(rh.last) : "no check on record";
    if (rh && !rh.due) return { k: "rb-hive", label: "HIVES", fact: "Last checked " + shortDay(rh.last), sub: "Next about " + shortDay(rh.next) + " · " + (rh.winter ? "winter: an outside look about every " + rh.every + " days" : "every " + rh.every + " days this time of year"), chip: "REST", lvl: "nt" };
    if (rh && rh.winter) return { k: "rb-hive", label: "HIVES", fact: "An outside look is due", sub: "Winter: no inspections. A look at the entrance and the weight · " + last, chip: "DUE", lvl: "warn" };
    if (!hv) return null;
    var why = hv.go ? "GO" : /^Too cool/.test(hv.text) ? "TOO COOL" : /^Too windy/.test(hv.text) ? "TOO WINDY" : "RAIN LIKELY";
    return { k: "rb-hive", label: "HIVES", fact: (hv.label === "TOMORROW" ? "Tomorrow: " : "") + hv.text, sub: hv.sub + (rh ? " · " + (rh.over ? "check overdue, " : "check due, ") + last : ""), chip: why, lvl: hv.go ? "ok" : "warn" };
  }
  function frostBits(now) {
    var fr = frost(now);
    if (!fr) return null;
    var lvl = fr.low <= 32 ? "bad" : fr.low <= 36 ? "warn" : "ok", hard = fr.low <= 28;   /* 2.102: 28°F and under is a hard freeze */
    return { k: "rb-frost", label: "FROST", fact: "Low " + Math.round(fr.low) + "°F around " + fr.at,
      sub: lvl === "ok" ? "No frost expected tonight" : lvl === "warn" ? "Near frost. Cover tender plants." : hard ? "Hard freeze. Protect plants, water lines and anything that holds water." : "Frost likely. Protect plants and water lines.",
      chip: lvl === "ok" ? "NO FROST" : lvl === "warn" ? "NEAR FROST" : hard ? "HARD FREEZE" : "FROST", lvl: lvl };
  }
  function rbBits(b, attrs) { return b ? rbLine({ cls: "rb-env " + b.k, attrs: attrs, label: b.label, fact: esc(b.fact), sub: esc(b.sub), chip: b.chip, lvl: b.lvl }) : ""; }
  function hiveRow(now) { return rbBits(hiveBits(now)); }
  function frostRow(now) { return rbBits(frostBits(now)); }
  /* The weather sheet (2.112, B4): the weather row in SHIP'S STATUS opens it over the screen. It is never kept open: it
     closes on CLOSE, a tap outside or Escape, and a reload starts without it. (Until 2.112 the details opened inside the row and
     stayed open across reloads.) */
  function rbWxBody(now) {
    var j = wxData();
    if (!j) return '<div class="empty">' + (state.wxErr ? "Weather didn't load. It retries in a minute." : "Loading weather…") + "</div>";
    var c = j.current || {}, dly = j.daily, di = Math.max(0, dly.time.indexOf(ymd(now))), fact = function (k, v) { return "<span><small>" + k + "</small><b>" + v + "</b></span>"; };
    return '<div class="rb-wxnow"><span class="rb-wxt tnum">' + Math.round(c.temperature_2m) + '°F</span><span class="rb-tx"><span class="rb-f">' + esc(rbCap(wxText(c.weather_code))) + "</span><small>High " +
      Math.round(dly.temperature_2m_max[di]) + "° · low " + Math.round(dly.temperature_2m_min[di]) + "°</small></span></div>" +
      '<div class="rb-wxfacts tnum">' + fact("WIND", Math.round(c.wind_speed_10m) + " mph") + fact("RAIN", dly.precipitation_probability_max[di] == null ? "–" : dly.precipitation_probability_max[di] + "%") +
      fact("SUNRISE", dly.sunrise[di].slice(11, 16)) + fact("SUNSET", dly.sunset[di].slice(11, 16)) + "</div>" +
      '<div class="rb-rows">' + hiveRow(now) + skEnvRow() + frostRow(now) + "</div>" +
      '<div class="rb-wxsrc">Weather by Open-Meteo · updated ' + esc(stamp(state.wx.fetched)) + "</div>";
  }
  function rbCap(t) { t = String(t || ""); return t.charAt(0) + t.slice(1).toLowerCase(); }
  function rbWxPaint() {
    var pl = place(), sh = $("detailSheet"), back = document.activeElement && document.activeElement.id === "detailClose";
    var h = '<div class="sbar"><span>◆ WEATHER' + (pl && pl.name ? " · " + esc(pl.name.toUpperCase()) : "") + "</span><span>TODAY</span></div>" +
      '<div class="sbody"><h3 id="detailTitle">WEATHER</h3><div class="rb-wxd">' + rbWxBody(new Date()) + "</div></div>" +
      '<div class="sfoot btnrow"><button type="button" class="btn ghost" data-act="atmo">THE SEASON SO FAR</button><button type="button" class="btn" id="detailClose">CLOSE</button></div>';   /* 2.102: ATMOSPHERICS keeps the season; the Bridge stays today */
    if (sh.classList.contains("rb-wxsheet") && sh.innerHTML === sh.dataset.rbh) return;   /* nothing new: leave it be */
    sh.className = "sheet rb-wxsheet";
    sh.style.setProperty("--c", "var(--chrome-a)");
    sh.innerHTML = h; sh.dataset.rbh = sh.innerHTML;
    if (back) $("detailClose").focus();
  }
  function rbWxOpen() { rbWxPaint(); showSheet("detailScrim"); $("detailClose").focus(); }
  function rbWxShown() { return !$("detailScrim").hidden && $("detailSheet").classList.contains("rb-wxsheet"); }
  function rbSheetClick(b) {   /* the weather sheet's own taps: they close it, then go */
    if (!$("detailSheet").classList.contains("rb-wxsheet")) return false;
    if (b.dataset.act === "atmo") { closeDetail(); go("atmospherics"); return true; }
    if (b.dataset.skgo !== undefined) { closeDetail(); skClick(b); return true; }
    return false;
  }
  if (bridgeOpen.env) { delete bridgeOpen.env; lsSet(LS_BOPEN, bridgeOpen); }   /* the old inline details' saved state (until 2.112) */


  /* --- captain's log + bearing (both stay on this iPad) --- */
  function bearings() { return lsGet(LS_BEARINGS) || []; }
  function bearingFor(today) {
    var b = bearings();
    return b.length ? b[((daysBetween("2000-01-01", today) + state.wmShift) % b.length + b.length) % b.length] : "";
  }

  function saveLog(text) {
    var log = lsGet(LS_LOG) || {}, today = ymd(new Date());
    if (text) log[today] = text; else delete log[today];
    var keep = {};
    Object.keys(log).sort().slice(-30).forEach(function (k) { keep[k] = log[k]; });
    lsSet(LS_LOG, keep);
  }

  /* Each Bridge panel shows its essentials; secondary readouts sit behind the + beside its title. */
  function moreBtn(key, title) {
    var open = !!bridgeOpen[key];
    return '<button type="button" class="ov-more" data-more="' + key + '" aria-expanded="' + open + '" aria-label="' + (open ? "Hide" : "Show") + " details for " + title + '"></button>';
  }

  function pnl(key, inner) { return '<section class="ov-pnl' + (bridgeOpen[key] ? " open" : "") + '" data-panel="' + key + '">' + inner + "</section>"; }   /* a panel whose extras open behind its + (REVIEW's TRENDS, LEDGER's spend) */

  /* ---------- BRIDGE: THREE WATCHES (2.110, D99; Timothy approved the mockup and postulates W1 to W10, 7 Dec) ----------
     Before that, the TIME RIBBON (2.63, D17's successor): one screen whatever the hour. Now the frame, the header and the
     condition pill stay put and the top of the screen follows the day:
       MORNING (06:00 until SET THE DAY is done, or 10:30): the briefing beside SET THE DAY (bearing, intent, picks, the clash),
         then SHIP'S STATUS and the ribbon.
       DAY (after that, and before 06:00 as NIGHT): the BEARING / INTENT bar, the ribbon, ORDERS OF THE DAY beside SHIP'S STATUS.
       EVENING (from 17:00): the bar, STAND DOWN (orders left, dinner, habits, the Log) beside TOMORROW, then the ribbon.
     Each thing shows once per screen (W3). SHIP'S STATUS shows only rows with a call to make (W7); the quiet readouts
     (briefing once read, SCIENCE, TAROT, ON THIS DAY) are a bank of buttons that light when they have something (W8).
     Sections are LCARS frames, a coloured bar with its label and an arm down the left, not grey cards (W6).
     The HORIZON and BALANCE panels left in 2.63; COMMS, BODY + HOME and the ribbon's pins and + in 2.110. */
  var RB_EVENING = 17 * 60;
  var condOpen = false;
  function condLevel(items) { return items.some(function (i) { return i.lvl === "bad"; }) ? "red" : items.length ? "yellow" : "green"; }
  function condItemHtml(i, today) {
    if (i.clash) return '<div class="ov-alert rb-clash ' + i.lvl + '"><button type="button" class="rb-cmain" data-day="' + i.day + '"><span class="ic">' + i.ic + '</span><span class="tx"><b>' + i.txt + "</b><small>" + i.sub + "</small></span>" + RB_CHEV + "</button>" +
      '<button type="button" class="btn sm rb-ack" data-clashack="' + esc(i.clash) + '">ACKNOWLEDGE</button></div>';
    var attrs = i.kd ? ' data-kd="' + esc(i.kd) + '"' : i.day ? ' data-day="' + i.day + '"' : i.act === "plan" ? ' data-act="plan" data-day="' + today + '"' : ' data-act="' + i.act + '"' + (i.fix ? ' data-fix="' + i.fix + '"' : "");
    return '<button type="button" class="ov-alert ' + i.lvl + '"' + attrs + '><span class="ic">' + i.ic + "</span><span class=\"tx\"><b>" + i.txt + "</b><small>" + i.sub + "</small></span>" +
      (i.go ? '<span class="go">' + i.go + "</span>" : "") + RB_CHEV + "</button>";   /* 2.112 (D): the whole row is the tap; .go stays for VoiceOver */
  }
  function condNominal(today) {
    var data = canPlan() ? state.tasks[today] : null, facts = [];
    if (data) facts.push(data.focus.length + (data.focus.length === 1 ? " priority" : " priorities") + " picked", "nothing overdue");
    facts.push("no clashes");
    if (state.sync.at) facts.push("synced " + stamp(state.sync.at));
    return '<div class="ov-nominal"><b>ALL SYSTEMS NOMINAL</b><small>' + esc(facts.join(" · ")) + "</small></div>";
  }
  function rbPill(level, n) {
    var s = $("condSlot"); if (!s) return;
    s.hidden = false;
    var h = '<button type="button" class="ov-cond ' + level + '" id="condPill" aria-expanded="' + (n ? "true" : String(condOpen)) + '" aria-label="Condition ' + level + ", " +
      (n ? n + (n === 1 ? " item needs" : " items need") + " you" : "nothing needs you") + '"><span class="lvl"><small>CONDITION</small><span>' + level.toUpperCase() + (n ? '<i class="tnum"> · ' + n + "</i>" : "") + "</span></span></button>";
    if (s.innerHTML !== h) s.innerHTML = h;
  }
  $("condSlot").addEventListener("click", function () {
    if (state.screen !== "bridge") return;
    var st = document.querySelector(".rb-alerts .ov-alert") || document.querySelector(".rb-step.rb-sclash:not(.done)");   /* in the morning a clash is SET THE DAY's last step */
    if (st) { var box = st.closest(".rb-alerts") || st; box.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" }); restartClass(box, "flash"); return; }   /* YELLOW or RED: what needs you is already in view */
    condOpen = !condOpen; render(true);
  });
  function rbAlerts(level, items, today) {
    if (!items.length && !condOpen) return "";
    return '<div class="rb-alerts ' + level + '" role="region" aria-label="Condition ' + level + '">' + (items.length ? items.map(function (i) { return condItemHtml(i, today); }).join("") : condNominal(today)) + "</div>";
  }
  /* The watch: MORNING needs at least one SET THE DAY step still open. Before 06:00 the DAY layout shows, named NIGHT. */
  function rbWatch(now, steps) {
    var m = minsOf(now);
    if (m >= RB_EVENING) return "evening";
    if (m >= BRIEF_FROM && m < BRIEF_FOLD && steps.some(function (x) { return !x.done; })) return "morning";
    return "day";
  }
  function rbWatchName(now) {
    return minsOf(now) < BRIEF_FROM ? "NIGHT WATCH" : state.rbWatch === "morning" ? "MORNING WATCH" : state.rbWatch === "evening" ? "EVENING WATCH" : "DAY WATCH";
  }
  /* The watch strip (2.110.1, Timothy's option B): MORNING · DAY · EVENING as three LCARS blocks above the date, the current
     one lit in its colour; before 06:00 none is lit and NIGHT WATCH is spelt out. The words live in CSS (data-l), so the
     eyebrow's text stays "MORNING WATCH · 08:10" for VoiceOver and the tests. */
  var RB_WATCHES = [["morning", "MORNING"], ["day", "DAY"], ["evening", "EVENING"]];
  function rbEyebrow(now) {
    var night = minsOf(now) < BRIEF_FROM, w = night ? "" : state.rbWatch || "day";
    return '<span class="wt-strip" aria-hidden="true">' + RB_WATCHES.map(function (x) { return '<i class="wt-b wt-' + x[0] + (x[0] === w ? " wt-on" : "") + '" data-l="' + x[1] + '"></i>'; }).join("") + "</span>" +
      '<span class="wt-name' + (night ? "" : " wt-hide") + '">' + rbWatchName(now) + " · </span>" + hm(now) + (hiddenNote() ? " · " + esc(hiddenNote()) : "");
  }
  function rbSetEyebrow(now) { var eb = $("eyebrow"), h = rbEyebrow(now); if (eb && eb.innerHTML !== h) eb.innerHTML = h; }
  function rbCard(cls, panel, c, inner) { return '<section class="rb-card' + (cls ? " " + cls : "") + '" data-panel="' + panel + '" style="--c: var(--' + c + ')">' + inner + "</section>"; }
  function renderBridge() {
    var now = new Date(), today = ymd(now), list = eventsFor(bridgeRange());
    var items = conditions(now, today, list).filter(function (i) { return !i.nopick; }), level = condLevel(items);   /* W3 (2.110): ORDERS, SET THE DAY and STAND DOWN say it already */
    rbPill(level, items.length);
    sfx.condition(level);
    if (canExport() && (!exs.d || Date.now() - exs.d.fetched > EXPORT_MS)) setTimeout(function () { loadExport(false); }, 0);   /* the export's state, for the condition */
    var brief = briefPanel(now), folded = brief.indexOf('class="br-fold"') > -1, paper = brief && !folded ? brief : "";
    var steps = rbSteps(now, today, list, items, folded), w = rbWatch(now, steps);
    state.rbWatch = w;
    var rib = rbCard("rb-ribbon", "now", "chrome-c", rbRibbon(now, list, today)), bank = rbBank(now, w);   /* B6: the bank, a strip of its own under the columns */
    var html;
    if (w === "morning") {
      var set = rbCard("rb-set", "set", "chrome-c", rbSetDay(today, steps)), al = rbAlerts(level, items.filter(function (i) { return !i.clash; }), today);
      html = al + (paper ? '<div class="rb-cols rb-lead">' + paper + set + "</div>" + rib + rbStatusCard(now, today, "morning", true) + bank
        : '<div class="rb-cols">' + set + rbStatusCard(now, today, "morning") + "</div>" + bank + rib);
    } else if (w === "evening") {
      html = paper + rbAlerts(level, items, today) + rbMission(today, true) +
        '<div class="rb-cols">' + rbCard("rb-sd", "standdown", "chrome-d", rbStandDown(now, today)) + '<div class="rb-stack">' + rbCard("rb-tm", "tomorrow", "chrome-c", rbTomorrow(now, list)) + rbStatusCard(now, today, "evening") + "</div></div>" + bank + rib;
    } else {
      html = paper + rbAlerts(level, items, today) + rbMission(today, false) + rib +
        '<div class="rb-cols">' + rbCard("", "prio", "chrome-b", rbOrders(today)) + rbStatusCard(now, today, "day") + "</div>" + bank;
    }
    var c = $("content"), sy = window.scrollY || 0, sc = c.scrollTop;   /* the minute redraw never moves the page (2.62.1's rule) */
    c.innerHTML = '<div class="rb rb-' + w + '">' + html + "</div>";
    c.querySelectorAll(".rb-bl").forEach(function (el) { if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) el.classList.add("rb-blx"); });   /* D: a ribbon block names itself only when the name fits */
    if (rbWxShown()) rbWxPaint();   /* the weather sheet follows the minute and a fresh forecast */
    if (c.scrollTop !== sc) c.scrollTop = sc;
    if ((window.scrollY || 0) !== sy) window.scrollTo({ top: sy, left: 0, behavior: "instant" });
    if (state.screen === "bridge") rbSetEyebrow(now);
    /* when the condition changes, the pill's color crossfades from the old one */
    var cEl = $("condPill");
    if (cEl && state.lastCond && state.lastCond !== level) { cEl.style.setProperty("--prev", "var(--" + { green: "ok", yellow: "warn", red: "bad" }[state.lastCond] + ")"); restartClass(cEl, "changed"); }
    state.lastCond = level;
    briefLoop();
    loadTasks(today, false);
    loadDates(false);
    loadWeather(false);
    var rdue = reviewDue(now);
    if (rdue && canReviews() && !reviewSaved(ymd(rdue))) loadWeek(rdue, false);
    briefMaybe();
  }
  /* --- the intent and the bearing: in SET THE DAY in the morning, in the bar under the header after --- */
  function rbIntent(today) {
    var log = lsGet(LS_LOG) || {};
    return '<input type="text" id="logIntent" maxlength="160" placeholder="One line: what makes today a good day?" autocomplete="off" enterkeyhint="done" value="' + esc(log[today] || "") + '">';
  }
  function rbBearing(today) {
    var bw = bearingFor(today);
    return bw ? '<button type="button" class="ov-bearing rb-bear" data-act="bearing" aria-label="Bearing: ' + esc(bw) + '. Tap to rotate"><span>' + esc(bw) + "</span></button>"
      : '<button type="button" class="ov-bearing rb-bear dim" data-act="systems"><span>Set your guiding words in SYSTEMS</span></button>';
  }
  function rbMission(today, eve) {
    return '<div class="rb-mission"><span class="rb-mcap" style="--c: var(--chrome-a)"></span><span class="rb-mk" style="--c: var(--chrome-a)">BEARING</span>' + rbBearing(today) +
      '<label class="rb-mk" for="logIntent" style="--c: var(--chrome-b)">' + (eve ? "YOU SET OUT TO" : "INTENT") + "</label>" + rbIntent(today) + '<span class="rb-mcap r" style="--c: var(--chrome-b)"></span></div>';
  }
  /* --- MORNING: SET THE DAY. A step is done when its thing is: the briefing folded, an intent written (and the field left,
     so the screen never changes under the typing), picks made, today's clashes acknowledged. Steps that don't apply aren't shown. --- */
  function rbSteps(now, today, list, items, folded) {
    var out = [], log = lsGet(LS_LOG) || {}, b = briefToday(now);
    if (state.conn && canAsk() && !lsGet(LS_BRIEFOFF) && state.caps.indexOf("brief") > -1) {
      var read = !!(b && folded);
      out.push({ k: "brief", done: read, label: "READ THE BRIEFING",
        body: read ? '<button type="button" class="rb-slink" data-brief="open">' + esc(b.headline || (b.paras[0] && b.paras[0].text) || "Read") + "</button>" : b ? "Beside this, or have it read to you" : br.busy ? "Compiling now" : br.err ? "Not compiled yet" : "Gathering today's facts",   /* 2.110.2: always after 06:00 in the morning watch */
        act: b && !read ? '<button type="button" class="btn sm ghost" data-brief="fold">DONE READING</button>' : "" });
    }
    out.push({ k: "intent", done: !!log[today] && !(document.activeElement && document.activeElement.id === "logIntent"), label: "SET AN INTENT", body: rbIntent(today), field: true });
    if (canPlan()) {
      var data = state.tasks[today], n = data ? data.focus.length : 0;
      out.push({ k: "orders", done: n > 0, label: "PICK TODAY'S ORDERS", body: !data ? "Loading your Master Task List…" : n ? n + (n === 1 ? " picked" : " picked") : "None picked yet",
        act: '<button type="button" class="btn sm plan" data-act="plan" data-day="' + today + '">' + (n ? "CHANGE" : "PLAN DAY") + "</button>" });
    }
    var open = items.filter(function (i) { return i.clash; }), any = open.length || (hasData(bridgeRange()) && clashGroups(list, now).some(function (g) { return clashAcked(today).indexOf(g.key) > -1; }));
    if (any) out.push({ k: "clash", done: !open.length, label: "CLEAR THE CLASH", body: open.length ? open[0].txt + (open.length > 1 ? " · and " + (open.length - 1) + " more" : "") : "Acknowledged for today",
      act: open.length ? '<button type="button" class="btn sm rb-ack" data-clashack="' + esc(open[0].clash) + '">ACKNOWLEDGE</button>' : "" });
    return out;
  }
  function rbSetDay(today, steps) {
    var n = steps.filter(function (x) { return x.done; }).length;
    return phead("SET THE DAY", n + " OF " + steps.length + " DONE") +
      '<div class="rb-sbear"><span class="rb-lab">BEARING</span>' + rbBearing(today) + "</div>" +
      '<ol class="rb-steps">' + steps.map(function (x, i) {
        return '<li class="rb-step rb-s' + x.k + (x.done ? " done" : "") + '"><span class="rb-num" aria-hidden="true">' + (x.done ? "✓" : p2(i + 1)) + "</span>" +
          '<span class="rb-stx">' + (x.field ? '<label class="rb-lab" for="logIntent">' + x.label + "</label>" : '<span class="rb-lab">' + x.label + (x.done ? " · DONE" : "") + "</span>") + "<span>" + x.body + "</span></span>" + (x.act || "") + "</li>";
      }).join("") + "</ol>" +
      '<div class="rb-note">Day watch takes over when these are done, or at 10:30.</div>';
  }
  /* --- the ribbon: now / next and the day, 07:00 to 21:00 --- */
  function rbDueList(today) {
    var data = canPlan() ? state.tasks[today] : null;
    if (!data) return [];
    var picked = {};
    data.focus.forEach(function (t) { picked[t.id] = 1; });
    return data.open.filter(function (t) { return t.due && t.due <= today && !picked[t.id] && t.status !== DONE; })
      .sort(function (a, b) { return a.due.localeCompare(b.due) || (PRI_RANK[a.priority] === undefined ? 3 : PRI_RANK[a.priority]) - (PRI_RANK[b.priority] === undefined ? 3 : PRI_RANK[b.priority]); });
  }
  function rbFreeAfter(timed, from) {   /* the first gap of 30 minutes or more after `from`, before 21:00 */
    var d0 = sod(from), end = new Date(+d0 + FOCUS_END * 36e5), t = from;
    var later = timed.filter(function (e) { return e._e > from; }).sort(function (a, b) { return a._s - b._s; });
    for (var i = 0; i < later.length; i++) {
      if (later[i]._s - t >= 30 * 60000) return { a: t, b: later[i]._s };
      if (later[i]._e > t) t = later[i]._e;
    }
    return end - t >= 30 * 60000 ? { a: t, b: null } : null;
  }
  function rbRibbon(now, list, today) {
    var de = dayEvents(visible(list), now), timed = de.timed, d0 = sod(now);
    var cur = timed.filter(function (e) { return e._s <= now && e._e > now; })[0];
    var next = timed.filter(function (e) { return e._s > now; })[0];
    var hn = hiddenNote(), html = phead("TIME RIBBON", "07:00 TO 21:00") + '<div class="rb-top"><div class="ov-now">';
    if (!hasData(bridgeRange()) && !timed.length) return html + '<span class="muted">' + (state.sync.status === "syncing" ? "Loading your calendars…" : "Calendar not loaded yet.") + "</span></div></div>";
    if (cur) html += '<span class="pill a-' + cur.area + ' ov-state">' + (cur.area === "break" ? esc(cur.breakWord.toUpperCase()) : "NOW") + '</span><span class="ov-cd tnum">' + durLabel((cur._e - now) / 60000) + '</span><span class="muted">left · ' + esc(cur.title) + "</span>";
    else if (next) html += '<span class="pill ok ov-state">FREE</span><span class="ov-cd tnum">' + durLabel((next._s - now) / 60000) + '</span><span class="muted">until ' + hm(next._s) + "</span>";
    else html += '<span class="pill ok ov-state">FREE</span><span class="ov-cd">CLEAR</span>';
    html += '</div><div class="rb-next">';
    if (next) {   /* W9: what follows it and the next free stretch ride on the NEXT line */
      state.index[next.id] = next;
      var after = timed.filter(function (e) { return e._s > next._s; }).length, gap = rbFreeAfter(timed, next._e);
      html += '<button type="button" class="ov-next a-' + next.area + pendingCls(next) + '" data-id="' + esc(next.id) + '"><span class="st"></span><span class="tx"><b>' + esc(next.title) + "</b><small>Next · " +
        hm(next._s) + " to " + hm(next._e) + " · " + areaName(next.area) + pendingTag(next) + (after ? " · then " + after + " more" : "") + (gap ? " · free " + hm(gap.a) + (gap.b ? " to " + hm(gap.b) : " on") : "") +
        '</small></span><span class="go tnum">IN ' + durLabel((next._s - now) / 60000) + "</span></button>";
    } else html += '<small class="rb-then">Nothing else on the calendar today</small>';
    html += (hn ? '<small class="rb-then">' + esc(hn) + "</small>" : "") + "</div></div>";
    if (de.allDay.length) html += '<div class="ov-allday">ALL DAY · ' + de.allDay.map(function (e) { return esc(e.title); }).join(" · ") + "</div>";
    var span = FOCUS_END - FOCUS_START, pct = function (h) { return ((h - FOCUS_START) / span * 100).toFixed(2); };
    var clash = {}, acked = clashAcked(today);
    clashGroups(visible(list), now).forEach(function (g) { var a = acked.indexOf(g.key) > -1 ? " ack" : ""; clash[g.own.id] = a; g.others.forEach(function (o) { clash[o.id] = a; }); });
    html += '<div class="ov-strip rb-band">';
    layout(timed, now, { y: function (h) { return h * 60; } }, 0).forEach(function (r) {
      var s = Math.max(FOCUS_START, r.s), e = Math.min(FOCUS_END, r.e);
      if (e <= s) return;
      state.index[r.ev.id] = r.ev;
      html += '<button type="button" class="ov-blk a-' + r.ev.area + (r.ev.id in clash ? " clash" + clash[r.ev.id] : "") + (r.ev.busy ? " busy" : "") + pendingCls(r.ev) + pastCls(r.ev) + '" data-id="' + esc(r.ev.id) +
        '" aria-label="' + esc(r.ev.title) + ", " + hm(r.ev._s) + " to " + hm(r.ev._e) + '" style="left:' + pct(s) + "%;width:" + (pct(e) - pct(s)).toFixed(2) +
        "%;top:calc(5px + (100% - 10px) * " + r.col + " / " + r.n + ");height:calc((100% - 10px) / " + r.n + ' - 2px)"><span class="rb-bl">' + esc(r.ev.title) + "</span></button>";
    });
    var nowH = posInDay(now, d0);
    if (nowH >= FOCUS_START && nowH <= FOCUS_END) html += '<span class="ov-nowln" style="left:' + pct(nowH) + '%"><i class="tnum">' + hm(now) + "</i></span>";
    return html + '</div><div class="ov-ticks">' + [7, 9, 11, 13, 15, 17, 19, 21].map(function (h) { return '<span class="tnum" style="left:' + pct(h) + '%">' + p2(h) + "</span>"; }).join("") + "</div>";
  }
  /* --- DAY: ORDERS OF THE DAY, the picks and what's due outside them --- */
  var RB_DUE = 2;   /* 2.112: two, so the day watch still fits one screen with the bank strip under it (the Condition names the rest) */
  function rbOrders(today) {
    var due = rbDueList(today);
    var html = prioritiesPanel(today, true, "", "ORDERS OF THE DAY");
    if (due.length) html += '<div class="ov-sub">' + due.length + (due.length === 1 ? " TASK" : " TASKS") + " DUE OR OVERDUE, NOT PICKED</div>" + due.slice(0, RB_DUE).map(function (t) {
      return '<button type="button" class="ov-due a-' + taskArea(t.area) + '" data-act="plan" data-day="' + today + '"><span class="st"></span><span class="tx"><b>' + esc(t.title) + "</b><small>" +
        [bare(t.priority), bare(t.area)].filter(Boolean).map(esc).join(" · ") + '</small></span><span class="pill ' + (t.due < today ? "bad" : "warn") + '">' + dueLabel(t.due, today) + "</span></button>";
    }).join("") + (due.length > RB_DUE ? '<div class="muted ov-morenote">+' + (due.length - RB_DUE) + " more in Plan Day</div>" : "");
    return html;
  }
  /* --- SHIP'S STATUS: only rows with a call to make (W7) ---
     2.112 (D101, B1 to B5): every row is drawn the same way. A label block in the frame's colour, the fact at 17 px, a grey
     line under it that wraps, a chip on the right that says its state in words (green ok, amber warn, red bad, grey
     neutral: colour carries state only), and a chevron when a tap opens something. At most five rows show; the rest
     wait behind +N MORE in the frame's title bar, and the cap never hides a row whose chip warns. */
  var RB_CAP = 5, rbAll = false, rbHabOpen = false;   /* both for this visit only, never saved */
  var RB_CHEV = '<i class="rb-chev" aria-hidden="true"></i>';
  function rbNoHead(h) { return String(h || "").replace(/^<div class="phead"[\s\S]*?<\/div>/, ""); }
  function rbChip(lvl, text) { return text ? '<span class="rb-chip ' + (lvl || "nt") + '">' + text + "</span>" : ""; }
  /* o: label, fact, sub (both HTML), chip + lvl, color (else the frame's), attrs (a button that opens something, with a
     chevron), acts (buttons under the text), end (a button on the right). With acts or end, or no attrs, it is a div. */
  function rbLine(o) {
    var btn = o.attrs != null && !o.acts && !o.end, tag = btn ? "button" : "div";
    return "<" + tag + (btn ? ' type="button"' : "") + ' class="rb-row' + (o.cls ? " " + o.cls : "") + (o.dim ? " dim" : "") + '"' + (o.attrs ? " " + o.attrs : "") +
      (o.color ? ' style="--c: var(--' + o.color + ')"' : "") + "><b>" + o.label + '</b><span class="rb-tx"><span class="rb-f">' + o.fact + "</span>" + (o.sub ? "<small>" + o.sub + "</small>" : "") +
      (o.acts ? '<span class="rb-acts">' + o.acts + "</span>" : "") + "</span>" + rbChip(o.lvl, o.chip) + (o.end || "") + (btn ? RB_CHEV : "") + "</" + tag + ">";
  }
  function wxBits(j, now) {   /* now, and rain if it's likely later today, else the day's range */
    var c = j.current || {}, d = j.daily, di = Math.max(0, d.time.indexOf(ymd(now))), from = ymd(now) + "T" + p2(now.getHours()) + ":00";
    var wet = wxHours(j).filter(function (x) { return x.day === ymd(now) && x.t >= from && x.hr <= 21 && x.rain != null && x.rain >= 50; })[0];
    return { fact: Math.round(c.temperature_2m) + "°F " + wxText(c.weather_code).toLowerCase(), sub: (wet ? "Rain likely from " + p2(wet.hr) + ":00 · " : "") + "High " + Math.round(d.temperature_2m_max[di]) + "°, low " + Math.round(d.temperature_2m_min[di]) + "°" };
  }
  function rbWx(now) {
    if (!place()) return rbLine({ attrs: 'data-act="systems"', label: "WEATHER", fact: "Set your location", sub: "SET LOCATION in SYSTEMS, for weather, hives and frost", dim: true });
    var j = wxData(), w = j ? wxBits(j, now) : null;
    return rbLine({ cls: "rb-wxrow", attrs: 'data-more="env" aria-haspopup="dialog" aria-label="Weather' + (w ? ": " + esc(w.fact) : "") + '. Opens the details"', label: "WEATHER",
      fact: w ? esc(w.fact) : state.wxErr ? "Weather didn't load" : "Loading weather…", sub: w ? esc(w.sub) : state.wxErr ? "It retries in a minute." : "" });
  }
  function rbKeyDate(today) {   /* the next key date within 14 days that the Condition doesn't already name */
    if (!canDates() || !state.dates) return "";
    var nh = 0, o = occurrences(today, ymd(addDays(parseYmd(today), 15))).filter(function (x) { return x.e >= today && (!x.d.holiday || nh++ < 1); })[0];
    if (!o) return "";
    var running = o.s < today, k = running ? daysBetween(today, o.e) : daysBetween(today, o.s);
    if (!running && k <= KD_WARN_DAYS) return "";   /* in the Condition already */
    return rbLine({ cls: "ov-kd", attrs: 'data-kd="' + esc(o.id) + '"', label: "KEY DATE", fact: esc(o.d.title) + (o.d.holiday ? " · holiday" : ""), sub: running ? k + " days left" : "In " + k + " days" });
  }
  /* HABITS (B1): one row, what's still open today, and a chip with the count. A tap opens the drawer with the habit chips. */
  var RB_HABS = [["med", "Meditate"], ["walk", "Exercise"], ["water", "Water"], ["card", "Debit card"]];
  function rbHabDone(d, id, goal) { return !!d && (id === "water" ? (d.water || 0) >= goal : id === "card" ? d.card != null : !!d[id]); }
  function rbHabits(today) {
    loadHabits(false);
    var d = hDay(today), goal = waterGoal(), open = RB_HABS.filter(function (h) { return !rbHabDone(d, h[0], goal); }), n = RB_HABS.length - open.length, hbm = habitMeta();
    var row = rbLine({ cls: "rb-habrow", attrs: 'data-rbhab="1" aria-expanded="' + rbHabOpen + '" aria-label="Habits: ' + n + " of " + RB_HABS.length + ' done. ' + (rbHabOpen ? "Hide" : "Show") + ' the habits"', label: "HABITS",
      fact: !hb.data && !d ? (hb.err ? "Habits didn't load" : "Loading your habits…") : open.length ? open.length + " open today" : "All done today",
      sub: open.map(function (h) { return h[0] === "water" ? "Water " + litres(d && d.water || 0).replace(" L", "") + " of " + litres(goal) : h[1]; }).join(" · "),
      chip: hb.data || d ? n + " OF " + RB_HABS.length + " DONE" : "", lvl: open.length ? "nt" : "ok" });
    return row + (rbHabOpen ? '<div class="rb-hab" data-panel="habits">' + rbNoHead(habitsPanel(today)) + (hbm === "SAVED TO NOTION" || hbm === "LOADING" ? "" : '<small class="rb-hmeta">' + hbm + "</small>") + "</div>" : "");   /* the saved state speaks only while a save is on its way or held */
  }
  function rbTonight(eve) {   /* TONIGHT: a row that opens MEALS; in STAND DOWN it asks what dinner was */
    var m = mlTonight();
    if (!m) return "";
    return eve ? rbLine({ cls: "rb-meal", attrs: 'id="mlLine"', label: "TONIGHT", fact: esc(m.name), sub: esc(m.brief), acts: '<span class="btnrow">' + m.acts + "</span>" })
      : rbLine({ cls: "rb-meal", attrs: 'id="mlLine" data-mlnow="open" aria-label="Tonight: ' + esc(m.name) + '. Opens MEALS"', label: "TONIGHT", fact: esc(m.name), sub: esc(m.brief) });
  }
  function rbStatus(now, today, w) {   /* [html, warns] per row, in a fixed order */
    var rows = [], eve = w === "evening", add = function (h, b) { if (h) rows.push({ h: h, hot: !!(b && (b.lvl === "warn" || b.lvl === "bad")) }); };
    if (!eve && canHabits()) add(rbHabits(today));
    if (!eve) add(rbTonight(false));
    if (!eve) add(rbWx(now));
    var fb = frostBits(now);
    if (!eve && fb && fb.lvl === "warn") add(rbBits(fb), fb);   /* at 32°F and under it's in the Condition */
    var rh = hiveDue(now), hb2 = rh && rh.due ? hiveBits(now) : null;
    if (hb2) add(rbBits(hb2), hb2);
    if (canSickbay() && skDays().length) { var r = skReady(), sb = r && r.lvl && r.lvl !== "ok" ? skEnvBits() : null; if (sb) add(skEnvRow(), sb); }
    if (state.conn && canInbox()) {
      loadInbox(false);
      var n = ibCount(), wt = ibWaiting(), first = wt[0] || ibQueued()[0], at = first && first.at ? new Date(first.at) : null;
      if (n) add(rbLine({ cls: "rb-inbox", attrs: 'data-act="inbox"', label: "INBOX", fact: (n === 1 ? "1 note" : n + " notes") + " to sort", sub: at && !isNaN(at) ? "Oldest " + DOW[at.getDay()] + " " + p2(at.getDate()) : "" }));
    }
    if (!eve) add(rbKeyDate(today));
    return rows;
  }
  function rbCapRows(rows) {   /* B5: five at most; the hidden ones never include a warning */
    if (rbAll || rows.length <= RB_CAP) return { show: rows, more: rows.length > RB_CAP ? -1 : 0 };
    var keep = rows.filter(function (r) { return r.hot; }).length, room = Math.max(0, RB_CAP - keep), show = rows.filter(function (r) { return r.hot || room-- > 0; });
    return { show: show, more: rows.length - show.length };
  }
  function rbStatusCard(now, today, w, wide) {
    var all = rbStatus(now, today, w);
    if (!all.length) return "";
    var c = rbCapRows(all), meta = c.more > 0 ? '<button type="button" class="rb-moreb" data-rball="1" aria-label="Show ' + c.more + ' more">+' + c.more + " MORE ›</button>"
      : c.more < 0 ? '<button type="button" class="rb-moreb" data-rball="0">FEWER ‹</button>' : "";
    return rbCard("rb-status" + (wide ? " wide" : ""), "status", "chrome-a", phead("SHIP'S STATUS", meta) + '<div class="rb-rows">' + c.show.map(function (r) { return r.h; }).join("") + "</div>");
  }
  /* --- the bank: quiet readouts, lit when they have something (W8). Since 2.112 (B6) a strip of its own across the
     screen, under the columns: outlined when quiet, filled when lit. --- */
  function rbBk(cls, attrs, label, readout, lit, color) {
    return '<button type="button" class="rb-bk' + (cls ? " " + cls : "") + (lit ? " lit" : "") + '" ' + attrs + ' style="--c: var(--' + color + ')"><b>' + label + "</b>" + (readout ? "<span>" + esc(readout) + "</span>" : "") + "</button>";
  }
  function rbBank(now, w) {
    var bk = [];
    if (w !== "morning" && state.conn && canAsk() && !lsGet(LS_BRIEFOFF) && state.caps.indexOf("brief") > -1) {
      var b = br.b;
      bk.push(b ? rbBk("rb-brief", 'data-brief="open" aria-label="Open the morning briefing"', "BRIEFING", briefToday(now) ? "" : "YESTERDAY'S", false, "chrome-b")
        : br.err ? rbBk("rb-brief", 'data-brief="now"', "BRIEFING", "COMPILE NOW", true, "chrome-b") : "");   /* none yet: no button to press */
    }
    if (state.conn && canScience() && !lsGet(LS_SCILINEOFF)) {
      sciDaily();
      var h = sciHeadline();
      bk.push(rbBk("rb-sci", 'data-act="science"', "SCIENCE", h ? h.t : "", !!h, h ? SCI_DEPTS[h.d][1] : "chrome-c"));
    }
    if (canTarot()) {
      loadTarot(false);
      var wk = tr.data ? trWeekly(sow(now)) : null, cd = wk && wk.cards[0];
      bk.push('<span class="rb-bkw" data-panel="tarot">' + (cd ? rbBk("", 'data-tropen="' + esc(wk.id) + '" aria-label="Tarot: ' + esc(trName(cd.id)) + (cd.rev ? ", reversed" : "") + ', this week"', "TAROT", "", false, "chrome-a")
        : rbBk("", tr.data ? 'data-trgo="weekly"' : 'data-act="tarot"', "TAROT", tr.data ? "DRAW THIS WEEK'S" : "", !!tr.data, "chrome-a")) + "</span>");
    }
    loadOtd();
    var fam = lin.today(), ys = canOtd() && otd.d && otd.d.today === ymd(now) ? otdYears() : [], n = ys.length + fam.length;
    if (canOtd() || fam.length) bk.push(rbBk("otd-bk", 'data-otd="0" aria-label="On this day: ' + (n ? n + (n === 1 ? " memory" : " memories") : "nothing in past years") + '"', "ON THIS DAY", n ? String(n) : "", n > 0, "chrome-d"));
    bk = bk.filter(Boolean);
    return bk.length ? '<div class="rb-bank" role="group" aria-label="Quiet readouts">' + bk.join("") + "</div>" : "";
  }
  /* --- EVENING: STAND DOWN and TOMORROW (W10), in the same rows since 2.112 --- */
  function rbStandDown(now, today) {
    var rows = "", open = 0;
    if (canPlan()) {
      var data = state.tasks[today];
      if (!data) rows += rbLine({ label: "ORDERS", fact: '<span class="muted">' + (state.tasksErr ? esc(state.tasksErr.msg) : "Loading your Master Task List…") + "</span>" });
      else {
        var f = data.focus, left = f.filter(function (t) { return t.status !== DONE; });
        if (left.length) open++;
        rows += rbLine({ cls: "rb-sdorders", label: "ORDERS", fact: !f.length ? "No orders were picked today" : !left.length ? "All " + f.length + " done" : (f.length - left.length) + " of " + f.length + " done",
          chip: f.length && !left.length ? "SECURED" : "", lvl: "ok",
          acts: left.length ? left.slice(0, 3).map(function (t) {
            var busy = !!state.taskBusy[t.id];
            return '<span class="rb-left"><span>' + esc(t.title) + '</span><span class="btnrow"><button type="button" class="chip sm" data-task="' + esc(t.id) + '" data-day="' + today + '"' + (busy ? " disabled" : "") + ">DONE</button>" +
              '<button type="button" class="chip sm" data-rbmove="' + esc(t.id) + '"' + (busy ? " disabled" : "") + ">MOVE TO TOMORROW</button></span></span>";
          }).join("") + (left.length > 3 ? '<span class="muted">+' + (left.length - 3) + " more in Plan Day</span>" : "") : "" });
      }
    }
    var m = mlTonight();
    if (m) { if (!m.done) open++; rows += rbTonight(true); }
    if (canHabits()) {
      var d = hDay(today), goal = waterGoal();
      if (!(d && d.med && d.walk && (d.water || 0) >= goal)) open++;
      rows += rbHabits(today);
    }
    if (canLog()) rows += rbLine({ cls: "rb-sdlog", label: "LOG", fact: "Write today's entry", sub: "LOG asks for the PIN, then opens today", end: '<button type="button" class="btn sm" data-rbgo="log">OPEN LOG</button>' });
    return phead("STAND DOWN", open ? open + " TO SECURE" : "SECURED") + '<div class="rb-rows rb-sdrows">' + (rows || '<div class="empty">Nothing to close out tonight.</div>') + "</div>";
  }
  function rbTomorrow(now, list) {
    var tm = addDays(sod(now), 1), de = dayEvents(visible(list), tm), t = de.timed.filter(function (e) { return !e.pending; }), rows = "";
    var allDay = de.allDay.length ? "All day: " + de.allDay.map(function (e) { return esc(e.title); }).join(", ") : "";
    if (t.length) {
      state.index[t[0].id] = t[0];
      var last = t.reduce(function (m, e) { return e._e > m ? e._e : m; }, t[0]._e);
      rows += rbLine({ attrs: 'data-id="' + esc(t[0].id) + '"', label: "FIRST", fact: esc(t[0].title) + " at " + hm(t[0]._s), sub: t.length + (t.length === 1 ? " event" : " events") + " · done by " + hm(last) + (allDay ? " · " + allDay : "") });
    } else rows += rbLine({ label: "FIRST", fact: "Nothing on the calendar", sub: allDay, dim: true });
    var j = wxData();
    if (j) {
      var k = ymd(tm), di = j.daily.time.indexOf(k), noon = wxHours(j).filter(function (x) { return x.day === k && x.hr === 12; })[0], rain = di > -1 ? j.daily.precipitation_probability_max[di] : null;
      if (di > -1) rows += rbLine({ attrs: 'data-act="atmo" aria-label="Tomorrow\'s weather. Opens ATMOSPHERICS"', label: "WEATHER", fact: noon ? rbCap(wxText(noon.code)) : "High " + Math.round(j.daily.temperature_2m_max[di]) + "°F",
        sub: "High " + Math.round(j.daily.temperature_2m_max[di]) + "°F, low " + Math.round(j.daily.temperature_2m_min[di]) + "°F" + (rain != null && rain >= 30 ? " · rain " + rain + "%" : "") });
    }
    var fb = frostBits(now);
    if (fb && fb.lvl === "warn") rows += rbBits(fb);   /* at 32°F and under it's in the Condition */
    rows += rbKeyDate(ymd(now));
    return phead("TOMORROW", SK_DOWL[tm.getDay()].toUpperCase() + " " + p2(tm.getDate()) + " " + MON[tm.getMonth()]) + '<div class="rb-rows">' + rows + "</div>" +
      (canPlan() ? '<div class="btnrow"><button type="button" class="btn plan" data-act="plan" data-day="' + ymd(tm) + '">PICK TOMORROW\'S ORDERS</button></div>' : "");
  }
  /* Taps of its own: acknowledging a clash, moving an order to tomorrow, opening LOG. */
  function rbClick(b) {
    var d = b.dataset;
    if (d.clashack) { clashAck(d.clashack); return true; }
    if (d.rbmove) { rbMove(d.rbmove); return true; }
    if (d.rbgo === "log") { go("log"); return true; }
    if (d.rbhab) { rbHabOpen = !rbHabOpen; render(true); var hr = document.querySelector(".rb-habrow"); if (hr) hr.focus(); return true; }
    if (d.rball) { rbAll = d.rball === "1"; render(true); return true; }
    if (d.more === "env" && state.screen === "bridge") { rbWxOpen(); return true; }
    return false;
  }
  function rbMove(id) {
    var today = ymd(new Date()), tm = ymd(addDays(new Date(), 1)), data = state.tasks[today];
    if (!data || state.taskBusy[id]) return;
    state.taskBusy[id] = true; render(true);
    apiPost({ action: "focus", id: id, day: tm }).then(function () {
      delete state.taskBusy[id];
      data.focus = data.focus.filter(function (t) { return t.id !== id; });
      data.open.forEach(function (t) { if (t.id === id) t.focus = tm; });
      saveTasks();
      toast("Moved to tomorrow's orders.");
      loadTasks(today, true);
      render(true);
    }).catch(function (err) { delete state.taskBusy[id]; toast("Not moved: " + describeTasks(err)); render(true); });
  }

