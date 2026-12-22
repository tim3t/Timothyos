  /* ---------- LISTENING POST: the LIVE TUNER (2.114, D103) ----------
     Bridge's side of the receiver on the roof (docs/notes/listening-post.md, Live Tuner v1; README, Set up the Live Tuner). The Pi runs sdrd
     (pi/sdrd.py) behind the same Tailscale address and token as the STATION panel (tos.lpst.v1, part 40), under
     /sdr/v1/. Bridge tunes, sets the gain, finds the best gain, switches the tone filters, records, lists the NAS
     archive and plays it back, and listens live: one WebSocket brings a spectrum row and 64 ms of 48 kHz sound
     each block, the sound queued through Web Audio about 0.3 s ahead. The receiver is shared with the terminal by
     one lock on the Pi: first come, first served; BUSY names who holds it, and nothing here can take it away.
     One listener: LISTEN on another device moves the sound there. SIMULATE THE STATION (tos.lpsim.v1) runs an
     invented receiver here instead, so the whole screen works without the Pi.
     Sound plays while Bridge is open on screen (the iPad stops Web Audio in the background); recordings carry on,
     on the Pi. AUDIO, HOLODECK, RESSIKAN and the LOUNGE stop the live sound (lp.stop); LISTEN pauses AUDIO.
     AM (2.116, D105): AIRBAND, 118 to 137 MHz, with a squelch (silence between calls) and a gain of its own; tuning
     into a band picks its mode, the MODE buttons override it, the steps keep it. A station whose service is older
     lists no modes: AM then says it needs the update.
     Replaces the 2.101 internet relay (his call, 21 Dec). tos.lp.v1 = { dur, stars: [{f, m}], fm, air } (PROFILE SYNC, backups).
     2.117 (D106): STAR keeps a station with its mode (RECENT filled up while stepping, so it went), a recording being
     played has a progress bar in its row, in the large spectrogram and on the small bar elsewhere, and a spectrogram
     opens large. */
  var LS_LP = "tos.lp.v1";
  var lp = (function () {
    var GAINS = [0, 0.9, 1.4, 2.7, 3.7, 7.7, 8.7, 12.5, 14.4, 15.7, 16.6, 19.7, 20.7, 22.9, 25.4, 28.0, 29.7, 32.8, 33.8, 36.4, 37.2, 38.6, 40.2, 42.1, 43.4, 43.9, 44.5, 48.0, 49.6];
    var MODES = ["WFM", "NFM", "AM", "USB", "LSB", "CW"], LDUR = [[60, "1 MIN"], [300, "5 MIN"], [900, "15 MIN"], [1800, "30 MIN"]];
    var STEPS = [[-100000, "\u2212100K"], [-10000, "\u221210K"], [10000, "+10K"], [100000, "+100K"]];
    var STEPS_AM = [[-1000000, "\u22121 MHZ"], [-25000, "\u221225K"], [25000, "+25K"], [1000000, "+1 MHZ"]];   /* airband channels sit 25 kHz apart */
    var BANDS = [["fm", "FM", 88e6, 108e6, "wfm", 90.1e6], ["air", "AIRBAND", 118e6, 137e6, "am", 122.8e6]];
    var FMIN = 24e6, FMAX = 1766e6, MS = 4000, LAT = 0.3, EVERY = 5000, EVERY_FAST = 1500;
    var cfg = Object.assign({ dur: 300 }, lsGet(LS_LP) || {}), STARS_MAX = 24;
    if (!LDUR.some(function (d) { return d[0] === cfg.dur; })) cfg.dur = 300;
    delete cfg.recent;   /* 2.114's last six frequencies: stars took their place */
    cfg.stars = (Array.isArray(cfg.stars) ? cfg.stars : []).filter(function (x, i, a) { return x && typeof x.f === "number" && x.f >= FMIN && x.f <= FMAX && (x.m === "wfm" || x.m === "am") && a.map(function (y) { return y && y.f; }).indexOf(x.f) === i; }).sort(function (x, y) { return x.f - y.f; }).slice(0, STARS_MAX);
    if (lsGet("tos.lpdir.v1")) lsDel("tos.lpdir.v1");   /* the 2.101 relay's station lists, gone with it */
    var X = { st: null, ok: false, err: "", at: 0, asked: 0, busy: false, live: false, ws: null, moved: false, ac: null, gn: null, nextT: 0,
      recs: null, recsAt: 0, recsErr: "", sel: "", spec: {}, specErr: {}, player: null, cur: "", playing: "", real: false, pos: 0, seeking: false, redoAt: 0, scr: null, rows: [], raf: 0, sig: "", dragging: false, lastJob: null };

    function save() { lsSet(LS_LP, cfg); }
    function bandOf(f) { return BANDS.filter(function (b) { return f >= b[2] && f <= b[3]; })[0]; }
    function modeNow() { return (X.st && X.st.mode) || "wfm"; }
    function amReady() { return !!(X.st && X.st.modes && X.st.modes.indexOf("am") >= 0); }
    function sqlShut(s) { return !!(s && s.mode === "am" && s.state !== "idle" && s.squelch && s.squelch.enabled && !s.squelch.open); }
    function modeLab(r) { return String((r && r.mode) || "wfm").toUpperCase(); }
    function on() { return X.live || !!X.playing; }
    function conf() { var c = lsGet("tos.lpst.v1"); return c && c.url && c.token ? c : null; }
    function simOn() { return !!lsGet("tos.lpsim.v1"); }
    function linked() { return simOn() || !!conf(); }
    function base() { var c = conf(); return c ? c.url + "/sdr/v1/" : ""; }
    function mhz(f) { return (f / 1e6).toFixed(3); }
    function short(f) { return String(+(f / 1e6).toFixed(3)); }
    function dayTxt(iso) { var d = new Date(iso); return isNaN(d) ? "" : d.getDate() + " " + MON[d.getMonth()].charAt(0) + MON[d.getMonth()].slice(1).toLowerCase() + " " + hm(d); }

    /* ---- the simulated receiver: invented readings, kept for the session ---- */
    var SIMS = null, SIM_ST = [88.5e6, 90.1e6, 93.3e6, 97.7e6, 101.5e6], SIM_AM = [118.3e6, 122.8e6, 123.1e6];
    function sim() {
      if (!SIMS) {
        var d = function (h) { var t = new Date(Date.now() - h * 36e5); return t; }, id = function (f, t) { return "fm_" + short(f) + "_" + t.getFullYear() + p2(t.getMonth() + 1) + p2(t.getDate()) + "_" + p2(t.getHours()) + p2(t.getMinutes()) + "00"; };
        var r = [[90.1e6, 26, 300, "bridge"], [97.7e6, 49, 60, "bridge"], [90.1e6, 75, 900, "terminal"], [122.8e6, 98, 60, "terminal", "am"]].map(function (x) { var t = d(x[1]); return { id: id(x[0], t) + (x[4] ? "_" + x[4] : ""), freq_hz: x[0], mode: x[4] || "wfm", started: t.toISOString(), seconds: x[2], bytes: x[2] * 96044, source: x[3], where: "nas", spectrogram: true }; });
        SIMS = { freq: 90.1e6, mode: "wfm", sql: true, gi: 6, giOther: 15, filters: false, tones: [2000, 4000, 6000, 8000, 10000], on: false, since: null, listener: null, rec: null, last: null, job: null, jobAt: 0, jobRes: null, idle: 0, recs: r, t0: Date.now() };
      }
      return SIMS;
    }
    function simTalk() { return Math.floor(Date.now() / 3000) % 2 === 0; }   /* the invented pilots speak 3 s in every 6; 118.3 never stops */
    function simNear() { var s = sim(); if (s.mode === "am") return SIM_AM.some(function (f) { return Math.abs(f - s.freq) < 5000 && (f === 118.3e6 || simTalk()); }); return SIM_ST.some(function (f) { return Math.abs(f - s.freq) < 60000; }); }
    function simTick() {
      var s = sim(), now = Date.now();
      if (s.rec && (now - s.rec.at) / 1000 >= s.rec.seconds) simEndRec("done");
      if (s.job && now - s.jobAt > (s.job === "gain-find" ? 4000 : 3000)) {
        if (s.job === "gain-find") {
          var rows = [1, 3, 5, 6, 7, 8, 10, 11, 13, 14, 15, 17, 19, 22, 26].map(function (i) { var g = GAINS[i]; return { gain_db: g, snr_db: Math.round((Math.min(g, 16) * 0.6 + 30 + Math.sin(i) * 0.6) * 10) / 10, clip_pct: g >= 19.7 ? Math.round(Math.min(54, (g - 18) * 7) * 100) / 100 : 0 }; });
          s.gi = 6; s.jobRes = { job: "gain-find", best_db: 8.7, saved_to_terminal: true, rows: rows, at: new Date().toISOString() };
        } else s.jobRes = { job: "tones", tones: s.tones.slice(), kept: s.tones.slice(), filters: s.filters, at: new Date().toISOString() };
        s.job = null; s.idle = now;
      }
      if (s.on && !s.listener && !s.rec && !s.job && now - s.idle > 60000) { s.on = false; s.since = null; }
    }
    function simEndRec(why) {
      var s = sim(), r = s.rec; if (!r) return;
      var secs = Math.min(r.seconds, Math.round((Date.now() - r.at) / 100) / 10);
      s.recs.unshift({ id: r.id, freq_hz: r.freq, mode: r.mode, started: new Date(r.at).toISOString(), seconds: secs, bytes: Math.round(secs * 96000) + 44, source: "bridge", where: "pi", spectrogram: true });
      s.last = { id: r.id, seconds: secs, ended_by: why }; s.rec = null; s.idle = Date.now();
    }
    function simStatus() {
      simTick();
      var s = sim(), f = s.freq, near = simNear(), held = s.on ? { who: "bridge", what: s.rec ? "record" : s.job || (s.listener ? "listen" : "standby"), pid: 4242, since: s.since } : null;
      return { api: "1.0", simulated: true, state: s.rec ? "recording" : s.on ? "live" : "idle", holder: held, error: null, freq_hz: f, mode: s.mode, modes: ["wfm", "am"], squelch: { enabled: s.sql, open: s.on && (s.mode === "wfm" || near) }, gain_db: GAINS[s.gi], gain_index: s.gi, gains: GAINS,
        filters: s.filters, tones: s.tones, listener: s.listener ? { active: true, since: s.listener } : null,
        recording: s.rec ? { id: s.rec.id, elapsed_s: Math.min(s.rec.seconds, Math.round((Date.now() - s.rec.at) / 100) / 10), seconds: s.rec.seconds } : null, last_recording: s.last,
        job: s.job, job_progress: s.job ? Math.min(1, (Date.now() - s.jobAt) / 4000) : 0, job_result: s.jobRes,
        meter: s.on ? { snr_db: near ? 38.6 : 3.1, clip_pct: 0, level_dbfs: near ? -21.4 : -47.9 } : { snr_db: null, clip_pct: null, level_dbfs: null },
        view: { lo_hz: f - 250000 - 512000, hi_hz: f - 250000 + 512000, bins: 512, station_bin: 381, rows_per_s: 15.6 }, release_s: 60, disk_free_gb: 21.4,
        nas: { state: "ok", waiting: s.recs.filter(function (r) { return r.where === "pi"; }).length, last_run: new Date().toISOString(), error: null } };
    }
    function simOnRx(what) { var s = sim(); if (!s.on) { s.on = true; s.since = new Date().toISOString(); } s.idle = Date.now(); return what; }
    function simPost(name, body) {
      var s = sim(); simTick();
      var fail = function (code, why) { return Promise.reject({ code: "http_" + code, why: why }); };
      if (name === "tune") { if (s.rec) return fail(409, "recording"); s.freq = body.freq_hz; if (body.mode !== s.mode) { var g0 = s.gi; s.gi = s.giOther; s.giOther = g0; s.mode = body.mode; } }
      else if (name === "gain") { if (s.job === "gain-find") return fail(409, "job_running"); s.gi = body.index; }
      else if (name === "filters") s.filters = body.enabled;
      else if (name === "squelch") s.sql = body.enabled;
      else if (name === "gain/find" || name === "tones/measure") { if (s.job) return fail(409, "job_running"); if (name === "gain/find" && s.rec) return fail(409, "recording"); simOnRx(); s.job = name === "gain/find" ? "gain-find" : "tones"; s.jobAt = Date.now(); s.jobRes = null; }
      else if (name === "record/start") {
        if (s.rec) return fail(409, "already_recording");
        simOnRx(); var t = new Date();
        s.rec = { id: "fm_" + short(s.freq) + "_" + t.getFullYear() + p2(t.getMonth() + 1) + p2(t.getDate()) + "_" + p2(t.getHours()) + p2(t.getMinutes()) + p2(t.getSeconds()) + (s.mode === "am" ? "_am" : ""), freq: s.freq, mode: s.mode, seconds: body.seconds, at: Date.now() };
      } else if (name === "record/stop") simEndRec("stopped");
      else if (name === "listen/stop") { s.listener = null; s.idle = Date.now(); }
      else if (name === "release") { if (s.rec) return fail(409, "recording"); s.on = false; s.listener = null; s.since = null; }
      return new Promise(function (res) { setTimeout(function () { res(simStatus()); }, 80); });
    }
    /* the invented live sound: a soft chord on a station, quiet hiss between them; spectrum rows to match */
    function simLive(put) {
      var s = sim(), ph = [0, 0, 0], k = 0, t0 = Date.now(), n = 0, done = false;
      simOnRx(); s.listener = new Date().toISOString();
      var tm = setInterval(function () {
        if (done) return;
        var want = Math.min(n + 3, Math.floor((Date.now() - t0) / 64));
        for (; n < want; n++) {
          var near = simNear(), row = new Uint8Array(512), pcm = new Int16Array(3072), lo = s.freq - 762000, i, b;
          for (i = 0; i < 512; i++) row[i] = 36 + Math.floor(Math.random() * 10);
          SIM_ST.forEach(function (f) { var c = (f - lo) / 2000; if (c < -80 || c > 592) return; for (i = Math.max(0, Math.floor(c - 70)); i < Math.min(512, c + 70); i++) { var u = (i - c) / 70; row[i] = Math.max(row[i], Math.round(150 - 90 * u * u * u * u + Math.random() * 14)); } });
          SIM_AM.forEach(function (f) { var c = Math.round((f - lo) / 2000); if (c >= 2 && c < 510 && (f === 118.3e6 || simTalk())) for (i = -2; i <= 2; i++) row[c + i] = Math.max(row[c + i], 170 - Math.abs(i) * 38); });
          var ch = s.mode === "am" ? [[140, 280, 420], [160, 320, 480], [120, 240, 360], [150, 300, 450]][Math.floor(k / 3) % 4] : [[220, 277, 330], [196, 247, 294], [175, 220, 262], [196, 247, 330]][Math.floor(k / 16) % 4];
          for (i = 0; i < 3072; i++) {
            var v = (Math.random() - 0.5) * (near ? 600 : 1400);
            if (near) for (b = 0; b < 3; b++) { ph[b] += 2 * Math.PI * ch[b] / 48000; v += Math.sin(ph[b]) * 1900; }
            pcm[i] = s.mode === "am" && s.sql && !near ? 0 : v;
          }
          k++; put({ row: row, pcm: pcm });
        }
        if (n % 16 === 0) put({ status: simStatus() });
      }, 50);
      return { close: function () { done = true; clearInterval(tm); s.listener = null; s.idle = Date.now(); } };
    }
    function simWav() {   /* a few seconds of the same chord, as a WAV, for PLAY */
      var n = 48000 * 3, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf), i, str = function (o, t) { for (var j = 0; j < t.length; j++) v.setUint8(o + j, t.charCodeAt(j)); };
      str(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); str(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
      v.setUint32(24, 48000, true); v.setUint32(28, 96000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, n * 2, true);
      for (i = 0; i < n; i++) { var t = i / 48000; v.setInt16(44 + i * 2, Math.round((Math.sin(2 * Math.PI * 220 * t) + Math.sin(2 * Math.PI * 277 * t) + Math.sin(2 * Math.PI * 330 * t)) * 1800 * Math.min(1, t * 8, (3 - t) * 8)), true); }
      return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
    }
    function simSpec(id) {   /* an invented spectrogram: programme low down; the RAW ones show the 2 kHz comb */
      var c = document.createElement("canvas"), g, x, y, raw = id.charCodeAt(id.length - 1) % 2 === 0;
      c.width = 600; c.height = 256; g = c.getContext("2d");
      g.fillStyle = "#04060c"; g.fillRect(0, 0, 600, 256);
      for (x = 0; x < 600; x += 3) for (y = 0; y < 256; y += 2) {
        var f = 1 - y / 256, e = Math.max(0, 1 - f * 3) * (0.5 + 0.5 * Math.sin(x / 17 + f * 9)) + Math.random() * 0.08 + (raw && Math.abs((f * 15) % 2 - 1) > 0.97 ? 0.6 : 0);
        g.fillStyle = "rgba(246,198,107," + Math.min(1, e).toFixed(2) + ")"; g.fillRect(x, y, 3, 2);
      }
      return c.toDataURL("image/png");
    }

    /* ---- requests: the token in a header, never in the address; a ticket only where a header can't go ---- */
    function req(path, body, ms) {
      if (simOn()) return path === "status" ? Promise.resolve(simStatus()) : path === "recordings" ? Promise.resolve({ recordings: sim().recs.slice(), nas: "ok" }) : path === "session" ? Promise.resolve({ ticket: "sim", expires_s: 30 }) : simPost(path, body || {});
      var c = conf(); if (!c) return Promise.reject({ code: "not_set" });
      var ac = typeof AbortController === "function" ? new AbortController() : null, late = false;
      var tm = setTimeout(function () { late = true; if (ac) ac.abort(); }, ms || MS);
      var h = { Authorization: "Bearer " + c.token }; if (body) h["Content-Type"] = "application/json";
      return fetch(base() + path, { method: body ? "POST" : "GET", headers: h, body: body ? JSON.stringify(body) : undefined, cache: "no-store", signal: ac ? ac.signal : undefined })
        .catch(function () { clearTimeout(tm); throw { code: late ? "timeout" : navigator.onLine === false ? "offline" : "unreachable" }; })
        .then(function (r) {
          clearTimeout(tm);
          return r.json().catch(function () { return {}; }).then(function (j) {
            if (r.status === 401) throw { code: "unauthorized" };
            if (!r.ok) throw { code: "http_" + r.status, why: j && j.error, holder: j && j.holder, detail: j && j.detail };
            return j;
          });
        });
    }
    function holderTxt(h) {
      if (!h) return "something else";
      var w = String(h.what || "?").toUpperCase();
      return w + (h.who === "terminal" ? " IN THE TERMINAL" : h.who === "bridge" ? " FROM BRIDGE" : "");
    }
    function errText(e) {
      var c = e && e.code, w = e && e.why;
      if (c === "timeout") return "The tuner gave no answer within " + MS / 1000 + " seconds.";
      if (c === "offline") return "This iPad is offline.";
      if (c === "unreachable") return "Can't reach the tuner on the station.";
      if (c === "unauthorized") return "The station refused the token. Check it in SYSTEMS \u2192 LISTENING POST STATION.";
      if (c === "http_404" && (!w || w === "not_found")) return "The station answers, but has no tuner yet (README, Set up the Live Tuner).";
      if (w === "busy") return "The receiver is busy: " + holderTxt(e.holder).toLowerCase() + ". Nothing here can take it away.";
      if (w === "recording" || w === "already_recording") return "Not while recording.";
      if (w === "job_running") return "Wait for the measurement to finish.";
      if (w === "mode_not_available" || (c === "http_404" && e.path === "squelch")) return "The tuner on the Pi needs its update for AM (README, Update the Live Tuner).";
      if (w === "needs_steady_station") return "FIND BEST GAIN needs a station that never stops. Set the airband gain by ear.";
      if (w === "low_disk") return "The Pi is low on space: recording needs 2 GB free.";
      if (w === "receiver_failed") return "The receiver didn't start: " + (e.detail || "no reason given") + ".";
      if (c === "http_429") return "The tuner asked Bridge to slow down. Try again in a minute.";
      if (/^http_/.test(c || "")) return "The tuner answered with an error (" + (w || c.slice(5)) + ").";
      return "Something went wrong talking to the tuner.";
    }

    /* ---- reading the tuner ---- */
    function take(s) {
      var was = X.st;
      X.st = s; X.ok = true; X.err = ""; X.at = Date.now();
      if (was && was.recording && !s.recording) loadRecs(true);
      if (was && was.job && !s.job && s.job_result && s.job_result !== X.lastJob) { X.lastJob = s.job_result; jobToast(s.job_result); }
      if (state.screen === "listening") paint();
      mini();
    }
    function poll(force) {
      if (!linked() || X.busy) return;
      if (!force && Date.now() - X.asked < 1000) return;
      X.busy = true; X.asked = Date.now();
      var wasOk = X.ok || !X.at;
      req("status").then(take, function (e) {
        X.ok = false; X.err = errText(e); X.at = Date.now();
        if (wasOk) errLog("tuner", "status", e.code || "?", X.err);
        if (state.screen === "listening") paint();
      }).then(function () { X.busy = false; });
    }
    function loadRecs(force) {
      if (!linked() || (!force && Date.now() - X.recsAt < 60000)) return;
      X.recsAt = Date.now();
      req("recordings").then(function (j) { X.recs = j.recordings || []; X.recsErr = ""; if (!X.sel && X.recs[0]) X.sel = X.recs[0].id; }, function (e) { X.recsErr = errText(e); })
        .then(function () { if (state.screen === "listening") { if (!X.seeking) paintRecs(); showSpec(); } });
    }
    setInterval(function () {
      if (!linked() || document.hidden) return;
      var s = X.st, fast = s && (s.job || s.state === "starting" || (s.recording && !X.ws));
      if (state.screen === "listening") {
        if (!X.ws && Date.now() - X.asked >= (fast ? EVERY_FAST : EVERY) - 200) poll();
        if (X.ws && Date.now() - X.at > 8000) poll();
        loadRecs(false);
        if (s && s.recording) paintBanner();   /* the clock between readings */
      }
    }, 500);
    document.addEventListener("visibilitychange", function () { if (!document.hidden && state.screen === "listening") poll(true); });
    function enter() { if (linked()) { poll(true); loadRecs(true); } }
    function jobToast(r) {
      if (r.error) { toast(r.job === "tones" ? "Measuring tones failed: " + r.error : "The gain search failed: " + r.error); return; }
      if (r.job === "gain-find") toast("Best gain " + r.best_db.toFixed(1) + " dB" + (r.saved_to_terminal ? ", saved for fmrec too" : ""));
      else toast(r.tones.length ? "Found " + r.tones.length + " steady tone" + (r.tones.length === 1 ? "" : "s") : "No steady tones found; the list is kept");
    }

    /* ---- the live sound ---- */
    function audioOn() {
      try {
        if (!X.ac || X.ac.state === "closed") { X.ac = axMake("listening post", { sampleRate: 48000 }) || axMake("listening post"); X.gn = null; }
        if (!X.ac) return;
        if (!X.gn) { X.gn = X.ac.createGain(); X.gn.connect(X.ac.destination); }
        if (X.ac.state !== "running") X.ac.resume();
      } catch (e) { X.ac = null; }
      X.nextT = 0;
    }
    function audioOff() { if (X.gn) { try { X.gn.disconnect(); } catch (e) { /* already */ } X.gn = null; } X.nextT = 0; }
    function playBlock(pcm) {
      var a = X.ac; if (!a || !X.gn || a.state === "closed") return;
      var now = a.currentTime;
      if (X.nextT < now + 0.03) X.nextT = now + LAT;     /* starting, or the network fell behind: a fresh cushion */
      else if (X.nextT > now + 1.5) return;               /* too far ahead: drop a block rather than drift */
      var b = a.createBuffer(1, pcm.length, 48000), d = b.getChannelData(0);
      for (var i = 0; i < pcm.length; i++) d[i] = pcm[i] / 32768;
      var s = a.createBufferSource(); s.buffer = b; s.connect(X.gn); s.start(X.nextT); X.nextT += b.duration;
    }
    function block(row, pcm) {
      playBlock(pcm);
      if (state.screen === "listening" && !document.hidden) { X.rows.push(row); if (X.rows.length > 8) X.rows.shift(); if (!X.raf) X.raf = requestAnimationFrame(drawRows); }
    }
    function listen() {
      audioOn();                                          /* inside the tap, so the iPad lets it sound */
      if (typeof pl !== "undefined" && pl.el && !pl.el.paused) pl.el.pause();   /* AUDIO gives way */
      drop();
      X.live = true; X.moved = false; X.rows = [];
      if (simOn()) {
        X.ws = simLive(function (m) { if (m.status) take(m.status); else block(m.row, m.pcm); });
        poll(true); paint(); mini(); return;
      }
      paint();
      req("session", { purpose: "live" }).then(function (j) { if (X.live) openLive(j.ticket); }, function (e) {
        X.live = false; audioOff(); toast(errText(e)); errLog("tuner", "listen", e.code || "?", errText(e)); poll(true); paint(); mini();
      });
    }
    function openLive(ticket) {
      var ws;
      try { ws = new WebSocket(base().replace(/^http/, "ws") + "live?ticket=" + encodeURIComponent(ticket)); } catch (e) { X.live = false; audioOff(); toast("This iPad can't open the live sound."); paint(); return; }
      ws.binaryType = "arraybuffer"; X.ws = ws;
      ws.onmessage = function (e) {
        if (ws !== X.ws) return;
        if (typeof e.data === "string") {
          var j; try { j = JSON.parse(e.data); } catch (x) { return; }
          if (j.type === "status") take(j);
          else if (j.type === "refused") { toast(errText({ code: "http_409", why: j.error, holder: j.holder, detail: j.detail })); errLog("tuner", "listen", j.error || "refused", j.detail || ""); }
          else if (j.type === "bye" && j.reason === "moved") { X.moved = true; toast("The live sound moved to another device"); }
          return;
        }
        var buf = e.data; if (!buf || buf.byteLength < 514 || new Uint8Array(buf, 0, 1)[0] !== 1) return;
        block(new Uint8Array(buf, 2, 512), new Int16Array(buf, 514, (buf.byteLength - 514) >> 1));
      };
      ws.onclose = function () {
        if (ws !== X.ws) return;
        X.ws = null;
        if (X.live) { X.live = false; audioOff(); if (!X.moved) toast("The live sound stopped"); }
        poll(true); paint(); mini();
      };
    }
    function stop() { drop(); if (X.live || X.ws) stopLive(); }   /* everything this station plays: what a station with sound of its own calls */
    function stopLive() {
      var w = X.ws; X.ws = null;
      if (w) { try { w.close(); } catch (e) { /* closed */ } }
      X.live = false; audioOff(); X.rows = [];
      if (state.screen === "listening") { paint(); poll(true); }
      mini();
    }

    /* ---- the viewscreen: spectrum above, waterfall below; one element kept for the life of the app ---- */
    var STOPS = [[4, 6, 20], [20, 40, 120], [30, 150, 160], [246, 198, 107], [255, 240, 210]], PAL = null;
    function pal() {
      if (PAL) return PAL;
      PAL = [];
      for (var v = 0; v < 256; v++) {
        var p = v / 255 * (STOPS.length - 1), i = Math.floor(p), k = p - i, a = STOPS[i], c = STOPS[Math.min(i + 1, STOPS.length - 1)];
        PAL.push([Math.round(a[0] + (c[0] - a[0]) * k), Math.round(a[1] + (c[1] - a[1]) * k), Math.round(a[2] + (c[2] - a[2]) * k)]);
      }
      return PAL;
    }
    function scr() {
      if (X.scr) return X.scr;
      var w = document.createElement("div");
      w.className = "lp-scr"; w.id = "lpScr";
      w.innerHTML = '<div class="lp-axis" id="lpAxis" aria-hidden="true"></div><canvas class="lp-spec" id="lpSpec" aria-hidden="true"></canvas><canvas class="lp-wf" id="lpWf" aria-hidden="true"></canvas><p class="lp-veil" id="lpVeil"></p>';
      return (X.scr = w);
    }
    function drawRows() {
      X.raf = 0;
      var w = X.scr; if (!w || !w.isConnected || !X.rows.length) { X.rows = []; return; }
      var spec = w.querySelector("#lpSpec"), wf = w.querySelector("#lpWf"), W = Math.round(wf.clientWidth), H = Math.round(wf.clientHeight), SH = Math.round(spec.clientHeight);
      if (!W || !H) { X.rows = []; return; }
      if (wf.width !== W || wf.height !== H) { wf.width = W; wf.height = H; }
      if (spec.width !== W || spec.height !== SH) { spec.width = W; spec.height = SH; }
      var wg = wf.getContext("2d"), P = pal(), rows = X.rows, n = rows.length, x, r, st = (X.st && X.st.view && X.st.view.station_bin) || 381;
      X.rows = [];
      var R = 2, sh = n * R;   /* two pixels a row: the screen fills in about ten seconds */
      wg.drawImage(wf, 0, 0, W, H - sh, 0, sh, W, H - sh);
      var img = wg.createImageData(W, sh);
      for (r = 0; r < sh; r++) {
        var row = rows[n - 1 - Math.floor(r / R)];
        for (x = 0; x < W; x++) { var c = P[row[Math.floor(x / W * 512)]], o = (r * W + x) * 4; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255; }
      }
      wg.putImageData(img, 0, 0);
      var sg = spec.getContext("2d"), last = rows[n - 1], sx = st / 512 * W, cw = modeNow() === "am" ? Math.max(6, 8 / 1024 * W) : 200 / 1024 * W;   /* the channel: 200 kHz (AM: 8) of the 1.024 MHz shown */
      sg.fillStyle = "#0a0e1c"; sg.fillRect(0, 0, W, SH);
      sg.fillStyle = "rgba(246,198,107,.10)"; sg.fillRect(sx - cw / 2, 0, cw, SH);
      sg.strokeStyle = "#56c7b8"; sg.lineWidth = 1.5; sg.beginPath();
      for (x = 0; x < W; x++) { var y = SH - 4 - last[Math.floor(x / W * 512)] / 255 * (SH - 10); if (x) sg.lineTo(x, y); else sg.moveTo(x, y); }
      sg.stroke();
      sg.strokeStyle = "#f6c66b"; sg.lineWidth = 2; sg.beginPath(); sg.moveTo(sx, 0); sg.lineTo(sx, SH); sg.stroke();
    }
    function axis() {
      var v = X.st && X.st.view; if (!v) return "";
      var out = [], i;
      for (i = 0; i <= 4; i++) out.push("<span" + (Math.abs(i / 4 - v.station_bin / 512) < 0.09 ? ' class="lp-hide"' : "") + ">" + (((v.lo_hz + (v.hi_hz - v.lo_hz) * i / 4)) / 1e6).toFixed(2) + "</span>");   /* a tick under the station's own label steps aside */
      return out.join("") + '<b style="left:' + (v.station_bin / 512 * 100).toFixed(1) + '%">' + short(X.st.freq_hz) + "</b>";
    }

    /* ---- what the screen says ---- */
    function kind() {
      var s = X.st;
      if (!linked()) return "unlinked";
      if (!X.ok) return X.at ? "offline" : "asking";
      if (s.state === "busy") return "busy";
      if (s.state === "starting") return "starting";
      if (s.recording) return "rec";
      if (X.live) return "here";
      if (s.state === "live") return s.listener ? "other" : "standby";
      return "idle";
    }
    function banner() {
      var s = X.st || {}, h = s.holder || {}, k = kind(), since = h.since ? hm(new Date(h.since)) : "", r = s.recording, j = s.job;
      var B = {
        unlinked: ["off", "TUNER NOT LINKED", "Add the station's address and token in SYSTEMS, or turn on SIMULATE THE STATION there.", ""],
        asking: ["off", "HAILING THE TUNER", "", ""],
        offline: ["warn", "TUNER OFFLINE", X.err, "ASKS AGAIN EVERY 5 S"],
        busy: ["warn", "BUSY \u00b7 HELD BY " + holderTxt(h), (h.who === "terminal" ? "Taken in the terminal" : "Taken") + (since ? " at " + since : "") + ". Bridge can use it once it is free; nothing here can take it away.", "ASKS EVERY 5 S"],
        starting: ["live", "STARTING THE RECEIVER", "", ""],
        rec: ["rec", "RECORDING " + (r ? mmss(r.elapsed_s) + " OF " + mmss(r.seconds) : ""), (X.live ? "Live here too. " : "") + "The recording carries on if you close Bridge.", s.filters ? "FILTERED" : "RAW"],
        here: ["live", "LIVE \u00b7 THIS IPAD", (sqlShut(s) ? "Quiet until someone speaks. " : "") + "Since " + (since || hm(new Date())) + ". LISTEN on another device moves the sound there.", s.filters ? "FILTERED" : "RAW"],
        other: ["live", "LIVE \u00b7 ANOTHER DEVICE", "Listening elsewhere since " + (s.listener && s.listener.since ? hm(new Date(s.listener.since)) : "?") + ". LISTEN HERE moves the sound to this iPad.", ""],
        standby: ["live", "LIVE \u00b7 NOBODY LISTENING", "The receiver is let go " + Math.round(s.release_s || 60) + " s after the last listener, unless recording. RELEASE NOW frees it for the terminal at once.", ""],
        idle: ["idle", "RECEIVER IDLE", "Free." + (s.last_recording ? " Last recording " + short(freqOf(s.last_recording.id)) + " MHz, " + mmss(s.last_recording.seconds) + "." : ""), "READY"]
      }[k];
      if (j && X.ok) B = [B[0], j === "gain-find" ? "FINDING THE BEST GAIN \u00b7 " + Math.round((s.job_progress || 0) * 100) + "%" : "MEASURING TONES", "Tries each step and keeps the lowest clean one with a step of headroom.", B[3]];
      if (j === "tones" && X.ok) B[2] = "Listens for steady tones in 3 s of sound.";
      if (s.simulated && X.ok) B[3] = "SIMULATED" + (B[3] ? " \u00b7 " + B[3] : "");
      return '<div class="lp-ban lp-b-' + B[0] + '" id="lpBan" data-kind="' + k + '"><i class="lp-dot"></i><b>' + esc(B[1]) + "</b><span>" + esc(B[2]) + "</span><em>" + esc(B[3]) + "</em></div>";
    }
    function freqOf(id) { var m = /^fm_([\d.]+)_/.exec(id || ""); return m ? +m[1] * 1e6 : 0; }
    function veil() {
      var k = kind(), h = (X.st && X.st.holder) || {};
      if (X.live) return X.rows.length || X.st ? "" : "Opening the live sound\u2026";
      return { unlinked: "Link the station, or simulate it, to tune from here.", asking: "Hailing the tuner\u2026", offline: "The tuner can't be reached just now. The STATION panel below shows what the Pi says.",
        busy: "The terminal has the receiver (" + esc(String(h.what || "?")) + "). No spectrum until it is free.", other: "Another device is listening. LISTEN HERE moves the sound and the waterfall to this iPad.",
        standby: "The receiver is on but nobody is listening. LISTEN to hear it and see the waterfall.", rec: "Recording. LISTEN to hear it and see the waterfall.",
        starting: "Starting the receiver\u2026", idle: "Tap LISTEN to start the receiver. The spectrum and waterfall run while you listen." }[k] || "";
    }
    function meters() {
      var s = X.st || {}, m = (X.ok && s.meter) || {}, has = X.ok && m.snr_db != null, n = s.nas || {};
      var delay = X.live && X.ac && X.nextT ? Math.max(0, X.nextT - X.ac.currentTime).toFixed(1) + " S" : "\u00b7\u00b7";
      var cell = function (l, v, c) { return "<span>" + l + ' <b class="' + (c || "") + '">' + v + "</b></span>"; };
      return cell("SIGNAL", has ? (sqlShut(s) ? "WAITING" : Math.round(m.level_dbfs) + " DBFS") : "\u00b7\u00b7") + cell("SNR", has ? Math.round(m.snr_db) + " DB" : "\u00b7\u00b7", has ? (m.snr_db >= (s.mode === "am" ? 5 : 20) ? "lp-ok" : "lp-dim") : "") +
        cell("CLIP", has ? (+m.clip_pct).toFixed(2) + " %" : "\u00b7\u00b7", has && m.clip_pct > 0.01 ? "lp-bad" : "") + cell("DELAY", delay) +
        cell("NAS", X.ok ? (n.state === "ok" ? "OK" : String(n.state || "?").toUpperCase()) + (n.waiting ? " \u00b7 " + n.waiting + " WAITING" : "") : "\u00b7\u00b7", X.ok && n.state !== "ok" ? "lp-warn" : "");
    }
    function canUse() { var k = kind(); return X.ok && k !== "busy" && k !== "offline"; }
    function tuner() {
      var s = X.st || {}, f = s.freq_hz || 90.1e6, k = kind(), lit = k === "here" || k === "rec" || k === "standby" || k === "other", lock = !X.ok || !!s.recording, md = modeNow(), am = md === "am", bd = bandOf(f);
      var h = '<div class="lp-tun"><div class="lp-freq"><b class="' + (lit ? "lp-lit" : "") + '" id="lpF">' + mhz(f) + "</b><span>MHZ \u00b7 " + md.toUpperCase() + "</span>" +
        '<div class="lp-line lp-bands">' + BANDS.map(function (b) { return '<button type="button" class="lp-pre" data-lpband="' + b[0] + '" aria-current="' + (bd === b) + '"' + (lock ? " disabled" : "") + ">" + b[1] + "</button>"; }).join("") + "</div></div>" +
        '<div class="lp-steps">' + (am ? STEPS_AM : STEPS).map(function (x) { return '<button type="button" class="lp-key" data-lpstep="' + x[0] + '"' + (lock ? " disabled" : "") + ">" + x[1] + "</button>"; }).join("") +
        '<label class="lp-tin">TUNE <input type="text" id="lpTune" inputmode="decimal" placeholder="MHz" autocomplete="off" enterkeyhint="go"' + (lock ? " disabled" : "") + '></label><button type="button" class="lp-key" data-lp="go"' + (lock ? " disabled" : "") + ">GO</button></div>" +
        '<div class="lp-line"><span class="lp-lab">MODE</span>' + MODES.map(function (m) { var id = m.toLowerCase(), can = id === "wfm" || id === "am"; return '<button type="button" class="lp-mode" data-lpmode="' + id + '" aria-pressed="' + (id === md) + '"' + (can && !lock ? "" : " disabled") + ">" + m + "</button>"; }).join("") + '<small class="lp-dim">The rest need antennas.</small></div>';
      if (am) { var sq = !s.squelch || s.squelch.enabled; h += '<div class="lp-line"><span class="lp-lab">SQUELCH</span><button type="button" class="lp-mode" data-lpsql="on" aria-pressed="' + sq + '"' + (X.ok ? "" : " disabled") + '>ON</button><button type="button" class="lp-mode" data-lpsql="off" aria-pressed="' + !sq + '"' + (X.ok ? "" : " disabled") + '>OFF</button><small class="lp-dim">' + (sq ? "Silent between calls. OFF helps with a very weak voice." : "Hiss between calls. ON waits in silence.") + "</small></div>"; }
      h += '<div class="lp-line lp-stars"><button type="button" class="lp-star" data-lp="star" aria-pressed="' + starred(f) + '"' + (X.st ? "" : " disabled") + ">" + (starred(f) ? "\u2605 STARRED" : "\u2606 STAR") + "</button>" + (cfg.stars.length ? cfg.stars.map(function (r) { var nm = short(r.f) + (r.m === "wfm" ? "" : " " + r.m.toUpperCase()); return '<button type="button" class="lp-pre" data-lpstar="' + r.f + '" aria-current="' + (r.f === f) + '"' + (lock ? " disabled" : "") + ' aria-label="Tune to ' + nm + '">' + nm + "</button>"; }).join("") : '<small class="lp-dim">Keeps the station you are on here, a tap away.</small>') + "</div>";
      return h + "</div>";
    }
    function starOf(f) { return cfg.stars.filter(function (x) { return x.f === f; })[0] || null; }
    function starred(f) { return !!starOf(f); }
    function star() {
      var f = X.st && X.st.freq_hz; if (!f) return;
      if (starred(f)) { cfg.stars = cfg.stars.filter(function (x) { return x.f !== f; }); toast(short(f) + " MHz is no longer starred"); }
      else if (cfg.stars.length >= STARS_MAX) { toast(STARS_MAX + " stations are starred already. Tune to one and tap STARRED to let it go."); return; }
      else { cfg.stars = cfg.stars.concat([{ f: f, m: modeNow() }]).sort(function (a, b) { return a.f - b.f; }); toast(short(f) + " MHz starred"); }
      save(); paint();
    }
    function side() {
      var s = X.st || {}, k = kind(), job = s.job, use = canUse(), rec = !!s.recording, r = s.job_result, am = modeNow() === "am", gi = s.gain_index != null ? s.gain_index : 6;
      var lab = X.live ? "STOP LISTENING" : k === "other" ? "LISTEN HERE" : "LISTEN";
      var lnote = !linked() ? "Link the station first." : k === "busy" ? "Waiting for the terminal. Bridge asks again every 5 s." : X.live ? "Sound plays while Bridge is open on screen. Recordings carry on, on the Pi." : "Starts the receiver at the last frequency and gain.";
      var gr = r && r.job === "gain-find" && !r.error && !am ? r : null, over = gr ? gr.rows.filter(function (x) { return x.clip_pct > 0.01; })[0] : null;
      var gnote = am ? "Airband keeps its own gain; fmrec's stays as it is. Set it by ear: higher hears weaker aircraft, lower if CLIP shows." : job === "gain-find" ? "Searching: " + Math.round((s.job_progress || 0) * 100) + "%." : gr ? "Found " + gr.best_db.toFixed(1) + " dB" + (gr.at ? " at " + hm(new Date(gr.at)) : "") + (over ? "; overload from " + over.gain_db.toFixed(1) + " dB" : "") + "." + (gr.saved_to_terminal ? " fmrec uses it too." : "") : "AUTO is off: it overloads here. FIND BEST GAIN tries each step.";
      var tres = r && r.job === "tones" && !r.error ? r : null;
      var tones = (s.tones || []).map(function (t, i, a) { return '<span class="lp-tone">' + (t / 1000).toFixed(1) + (i === a.length - 1 ? " KHZ" : "") + "</span>"; }).join("");
      var dl = LDUR.filter(function (d) { return d[0] === cfg.dur; })[0][1];
      return '<div class="lp-card lp-c-listen"><button type="button" class="lp-big lp-k' + (X.live ? "stop" : "go") + '" data-lp="listen"' + (!X.live && (!use || k === "starting") ? " disabled" : "") + ">" + lab + "</button>" + (X.ok && s.state === "live" && !rec && !job && (k === "here" || k === "standby") ? '<button type="button" class="lp-out" data-lp="release">RELEASE NOW</button>' : "") + '<p class="lp-dim">' + lnote + "</p></div>" +
        '<div class="lp-card lp-c-gain"><div class="lp-hd"><span class="lp-lab">GAIN</span><b id="lpGv">' + GAINS[gi].toFixed(1) + " <small>DB</small></b></div>" +
        '<input type="range" id="lpGain" min="0" max="28" step="1" value="' + gi + '" aria-label="Gain"' + (!X.ok || job === "gain-find" ? " disabled" : "") + ">" +
        '<button type="button" class="lp-out" data-lp="find"' + (!use || job || rec || am ? " disabled" : "") + ">" + (job === "gain-find" ? "SEARCHING\u2026" : "FIND BEST GAIN") + '</button><p class="lp-dim">' + esc(gnote) + "</p></div>" +
        '<div class="lp-card lp-c-tone"><span class="lp-lab">TONE FILTERS</span><div class="lp-seg" role="group" aria-label="Tone filters"><button type="button" data-lpfilt="on" aria-pressed="' + !!s.filters + '"' + (X.ok ? "" : " disabled") + '>FILTERED</button><button type="button" data-lpfilt="off" aria-pressed="' + !s.filters + '"' + (X.ok ? "" : " disabled") + ">RAW</button></div>" +
        '<div class="lp-tones">' + (tones || '<span class="lp-dim">No tones listed.</span>') + "</div>" +
        '<button type="button" class="lp-out" data-lp="measure"' + (!use || job ? " disabled" : "") + ">" + (job === "tones" ? "MEASURING\u2026" : "MEASURE TONES \u00b7 3 S") + "</button>" +
        '<p class="lp-dim">' + (tres ? "Measured " + (tres.at ? hm(new Date(tres.at)) : "just now") + ": " + (tres.tones.length ? tres.tones.length + " steady tone" + (tres.tones.length === 1 ? "" : "s") + "." : "none found; the list is kept.") : "Off by default: the whine left with the old rtl_fm path.") + "</p></div>" +
        '<div class="lp-card lp-c-rec"><span class="lp-lab">RECORD</span><div class="lp-durs">' + LDUR.map(function (d) { return '<button type="button" data-lpdur="' + d[0] + '" aria-pressed="' + (d[0] === cfg.dur) + '"' + (rec ? " disabled" : "") + ">" + d[1] + "</button>"; }).join("") + "</div>" +
        '<button type="button" class="lp-big lp-k' + (rec ? "end" : "rec") + '" data-lp="rec"' + (!use || (!rec && job === "gain-find") ? " disabled" : "") + ">" + (rec ? "STOP RECORDING" : "RECORD " + dl) + "</button>" +
        '<p class="lp-dim">' + (rec ? "Saving " + short(s.freq_hz) + " to captures. latest.wav will point here; the NAS copy follows." : "Records what you hear, " + (s.filters ? "filtered" : "RAW") + (am ? ", silences included" : "") + ". Starts the receiver if it is idle.") + "</p></div>";
    }
    function fromTxt(r) { return r.source === "terminal" ? (modeLab(r) === "WFM" ? "from fmrec in the terminal" : "from the terminal") : "from Bridge"; }
    function whereTxt(w) { return w === "pi" ? "on the Pi, copying to the NAS" : "on the NAS"; }
    function recsHtml() {
      var L = X.recs;
      if (!linked()) return '<p class="lp-dim">Recordings from Bridge and the terminal appear here once the station is linked.</p>';
      if (!L) return '<p class="lp-dim">' + (X.recsErr ? esc(X.recsErr) : "Reading the archive\u2026") + "</p>";
      if (!L.length) return '<p class="lp-dim">No recordings yet. RECORD here, or fmrec in the terminal.</p>';
      return L.slice(0, 40).map(function (r) {
        return '<div class="lp-rec" aria-current="' + (r.id === X.sel) + '"><button type="button" class="lp-rsel" data-lprow="' + esc(r.id) + '"><b>' + short(r.freq_hz) + " " + esc(modeLab(r)) + " \u00b7 " + esc(dayTxt(r.started)) + "</b><small>" +
          mmss(r.seconds) + " \u00b7 " + fromTxt(r) + " \u00b7 " + whereTxt(r.where) + "</small></button>" +
          '<button type="button" class="lp-play" data-lpplay="' + esc(r.id) + '" aria-label="' + (X.playing === r.id ? "Pause" : "Play") + " " + short(r.freq_hz) + '">' + (X.playing === r.id ? "PAUSE" : "PLAY") + "</button>" + (X.cur === r.id ? progHtml(r) : "") + "</div>";
      }).join("");
    }
    /* 2.117: how far a recording has played. The same bar in its row and in the large spectrogram; drag it to move. */
    function recOf(id) { return (X.recs || []).filter(function (x) { return x.id === id; })[0] || null; }
    function total() { var d = X.real && X.player ? X.player.duration : 0, r = recOf(X.cur); return isFinite(d) && d > 0 ? d : r ? r.seconds : 0; }
    function fill() { var t = total(); return t ? Math.min(100, X.pos / t * 100).toFixed(1) + "%" : "0%"; }
    function progHtml(r) {
      var t = total();
      return '<div class="lp-prog"><span class="lp-el">' + mmss(X.pos) + '</span><input type="range" data-lpseek="' + esc(r.id) + '" min="0" max="' + Math.max(1, t).toFixed(1) + '" step="0.1" value="' + X.pos.toFixed(1) + '" style="--fill: ' + fill() + '" aria-label="Position in the recording" aria-valuetext="' + mmss(X.pos) + " of " + mmss(t) + '"><span class="lp-tot">' + mmss(t) + "</span></div>";
    }
    function paintProg() {   /* in place, about four times a second while it plays */
      var t = total();
      document.querySelectorAll(".lp-prog").forEach(function (w) {
        var i = w.querySelector("input");
        w.querySelector(".lp-el").textContent = mmss(X.pos); w.querySelector(".lp-tot").textContent = mmss(t);
        i.max = Math.max(1, t).toFixed(1); if (!X.seeking) i.value = X.pos; i.style.setProperty("--fill", fill()); i.setAttribute("aria-valuetext", mmss(X.pos) + " of " + mmss(t));
      });
      mini();
    }
    function seekTo(v) {
      X.pos = Math.max(0, Math.min(v, total() || v));
      if (X.real && X.player) { try { X.player.currentTime = X.pos; } catch (e) { /* not ready: it starts there */ } }
      paintProg();
    }
    document.addEventListener("input", function (e) { var i = e.target; if (!i || !i.dataset || i.dataset.lpseek === undefined) return; X.seeking = true; X.pos = +i.value; paintProg(); });
    document.addEventListener("change", function (e) { var i = e.target; if (!i || !i.dataset || i.dataset.lpseek === undefined) return; X.seeking = false; seekTo(+i.value); });
    ["pointerup", "pointercancel"].forEach(function (n) { document.addEventListener(n, function () { if (X.seeking) setTimeout(function () { if (X.seeking) { X.seeking = false; seekTo(X.pos); } }, 60); }); });   /* let go where it began: no change event comes */
    function specHtml() {
      var r = (X.recs || []).filter(function (x) { return x.id === X.sel; })[0];
      var t = r ? short(r.freq_hz) + " " + modeLab(r) + " \u00b7 " + dayTxt(r.started).toUpperCase() : "NONE SELECTED";
      var body = !r ? '<p class="lp-dim">Pick a recording.</p>' : !r.spectrogram ? '<p class="lp-dim">No spectrogram yet: the Pi makes one when a recording ends.</p>' :
        X.spec[r.id] ? '<button type="button" class="lp-sgb" data-lpbig="' + esc(r.id) + '" aria-label="Show the spectrogram large"><img src="' + X.spec[r.id] + '" alt="Spectrogram of ' + esc(t.toLowerCase()) + '"></button>' : '<p class="lp-dim">' + (X.specErr[r.id] ? esc(X.specErr[r.id]) : "Loading\u2026") + "</p>";
      return '<span class="lp-lab">SPECTROGRAM \u00b7 ' + esc(t) + '</span><div class="lp-sg">' + body + '</div><p class="lp-dim lp-sgn"><span>0 kHz at the bottom, the top of the sound at the top</span><span>Steady lines across are tones</span>' + (r && X.spec[r.id] ? "<span>Tap it to see it large</span>" : "") + "</p>";
    }
    /* 2.117: the spectrogram large, in the sheet Key Dates use, with the recording's details and its player */
    function bigHtml(r) {
      var going = X.playing === r.id;
      return '<div class="sbar"><span>\u25c6 SPECTROGRAM</span><span>' + short(r.freq_hz) + " " + esc(modeLab(r)) + '</span></div><div class="sbody"><h3 id="detailTitle">' + short(r.freq_hz) + " MHz \u00b7 " + esc(dayTxt(r.started)) + '</h3>' +
        '<div class="muted">' + mmss(r.seconds) + " \u00b7 " + fromTxt(r) + " \u00b7 " + whereTxt(r.where) + '</div><div class="lp-bigsg"><img src="' + X.spec[r.id] + '" alt="Spectrogram"></div>' +
        '<p class="lp-dim lp-sgn"><span>Left to right is time; 0 kHz is at the bottom</span><span>Steady lines across are tones</span></p>' + (X.cur === r.id ? progHtml(r) : "") + "</div>" +
        '<div class="sfoot btnrow"><button type="button" class="btn" data-lpplay="' + esc(r.id) + '">' + (going ? "PAUSE" : "PLAY") + '</button><button type="button" class="btn ghost" id="detailClose">CLOSE</button></div>';
    }
    function bigOpen() { return !$("detailScrim").hidden && $("detailSheet").classList.contains("lp-sheet") ? recOf($("detailSheet").dataset.lpid) : null; }
    function big(id) {
      var r = recOf(id), sh = $("detailSheet"); if (!r || !X.spec[id]) return;
      sh.className = "sheet lp-sheet"; sh.dataset.lpid = id; sh.style.setProperty("--c", "var(--hero)");
      sh.innerHTML = bigHtml(r); showSheet("detailScrim"); $("detailClose").focus();
    }
    function sheetClick(b) {
      if (!b.dataset.lpplay || !$("detailSheet").classList.contains("lp-sheet")) return false;
      play(b.dataset.lpplay); var again = $("detailSheet").querySelector("[data-lpplay]"); if (again) again.focus();
      return true;
    }
    function showSpec() {
      var id = X.sel, r = (X.recs || []).filter(function (x) { return x.id === id; })[0];
      if (!r || !r.spectrogram || X.spec[id] || X.specErr[id] === "") return;
      X.specErr[id] = "";
      if (simOn()) { X.spec[id] = simSpec(id); paintRecs(); return; }
      var c = conf(); if (!c) return;
      fetch(base() + "recordings/" + encodeURIComponent(id) + "/spectrogram.png", { headers: { Authorization: "Bearer " + c.token } })
        .then(function (res) { if (!res.ok) throw new Error("http " + res.status); return res.blob(); })
        .then(function (b) { X.spec[id] = URL.createObjectURL(b); delete X.specErr[id]; }, function () { X.specErr[id] = "The spectrogram couldn't be read just now."; })
        .then(function () { if (state.screen === "listening") paintRecs(); });
    }
    function player() {
      if (X.player) return X.player;
      var a = X.player = new Audio(); a.preload = "auto";
      var mine = function (f) { return function () { if (X.real) f(); }; };   /* the silent clip that unlocks it says nothing */
      a.addEventListener("timeupdate", mine(function () { if (!X.seeking && a.readyState) { X.pos = a.currentTime; paintProg(); } }));
      a.addEventListener("durationchange", mine(paintProg));
      a.addEventListener("ended", mine(drop));
      a.addEventListener("pause", mine(function () { if (!a.ended && X.playing) { X.playing = ""; paintPlay(); } }));   /* paused from outside: the iPad's own controls, a call */
      a.addEventListener("play", mine(function () { if (X.cur && !X.playing) { X.playing = X.cur; paintPlay(); } }));
      a.addEventListener("error", mine(function () {
        X.real = false;
        if (!X.playing) return;   /* paused: PLAY opens it again where it was */
        if (Date.now() - X.redoAt > 10000) { X.redoAt = Date.now(); load(X.cur); return; }   /* a ticket lasts 15 minutes: a new one, from the same place */
        toast("That recording won't play just now."); X.playing = ""; paintPlay();
      }));
      return a;
    }
    function load(id) {   /* a fresh address, then on from X.pos */
      var a = player(), still = function () { return X.playing === id && !X.real; };
      var go2 = function (url) {
        if (!still()) return;
        var at = X.pos;
        a.src = url; X.real = true;
        if (at > 0) a.addEventListener("loadedmetadata", function () { if (X.cur === id && X.real) a.currentTime = at; }, { once: true });
        var p = a.play(); if (p && p.catch) p.catch(function (e) { if (X.playing === id && e && e.name === "NotAllowedError") { X.playing = ""; paintPlay(); toast("Tap PLAY again to start it."); } });
      };
      if (simOn()) { go2(simWav()); return; }
      req("session", { purpose: "audio", id: id }).then(function (j) { go2(base() + "recordings/" + encodeURIComponent(id) + "/audio?ticket=" + encodeURIComponent(j.ticket)); },
        function (e) { if (!still()) return; X.playing = ""; paintPlay(); toast(errText(e)); errLog("tuner", "play", e.code || "?", errText(e)); });
    }
    function play(id) {
      var a = player();
      if (X.playing === id) { X.playing = ""; a.pause(); paintPlay(); return; }   /* PAUSE keeps the place */
      if (X.live) stopLive();
      if (typeof pl !== "undefined" && pl.el && !pl.el.paused) pl.el.pause();
      if (X.cur !== id) { X.cur = id; X.pos = 0; X.real = false; }
      X.playing = id;
      if (X.real) { var p = a.play(); if (p && p.catch) p.catch(function () {}); paintPlay(); return; }
      a.src = VA_SILENT; var p0 = a.play(); if (p0 && p0.catch) p0.catch(function () {});   /* unlocked inside the tap; the real address follows */
      load(id); paintPlay();
    }
    function drop() {   /* the recording is over, or something else takes the sound */
      if (!X.cur) return;
      X.cur = ""; X.playing = ""; X.pos = 0; X.real = false; X.seeking = false;
      if (X.player) X.player.pause();
      paintPlay();
    }
    function paintPlay() {
      if (state.screen === "listening") paintRecs();
      var r = bigOpen(); if (r) $("detailSheet").innerHTML = bigHtml(r);
      mini();
    }

    /* ---- drawing: the whole screen once, then only the parts that change ---- */
    function html() {
      return '<div class="lp">' + banner() +
        '<div class="lp-main"><div class="lp-col"><div id="lpTun">' + tuner() + '</div><div class="lp-slot" id="lpSlot"></div><div class="lp-meters" id="lpMeters">' + meters() + "</div></div>" +
        '<div class="lp-side" id="lpSide">' + side() + "</div></div>" +
        '<div class="lp-recs"><div class="lp-rl"><span class="lp-lab">RECORDINGS \u00b7 NAS ARCHIVE \u00b7 BRIDGE AND TERMINAL</span><div class="lp-list" id="lpRecs">' + recsHtml() + '</div></div><div class="lp-rs" id="lpSpecBox">' + specHtml() + "</div></div>" +
        lps.html() + "</div>";
    }
    function paintBanner() { var b = $("lpBan"); if (b) b.outerHTML = banner(); }
    function paint() {
      if (state.screen !== "listening" || !$("lpSide")) return;
      paintBanner();
      var eb = $("eyebrow"); if (eb) eb.textContent = head().e;
      var m = $("lpMeters"); if (m) m.innerHTML = meters();
      var g = $("lpGain");
      if (!X.dragging && !(g && document.activeElement === g)) { var sd = side(), box = $("lpSide"); if (box.dataset.sig !== sd) { box.dataset.sig = sd; box.innerHTML = sd; wireGain(); } }   /* only when it changed: a card swapped under a finger loses the tap */
      var t = $("lpTun"), inp = $("lpTune");
      if (t && !(inp && (document.activeElement === inp || inp.value))) { var sig = JSON.stringify([X.st && X.st.freq_hz, !!(X.st && X.st.recording), X.ok, kind(), cfg.stars, modeNow(), X.st && X.st.squelch && X.st.squelch.enabled]); if (t.dataset.sig !== sig) { t.dataset.sig = sig; t.innerHTML = tuner(); wireTune(); } }
      var a = $("lpAxis"); if (a) a.innerHTML = axis();
      var v = $("lpVeil"); if (v) { var tx = veil(); v.innerHTML = tx; v.hidden = !tx; }
      if (X.scr) X.scr.dataset.state = kind();
    }
    function paintRecs() { var l = $("lpRecs"); if (l) l.innerHTML = recsHtml(); var s = $("lpSpecBox"); if (s) s.innerHTML = specHtml(); }
    function wireGain() {
      var g = $("lpGain"); if (!g || g.dataset.w) return; g.dataset.w = "1";
      g.addEventListener("input", function () { X.dragging = true; var v = $("lpGv"); if (v) v.innerHTML = GAINS[+g.value].toFixed(1) + " <small>DB</small>"; });
      g.addEventListener("change", function () { X.dragging = false; send("gain", { index: +g.value }); });
    }
    function wireTune() {
      var i = $("lpTune"); if (!i || i.dataset.w) return; i.dataset.w = "1";
      i.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); typed(); } });
    }
    function draw() {
      var w = scr();
      $("content").innerHTML = html();
      $("lpSlot").appendChild(w);
      $("lpTun").dataset.sig = ""; $("lpSide").dataset.sig = "";
      lps.wire(); wireGain(); wireTune(); paint(); showSpec();
    }

    /* ---- acting ---- */
    function send(name, body, ok) {
      return req(name, body || {}).then(function (j) { if (j && j.state) take(j); if (ok) ok(j); return j; }, function (e) {
        if (e) e.path = name;
        toast(errText(e)); errLog("tuner", name, e.code || "?", errText(e)); poll(true);
      });
    }
    /* no mode named (typed, a band): the band's own, else the one in use; the steps, MODE and a star name theirs */
    function tuneTo(f, mode) {
      f = Math.round(f);
      if (!(f >= FMIN && f <= FMAX)) { toast("Tune from 24 to 1,766 MHz."); return; }
      var bn = bandOf(f), md = mode || (bn ? bn[4] : modeNow());
      if (md === "am" && !amReady()) { if (mode || !X.st) { toast(errText({ why: "mode_not_available" })); return; } md = "wfm"; }
      send("tune", { freq_hz: f, mode: md }, function () { if (bn) { cfg[bn[0]] = f; save(); } X.rows = []; paint(); });
    }
    function typed() {
      var i = $("lpTune"); if (!i) return;
      var v = parseFloat(String(i.value).replace(",", "."));
      if (!isFinite(v)) { toast("Type the frequency in MHz, like 90.1"); return; }
      i.value = ""; i.blur(); tuneTo(v * 1e6);
    }
    function click(b) {
      var d = b.dataset;
      if (d.lpstep) { if (X.st) tuneTo(X.st.freq_hz + +d.lpstep, modeNow()); return true; }
      if (d.lpmode) { if (X.st && d.lpmode !== modeNow()) tuneTo(X.st.freq_hz, d.lpmode); return true; }
      if (d.lpband) { var bd = BANDS.filter(function (x) { return x[0] === d.lpband; })[0]; tuneTo(bandOf(cfg[bd[0]]) === bd ? cfg[bd[0]] : bd[5], bd[4]); return true; }
      if (d.lpsql) { send("squelch", { enabled: d.lpsql === "on" }); return true; }
      if (d.lpstar) { var sr = starOf(+d.lpstar); if (sr) tuneTo(sr.f, sr.m); return true; }
      if (d.lp === "star") { star(); return true; }
      if (d.lpdur) { cfg.dur = +d.lpdur; save(); paint(); return true; }
      if (d.lpfilt) { send("filters", { enabled: d.lpfilt === "on" }); return true; }
      if (d.lprow) { X.sel = d.lprow; paintRecs(); showSpec(); return true; }
      if (d.lpbig) { big(d.lpbig); return true; }
      if (d.lpplay) { play(d.lpplay); return true; }
      if (d.lp === "go") { typed(); return true; }
      if (d.lp === "listen") { if (X.live) stopLive(); else listen(); return true; }
      if (d.lp === "release") { if (X.live) stopLive(); send("release", {}, function () { toast("The receiver is free"); }); return true; }
      if (d.lp === "find") { send("gain/find", {}, function () { poll(true); }); return true; }
      if (d.lp === "measure") { send("tones/measure", {}, function () { poll(true); }); return true; }
      if (d.lp === "rec") { if (X.st && X.st.recording) send("record/stop", {}, function () { loadRecs(true); }); else send("record/start", { seconds: cfg.dur }); return true; }
      return false;
    }

    /* ---- the small bar elsewhere in Bridge ---- */
    function mini() {
      var m = document.getElementById("lpMini");
      if (!m) {
        m = document.createElement("div"); m.id = "lpMini"; m.className = "lp-mini"; m.hidden = true; document.body.appendChild(m);
        m.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; if (b.dataset.lpm === "stop") stop(); else if (b.dataset.lpm === "play") play(X.cur); else go("listening"); });
      }
      var rec = !X.live && X.cur ? recOf(X.cur) : null, show = (X.live || !!rec) && state.screen !== "listening";
      m.hidden = !show; document.body.classList.toggle("lp-pad", show);
      if (!show) return;
      if (rec) {
        var rs1 = X.cur + "|" + X.playing;
        if (m.dataset.sig !== rs1) {
          m.dataset.sig = rs1;
          m.innerHTML = '<button type="button" class="lp-mt" data-lpm="open"><b>RECORDING \u00b7 ' + short(rec.freq_hz) + " MHZ</b><small></small><i class=\"lp-mbar\"></i></button>" +
            '<button type="button" class="lp-mplay" data-lpm="play">' + (X.playing ? "PAUSE" : "PLAY") + '</button><button type="button" class="lp-mstop" data-lpm="stop" aria-label="Stop the recording">STOP</button>';
        }
        m.querySelector("small").textContent = mmss(X.pos) + " OF " + mmss(total()); m.querySelector(".lp-mbar").style.setProperty("--fill", fill());
        return;
      }
      var s = X.st || {}, sig = (s.freq_hz || 0) + "|" + s.mode + "|" + !!s.recording;
      if (m.dataset.sig === sig) return; m.dataset.sig = sig;
      m.innerHTML = '<button type="button" class="lp-mt" data-lpm="open"><b>LISTENING POST \u00b7 ' + (s.freq_hz ? short(s.freq_hz) + " MHZ" : "LIVE") + "</b><small>LIVE TUNER \u00b7 " + modeLab(s) + (s.recording ? " \u00b7 RECORDING" : "") + "</small></button>" +
        '<button type="button" class="lp-mstop" data-lpm="stop" aria-label="Stop the live sound">STOP</button>';
    }
    function head() {
      var e = !linked() ? "LIVE TUNER \u00b7 NOT LINKED" : simOn() ? "LIVE TUNER \u00b7 SIMULATED" : X.ok ? "LIVE TUNER \u00b7 ONLINE" : X.at ? "LIVE TUNER \u00b7 OFFLINE" : "LIVE TUNER";
      return { e: e, t: "LISTENING POST" };
    }
    function forget() { X.st = null; X.ok = false; X.err = ""; X.at = 0; X.recs = null; X.recsAt = 0; X.spec = {}; X.specErr = {}; X.sel = ""; SIMS = null; stop(); }
    return { render: draw, click: click, sheetClick: sheetClick, head: head, enter: enter, stop: stop, on: on, mini: mini, forget: forget, poll: poll };
  })();
  function renderListening() { lp.render(); }
