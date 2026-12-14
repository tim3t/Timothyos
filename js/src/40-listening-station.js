  /* ---------- LISTENING POST: the STATION (2.111, D100) ----------
     The first link from Bridge to the Raspberry Pi (docs/notes/listening-post.md, Station link v1). A panel under
     the tuner shows the station's vital signs, power, band conditions, the ISS hail and the STATION LOG (kept on the
     Pi, in the same file as the terminal's `log`), with BEACON and LIGHTS. The Pi's API (pi/stationd.py) is reached
     at its Tailscale address with a token; both are typed in SYSTEMS → LISTENING POST STATION and kept on this iPad
     (tos.lpst.v1, in backups, never synced). SIMULATE THE STATION (tos.lpsim.v1) shows invented readings instead.
     Nothing here touches the radio: its own requests, its own timer, 3 s at most a request; offline is one card. */
  var LS_LPST = "tos.lpst.v1", LS_LPSIM = "tos.lpsim.v1";
  var lps = (function () {
    var MS = 3000, EVERY = 30000, EVERY_OFF = 60000, MAX = 280;
    var S = { data: null, ok: false, err: "", asked: 0, at: 0, busy: false, last: null, lastAt: 0, beaconUntil: 0, bt: 0, sending: false, logErr: "", test: "", testOk: false, armForget: 0 };
    function conf() { var c = lsGet(LS_LPST); return c && c.url && c.token ? c : null; }
    function simOn() { return !!lsGet(LS_LPSIM); }
    function linked() { return simOn() || !!conf(); }

    /* ---- the simulated station: invented readings, kept for the session ---- */
    var SIM = null;
    function simData() {
      if (!SIM) SIM = { born: Date.now() - 533e6, lights: "on", log: [["2026.348", "09:38", "Checked the feed line after the wind. All tight."], ["2026.347", "21:04", "Loop mast up on the north side, guy lines set."], ["2026.347", "07:12", "Station quiet overnight, no throttling."]].map(function (x) { return { stardate: x[0], time: x[1], text: x[2] }; }) };
      var t = Date.now() / 1000, el = Math.round(Math.sin(t / 900) * 400) / 10;
      return { ok: true, station: "listening-post", api: "1.0", simulated: true,
        vitals: { uptime_s: Math.round((Date.now() - SIM.born) / 1000), cpu_c: Math.round((47 + Math.sin(t / 60) * 2) * 10) / 10, mem_used_mb: 612, mem_total_mb: 4048, disk_used_gb: 5.1, disk_total_gb: 29, ip: "10.0.0.42" },
        power: { raw: "0x0", now: [], since_boot: [], summary: "Healthy. No under-voltage or throttling now, none since boot." },
        bands: { sfi: 142, ssn: 96, k: 2, a: 8, age_s: 720, source: "hamqsl.com", rows: [["80m-40m", "Fair", "Good"], ["30m-20m", "Good", "Good"], ["17m-15m", "Good", "Fair"], ["12m-10m", "Fair", "Poor"]].map(function (r) { return { band: r[0], day: r[1], night: r[2] }; }) },
        hail: { range_km: Math.round(2400 - el * 30), elevation_deg: el, above: el > 0, altitude_km: 418, speed_kmh: 27580, age_s: 5 },
        lights: { state: SIM.lights, beacon: Math.max(0, Math.ceil((S.beaconUntil - Date.now()) / 1000)) }, log: SIM.log.slice(0, 10) };
    }
    function simReq(path, body) {
      return new Promise(function (res, rej) {
        setTimeout(function () {
          var d = simData(), now = new Date();
          if (path === "/v1/status") return res(d);
          if (path === "/v1/log") { var e = { stardate: now.getFullYear() + "." + String(Math.floor((sod(now) - new Date(now.getFullYear(), 0, 0)) / 864e5)).padStart(3, "0"), time: hm(now), text: body.text }; SIM.log.unshift(e); return res({ entry: e }); }
          if (path === "/v1/beacon") return d.lights.beacon ? rej({ code: "http_409" }) : res({ active: true, left_s: 15 });
          if (path === "/v1/lights") { SIM.lights = body.state; return res({ state: SIM.lights, beacon: 0 }); }
          rej({ code: "http_404" });
        }, 120);
      });
    }

    /* ---- requests: 3 s at most, the token in a header, never in the address ---- */
    function req(path, body, real) {
      if (simOn() && !real) return simReq(path, body);
      var c = conf(); if (!c) return Promise.reject({ code: "not_set" });
      var ac = typeof AbortController === "function" ? new AbortController() : null, late = false, t0 = Date.now();
      var tm = setTimeout(function () { late = true; if (ac) ac.abort(); }, MS);
      var h = { Authorization: "Bearer " + c.token }; if (body) h["Content-Type"] = "application/json";
      return fetch(c.url + path, { method: body ? "POST" : "GET", headers: h, body: body ? JSON.stringify(body) : undefined, cache: "no-store", signal: ac ? ac.signal : undefined })
        .catch(function () { clearTimeout(tm); throw { code: late ? "timeout" : navigator.onLine === false ? "offline" : "unreachable" }; })
        .then(function (r) {
          clearTimeout(tm);
          return r.json().catch(function () { return {}; }).then(function (j) {
            if (r.status === 401) throw { code: "unauthorized" };
            if (!r.ok) throw { code: "http_" + r.status, why: j && j.error, left: j && j.left_s };
            j.ms = Date.now() - t0; return j;
          });
        });
    }
    function errText(e) {
      var c = e && e.code;
      if (c === "timeout") return "No answer within 3 seconds.";
      if (c === "offline") return "This iPad is offline.";
      if (c === "unreachable") return "Can't reach the station.";
      if (c === "unauthorized") return "The station refused the token. Check it in SYSTEMS → LISTENING POST STATION.";
      if (c === "http_429") return "The station asked Bridge to slow down. Try again in a minute.";
      if (c === "http_503") return "The station can't reach its green light (the stationled group).";
      if (/^http_/.test(c || "")) return "The station answered with an error (" + c.slice(5) + ").";
      return "Something went wrong talking to the station.";
    }

    /* ---- reading the station ---- */
    function poll(force) {
      if (!linked() || S.busy) return;
      if (!force && Date.now() - S.asked < 4000) return;
      S.busy = true; S.asked = Date.now();
      var was = S.ok, first = !S.at;
      req("/v1/status").then(function (d) {
        S.data = d; S.ok = true; S.err = ""; S.last = d; S.lastAt = Date.now();
        if (d.lights && d.lights.beacon) S.beaconUntil = Date.now() + d.lights.beacon * 1000;
      }, function (e) {
        S.ok = false; S.err = errText(e);
        if (was || force) errLog("station", "status", e.code || "?", S.err);
      }).then(function () {
        S.busy = false; S.at = Date.now();
        if (state.screen === "listening") { if (first || was !== S.ok) render(true); else paint(); }   /* the eyebrow, the band's colour and TRY AGAIN follow the state */
      });
    }
    setInterval(function () {
      if (state.screen !== "listening" || document.hidden || !linked()) return;
      if (Date.now() - S.asked >= (S.ok ? EVERY : EVERY_OFF) - 500) poll();
    }, 5000);
    document.addEventListener("visibilitychange", function () { if (!document.hidden && state.screen === "listening") poll(); });
    function enter() { if (linked()) poll(); }
    function forget() { S.data = null; S.ok = false; S.err = ""; S.last = null; S.asked = 0; SIM = null; }

    /* ---- drawing ---- */
    function upTxt(s) { if (s == null) return "?"; var d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60); return d ? d + " D " + h + " H" : h ? h + " H " + m + " M" : m + " M"; }
    function ageTxt(s) { return s == null ? "" : s < 90 ? "just now" : s < 5400 ? Math.round(s / 60) + " min ago" : Math.round(s / 3600) + " h ago"; }
    function n1(x) { return x == null ? "?" : (Math.round(x * 10) / 10).toFixed(1); }
    function cond(w) { var k = String(w || "").toLowerCase(); return '<td class="lps-' + (k === "good" ? "g" : k === "fair" ? "f" : k === "poor" ? "p" : "u") + '">' + esc(String(w || "?").toUpperCase()) + "</td>"; }
    function bandName(b) { return esc(String(b || "").replace(/m-/i, "-").replace(/m$/i, " M").toUpperCase()); }
    function kv(rows) { return '<dl class="lps-kv">' + rows.map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + r[1] + "</dd>"; }).join("") + "</dl>"; }
    function statusLine() {
      if (!S.at && S.busy) return '<span class="lps-st">HAILING…</span>';
      if (S.ok) return '<span class="lps-st lps-on"><i class="lps-dot"></i>' + (S.data && S.data.simulated ? "SIMULATED" : "ONLINE") + " · CHECKED " + hm(new Date(S.at)) + "</span>";
      if (S.at) return '<span class="lps-st lps-off"><i class="lps-dot"></i>OFFLINE · ASKED ' + hm(new Date(S.at)) + "</span>";
      return '<span class="lps-st">NOT ASKED YET</span>';
    }
    function cards(d) {
      var v = d.vitals || {}, p = d.power || {}, b = d.bands || {}, h = d.hail || {}, lt = d.lights || {}, cpu = v.cpu_c;
      var pw = (p.now || []).length ? "p" : (p.since_boot || []).length ? "f" : p.raw ? "g" : "u";
      var vit = '<div class="lps-card" style="--c: var(--personal)"><p class="lps-lab">VITAL SIGNS</p>' +
        kv([["UPTIME", upTxt(v.uptime_s)], ["CPU", (cpu == null ? "?" : n1(cpu) + " °C") + (cpu == null ? "" : " <small>" + (cpu < 60 ? "cool" : cpu < 75 ? "warm" : "hot") + "</small>")],
          ["MEMORY", v.mem_total_mb ? n1(v.mem_used_mb / 1024) + " / " + n1(v.mem_total_mb / 1024) + " GB" : "?"], ["DISK", v.disk_total_gb ? n1(v.disk_used_gb) + " / " + Math.round(v.disk_total_gb) + " GB" : "?"], ["ADDRESS", esc(v.ip || "?")]]) +
        '<p class="lps-lab lps-gap">POWER</p><p class="lps-pw lps-' + pw + '">' + esc(p.summary || "Unknown.") + "</p></div>";
      var bnd = '<div class="lps-card" style="--c: var(--chrome-c)"><p class="lps-lab">BAND CONDITIONS</p>' + (b.pending || !b.rows ? '<p class="lps-dim">The station is reading the band report.</p>' :
        '<p class="lps-sum">SFI ' + esc(b.sfi) + " · SSN " + esc(b.ssn) + " · K " + esc(b.k) + " · A " + esc(b.a) + "</p>" +
        '<table class="lps-bt"><thead><tr><th>BAND</th><th>DAY</th><th>NIGHT</th></tr></thead><tbody>' + b.rows.map(function (r) { return "<tr><td>" + bandName(r.band) + "</td>" + cond(r.day) + cond(r.night) + "</tr>"; }).join("") + "</tbody></table>" +
        '<p class="lps-dim">From ' + esc(b.source || "hamqsl.com") + ", read by the station " + ageTxt(b.age_s) + ".</p>") + "</div>";
      var hail = '<div class="lps-card" style="--c: var(--chrome-d)"><p class="lps-lab">HAIL · ISS</p>' + (h.pending ? '<p class="lps-dim">The station is hailing the ISS.</p>' :
        (h.no_coordinates ? '<p class="lps-dim">Add LAT and LON to the station\'s settings for range and elevation.</p>' : '<p class="lps-hz' + (h.above ? " lps-up" : "") + '">' + (h.above ? "ABOVE THE HORIZON" : "BELOW THE HORIZON") + "</p>") +
        kv((h.no_coordinates ? [] : [["RANGE", Number(h.range_km).toLocaleString("en-US") + " KM"], ["ELEVATION", (h.elevation_deg < 0 ? "−" : "") + Math.abs(h.elevation_deg) + "°"]]).concat([["ALTITUDE", esc(h.altitude_km) + " KM"], ["SPEED", Number(h.speed_kmh).toLocaleString("en-US") + " KM/H"]])) +
        '<p class="lps-dim">Hailed ' + ageTxt(h.age_s) + ". Your coordinates stay on the station.</p>") + "</div>";
      var lgs = (d.log || []).slice(0, 10), left = Math.max(0, Math.ceil((S.beaconUntil - Date.now()) / 1000)), lst = lt.state;
      var log = '<div class="lps-card lps-logc" style="--c: var(--chrome-b)"><p class="lps-lab">STATION LOG · LAST ' + lgs.length + " · KEPT ON THE PI</p>" +
        (lgs.length ? '<dl class="lps-lg">' + lgs.map(function (e) { return "<dt>" + esc(e.stardate) + " " + esc(e.time) + "</dt><dd>" + esc(e.text) + "</dd>"; }).join("") + "</dl>" : '<p class="lps-dim">No entries yet.</p>') +
        '<label class="lps-lab lps-gap" for="lpsNew" id="lpsCount">NEW ENTRY · PLAIN TEXT · 0 / ' + MAX + "</label>" +
        '<div class="lps-add"><input type="text" id="lpsNew" maxlength="' + MAX + '" placeholder="What happened at the station" autocomplete="off" enterkeyhint="send"><button type="button" class="lps-btn" data-lps="log"' + (S.sending ? " disabled" : "") + ">" + (S.sending ? "LOGGING…" : "LOG IT") + "</button></div>" +
        '<p class="lps-err" id="lpsLogErr" role="alert">' + esc(S.logErr) + "</p></div>";
      var light = '<div class="lps-card" style="--c: var(--chrome-a)"><p class="lps-lab">STATUS LIGHT</p>' +
        '<button type="button" class="lps-btn lps-wide" id="lpsBeacon" data-lps="beacon"' + (left ? " disabled" : "") + ">" + (left ? "BLINKING · " + left + " S" : "BEACON · BLINK 15 S") + "</button>" +
        '<p class="lps-dim">Blinks the green light so you can find the station.</p><p class="lps-lab lps-gap">LIGHTS</p>' +
        (lst === "unknown" ? '<p class="lps-dim">The station can\'t read its green light. Check the stationled group (README, Link the Listening Post station).</p>' :
          '<div class="lps-seg" role="group" aria-label="Status light"><button type="button" class="lps-chip" data-lpslight="on" aria-pressed="' + (lst === "on") + '">ON</button><button type="button" class="lps-chip" data-lpslight="off" aria-pressed="' + (lst === "off") + '">NIGHT · DARK</button></div>' +
          '<p class="lps-dim">Goes dark by itself at night, on the station\'s own schedule.</p>') + "</div>";
      return '<div class="lps-row3">' + vit + bnd + hail + '</div><div class="lps-row2">' + log + light + "</div>";
    }
    function offline() {
      var L = S.last, v = (L && L.vitals) || {}, l0 = L && L.log && L.log[0];
      return '<div class="lps-row2"><div class="lps-card lps-offc" style="--c: var(--warn)"><p class="lps-big">STATION OFFLINE</p><p>' + esc(S.err) + " The radio above keeps playing. Bridge asks again every minute while you are here, or tap <b>TRY AGAIN</b>.</p>" +
        (L ? '<p class="lps-lab lps-gap">LAST HEARD ' + hm(new Date(S.lastAt)) + '</p><p class="lps-dim">Up ' + upTxt(v.uptime_s).toLowerCase() + (v.cpu_c != null ? " · CPU " + n1(v.cpu_c) + " °C" : "") + (L.power && L.power.raw ? " · power " + (L.power.now && L.power.now.length ? "needs a look" : "healthy") : "") + (l0 ? " · log entry " + esc(l0.stardate) + " " + esc(l0.time) : "") + "</p>" : "") +
        '<p class="lps-lab lps-gap">WORTH A LOOK</p><p class="lps-dim">Is Tailscale on for this iPad? Does <b>station</b> answer over SSH in a-Shell? The ERROR LOG in SYSTEMS has each failure under STATION.</p></div></div>';
    }
    function dataHtml() {
      if (S.ok && S.data) return cards(S.data);
      if (S.at && !S.ok) return offline();
      return '<p class="lps-dim lps-wait">Hailing the station…</p>';
    }
    function html() {
      if (!linked()) return '<section class="lps" aria-label="Station"><div class="lps-card lps-unl" style="--c: var(--line)"><div><p class="lps-big lps-sm">STATION NOT LINKED</p><p class="lps-dim">Add the Raspberry Pi\'s address and token in SYSTEMS (README, Link the Listening Post station). Until then the radio works as it does today.</p></div>' +
        '<button type="button" class="lps-btn" data-lps="sys">OPEN SYSTEMS</button></div></section>';
      var name = S.last && S.last.station ? String(S.last.station).toUpperCase() : "LISTENING POST";
      return '<section class="lps' + (S.ok ? "" : S.at ? " lps-down" : "") + '" aria-label="Station"><div class="lps-band"><span class="lps-tag">STATION · ' + esc(name) + '</span><i class="lps-rule"></i><span id="lpsSt">' + statusLine() + "</span>" +
        '<button type="button" class="lps-btn lps-ghost" data-lps="refresh">' + (S.ok || !S.at ? "REFRESH" : "TRY AGAIN") + '</button></div><div id="lpsData">' + dataHtml() + "</div></section>";
    }
    function busyTyping() { var i = $("lpsNew"); return !!(i && (document.activeElement === i || i.value)); }
    function paint() {
      var st = $("lpsSt"); if (st) st.innerHTML = statusLine();
      var box = $("lpsData"); if (!box || busyTyping()) return;
      box.innerHTML = dataHtml(); wire();
    }
    function wire() {
      var i = $("lpsNew"); if (!i || i.dataset.w) return; i.dataset.w = "1";
      var count = function () { var c = $("lpsCount"); if (c) c.textContent = "NEW ENTRY · PLAIN TEXT · " + i.value.length + " / " + MAX; };
      i.addEventListener("input", count); count();
      i.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); send(); } });
    }
    function plain(t) { return t.length > 0 && t.length <= MAX && !/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/.test(t); }
    function send() {
      var i = $("lpsNew"); if (!i || S.sending) return;
      var t = i.value.trim(), er = $("lpsLogErr");
      if (!plain(t)) { S.logErr = t ? "One line of plain text, up to " + MAX + " characters." : "Write something first."; if (er) er.textContent = S.logErr; return; }
      S.sending = true; S.logErr = "";
      req("/v1/log", { text: t }).then(function (j) {
        i.value = ""; i.blur();
        if (S.data && j.entry) { S.data.log = [j.entry].concat(S.data.log || []).slice(0, 10); }
        toast("Logged on the station");
      }, function (e) { S.logErr = e.why === "too_long" || e.why === "not_plain_text" ? "One line of plain text, up to " + MAX + " characters." : errText(e); errLog("station", "log", e.code || "?", S.logErr); })
        .then(function () { S.sending = false; paint(); });
    }
    function beaconTick() {
      clearTimeout(S.bt);
      var b = $("lpsBeacon"), left = Math.max(0, Math.ceil((S.beaconUntil - Date.now()) / 1000));
      if (b) { b.disabled = !!left; b.textContent = left ? "BLINKING · " + left + " S" : "BEACON · BLINK 15 S"; }
      if (left && state.screen === "listening") S.bt = setTimeout(beaconTick, 1000);
    }
    function act(path, body, then) {
      req(path, body).then(then, function (e) {
        if (e.code === "http_409") { if (e.left) S.beaconUntil = Date.now() + e.left * 1000; toast(e.why === "beacon_running" ? "The beacon is blinking: try again in a moment" : "Already blinking"); beaconTick(); return; }
        toast(errText(e)); errLog("station", path.slice(4), e.code || "?", errText(e));
      });
    }
    function click(b) {
      var d = b.dataset;
      if (d.lps === "refresh") { poll(true); paint(); return true; }
      if (d.lps === "sys") { sysJump("LISTENING POST STATION"); return true; }
      if (d.lps === "log") { send(); paint(); return true; }
      if (d.lps === "beacon") { act("/v1/beacon", {}, function (j) { S.beaconUntil = Date.now() + (j.left_s || 15) * 1000; beaconTick(); }); return true; }
      if (d.lpslight) { act("/v1/lights", { state: d.lpslight }, function (j) { if (S.data) S.data.lights = j; paint(); }); return true; }
      var a = d.act;
      if (a === "lpssave") { save(); return true; }
      if (a === "lpssim") { if (simOn()) lsDel(LS_LPSIM); else lsSet(LS_LPSIM, true); forget(); S.test = ""; render(true); return true; }
      if (a === "lpsforget") {
        if (Date.now() - S.armForget > 4000) { S.armForget = Date.now(); render(true); return true; }
        lsDel(LS_LPST); forget(); S.test = ""; S.armForget = 0; toast("Station address and token forgotten on this iPad"); render(true); return true;
      }
      return false;
    }

    /* ---- SYSTEMS → LISTENING POST STATION ---- */
    function section() {
      var c = conf(), sim = simOn(), armed = Date.now() - S.armForget < 4000;
      return '<section id="sec-lps">' + phead("LISTENING POST STATION", sim ? "SIMULATED" : c ? (S.testOk || S.ok ? "LINKED" : "SET") : "OFF") + '<dl class="kv">' +
        "<dt>ADDRESS</dt><dd>" + (c ? esc(c.url) : '<span class="muted">Not set</span>') + "</dd>" +
        "<dt>TOKEN</dt><dd>" + (c ? "•••• " + esc(c.token.slice(-4)) : '<span class="muted">Not set</span>') + "</dd>" +
        '<dt>CHANGE</dt><dd><div class="ov-place"><input type="url" id="lpsUrl" placeholder="https://listening-post.your-tailnet.ts.net" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + (c ? esc(c.url) : "") + '">' +
        '<input type="password" id="lpsTok" placeholder="' + (c ? "Token (leave blank to keep)" : "The token made on the station") + '" autocomplete="off" autocapitalize="off" spellcheck="false"></div>' +
        '<div class="btnrow" style="margin-top:8px"><button type="button" class="btn" data-act="lpssave">SAVE AND TEST</button>' +
        (c ? '<button type="button" class="btn ghost" data-act="lpsforget">' + (armed ? "TAP AGAIN TO FORGET" : "FORGET") + "</button>" : "") + "</div>" +
        '<div class="' + (S.testOk ? "okmsg" : "err") + '" id="lpsTest" role="alert">' + esc(S.test) + "</div></dd>" +
        '<dt>SIMULATE</dt><dd><button type="button" class="btn ' + (sim ? "" : "ghost") + '" data-act="lpssim" aria-pressed="' + sim + '">SIMULATE THE STATION: ' + (sim ? "ON" : "OFF") + "</button></dd></dl>" +
        '<small class="muted">The Raspberry Pi\'s own address inside Tailscale and the token made on it (README, Link the Listening Post station). Kept on this iPad and in backups, never sent to your other iPad. ' +
        (sim ? "Simulation is on: the panel shows invented readings until you turn it off." : "SIMULATE THE STATION shows the panel with invented readings.") + "</small></section>";
    }
    function save() {
      var url = ($("lpsUrl").value || "").trim().replace(/\/+$/, ""), tok = ($("lpsTok").value || "").trim(), cur = conf(), out = $("lpsTest");
      var say = function (m, ok) { S.test = m; S.testOk = !!ok; if (out) { out.textContent = m; out.className = ok ? "okmsg" : "err"; } };
      if (!/^https:\/\/[^\s/]+\.ts\.net$/i.test(url) && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(url)) return say("Use the station's Tailscale address, like https://listening-post.your-tailnet.ts.net (no path).");
      if (!tok && !cur) return say("Enter the token made on the station.");
      lsSet(LS_LPST, { url: url, token: tok || cur.token }); forget();
      say("Testing…");
      req("/v1/status", null, true).then(function (d) {
        var was = simOn(); lsDel(LS_LPSIM);
        S.data = d; S.ok = true; S.last = d; S.at = S.lastAt = Date.now(); S.asked = Date.now();
        say("Answered in " + (d.ms / 1000).toFixed(1) + " s. " + (d.station || "station") + " · API " + (d.api || "?") + " · up " + upTxt((d.vitals || {}).uptime_s).toLowerCase() + (was ? " · simulation turned off" : ""), true);
      }, function (e) { say(errText(e) + (e.code === "unreachable" || e.code === "timeout" ? " Is Tailscale on for this iPad, and is the station's API running (README, Link the Listening Post station)?" : "")); errLog("station", "test", e.code || "?", errText(e)); }).then(function () { render(true); });
    }
    function eyebrow() {
      if (!linked()) return "LOCAL RECEIVER OFFLINE · INTERNET RELAY";
      if (S.ok) return "STATION " + (S.data && S.data.simulated ? "SIMULATED" : "ONLINE") + " · INTERNET RELAY";
      return (S.at ? "STATION OFFLINE" : "STATION") + " · INTERNET RELAY";
    }
    return { html: html, wire: wire, enter: enter, click: click, section: section, eyebrow: eyebrow, poll: poll };
  })();
