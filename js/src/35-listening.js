  /* ---------- LISTENING POST (2.101, D91): internet relay until the receiver ----------
     The station for the Raspberry Pi and RTL-SDR still being rigged (docs/notes/listening-post.md). Until the Pi
     answers it plays stations over the internet, from Radio Browser (radio-browser.info), a free community directory
     the iPad reads directly (CORS open, no key). Timothy's picks (3 Dec): his state may go to the directory; AM and FM
     list stations in that state whose listing names a dial frequency (internet-only stations left out); SHORTWAVE
     lists shortwave broadcasters' streams from anywhere; only https streams (an HTTPS page can't play http audio).
     The viewscreen draws the stream's own sound (audio 0 to 8 kHz, labelled so) through a Web Audio analyser when the
     stream allows it (CORS); otherwise a SIMULATED waterfall, labelled. Two audio elements: one routed through the
     analyser (crossOrigin), one plain (a stream that won't share its sound plays there; routed, it would be silent).
     Both are unlocked inside the LISTEN tap, so a later switch or SEEK still plays on the iPad. The station keeps
     playing around Bridge with a small bar (STOP, or a tap back here), as AUDIO's does; AUDIO, HOLODECK, RESSIKAN
     and the LOUNGE stop it. Lists are read on entering the station, at most once a day, or when the state changes.
     tos.lp.v1 = { state, band, last } (PROFILE SYNC, backups); tos.lpdir.v1 the lists (a copy). */
  var LS_LP = "tos.lp.v1", LS_LPDIR = "tos.lpdir.v1";
  var lp = (function () {
    var HOSTS = ["de1", "de2", "all"], DAY = 864e5, LIST_MS = 12000, WAIT_MS = 15000, QUIET_S = 4, TOP_HZ = 8000, KEEP = 60;
    var STATES = ["Alabama", "Alaska", "Arizona", "Arkansas", "California", "Colorado", "Connecticut", "Delaware", "District of Columbia", "Florida", "Georgia", "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey", "New Mexico", "New York", "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania", "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", "Vermont", "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming"];
    var BANDS = [["am", "AM"], ["fm", "FM"], ["sw", "SHORTWAVE"]];
    /* The directory tags few https streams "shortwave" (two on 3 Dec), so SHORTWAVE adds international broadcasters
       that also transmit on shortwave, by their directory ids (one read): BBC World Service, Radio Exterior de Espana,
       NHK World Radio, Radio Vaticana English, ABC Radio Australia, All India Radio News, Radio Romania International.
       Their many frequencies change by season, so their dial reads DIAL NOT LISTED (a schedule could fill it later). */
    var SW_IDS = ["598c4d0e-6b06-43fb-bff4-717c591213a9", "c9802580-7f04-46ea-be34-d8d0b98e8710", "a6d3e86c-0d17-4dd5-a587-5b30f31fd837", "5e5546ea-e811-4351-bb90-1cef3ed5be71",
      "25846e2f-5ab8-4311-a8eb-338345cb421b", "de87b1e5-9108-4e1f-a602-53af7547ca8a", "ca4b428b-7652-44f6-ae27-dccf8213d76a"];
    var cfg = Object.assign({ state: "", band: "fm", last: "" }, lsGet(LS_LP) || {});
    if (STATES.indexOf(cfg.state) < 0) cfg.state = "";
    if (!/^(am|fm|sw)$/.test(cfg.band)) cfg.band = "fm";
    var dir = lsGet(LS_LPDIR) || {};   /* { local: { state, at, am: [], fm: [] }, sw: { at, list: [] } } */
    var X = { cur: null, play: false, wait: false, mode: "", tried: {}, noRead: {}, waitT: 0, cors: null, plain: null, ac: null, an: null, buf: null, scr: null, raf: 0, last: 0, mt: 0,
      quietT: 0, quietAt: 0, load: { local: false, sw: false }, err: { local: "", sw: "" }, unlocked: false };

    function save() { lsSet(LS_LP, cfg); }
    function on() { return X.play; }

    /* ---- the directory ---- */
    function get(path) {
      var i = 0;
      function one() {
        var ctl = window.AbortController ? new AbortController() : null, t = setTimeout(function () { if (ctl) ctl.abort(); }, LIST_MS);
        return fetch("https://" + HOSTS[i] + ".api.radio-browser.info" + path, ctl ? { signal: ctl.signal } : {}).then(function (r) {
          clearTimeout(t); if (!r.ok) throw new Error("http " + r.status); return r.json();
        }).catch(function (e) { clearTimeout(t); if (++i < HOSTS.length) return one(); throw e; });
      }
      return one();
    }
    /* Where a station sits on the dial, from its name and tags: FM 88.1 to 107.9 MHz; AM 530 to 1700 kHz in steps of 10
       with "AM" or a call sign beside it (WXYZ 1100); shortwave in kHz or MHz between 2.3 and 26.1 MHz. Hz, or null. */
    function dialOf(s, band) {
      var t = (s.name || "") + " " + (s.tags || "").replace(/,/g, " "), m;
      var fm = t.match(/(?:^|[^\d.])(8[89]|9\d|10[0-7])\.(\d)(?![\d.])/);
      if (band === "fm") return fm ? (+fm[1] + +fm[2] / 10) * 1e6 : null;
      if (band === "am") {
        if (fm) return null;
        m = t.match(/(?:^|\D)(5[3-9]0|[6-9]\d0|1[0-6]\d0|1700)(?!\d|\.\d)/);
        return m && (/\bAM\b/i.test(t) || /\b[KW][A-Z]{2,3}\b/.test(s.name || "")) ? +m[1] * 1e3 : null;
      }
      m = t.match(/(?:^|\D)(\d{4,5})\s*khz/i);
      if (m && +m[1] >= 2300 && +m[1] <= 26100) return +m[1] * 1e3;
      m = t.match(/(?:^|[^\d.])(\d{1,2}\.\d{2,3})\s*mhz/i);
      if (m && +m[1] >= 2.3 && +m[1] <= 26.1) return Math.round(+m[1] * 1e3) * 1e3;
      return null;
    }
    function rec(s, band) {
      var tags = (s.tags || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 2).join(", ");
      var sub = [tags ? tags.charAt(0).toUpperCase() + tags.slice(1) : "", band === "sw" ? s.country || "" : s.codec && s.codec !== "UNKNOWN" ? s.codec + (s.bitrate ? " " + s.bitrate : "") : ""].filter(Boolean).join(" · ");
      return { id: s.stationuuid, n: bare(s.name || "").slice(0, 60) || "Unnamed station", d: dialOf(s, band), u: s.url_resolved || s.url, s: sub };
    }
    function shape(rows, band) {
      var seen = {}, out = [];
      (rows || []).forEach(function (s) {
        var u = s.url_resolved || s.url || "";
        if (!/^https:\/\//i.test(u) || !s.stationuuid) return;
        var r = rec(s, band);
        if (band !== "sw" && r.d == null) return;   /* AM and FM: only stations with a place on the dial */
        var k = band === "sw" ? r.n.toLowerCase() : band + r.d;
        if (seen[k]) return; seen[k] = 1; out.push(r);   /* the directory's order is by listeners: the first stream of a station wins */
      });
      out.sort(function (a, b) { return (a.d == null) - (b.d == null) || (a.d || 0) - (b.d || 0); });
      return out.slice(0, KEEP);
    }
    function aged(part) { var d = dir[part]; return !d || Date.now() - d.at > DAY || (part === "local" && d.state !== cfg.state); }
    function loadLocal(force) {
      if (!cfg.state || X.load.local || (!force && !aged("local"))) return;
      X.load.local = true; X.err.local = "";
      var st = cfg.state;
      get("/json/stations/search?countrycode=US&state=" + encodeURIComponent(st) + "&stateExact=true&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=400").then(function (j) {
        dir.local = { state: st, at: Date.now(), am: shape(j, "am"), fm: shape(j, "fm") }; lsSet(LS_LPDIR, dir);
      }).catch(function () { X.err.local = "The station directory can't be reached just now." + (dir.local && dir.local.state === st ? " These are the stations kept from the last time." : ""); })
        .then(function () { X.load.local = false; if (state.screen === "listening") render(true); });
    }
    function loadSw(force) {
      if (X.load.sw || (!force && !aged("sw"))) return;
      X.load.sw = true; X.err.sw = "";
      Promise.all([get("/json/stations/search?tag=shortwave&hidebroken=true&is_https=true&order=clickcount&reverse=true&limit=150"),
        get("/json/stations/byuuid?uuids=" + SW_IDS.join(",")).catch(function () { return []; })]).then(function (j) {
        dir.sw = { at: Date.now(), list: shape(j[0].concat(j[1].filter(function (s) { return s.lastcheckok !== 0; })), "sw") }; lsSet(LS_LPDIR, dir);
      }).catch(function () { X.err.sw = "The station directory can't be reached just now." + (dir.sw ? " These are the stations kept from the last time." : ""); })
        .then(function () { X.load.sw = false; if (state.screen === "listening") render(true); });
    }
    function list(band) {
      band = band || cfg.band;
      if (band === "sw") return (dir.sw && dir.sw.list) || [];
      return (dir.local && dir.local.state === cfg.state && dir.local[band]) || [];
    }
    function enter() { if (cfg.band === "sw") loadSw(false); else loadLocal(false); }

    /* ---- the dial ---- */
    function unitOf(s) { return !s || s.d == null ? "" : s.d < 2e6 ? "KHZ" : "MHZ"; }
    function dialTxt(s) {
      if (!s || s.d == null) return null;
      if (s.d < 2e6) return String(Math.round(s.d / 1e3));
      return s.d < 3e7 ? (s.d / 1e6).toFixed(3) : (s.d / 1e6).toFixed(1);
    }
    function bandOf(s) { return s.d == null || (s.d >= 2.3e6 && s.d < 3e7) ? "sw" : s.d < 2e6 ? "am" : "fm"; }

    /* ---- sound ---- */
    function els() {
      if (!X.cors) {
        X.cors = new Audio(); X.cors.crossOrigin = "anonymous"; X.cors.preload = "none";
        X.plain = new Audio(); X.plain.preload = "none";
        [X.cors, X.plain].forEach(function (a) {
          a.addEventListener("playing", function () { if (X.play && a === cur()) { X.wait = false; clearTimeout(X.waitT); X.tried = {}; paint(); } });
          a.addEventListener("error", function () { if (X.play && a === cur() && a.getAttribute("src")) failed(); });
        });
      }
    }
    function cur() { return X.mode === "cors" ? X.cors : X.mode === "plain" ? X.plain : null; }
    function ctx() {
      try {
        if (!X.ac) {
          X.ac = axMake("listening post");
          X.an = X.ac.createAnalyser(); X.an.fftSize = 1024; X.an.smoothingTimeConstant = 0.5;
          var src = X.ac.createMediaElementSource(X.cors); src.connect(X.an); X.an.connect(X.ac.destination);
        }
        if (X.ac.state !== "running") X.ac.resume();
      } catch (e) { X.an = null; }
    }
    /* Inside the tap: both elements play a silent clip once, so the iPad lets either play a stream later. */
    function unlock() {
      if (X.unlocked) return; X.unlocked = true;
      [X.cors, X.plain].forEach(function (a) { a.src = VA_SILENT; var p = a.play(); if (p && p.then) p.then(function () { if (a.getAttribute("src") === VA_SILENT) a.pause(); }, function () { /* the next tap */ }); });
    }
    function quiet(a) { try { a.pause(); a.removeAttribute("src"); a.load(); } catch (e) { /* nothing playing */ } }
    function attempt(mode) {
      var a = mode === "cors" ? X.cors : X.plain, other = mode === "cors" ? X.plain : X.cors;
      quiet(other); X.mode = mode; X.wait = true; X.quietT = 0;
      a.src = X.cur.u;
      var p = a.play(); if (p && p.catch) p.catch(function (e) { if (e && e.name === "NotAllowedError" && X.play && a === cur()) { stop(); toast("Tap LISTEN again to start the sound."); } });
      clearTimeout(X.waitT);
      X.waitT = setTimeout(function () { if (X.play && X.wait && a === cur()) failed(); }, WAIT_MS);
      paint();
    }
    function start(fromTap) {
      if (!X.cur) return;
      els();
      if (fromTap) { ctx(); unlock(); }
      if (typeof pl !== "undefined" && pl.el && !pl.el.paused) pl.el.pause();   /* AUDIO's player gives way */
      X.play = true;
      attempt(X.noRead[X.cur.id] || !X.an ? "plain" : "cors");
    }
    /* A stream that wouldn't load: through the analyser first, then plain (it won't share its sound), then the next station. */
    function failed() {
      if (X.mode === "cors") { X.noRead[X.cur.id] = 1; attempt("plain"); return; }
      X.tried[X.cur.id] = 1;
      var L = list(bandOf(X.cur)), next = null, i = L.findIndex(function (s) { return s.id === X.cur.id; });
      for (var k = 1; k <= L.length; k++) { var s = L[(i + k + L.length) % L.length]; if (!X.tried[s.id]) { next = s; break; } }
      var name = X.cur.n;
      if (!next) { stop(); X.tried = {}; toast(name + " won't play here, and nor would the others in this band just now."); return; }
      toast(name + " won't play here. Trying " + next.n + ".");
      X.cur = next; cfg.last = next.id; save(); start(false); render(true);
    }
    function stop() {
      X.play = false; X.wait = false; X.mode = ""; clearTimeout(X.waitT);
      if (X.cors) { quiet(X.cors); quiet(X.plain); }
      paint(); render(true);
    }
    function tune(s) { X.cur = s; cfg.last = s.id; save(); X.tried = {}; if (X.play) start(false); render(true); }
    function seek(n) {
      var L = list(); if (!L.length) return;
      var i = X.cur ? L.findIndex(function (s) { return s.id === X.cur.id; }) : -1;
      tune(L[(i + n + L.length) % L.length]);
    }

    /* ---- the viewscreen: one element kept for the life of the app, moved into each redraw ---- */
    function scr() {
      if (X.scr) return X.scr;
      var w = document.createElement("div");
      w.className = "lp-scr"; w.id = "lpScr";
      w.innerHTML = '<span class="lp-src" id="lpSrc"></span><canvas class="lp-spec" id="lpSpec" aria-hidden="true"></canvas><canvas class="lp-wf" id="lpWf" aria-hidden="true"></canvas>' +
        '<div class="lp-scale" aria-hidden="true"><span>AUDIO 0</span><span>2</span><span>4</span><span>6</span><span>8 KHZ</span></div>';
      return (X.scr = w);
    }
    var STOPS = [[4, 6, 20], [20, 40, 120], [30, 150, 160], [246, 198, 107], [255, 240, 210]];
    function col(v) {
      v = Math.max(0, Math.min(1, v));
      var p = v * (STOPS.length - 1), i = Math.floor(p), k = p - i, a = STOPS[i], c = STOPS[Math.min(i + 1, STOPS.length - 1)];
      return "rgb(" + Math.round(a[0] + (c[0] - a[0]) * k) + "," + Math.round(a[1] + (c[1] - a[1]) * k) + "," + Math.round(a[2] + (c[2] - a[2]) * k) + ")";
    }
    function srcLabel() {
      if (!X.play) return X.cur ? "READY" : "NO STATION";
      if (X.wait) return "TUNING";
      return X.mode === "cors" ? "FROM THE STATION'S SOUND" : "SIMULATED · THIS STREAM KEEPS ITS SOUND PRIVATE";
    }
    function nowLine() {
      var s = X.cur;
      return s ? "<b>" + esc(s.n) + "</b> on internet relay. " + (X.play && !X.wait && X.mode === "plain" ? "This stream doesn't let Bridge read its sound, so the viewscreen is simulated." : "Voice shows as soft bands low down; music as bright lines across.")
        : "Choose a station. The viewscreen draws the sound it sends: voice as soft bands low down, music as bright lines across.";
    }
    function paint() {
      var nl = document.getElementById("lpNow"); if (nl) nl.innerHTML = nowLine();
      if (!X.scr) return;
      var s = X.scr.querySelector("#lpSrc"), lab = srcLabel();
      s.textContent = lab; s.classList.toggle("lp-sim", X.play && !X.wait && X.mode === "plain");
      X.scr.dataset.src = !X.play ? "idle" : X.wait ? "tuning" : X.mode === "cors" ? "sound" : "simulated";
      var g = document.querySelector('[data-lp="play"]'); if (g) g.textContent = X.play ? (X.wait ? "TUNING · STOP" : "STOP") : "LISTEN";
      mini();
    }
    function frame(t) {
      X.raf = 0;
      if (!X.scr || !X.scr.isConnected || document.hidden || state.screen !== "listening") return;
      X.raf = requestAnimationFrame(frame);
      if (t - X.last < 33) return; X.last = t;
      var spec = X.scr.querySelector("#lpSpec"), wf = X.scr.querySelector("#lpWf"), W = Math.round(wf.clientWidth), H = Math.round(wf.clientHeight), SH = Math.round(spec.clientHeight);
      if (!W || !H) return;
      if (wf.width !== W || wf.height !== H) { wf.width = W; wf.height = H; spec.width = W; spec.height = SH; }
      var row = new Float32Array(W), x, a = cur(), sound = X.play && !X.wait && X.mode === "cors" && X.an;
      if (sound) {
        X.buf = X.buf && X.buf.length === X.an.frequencyBinCount ? X.buf : new Uint8Array(X.an.frequencyBinCount);
        X.an.getByteFrequencyData(X.buf);
        var top = Math.max(1, Math.floor(TOP_HZ / (X.ac.sampleRate / 2) * X.buf.length)), sum = 0;
        for (x = 0; x < W; x++) { row[x] = X.buf[Math.floor(x / W * top)] / 255; sum += row[x]; }
        /* A stream that plays but gives the analyser nothing (an iPad that can't read a live stream's sound): plain, simulated. */
        if (sum === 0 && a && !a.paused) { if (!X.quietT) { X.quietT = t; X.quietAt = a.currentTime; } else if (t - X.quietT > QUIET_S * 1000 && a.currentTime - X.quietAt > QUIET_S - 1) { X.noRead[X.cur.id] = 1; attempt("plain"); } }
        else X.quietT = 0;
      } else if (X.play && !X.wait) {   /* SIMULATED: a programme-like texture, not the stream's sound */
        for (x = 0; x < W; x++) { var f = x / W; row[x] = 0.1 + Math.random() * 0.1 + (f < 0.4 ? 0.5 * Math.abs(Math.sin(t / 300 + f * 9)) * (1 - f * 1.8) : 0); }
      } else for (x = 0; x < W; x++) row[x] = 0.04 + Math.random() * 0.05;
      var wg = wf.getContext("2d"), sg = spec.getContext("2d");
      wg.drawImage(wf, 0, 0, W, H - 1, 0, 1, W, H - 1);
      for (x = 0; x < W; x++) { wg.fillStyle = col(row[x]); wg.fillRect(x, 0, 1, 1); }
      sg.fillStyle = "#04060c"; sg.fillRect(0, 0, W, SH); sg.strokeStyle = "rgba(86,199,184,.9)"; sg.lineWidth = 1.5; sg.beginPath();
      for (x = 0; x < W; x++) { var y = SH - 6 - Math.min(1, row[x]) * (SH - 16); if (x) sg.lineTo(x, y); else sg.moveTo(x, y); }
      sg.stroke();
      if (t - X.mt > 150) {
        X.mt = t;
        var m = document.getElementById("lpMeter"), lvl = 0;
        if (X.play && !X.wait) { var n = Math.floor(W * 0.4), s = 0; for (x = 0; x < n; x++) s += row[x]; lvl = Math.round(Math.min(1, s / n * 2.2) * 20); }
        if (m) { m.dataset.level = lvl; Array.prototype.forEach.call(m.children, function (c, i) { c.className = i < lvl ? (i > 15 ? "lp-hot" : "lp-lit") : ""; }); }
      }
    }
    function go2() { if (!X.raf) X.raf = requestAnimationFrame(frame); }

    /* ---- the small bar elsewhere in Bridge ---- */
    function mini() {
      var m = document.getElementById("lpMini");
      if (!m) {
        m = document.createElement("div"); m.id = "lpMini"; m.className = "lp-mini"; m.hidden = true; document.body.appendChild(m);
        m.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; if (b.dataset.lpm === "stop") stop(); else go("listening"); });
      }
      var show = X.play && !!X.cur && state.screen !== "listening";
      m.hidden = !show; document.body.classList.toggle("lp-pad", show);
      if (!show) return;
      var d = dialTxt(X.cur), sig = X.cur.id + "|" + X.wait;
      if (m.dataset.sig === sig) return; m.dataset.sig = sig;
      m.innerHTML = '<button type="button" class="lp-mt" data-lpm="open"><b>' + esc(X.cur.n) + "</b><small>INTERNET RELAY" + (d ? " · " + d + " " + unitOf(X.cur) : "") + (X.wait ? " · TUNING" : "") + "</small></button>" +
        '<button type="button" class="lp-mstop" data-lpm="stop" aria-label="Stop the radio">STOP</button>';
    }

    /* ---- the screen ---- */
    function html() {
      var band = cfg.band, L = list(), s = X.cur, d = dialTxt(s), loading = band === "sw" ? X.load.sw : X.load.local, err = band === "sw" ? X.err.sw : X.err.local;
      var h = '<div class="lp"><div class="lp-stage"><div class="lp-left"><div class="lp-slot" id="lpSlot"></div><p class="lp-now" id="lpNow">' + nowLine() + "</p></div>" +
        '<div class="lp-card"><div class="lp-lab">ON THE DIAL · ' + (s ? BANDS.filter(function (b) { return b[0] === bandOf(s); })[0][1] : BANDS.filter(function (b) { return b[0] === band; })[0][1]) + "</div>" +
        '<div class="lp-dial' + (s && !d ? " lp-nodial" : "") + '"><b id="lpDial">' + (s ? d || "DIAL NOT LISTED" : "----") + "</b><span>" + (s ? unitOf(s) : "") + "</span></div>" +
        '<div class="lp-who">' + (s ? esc(s.n.toUpperCase()) + "<small>" + esc(s.s || "Internet relay") + "</small>" : "NO STATION<small>Pick one below</small>") + "</div>" +
        '<div class="lp-meter" id="lpMeter">' + new Array(21).join("<i></i>") + "</div>" +
        '<div class="lp-row"><button type="button" class="lp-seek" data-lp="prev" aria-label="Previous station">‹ SEEK</button><button type="button" class="lp-go" data-lp="play">' + (X.play ? (X.wait ? "TUNING · STOP" : "STOP") : "LISTEN") + '</button><button type="button" class="lp-seek" data-lp="next" aria-label="Next station">SEEK ›</button></div>' +
        '<div class="lp-lab">BAND</div><div class="lp-chips">' + BANDS.map(function (b) { return '<button type="button" class="lp-chip" data-lpband="' + b[0] + '" aria-pressed="' + (b[0] === band) + '">' + b[1] + "</button>"; }).join("") + "</div>";
      if (band !== "sw") h += '<label class="lp-state"><span class="lp-lab">STATE</span><select id="lpState" aria-label="Your state"><option value=""' + (cfg.state ? "" : " selected") + ">Choose your state</option>" +
        STATES.map(function (n) { return '<option' + (n === cfg.state ? " selected" : "") + ">" + n + "</option>"; }).join("") + "</select></label>";
      if (err) h += '<p class="lp-err">' + esc(err) + "</p>";
      h += '<div class="lp-list" id="lpList">';
      if (band !== "sw" && !cfg.state) h += '<p class="lp-msg">Choose your state to list its ' + band.toUpperCase() + " stations. Only the state's name goes to the directory.</p>";
      else if (!L.length) h += '<p class="lp-msg">' + (loading ? "Reading the station directory…" : err ? "" : "No " + (band === "sw" ? "shortwave" : band.toUpperCase()) + " stations with a dial frequency are listed" + (band === "sw" ? "." : " for " + esc(cfg.state) + ".")) + "</p>";
      else h += L.map(function (r) { var dd = dialTxt(r); return '<button type="button" class="lp-st" data-lpst="' + esc(r.id) + '" aria-current="' + (!!s && s.id === r.id) + '"><b>' + (dd || "·") + "</b><span>" + esc(r.n) + "<small>" + esc(r.s || "") + "</small></span></button>"; }).join("");
      h += "</div></div></div>" + lps.html() +   /* 2.111: the STATION panel under the tuner (40-listening-station.js) */
        '<p class="lp-foot">Station lists from Radio Browser, a free community directory, read again each day. The sound comes straight from each station over the internet; the receiver on the roof takes over once it is rigged.</p></div>';
      return h;
    }
    function draw() {
      if (!X.cur && cfg.last) X.cur = ["am", "fm", "sw"].reduce(function (f, b) { return f || list(b).filter(function (r) { return r.id === cfg.last; })[0]; }, null);
      var old = $("lpList"), keep = old ? old.scrollTop : 0, w = scr();
      $("content").innerHTML = html();
      $("lpSlot").appendChild(w);
      var nl = $("lpList"); if (nl) nl.scrollTop = keep;
      var sel = $("lpState");
      if (sel) sel.addEventListener("change", function () { cfg.state = sel.value; save(); if (cfg.state) loadLocal(true); render(true); });
      lps.wire(); paint(); go2();
    }
    function click(b) {
      var d = b.dataset;
      if (d.lpband) { cfg.band = d.lpband; save(); enter(); render(true); return true; }
      if (d.lpst) { var r = list().filter(function (x) { return x.id === d.lpst; })[0]; if (!r) return true; X.cur = r; cfg.last = r.id; save(); X.tried = {}; start(true); render(true); return true; }
      if (d.lp === "play") { if (X.play) stop(); else { if (!X.cur) { var L = list(); if (!L.length) return true; X.cur = L[0]; } start(true); render(true); } return true; }
      if (d.lp === "next" || d.lp === "prev") { if (X.play) { els(); ctx(); unlock(); } seek(d.lp === "next" ? 1 : -1); return true; }
      return false;
    }
    function head() { return { e: lps.eyebrow(), t: "LISTENING POST" }; }
    return { render: draw, click: click, head: head, enter: enter, stop: stop, on: on, mini: mini, dialOf: dialOf, shape: shape };
  })();
  function renderListening() { lp.render(); }
