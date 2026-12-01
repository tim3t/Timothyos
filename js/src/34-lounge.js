  /* ---------- OBSERVATION LOUNGE (2.96, D86): meditation ----------
     Timothy's mockup (1 Dec 2026): a window onto drifting stars with a breathing ring, the settings beside it, the
     sessions below. A session runs on the clock (Date.now), so a redraw, a sleep of the screen or a slow iPad never
     changes how long it was: the ring and the words are worked out from the time sat, each frame. The window is one
     element kept for the life of the app and moved into each redraw (as HOLODECK keeps its video), and a background
     redraw leaves the page alone while a session runs. Sound is made here with Web Audio (no files, works offline);
     the bell is a low, soft tone (his note: the mockup's 528 Hz bell was jarring). Standby is held off and the screen
     kept awake while a session runs. Sessions go to Notion's Meditation through the bridge (1.55), one page each,
     through tos.loungeq.v1 until they land; a session of 5 minutes or more ticks MEDITATED in HABITS for its day.
     tos.lounge.v1 = { len, br, snd, bell } (PROFILE SYNC row "lounge", and backups); tos.lounges.v1 the sessions read
     back (a copy). */
  var LS_LOUNGE = "tos.lounge.v1", LS_LOUNGES = "tos.lounges.v1", LS_LOUNGEQ = "tos.loungeq.v1";
  var obl = (function () {
    var LENS = [5, 10, 15, 20, 30, 0];   /* 0: OPEN, counting up until END */
    var BR_ORDER = ["quiet", "box", "478", "even"];   /* "478" would come first in an object's own order */
    var BR = {   /* chip, name, steps [word, seconds, ring size] */
      quiet: ["QUIET SIT", "Quiet sit", null],
      box: ["BOX 4·4·4·4", "Box breathing", [["BREATHE IN", 4, 1], ["HOLD", 4, 1], ["BREATHE OUT", 4, .55], ["HOLD", 4, .55]]],
      "478": ["4·7·8", "4·7·8 breathing", [["BREATHE IN", 4, 1], ["HOLD", 7, 1], ["BREATHE OUT", 8, .55]]],
      even: ["EVEN 5½", "Even 5½", [["BREATHE IN", 5.5, 1], ["BREATHE OUT", 5.5, .55]]]
    };
    var SND = { none: ["SILENCE", "Silence"], hum: ["ENGINE HUM", "Engine hum"], rain: ["SOFT RAIN", "Soft rain"], bowls: ["BOWLS", "Bowls"] };
    var BELLS = { ends: "START AND END", five: "EVERY 5 MIN", none: "NONE" };
    var WORDS_S = 60, HABIT_MIN = 5, KEEP_DAYS = 370;
    var cfg = Object.assign({ len: 15, br: "box", snd: "hum", bell: "ends" }, lsGet(LS_LOUNGE) || {});
    if (LENS.indexOf(cfg.len) < 0) cfg.len = 15; if (!BR[cfg.br]) cfg.br = "box"; if (!SND[cfg.snd]) cfg.snd = "hum"; if (!BELLS[cfg.bell]) cfg.bell = "ends";
    var X = { run: null, done: null, big: false, win: null, raf: 0, tk: 0, stars: [], ac: null, out: null, nodes: [], bowlT: 0, wake: null,
      data: lsGet(LS_LOUNGES), q: Array.isArray(lsGet(LS_LOUNGEQ)) ? lsGet(LS_LOUNGEQ) : [], err: null, inflight: false, flushing: false, retryT: 0, arm: null };

    function can() { return state.caps.indexOf("meditation") > -1; }
    function save() { lsSet(LS_LOUNGE, cfg); }
    function el(id) { return X.win && X.win.querySelector("#" + id); }
    function obClk(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ":" + p2(s % 60); }
    function sat() { return X.run ? Math.max(0, (Date.now() - X.run.t0) / 1000) : 0; }

    /* ---- the sessions: Notion's copy, plus what is still on its way ---- */
    function all() {
      var seen = {}, out = [];
      X.q.concat((X.data && X.data.sessions) || []).forEach(function (s) { if (s && s.id && !seen[s.id]) { seen[s.id] = 1; out.push(s); } });
      return out.filter(function (s) { return s.at && s.min != null; }).sort(function (a, b) { return a.at < b.at ? 1 : a.at > b.at ? -1 : 0; });
    }
    function load(force) {
      if (!state.conn || !can() || X.inflight) return;
      if (!force && X.data && Date.now() - X.data.fetched < 120000) return;
      if (!force && X.err && !X.err.write && Date.now() - X.err.at < FRESH_MS) return;
      X.inflight = true;
      api({ action: "meditation", from: ymd(addDays(new Date(), -KEEP_DAYS)) }).then(function (j) {
        X.data = { fetched: Date.now(), sessions: (j.sessions || []).map(function (s) { return { id: s.id, at: s.at, min: s.min, plan: s.plan, br: s.br, snd: s.snd, calm: s.calm, note: s.note || "" }; }), url: j.url || "" };
        lsSet(LS_LOUNGES, X.data);
        if (!X.err || !X.err.write) X.err = null;
        flush();
      }).catch(function (err) { X.err = { at: Date.now(), msg: errText(err) }; }).then(function () {
        X.inflight = false;
        if (state.screen === "lounge" && !X.run) render(true);
      });
    }
    function errText(err) {
      var code = err && (err.code || err.message);
      if (code === "notion_not_shared") return "Notion won't share Meditation with the bridge yet. In Notion open Meditation → ••• → Connections → add TimothyOS, then come back.";
      if (code === "unknown_action") return "The bridge is out of date. Update the Google bridge (steps in the README under Updating the Google bridge).";
      return describe(err);
    }
    function put(s) {   /* whole: a later save of the same session (its calm and note) replaces the earlier one */
      X.q = X.q.filter(function (x) { return x.id !== s.id; }).concat([s]);
      lsSet(LS_LOUNGEQ, X.q);
      flush();
    }
    function flush() {
      if (X.flushing || !state.conn || !can() || !X.q.length) return;
      var s = X.q[0];
      X.flushing = true;
      apiPost({ action: "meditationsave", session: { id: s.id, at: s.at, min: s.min, plan: s.plan, br: s.br, snd: s.snd, calm: s.calm == null ? null : s.calm, note: s.note || "" } }).then(function (j) {
        X.flushing = false;
        if (!j.ok) throw { code: j.error || "bridge_error" };
        if (!X.data) X.data = { fetched: 0, sessions: [] };
        X.data.sessions = X.data.sessions.filter(function (x) { return x.id !== s.id; }).concat([{ id: s.id, at: s.at, min: s.min, plan: s.plan, br: s.br, snd: s.snd, calm: s.calm, note: s.note || "" }]);
        lsSet(LS_LOUNGES, X.data);
        if (X.q[0] === s) X.q.shift(); else X.q = X.q.filter(function (x) { return x !== s; });
        lsSet(LS_LOUNGEQ, X.q);
        X.err = null;
        if (X.q.length) flush(); else if (state.screen === "lounge" && !X.run) render(true);
      }).catch(function (err) {
        X.flushing = false;
        X.err = { at: Date.now(), msg: errText(err), write: true };
        clearTimeout(X.retryT); X.retryT = setTimeout(flush, 30000);   /* kept on the iPad; tried again shortly */
        if (state.screen === "lounge" && !X.run) render(true);
      });
    }
    function remove(id) {
      X.q = X.q.filter(function (x) { return x.id !== id; }); lsSet(LS_LOUNGEQ, X.q);
      if (X.data) { X.data.sessions = X.data.sessions.filter(function (x) { return x.id !== id; }); lsSet(LS_LOUNGES, X.data); }
      X.arm = null; render(true);
      if (state.conn && can()) apiPost({ action: "meditationremove", id: id }).then(function (j) { if (!j.ok) throw { code: j.error }; toast("Session removed"); })
        .catch(function (err) { X.err = { at: Date.now(), msg: errText(err) }; load(true); });
    }
    /* MEDITATED in HABITS for the session's day, once it's 5 minutes or more. HABITS sends a whole day, so the day is
       read fresh first: a day ticked or watered on the other iPad isn't overwritten. */
    function tickHabit(day) {
      if (!state.conn || !canHabits()) return;
      if ((hDay(day) || {}).med) return;
      if (hb.data && Date.now() - hb.data.fetched < 120000) { setHabit(day, { med: true }); toast("MEDITATED ticked in HABITS"); return; }
      hb.medAfter = day; loadHabits(true);
    }

    /* ---- the window ---- */
    function win() {
      if (X.win) return X.win;
      var w = document.createElement("div");
      w.className = "ob-win"; w.id = "obWin";
      w.innerHTML = '<canvas class="ob-sky" id="obSky" aria-hidden="true"></canvas><div class="ob-frame" aria-hidden="true"></div><div class="ob-bar" aria-hidden="true"><i id="obBar"></i></div>' +
        '<div class="ob-ring ob-idle" id="obRing" aria-hidden="true"></div><div class="ob-cue" id="obCue" aria-live="polite"></div>' +
        '<div class="ob-hud"><span id="obHud"></span><b id="obClock"></b></div>' +
        '<div class="ob-tl"><button type="button" class="ob-wb" data-obact="full" id="obFull">FULL SCREEN</button><button type="button" class="ob-wb" data-obact="end" id="obEnd" hidden>END</button></div>' +
        '<div class="ob-done" id="obDone" hidden></div>';
      for (var i = 0; i < 240; i++) X.stars.push({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() });
      return (X.win = w);
    }
    function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
    /* Where the breath is at s seconds in: [word, seconds left in this step, ring size]. */
    function breath(s) {
      var p = BR[X.run ? X.run.br : cfg.br][2];
      if (!p) return null;
      var cyc = p.reduce(function (a, st) { return a + st[1]; }, 0), t = s % cyc, i = 0;
      while (t >= p[i][1]) { t -= p[i][1]; i++; }
      var from = p[(i + p.length - 1) % p.length][2], to = p[i][2];
      return [p[i][0], p[i][1] - t, from + (to - from) * ease(t / p[i][1]), p[i][1]];
    }
    function paint() {
      if (!X.win) return;
      var s = sat(), ring = el("obRing"), cue = el("obCue"), r = X.run;
      if (r) {
        var b = breath(s), early = s < WORDS_S;
        ring.classList.toggle("ob-idle", !b);
        ring.style.transform = "translate(-50%, -50%) scale(" + (b ? b[2] : .55).toFixed(3) + ")";
        var c = b ? (early ? b[0] + "<small>" + Math.ceil(b[1]) + "</small>" : "") : (early ? "BE STILL<small>Let the breath come and go</small>" : "");
        if (cue.innerHTML !== c) cue.innerHTML = c;
        var total = r.plan * 60, t = total ? obClk(total - s) : obClk(s);
        if (el("obClock").textContent !== t) el("obClock").textContent = t;
        el("obBar").style.width = total ? Math.min(100, s / total * 100).toFixed(2) + "%" : "0%";
      }
    }
    function sky() {
      X.raf = 0;
      if (!X.win || !X.win.isConnected || document.hidden || state.screen !== "lounge") return;
      var cv = el("obSky"), g = cv.getContext && cv.getContext("2d");
      if (!g) return;
      var dpr = window.devicePixelRatio || 1, W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
      if (W && H && (cv.width !== W || cv.height !== H)) { cv.width = W; cv.height = H; }
      W = cv.width; H = cv.height;
      var grd = g.createRadialGradient(W * .55, H * .45, 0, W * .5, H * .5, W * .8);
      grd.addColorStop(0, "#0d1630"); grd.addColorStop(.6, "#060a18"); grd.addColorStop(1, "#03050c");
      g.fillStyle = grd; g.fillRect(0, 0, W, H);
      var neb = g.createRadialGradient(W * .7, H * .35, 0, W * .7, H * .35, W * .35);
      neb.addColorStop(0, "rgba(106, 79, 154, .18)"); neb.addColorStop(1, "rgba(106, 79, 154, 0)"); g.fillStyle = neb; g.fillRect(0, 0, W, H);
      var sp = calm() ? 0 : X.run ? .0011 : .0006;
      X.stars.forEach(function (st) {
        st.z -= sp; if (st.z <= .02) { st.z = 1; st.x = Math.random() * 2 - 1; st.y = Math.random() * 2 - 1; }
        var px = W / 2 + st.x / st.z * W * .25, py = H / 2 + st.y / st.z * H * .25;
        if (px < 0 || px > W || py < 0 || py > H) { st.z = 1; return; }
        g.globalAlpha = Math.min(1, (1 - st.z) * 1.4); g.fillStyle = st.z < .3 ? "#f5ead2" : "#9fb8e6";
        g.beginPath(); g.arc(px, py, Math.max(.4, (1 - st.z) * 2.2) * dpr, 0, 6.283); g.fill();
      });
      g.globalAlpha = 1;
      paint();
      X.raf = requestAnimationFrame(sky);
    }
    function idle() {   /* the window between sessions */
      if (!X.win) return;
      el("obRing").classList.add("ob-idle"); el("obRing").style.transform = "translate(-50%, -50%) scale(.55)";
      el("obCue").innerHTML = X.done ? "" : "READY<small>Choose how long, then BEGIN</small>";
      el("obClock").textContent = cfg.len ? cfg.len + ":00" : "0:00";
      el("obBar").style.width = "0%";
    }
    function chrome() {   /* what the window shows around the picture */
      if (!X.win) return;
      X.win.classList.toggle("ob-big", X.big);
      X.win.classList.toggle("ob-on", !!X.run);
      el("obEnd").hidden = !X.run;
      el("obFull").textContent = X.big ? "EXIT FULL SCREEN" : "FULL SCREEN";
      var n = new Date();
      el("obHud").innerHTML = "STARDATE " + esc(stardate(n)) + "<br>" + (X.run ? BR[X.run.br][0] + " · " + SND[X.run.snd][0] : "WARP 2 · CRUISING");
      var d = el("obDone");
      d.hidden = !X.done;
      if (!X.done) d.innerHTML = "";   /* the last session's line goes with it (a redraw would carry a typed field over) */
      if (X.done) {
        var s = X.done;
        d.innerHTML = '<span class="ob-lab">SESSION ' + (s.early ? "ENDED" : "COMPLETE") + "</span><b>" + s.min + " MIN</b>" +
          (s.min >= HABIT_MIN && canHabits() ? '<span class="ob-tick">✓ MEDITATED IN HABITS</span>' : "") +
          '<p>How calm do you feel?</p><div class="ob-calm">' + [1, 2, 3, 4, 5].map(function (k) { return '<button type="button" class="ob-chip" data-obcalm="' + k + '">' + k + "</button>"; }).join("") +
          '<button type="button" class="ob-chip" data-obcalm="0">SKIP</button></div>' +
          '<input type="text" id="obNote" class="ob-note" maxlength="500" placeholder="A line about it (optional)" autocomplete="off" aria-label="A line about the session">';
      }
    }

    /* ---- sound, made here ---- */
    function audio() {
      try {
        var C = window.AudioContext || window.webkitAudioContext; if (!C) return null;
        X.ac = X.ac || new C(); if (X.ac.state === "suspended") X.ac.resume();
        try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* older iPadOS: the silent setting may mute it */ }
        return X.ac;
      } catch (e) { return null; }
    }
    /* A low, soft bell (F3, 174.6 Hz) with two faint overtones, through a gentle low-pass: an octave and more below the
       mockup's, which Timothy found jarring. */
    function bell() {
      var a = audio(); if (!a) return;
      try {
        var t = a.currentTime + .02, lp = a.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1200; lp.connect(a.destination);
        [[174.6, .11], [349.2, .025], [482, .01]].forEach(function (p) {
          var o = a.createOscillator(), gn = a.createGain(); o.type = "sine"; o.frequency.value = p[0];
          gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(p[1], t + .06); gn.gain.exponentialRampToValueAtTime(.0001, t + 7);
          o.connect(gn); gn.connect(lp); o.start(t); o.stop(t + 7.2);
        });
      } catch (e) { /* no sound this time */ }
    }
    function soundStart(kind) {
      var a = audio(); if (!a || kind === "none") return;
      try {
        var out = a.createGain(); out.gain.setValueAtTime(0, a.currentTime); out.gain.linearRampToValueAtTime(1, a.currentTime + 4); out.connect(a.destination); X.out = out;
        if (kind === "hum") [55, 82.5, 110.2].forEach(function (f, i) {
          var o = a.createOscillator(), gn = a.createGain(), l = a.createOscillator(), lfg = a.createGain();
          o.type = "sine"; o.frequency.value = f; gn.gain.value = [.06, .03, .018][i]; l.frequency.value = .05 + i * .03; lfg.gain.value = gn.gain.value * .6;
          l.connect(lfg); lfg.connect(gn.gain); o.connect(gn); gn.connect(out); o.start(); l.start(); X.nodes.push(o, l);
        });
        if (kind === "rain") {
          var len = a.sampleRate * 2, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0), last = 0;
          for (var i = 0; i < len; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3; }
          var src = a.createBufferSource(), f = a.createBiquadFilter(), g2 = a.createGain();
          src.buffer = buf; src.loop = true; f.type = "lowpass"; f.frequency.value = 1400; g2.gain.value = .35; src.connect(f); f.connect(g2); g2.connect(out); src.start(); X.nodes.push(src);
        }
        if (kind === "bowls") {
          var ping = function () {
            if (!X.run || !X.out) return;
            var t = a.currentTime, fr = [196, 220, 261.6, 293.7][Math.floor(Math.random() * 4)];
            [1, 2.76, 5.4].forEach(function (m, k) {
              var o = a.createOscillator(), gn = a.createGain(); o.frequency.value = fr * m;
              gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime([.05, .012, .004][k], t + .08); gn.gain.exponentialRampToValueAtTime(.0001, t + 9);
              o.connect(gn); gn.connect(X.out); o.start(t); o.stop(t + 9.2);
            });
            X.bowlT = setTimeout(ping, 8000 + Math.random() * 6000);
          };
          X.bowlT = setTimeout(ping, 2500);
        }
      } catch (e) { /* silence, then */ }
    }
    function soundStop() {
      clearTimeout(X.bowlT);
      var a = X.ac, out = X.out, nodes = X.nodes; X.out = null; X.nodes = [];
      if (!a || !out) return;
      try { out.gain.cancelScheduledValues(a.currentTime); out.gain.setValueAtTime(out.gain.value, a.currentTime); out.gain.linearRampToValueAtTime(0, a.currentTime + 2); } catch (e) { /* gone already */ }
      nodes.forEach(function (n) { try { n.stop(a.currentTime + 2.1); } catch (e) { /* stopped */ } });
      setTimeout(function () { try { out.disconnect(); } catch (e) { /* gone */ } }, 2300);
    }

    /* ---- awake, and full screen ---- */
    function wakeOn() {
      if (X.wake || !("wakeLock" in navigator) || document.hidden) return;
      navigator.wakeLock.request("screen").then(function (lk) { if (!X.run) { lk.release().catch(function () {}); return; } X.wake = lk; lk.addEventListener("release", function () { X.wake = null; }); }).catch(function () { /* Standby is held off all the same */ });
    }
    function wakeOff() { var w = X.wake; X.wake = null; if (w) w.release().catch(function () {}); }
    document.addEventListener("visibilitychange", function () { if (!document.hidden && X.run) { wakeOn(); if (state.screen === "lounge" && !X.raf) X.raf = requestAnimationFrame(sky); } });
    function fsEl() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
    function fullOn() {
      X.big = true; chrome();
      var d = document.documentElement, ask = d.requestFullscreen || d.webkitRequestFullscreen;
      if (ask) { try { var r = ask.call(d); if (r && r.catch) r.catch(function () { /* drawn full screen all the same */ }); } catch (e) { /* drawn full screen all the same */ } }
    }
    function fullOff() {
      X.big = false; chrome();
      if (fsEl()) { var x = document.exitFullscreen || document.webkitExitFullscreen; try { var r = x && x.call(document); if (r && r.catch) r.catch(function () {}); } catch (e) { /* already out */ } }
    }
    ["fullscreenchange", "webkitfullscreenchange"].forEach(function (ev) { document.addEventListener(ev, function () { if (!fsEl() && X.big) fullOff(); }); });

    /* ---- a session ---- */
    function begin(len) {
      if (X.run) return;
      if (len != null && LENS.indexOf(len) > -1) { cfg.len = len; save(); }
      X.done = null; X.arm = null;
      var t0 = Date.now();
      X.run = { id: "ob-" + t0.toString(36) + "-" + Math.random().toString(36).slice(2, 6), t0: t0, plan: cfg.len, br: cfg.br, snd: cfg.snd, bell: cfg.bell, b5: 0 };
      audio();
      if (X.run.bell !== "none") bell();
      soundStart(X.run.snd);
      wakeOn();
      clearInterval(X.tk); X.tk = setInterval(obTick, 500);
      render(false);
    }
    function obTick() {
      var r = X.run; if (!r) { clearInterval(X.tk); return; }
      var s = sat();
      if (r.bell === "five" && Math.floor(s / 300) > r.b5) { r.b5 = Math.floor(s / 300); if (!r.plan || s < r.plan * 60 - 30) bell(); }
      if (r.plan && s >= r.plan * 60) { finish(false); return; }
      if (state.screen === "lounge" && (document.hidden || !X.raf)) paint();
    }
    function finish(early) {
      var r = X.run; if (!r) return;
      var s = sat(), min = r.plan && !early ? r.plan : Math.floor(s / 60);
      X.run = null; clearInterval(X.tk);
      soundStop(); wakeOff();
      if (r.bell !== "none") bell();
      if (min < 1) { X.done = null; if (X.big) fullOff(); toast("Under a minute: not kept"); render(false); return; }
      var ses = { id: r.id, at: new Date(r.t0).toISOString(), min: min, plan: r.plan, br: r.br, snd: r.snd, calm: null, note: "", early: early };
      X.done = ses;
      put(ses);
      if (min >= HABIT_MIN) tickHabit(ymd(new Date(r.t0)));
      render(false);
    }
    function answer(c) {
      var s = X.done; if (!s) return;
      var n = el("obNote"), line = n ? n.value.trim().slice(0, 500) : "";
      X.done = null;
      if (c || line) put({ id: s.id, at: s.at, min: s.min, plan: s.plan, br: s.br, snd: s.snd, calm: c || null, note: line });
      if (X.big) fullOff();
      toast(c ? "Saved · calm " + c : "Saved");
      render(false);
    }
    function leave() {   /* off to another station: a session ends there (the minutes sat count); the question waits */
      if (X.run) finish(true);
      if (X.big) fullOff();
      if (X.raf) { cancelAnimationFrame(X.raf); X.raf = 0; }
    }

    /* ---- the page ---- */
    function dayWord(d) {
      var t = sod(new Date()), k = Math.round((t - sod(d)) / 864e5);
      return k === 0 ? "TODAY" : k === 1 ? "YESTERDAY" : k < 7 ? DOW[d.getDay()].toUpperCase() : d.getDate() + " " + MON[d.getMonth()].toUpperCase();
    }
    function stats(list) {
      var byDay = {};
      list.forEach(function (s) { var k = ymd(new Date(s.at)); byDay[k] = (byDay[k] || 0) + s.min; });
      var t = sod(new Date()), streak = 0;
      for (var i = byDay[ymd(t)] ? 0 : 1; i < 400 && byDay[ymd(addDays(t, -i))]; i++) streak++;
      var mon = addDays(t, -((t.getDay() + 6) % 7)), wk = 0, mo = 0, calmN = 0, calmS = 0;
      list.forEach(function (s) {
        var d = new Date(s.at);
        if (d >= mon) wk += s.min;
        if (d.getMonth() === t.getMonth() && d.getFullYear() === t.getFullYear()) mo++;
        if (s.calm && d >= addDays(t, -29)) { calmN++; calmS += s.calm; }
      });
      return { byDay: byDay, streak: streak, wk: wk, mo: mo, calm: calmN ? (calmS / calmN).toFixed(1) : "–", mon: mon };
    }
    function chips(key, list, label) {
      return '<div class="ob-grp"><div class="ob-lab">' + label + '</div><div class="ob-chips">' + list.map(function (o) {
        return '<button type="button" class="ob-chip" data-obset="' + key + '" data-v="' + o[0] + '" aria-pressed="' + (String(cfg[key]) === String(o[0])) + '"' + (X.run ? " disabled" : "") + ">" + o[1] + "</button>";
      }).join("") + "</div></div>";
    }
    function html() {
      var list = all(), st = stats(list), n = new Date();
      var h = '<div class="ob">' + phead("THE WINDOW", X.run ? "IN SESSION" : "BREATHE WITH THE RING", "chrome-a");
      if (!state.conn || !can()) h += '<div class="ob-msg">' + (state.conn ? "Sessions wait on this iPad until the Google bridge is updated to 1.55 and Meditation is connected. Steps are in the README under <b>OBSERVATION LOUNGE</b>." : "Connect the bridge to keep sessions in Notion.") + "</div>";
      if (X.err) h += '<div class="ob-err">' + esc(X.err.msg) + (X.err.write ? " Sessions are kept on this iPad and sent when it works." : "") + "</div>";
      if (X.q.length && can() && !X.err) h += '<div class="ob-msg">' + X.q.length + (X.q.length === 1 ? " session" : " sessions") + " on the way to Notion.</div>";
      h += '<div class="ob-stage"><div class="ob-slot" id="obSlot"></div><div class="ob-set">' +
        chips("len", LENS.map(function (m) { return [m, m ? m + (m === 5 ? " MIN" : "") : "OPEN"]; }), "HOW LONG") +
        chips("br", BR_ORDER.map(function (k) { return [k, BR[k][0]]; }), "BREATHING") +
        chips("snd", Object.keys(SND).map(function (k) { return [k, SND[k][0]]; }), "SOUND") +
        chips("bell", Object.keys(BELLS).map(function (k) { return [k, BELLS[k]]; }), "BELLS") +
        (X.run ? '<button type="button" class="ob-go on" data-obact="end">END SESSION</button>' : '<button type="button" class="ob-go" data-obact="begin">BEGIN</button>') + "</div></div>";
      h += phead("SESSIONS", "LAST 4 WEEKS", "chrome-a") + '<div class="ob-stats">' +
        [[st.streak, "DAY STREAK"], [st.wk, "MIN THIS WEEK"], [st.mo, "SESSIONS · " + MON[n.getMonth()].toUpperCase()], [st.calm, "AVERAGE CALM AFTER"]].map(function (x) {
          return '<div class="ob-stat"><b>' + x[0] + "</b><span>" + x[1] + "</span></div>";
        }).join("") + "</div>";
      var start = addDays(st.mon, -21), cells = "", t = ymd(n);
      for (var i = 0; i < 28; i++) {
        var d = addDays(start, i), k = ymd(d), m = st.byDay[k] || 0, lv = !m ? "" : m < 10 ? " ob-l1" : m < 20 ? " ob-l2" : " ob-l3";
        cells += '<i class="' + (k > t ? "ob-fut" : "") + lv + (k === t ? " ob-today" : "") + '" title="' + (k > t ? "" : d.getDate() + " " + MON[d.getMonth()] + " · " + (m ? m + " min" : "none")) + '"></i>';
      }
      h += '<div class="ob-lower"><div class="ob-weeks"><div class="ob-lab">EACH DAY · DEEPER BLUE, LONGER</div><div class="ob-cal">' +
        ["M", "T", "W", "T", "F", "S", "S"].map(function (x) { return '<i class="ob-d">' + x + "</i>"; }).join("") + cells + "</div></div>" +
        '<div class="ob-recent">' + (list.length ? list.slice(0, 6).map(function (s) {
          var sd = new Date(s.at), what = (BR[s.br] || BR.quiet)[1], sub = [(SND[s.snd] || SND.none)[1]].concat(s.calm ? ["calm " + s.calm] : [], s.plan && s.min < s.plan ? ["ended early"] : [], s.note ? ["“" + s.note + "”"] : []).join(" · ");
          var armed = X.arm === s.id;
          return '<div class="ob-row"><span class="ob-when">' + dayWord(sd) + " " + hm(sd) + '</span><span class="ob-what">' + esc(what) + "<small>" + esc(sub) + '</small></span><span class="ob-min">' + s.min + " MIN</span>" +
            '<button type="button" class="ob-x' + (armed ? " on" : "") + '" data-obrm="' + esc(s.id) + '" aria-label="' + (armed ? "Tap again to remove this session" : "Remove this session") + '">' + (armed ? "REMOVE" : "✕") + "</button></div>";
        }).join("") : '<p class="ob-empty">No sessions yet. Choose how long, then BEGIN.</p>') + "</div></div>";
      if (X.data && X.data.url) h += '<p class="ob-foot">Kept in Notion · <a href="' + esc(X.data.url) + '" target="_blank" rel="noopener">OPEN MEDITATION IN NOTION</a></p>';
      return h + "</div>";
    }
    function draw() {
      load(false);
      var w = win();
      $("content").innerHTML = html();
      $("obSlot").appendChild(w);
      chrome();
      if (X.run) paint(); else idle();
      if (!X.raf) X.raf = requestAnimationFrame(sky);
    }
    function click(b) {
      var d = b.dataset;
      if (d.obset) {
        if (X.run) return true;
        cfg[d.obset] = d.obset === "len" ? +d.v : d.v; save(); render(true); return true;
      }
      if (d.obact === "begin") { begin(); return true; }
      if (d.obact === "end") { finish(true); return true; }
      if (d.obact === "full") { if (X.big) fullOff(); else fullOn(); return true; }
      if (d.obcalm !== undefined) { answer(+d.obcalm); return true; }
      if (d.obrm) { if (X.arm === d.obrm) remove(d.obrm); else { X.arm = d.obrm; render(true); } return true; }
      return false;
    }
    function head() {
      var st = stats(all());
      return { e: X.run ? "QUARTERS · IN SESSION" : "QUARTERS · " + (st.streak ? st.streak + "-DAY STREAK" : "MEDITATION"), t: "OBSERVATION LOUNGE" };
    }
    return { render: draw, head: head, click: click, leave: leave, begin: begin, busy: function () { return !!X.run; }, holdRedraw: function () { return !!X.run && state.screen === "lounge"; }, load: load, flush: flush,
      lens: LENS, name: function () { return BR[cfg.br][1]; }, len: function () { return cfg.len; } };
  })();
  function renderLounge() { obl.render(); }
