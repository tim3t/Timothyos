  /* ---------- OBSERVATION LOUNGE (2.96, D86): meditation ----------
     Timothy's mockup (1 Dec 2026): a window onto drifting stars with a breathing ring, the settings beside it, the
     sessions below. A session runs on the clock (Date.now), so a redraw, a sleep of the screen or a slow iPad never
     changes how long it was: the ring and the words are worked out from the time sat, each frame. The window is one
     element kept for the life of the app and moved into each redraw (as HOLODECK keeps its video), and a background
     redraw leaves the page alone while a session runs. Sound is made here with Web Audio (works offline); since 2.106
     ENGINE HUM plays sound files that ship with the app (sound/lounge, made with ElevenLabs), the rest is synthesized;
     the bell is a low, soft tone (his note: the mockup's 528 Hz bell was jarring). Standby is held off and the screen
     kept awake while a session runs. Sessions go to Notion's Meditation through the bridge (1.55), one page each,
     through tos.loungeq.v1 until they land; a session of 5 minutes or more ticks MEDITATED in HABITS for its day.
     tos.lounge.v1 = { len, br, snd, bell, win } (PROFILE SYNC row "lounge", and backups); tos.lounges.v1 the sessions
     read back (a copy).
     2.97 (Timothy's mockup, 2 Dec): OBSERVE, the window alone with its sound (no timer, ring or words; the buttons show
     for 5 seconds on a tap), awake with Standby held off, never a session. And SIGHTS: now and then a nebula, a planet,
     a far galaxy or a comet, each drawn fresh, one at a time, rare (the first after 4 to 6 minutes of the window
     showing, then every 6 to 15 minutes), off to the side of the ring; WINDOW: STARS ONLY turns them off. */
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
    var WINS = { sights: "STARS AND SIGHTS", stars: "STARS ONLY" };
    var VOICES = { off: "SOUND ONLY", guide: "SPOKEN GUIDE" };   /* 2.99: a guide written for the sit, read by the bridge's guide voice (Brian, James since 2 Dec) */
    var GD = { FIRST: 45, TAIL: 10, GAP: 6, DUCK: 0.45, WAIT_MS: 240000 };   /* seconds: the first line; the closing ends this far before the bell; least silence between lines */
    var WORDS_S = 60, HABIT_MIN = 5, KEEP_DAYS = 370, PEEK_MS = 5000;
    var SIGHT_FIRST = [4, 6], SIGHT_EVERY = [6, 15], SEEN_MS = 5000;   /* minutes; how long a sight's name shows */
    var cfg = Object.assign({ len: 15, br: "box", snd: "hum", bell: "ends", win: "sights", voice: "off" }, lsGet(LS_LOUNGE) || {});
    if (!VOICES[cfg.voice]) cfg.voice = "off";
    if (LENS.indexOf(cfg.len) < 0) cfg.len = 15; if (!BR[cfg.br]) cfg.br = "box"; if (!SND[cfg.snd]) cfg.snd = "hum"; if (!BELLS[cfg.bell]) cfg.bell = "ends"; if (!WINS[cfg.win]) cfg.win = "sights";
    var X = { vg: null, vsrc: [], run: null, obs: null, peekT: 0, done: null, big: false, win: null, raf: 0, last: 0, tk: 0, stars: [], sight: null, sightAt: 0, seenT: 0, glw: null, glTry: 0, glAt: 0, glNo: false, skyAt: 0, ac: null, acT: 0, out: null, nodes: [], bowlT: 0, humT: 0, humP: null, hum: null, humLast: 0, wake: null,
      data: lsGet(LS_LOUNGES), q: Array.isArray(lsGet(LS_LOUNGEQ)) ? lsGet(LS_LOUNGEQ) : [], err: null, inflight: false, flushing: false, retryT: 0, arm: null };

    function can() { return state.caps.indexOf("meditation") > -1; }
    function canGuide() { return state.caps.indexOf("meditationguide") > -1; }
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
        X.data = { fetched: Date.now(), sessions: (j.sessions || []).map(function (s) { return { id: s.id, at: s.at, min: s.min, plan: s.plan, br: s.br, snd: s.snd, calm: s.calm, note: s.note || "", mantra: s.mantra || "" }; }), url: j.url || "", voice: (X.data && X.data.voice) || "" };   /* the guide voice's name, kept across reads */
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
      apiPost({ action: "meditationsave", session: { id: s.id, at: s.at, min: s.min, plan: s.plan, br: s.br, snd: s.snd, calm: s.calm == null ? null : s.calm, note: s.note || "", guide: s.guide || "" } }).then(function (j) {
        X.flushing = false;
        if (!j.ok) throw { code: j.error || "bridge_error" };
        if (!X.data) X.data = { fetched: 0, sessions: [] };
        X.data.sessions = X.data.sessions.filter(function (x) { return x.id !== s.id; }).concat([{ id: s.id, at: s.at, min: s.min, plan: s.plan, br: s.br, snd: s.snd, calm: s.calm, note: s.note || "", mantra: s.mantra || "" }]);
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
        '<div class="ob-seen" id="obSeen" aria-live="polite"></div><div class="ob-done" id="obDone" hidden></div>';
      w.addEventListener("click", function (e) { if (X.obs && !e.target.closest("button")) peek(); });   /* OBSERVE: a tap brings the buttons back */
      for (var i = 0; i < 240; i++) X.stars.push({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, z: Math.random() });
      return (X.win = w);
    }
    /* ---- the detailed window (2.115, D104): js/src/41 draws it with WebGL 2. Where the browser has none, or draws
       it in software (the tests' Chromium), the older window below stays: stars, and now and then a sight. ---- */
    var HALF_AFTER = 600;   /* seconds: a longer sit is drawn 30 times a second, so the iPad stays cool */
    function glCan() {
      try {
        var g = document.createElement("canvas").getContext("webgl2"); if (!g) return false;
        var x = g.getExtension("WEBGL_debug_renderer_info"), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)), end = g.getExtension("WEBGL_lose_context");
        if (end) end.loseContext();
        return !/swiftshader|llvmpipe|software/i.test(n);
      } catch (e) { return false; }
    }
    function freshSky() { var old = el("obSky"), c = old.cloneNode(false); old.parentNode.replaceChild(c, old); }   /* a canvas keeps the first kind of drawing it is asked for */
    function glFail(why, again) {   /* the chip was taken back (iPadOS does that to a page left in the background): start again, but not a fourth time within ten minutes */
      if (Date.now() - X.glAt > 600000) X.glTry = 0;
      X.glAt = Date.now(); X.glw = null; freshSky(); passing("", "");
      if (!again || ++X.glTry > 3) { X.glNo = true; errLog("lounge", "window", "The detailed window stopped; the simpler one is showing", why); nextSight(true); }
    }
    function glass() {
      if (X.glw || X.glNo) return X.glw;
      if (!X.glTry && !glCan()) { X.glNo = true; return null; }
      try { X.glw = obEngine(el("obSky"), { q0: Math.min(screen.width, screen.height) < 600 ? .7 : .8, onPass: passing, onLost: function () { glFail("the graphics context was lost", true); } }); }
      catch (e) { glFail(e && e.message, false); }
      if (!X.glw && !X.glNo) glFail("no WebGL 2", false);
      return X.glw;
    }
    function passing(kind, name) {   /* what is going by, for the corner of the glass */
      if (!X.win) return;
      if (!kind) { delete X.win.dataset.sight; return; }
      X.win.dataset.sight = kind; seenName(name);
    }
    function seenName(t) { var sn = el("obSeen"); sn.textContent = t; sn.classList.add("ob-sn"); clearTimeout(X.seenT); X.seenT = setTimeout(function () { sn.classList.remove("ob-sn"); }, SEEN_MS); }
    function skyDeep(now) {   /* one frame of it */
      var w = X.glw, sitS = X.run ? sat() : X.obs ? (Date.now() - X.obs.t0) / 1000 : 0, half = !(X.run || X.obs) || sitS > HALF_AFTER;
      if (half && now - X.skyAt < 28) return;
      X.skyAt = now;
      w.still(calm()); w.mode(cfg.win === "stars" ? "stars" : X.run ? "sit" : X.obs ? "look" : "rest");
      try { w.frame(now, half); } catch (e) { glFail(e && e.message, false); }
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
    /* ---- sights (2.97): each drawn once, fresh, on its own small canvas, then placed each frame ---- */
    function rr(a, b) { return a + Math.random() * (b - a); }
    function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
    function canvasOf(n) { var c = document.createElement("canvas"); c.width = c.height = n; return c; }
    function nebula() {
      var c = canvasOf(512), x = c.getContext("2d"), pal = pick([["150,90,220", "60,190,200"], ["230,110,140", "240,170,90"], ["80,130,230", "90,200,140"]]);
      var a0 = rr(0, 6.28), bend = rr(-1.4, 1.4), path = function (u) { return [256 + Math.cos(a0) * (u - .5) * 340 + Math.sin(u * 3.1) * 40 * bend, 256 + Math.sin(a0) * (u - .5) * 300 + Math.cos(u * 2.3) * 50 * bend]; };   /* a winding cloud, not a ball */
      var i, gr, q;
      x.globalCompositeOperation = "lighter";
      for (i = 0; i < 90; i++) {
        var u = Math.random(); q = path(u);
        var r = rr(18, 90) * (1 - Math.abs(u - .5)), cx = q[0] + rr(-40, 40), cy = q[1] + rr(-40, 40), col = pal[Math.random() < .55 ? 0 : 1];
        gr = x.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, "rgba(" + col + ",.11)"); gr.addColorStop(1, "rgba(" + col + ",0)"); x.fillStyle = gr; x.fillRect(0, 0, 512, 512);
      }
      x.globalCompositeOperation = "destination-out";   /* a dark dust lane through it */
      for (i = 0; i < 26; i++) { q = path(.25 + i / 52); var dr = rr(10, 24); gr = x.createRadialGradient(q[0] + 18, q[1] - 10, 0, q[0] + 18, q[1] - 10, dr); gr.addColorStop(0, "rgba(0,0,0,.5)"); gr.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = gr; x.fillRect(0, 0, 512, 512); }
      x.globalCompositeOperation = "lighter";
      for (i = 0; i < 30; i++) { x.fillStyle = "rgba(255,245,230,.8)"; x.beginPath(); x.arc(256 + rr(-160, 160), 256 + rr(-110, 110), rr(.5, 1.6), 0, 6.283); x.fill(); }
      return { kind: "nebula", img: c, size: rr(1, 1.4), dur: rr(130, 180), name: "EMISSION NEBULA", alpha: .9 };
    }
    function planet() {
      var c = canvasOf(320), x = c.getContext("2d"), R = 80, cx = 160, cy = 160, i;
      var look = pick([{ n: "CLASS K PLANET", a: "#c46a3c", b: "#5a2414" }, { n: "ICE WORLD", a: "#cfe4f2", b: "#4b6c8a" }, { n: "CLASS H PLANET", a: "#e2c48c", b: "#7a5a2c" },
        { n: "CLASS M PLANET", a: "#4f94c4", b: "#173a5c", land: "#5d8a4a" }, { n: "GAS GIANT", a: "#e0b48a", b: "#6a4630", bands: 1 }]);
      var ring = look.bands ? Math.random() < .7 : Math.random() < .25, tilt = rr(-.5, .5);
      var ringDraw = function (front) {   /* the back half behind the planet, the front half over it */
        x.save(); x.translate(cx, cy); x.rotate(tilt);
        [[1.9, .45, 9, .55], [2.15, .52, 3, .3]].forEach(function (e) { x.beginPath(); x.ellipse(0, 0, R * e[0], R * e[1], 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); x.strokeStyle = "rgba(230,215,190," + e[3] + ")"; x.lineWidth = e[2]; x.stroke(); });
        x.restore();
      };
      if (ring) ringDraw(false);
      x.save(); x.beginPath(); x.arc(cx, cy, R, 0, 6.283); x.clip();
      var gr = x.createRadialGradient(cx - R * .4, cy - R * .4, R * .1, cx, cy, R * 1.1); gr.addColorStop(0, look.a); gr.addColorStop(1, look.b); x.fillStyle = gr; x.fillRect(0, 0, 320, 320);
      if (look.bands) for (i = 0; i < 9; i++) { x.fillStyle = "rgba(" + (i % 2 ? "90,50,30" : "250,225,190") + ",.18)"; x.fillRect(0, cy - R + i * R * .22 + rr(-4, 4), 320, rr(6, 16)); }
      if (look.land) for (i = 0; i < 7; i++) { x.fillStyle = look.land; x.beginPath(); x.ellipse(cx + rr(-60, 60), cy + rr(-55, 55), rr(10, 28), rr(6, 18), rr(0, 3), 0, 6.283); x.fill(); }
      gr = x.createLinearGradient(cx - R, cy - R, cx + R, cy + R); gr.addColorStop(.45, "rgba(0,0,0,0)"); gr.addColorStop(.85, "rgba(2,3,10,.92)"); x.fillStyle = gr; x.fillRect(0, 0, 320, 320);
      x.restore();
      x.beginPath(); x.arc(cx, cy, R + 2, 0, 6.283); x.strokeStyle = "rgba(170,200,255,.22)"; x.lineWidth = 3; x.stroke();
      if (ring) ringDraw(true);
      return { kind: "planet", img: c, size: rr(.35, .6), dur: rr(80, 120), name: look.n + (ring ? " · RINGED" : ""), alpha: 1 };
    }
    function galaxy() {
      var c = canvasOf(360), x = c.getContext("2d"), arms = pick([2, 2, 3]), hue = pick(["255,236,210", "220,230,255"]);
      x.translate(180, 180); x.rotate(rr(0, 6.28)); x.scale(1, rr(.32, .55));
      var core = x.createRadialGradient(0, 0, 0, 0, 0, 60); core.addColorStop(0, "rgba(" + hue + ",.9)"); core.addColorStop(1, "rgba(" + hue + ",0)"); x.fillStyle = core; x.fillRect(-180, -180, 360, 360);
      for (var i = 0; i < 2600; i++) {
        var t = Math.pow(Math.random(), 1.5) * 3.2, a = t * 2.2 + (i % arms) * 6.283 / arms, r = 10 + t * 48;
        x.fillStyle = "rgba(" + hue + "," + (.75 - t * .17).toFixed(2) + ")"; x.fillRect(Math.cos(a) * r + rr(-1, 1) * (3 + t * 4), Math.sin(a) * r + rr(-1, 1) * (6 + t * 5), 1.6, 1.6);
      }
      return { kind: "galaxy", img: c, size: rr(.8, 1.05), dur: rr(200, 260), name: "SPIRAL GALAXY", alpha: .9, spin: rr(-.0024, .0024) };
    }
    function spawn() {
      var now = Date.now(), t;
      if (Math.random() < 1 / 8) { var fromL = Math.random() < .5; t = { kind: "comet", comet: true, name: "COMET", x: fromL ? -.1 : 1.1, y: rr(.12, .45), vx: (fromL ? 1 : -1) * rr(.11, .15), vy: rr(.006, .02), dur: 14 }; }
      else {
        t = pick([nebula, planet, galaxy])();
        var side = Math.random() < .5 ? -1 : 1;
        t.x = side * rr(.55, .8) * .75; t.y = rr(-.5, .5) * .75; t.z = .75; t.rot = 0;   /* off to one side, never behind the ring */
      }
      t.born = now; X.sight = t;
      passing(t.kind, t.name);
    }
    function nextSight(first) { var m = first ? SIGHT_FIRST : SIGHT_EVERY; X.sightAt = Date.now() + rr(m[0], m[1]) * 60000; }
    /* A sight moves with the time passed (k: seconds this frame), not per frame, so a 120 Hz screen doesn't hurry it.
       Under Reduce Motion it holds still, fading in and out where it is. */
    function drawSight(g, W, H, k, still) {
      var t = X.sight, now = Date.now(), age = (now - t.born) / 1000, span = Math.min(W, H), dpr = window.devicePixelRatio || 1;
      var fade = Math.max(0, Math.min(1, age / 8, (t.dur - age) / 8));
      if (t.comet) {
        if (!still) { t.x += t.vx * k; t.y += t.vy * k; }
        var px = t.x * W, py = t.y * H, len = span * .28, dx = t.vx < 0 ? 1 : -1, tg = g.createLinearGradient(px, py, px + dx * len, py - len * .12);
        g.globalAlpha = fade; tg.addColorStop(0, "rgba(220,240,255,.7)"); tg.addColorStop(1, "rgba(220,240,255,0)");
        g.strokeStyle = tg; g.lineWidth = 3 * dpr; g.beginPath(); g.moveTo(px, py); g.lineTo(px + dx * len, py - len * .12); g.stroke();
        g.fillStyle = "#fff"; g.shadowColor = "#bfe0ff"; g.shadowBlur = 14 * dpr; g.beginPath(); g.arc(px, py, 2.6 * dpr, 0, 6.283); g.fill(); g.shadowBlur = 0; g.globalAlpha = 1;
        return age > t.dur || t.x < -.35 || t.x > 1.35;
      }
      if (!still) { t.z -= (.75 - .09) / t.dur * k; t.rot += (t.spin || 0) * k; }
      var s = t.size * span / (t.z * 2.2), qx = W / 2 + t.x / t.z * W * .25, qy = H / 2 + t.y / t.z * H * .25;
      g.save(); g.globalAlpha = t.alpha * fade; g.translate(qx, qy); g.rotate(t.rot); g.drawImage(t.img, -s / 2, -s / 2, s, s); g.restore();
      return age > t.dur || t.z < .09 || qx + s < -W * .3 || qx - s > W * 1.3 || qy + s < -H * .3 || qy - s > H * 1.3;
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
    function sky(ts) {
      X.raf = 0;
      if (!X.win || !X.win.isConnected || document.hidden || state.screen !== "lounge") return;
      if (glass()) { skyDeep(ts); paint(); X.raf = requestAnimationFrame(sky); return; }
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
      var now = Date.now(), k = Math.min(.1, Math.max(0, (now - (X.last || now)) / 1000)), still = calm();
      X.last = now;
      if (X.sight && drawSight(g, W, H, k, still)) { X.sight = null; delete X.win.dataset.sight; nextSight(false); }
      if (!X.sight && cfg.win === "sights" && X.sightAt && now >= X.sightAt) spawn();
      var sp = still ? 0 : (X.run || X.obs ? .066 : .036) * k;   /* the stars: a little faster while you sit (per second, as .0011 and .0006 a frame were at 60 Hz) */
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
    function skyGo() {   /* the window starts showing: the first sight no sooner than 4 to 6 minutes from now */
      if (X.raf) return;
      X.last = 0;
      if (!X.sight && (!X.sightAt || X.sightAt < Date.now() + SIGHT_FIRST[0] * 60000)) nextSight(true);
      X.raf = requestAnimationFrame(sky);
    }
    function peek() { if (!X.win) return; X.win.classList.add("ob-peek"); clearTimeout(X.peekT); X.peekT = setTimeout(function () { if (X.win) X.win.classList.remove("ob-peek"); }, PEEK_MS); }
    function idle() {   /* the window between sessions */
      if (!X.win) return;
      el("obRing").classList.add("ob-idle"); el("obRing").style.transform = "translate(-50%, -50%) scale(.55)";
      el("obCue").innerHTML = X.done || X.obs ? "" : "READY<small>Choose how long, then BEGIN, or OBSERVE</small>";
      el("obClock").textContent = cfg.len ? cfg.len + ":00" : "0:00";
      el("obBar").style.width = "0%";
    }
    function chrome() {   /* what the window shows around the picture */
      if (!X.win) return;
      X.win.classList.toggle("ob-big", X.big);
      X.win.classList.toggle("ob-on", !!X.run);
      X.win.classList.toggle("ob-obs", !!X.obs);
      if (!X.obs) X.win.classList.remove("ob-peek");
      el("obEnd").hidden = !X.run && !X.obs;
      el("obEnd").textContent = X.obs ? "STOP OBSERVING" : "END";
      el("obEnd").dataset.obact = X.obs ? "stopobs" : "end";
      el("obFull").textContent = X.big ? "EXIT FULL SCREEN" : "FULL SCREEN";
      var n = new Date();
      var gst = X.run && X.run.guide ? { arriving: "GUIDE ARRIVING", guided: "GUIDED", off: "SOUND ONLY TODAY" }[X.run.guide.st] : "";
      el("obHud").innerHTML = "STARDATE " + esc(stardate(n)) + "<br>" + (X.run ? BR[X.run.br][0] + " · " + SND[X.run.snd][0] + (gst ? ' · <span class="ob-gst">' + gst + "</span>" : "") : "WARP 2 · CRUISING");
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
    /* 2.108.1: a fresh engine for each sit or OBSERVE (made in BEGIN's tap), closed once its last bell has rung (acDone), so
       a context iPadOS left silent is never reused (docs/notes/app-core.md: Sound engines). */
    function audio() {
      try {
        if (X.ac && axDead(X.ac)) { errLog("lounge", "Sound engine renewed", "it was " + axDead(X.ac), axLine()); acClose(); }
        if (!X.ac) { X.ac = axMake("lounge"); if (!X.ac) return null; }
        if (X.ac.state === "suspended") X.ac.resume();
        try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* older iPadOS: the silent setting may mute it */ }
        return X.ac;
      } catch (e) { return null; }
    }
    function acClose() { var a = X.ac; X.ac = null; X.vg = null; axDrop(a); }
    function acDone() {   /* the sit or OBSERVE is over: the engine closes after the closing bell's 7 s, unless another began */
      clearTimeout(X.acT);
      X.acT = setTimeout(function () { if (!X.run && !X.obs) { acClose(); sfx.renew(); } }, 9000);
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
    /* ENGINE HUM (2.106): Timothy's pick from the listening page, "Deep Engine, gentle" (D2), made from ElevenLabs sound
       effects (docs/notes/lounge.md). Six beds loop for as long as the sit lasts with no timer to keep them going: two
       engine takes and an air vent, and since 2.109 a diagnostic machine bed under them (a fax handshake, a modem murmur
       and a scanner sweep, his picks from the second listening page), together about 10 LU under the hum. Each is cut to
       its own length with its end blended into its start, so they never line up the same way twice, and each drifts
       slowly in level; the three machines drift deeper and slower, so they take turns. Over them, a soft low beep (single
       or double) every 15 to 30 s at one of three pitches, somewhere left to right, never within 6 s of the last (the
       watery bloops went in 2.109). The files carry their own levels, matched to the old hum's loudness. Without the
       files (offline before they were ever fetched) it plays the old hum instead. */
    var HUM = { dir: "sound/lounge/", beds: [["engine-a", 27.9, 1.5, .021], ["engine-b", 25.3, 3, .013], ["air", 23.7, 2.5, .017],
      ["mach-fax", 26.7, 4, .007], ["mach-modem", 24.6, 4, .009], ["mach-scan", 22.1, 4, .011]],   /* file, loop seconds, drift dB, drift Hz */
      beeps: 5, XF: 2, BEEP: [15, 30], APART: 6, BEEP_RATE: [.6, .66, .72] };
    function humPick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
    function humLoad(a) {
      if (X.humP) return X.humP;   /* 2.108.1: decoded once and kept; an AudioBuffer plays in any context, so each sit's fresh one uses them */
      var names = HUM.beds.map(function (b) { return b[0]; }), i;
      for (i = 1; i <= HUM.beeps; i++) names.push("beep-" + i);
      X.humP = Promise.all(names.map(function (n) {
        return fetch(HUM.dir + n + ".mp3").then(function (r) { if (!r.ok) throw new Error(n + " " + r.status); return r.arrayBuffer(); })
          .then(function (ab) { return new Promise(function (ok, no) { a.decodeAudioData(ab, ok, no); }); });   /* the callback form: older iPadOS has no promise */
      })).then(function (bufs) {
        var nb = HUM.beds.length;
        return { beds: bufs.slice(0, nb).map(function (b, k) { return humLoop(a, b, HUM.beds[k][1]); }), beeps: bufs.slice(nb) };
      });
      X.humP.catch(function () { X.humP = null; });   /* tried again next time */
      return X.humP;
    }
    /* A bed that loops by itself: the decoder's silent lead-in and tail left off (MP3 adds them), cut to `secs`, and the
       next XF seconds after the cut blended into its start, so the end runs on into the start with no seam. */
    function humLoop(a, buf, secs) {
      var sr = buf.sampleRate, d0 = buf.getChannelData(0), s = 0, e = d0.length, xf = Math.round(HUM.XF * sr);
      while (s < 4096 && Math.abs(d0[s]) < 1e-4) s++;
      while (e > d0.length - 4096 && Math.abs(d0[e - 1]) < 1e-4) e--;
      var n = Math.min(Math.round(secs * sr), e - s - xf), out = a.createBuffer(buf.numberOfChannels, n, sr);
      for (var c = 0; c < buf.numberOfChannels; c++) {
        var d = buf.getChannelData(c), o = out.getChannelData(c);
        for (var i = 0; i < n; i++) o[i] = i < xf ? d[s + i] * Math.sin(i / xf * Math.PI / 2) + d[s + n + i] * Math.cos(i / xf * Math.PI / 2) : d[s + i];
      }
      return out;
    }
    function humGo(a, out) {
      humLoad(a).then(function (h) {
        if (X.out !== out) return;   /* stopped, or another sound chosen, while the files came */
        X.hum = h;
        h.beds.forEach(function (buf, k) {
          var b = HUM.beds[k], src = a.createBufferSource(), g = a.createGain(), l = a.createOscillator(), dg = a.createGain();
          src.buffer = buf; src.loop = true; g.gain.value = 1; l.frequency.value = b[3]; dg.gain.value = Math.pow(10, b[2] / 20) - 1;
          l.connect(dg); dg.connect(g.gain); src.connect(g); g.connect(out);
          src.start(a.currentTime, Math.random() * buf.duration); l.start(); X.nodes.push(src, l);
        });
        X.humT = setTimeout(humBlip, 6000);
      }).catch(function () { if (X.out === out) humSynth(a, out); });
    }
    function humBlip() {
      var a = X.ac, h = X.hum, out = X.out; if (!a || !h || !out || !(X.run || X.obs)) return;
      var since = (Date.now() - (X.humLast || 0)) / 1000;
      if (since < HUM.APART) { X.humT = setTimeout(humBlip, (HUM.APART - since) * 1000 + 50); return; }
      try {
        var src = a.createBufferSource(), g = a.createGain(), f = a.createBiquadFilter(), f2 = a.createBiquadFilter(), pan = a.createStereoPanner ? a.createStereoPanner() : null;
        src.buffer = humPick(h.beeps); src.playbackRate.value = humPick(HUM.BEEP_RATE);
        f.type = f2.type = "lowpass"; f.frequency.value = f2.frequency.value = 1600; f.Q.value = f2.Q.value = -3;   /* the beeps' buzzy upper harmonics off */
        src.connect(f); f.connect(f2);
        g.gain.value = Math.pow(10, (Math.random() * 4 - 3) / 20); f2.connect(g);
        if (pan) { pan.pan.value = (Math.random() * 2 - 1) * .5; g.connect(pan); pan.connect(out); } else g.connect(out);
        src.start(a.currentTime + .05); X.humLast = Date.now();
      } catch (e) { /* a quiet moment instead */ }
      X.humT = setTimeout(humBlip, (HUM.BEEP[0] + Math.random() * (HUM.BEEP[1] - HUM.BEEP[0])) * 1000);
    }
    function humSynth(a, out) {   /* the hum before 2.106: 55, 82.5 and 110.2 Hz with a slow wobble */
      try {
        [55, 82.5, 110.2].forEach(function (f, i) {
          var o = a.createOscillator(), gn = a.createGain(), l = a.createOscillator(), lfg = a.createGain();
          o.type = "sine"; o.frequency.value = f; gn.gain.value = [.06, .03, .018][i]; l.frequency.value = .05 + i * .03; lfg.gain.value = gn.gain.value * .6;
          l.connect(lfg); lfg.connect(gn.gain); o.connect(gn); gn.connect(out); o.start(); l.start(); X.nodes.push(o, l);
        });
      } catch (e) { /* silence, then */ }
    }
    function soundStart(kind) {
      var a = audio(); if (!a || kind === "none") return;
      try {
        var out = a.createGain(); out.gain.setValueAtTime(0, a.currentTime); out.gain.linearRampToValueAtTime(1, a.currentTime + 4); out.connect(a.destination); X.out = out;
        if (kind === "hum") humGo(a, out);
        if (kind === "rain") {
          var len = a.sampleRate * 2, buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0), last = 0;
          for (var i = 0; i < len; i++) { last = (last + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3; }
          var src = a.createBufferSource(), f = a.createBiquadFilter(), g2 = a.createGain();
          src.buffer = buf; src.loop = true; f.type = "lowpass"; f.frequency.value = 1400; g2.gain.value = .35; src.connect(f); f.connect(g2); g2.connect(out); src.start(); X.nodes.push(src);
        }
        if (kind === "bowls") {
          var ping = function () {
            if (!(X.run || X.obs) || !X.out) return;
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
      clearTimeout(X.bowlT); clearTimeout(X.humT);
      var a = X.ac, out = X.out, nodes = X.nodes; X.out = null; X.nodes = [];
      if (!a || !out) return;
      try { out.gain.cancelScheduledValues(a.currentTime); out.gain.setValueAtTime(out.gain.value, a.currentTime); out.gain.linearRampToValueAtTime(0, a.currentTime + 2); } catch (e) { /* gone already */ }
      nodes.forEach(function (n) { try { n.stop(a.currentTime + 2.1); } catch (e) { /* stopped */ } });
      setTimeout(function () { try { out.disconnect(); } catch (e) { /* gone */ } }, 2300);
    }

    /* ---- awake, and full screen ---- */
    function wakeOn() {
      if (X.wake || !("wakeLock" in navigator) || document.hidden) return;
      navigator.wakeLock.request("screen").then(function (lk) { if (!X.run && !X.obs) { lk.release().catch(function () {}); return; } X.wake = lk; lk.addEventListener("release", function () { X.wake = null; }); }).catch(function () { /* Standby is held off all the same */ });
    }
    function wakeOff() { var w = X.wake; X.wake = null; if (w) w.release().catch(function () {}); }
    document.addEventListener("visibilitychange", function () { if (!document.hidden && (X.run || X.obs)) wakeOn(); if (!document.hidden && state.screen === "lounge") skyGo(); });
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

    /* ---- SPOKEN GUIDE (2.99, bridge 1.57): the guide voice reads a guide Claude wrote for this sit ----
       2.99.2: the voice is whichever the bridge reports (ELEVEN_VOICE_GUIDE): its name comes with each guide and is
       kept with the sessions' copy (X.data.voice), so the hint names it; before the first guide, "A calm voice".
       Asked for at BEGIN; the session starts at once with its sound. When the clips land they're decoded and placed on
       the audio clock by their real length (first line at 45 s, at least 6 s between lines, the closing ending 10 s
       before the bell); a line whose moment has passed is skipped, the closing never is; the sound dips under the
       voice. END, a timed end or leaving the station stops it. If anything fails: SOUND ONLY TODAY, and why.
       2.108 (bridge 1.59, docs/GUIDE.md): the guide's opening and deal come back with it and are saved in its header
       ("Opening:", "Deal:"), so the bridge can deal the next sit something different. */
    function guideCtx() {
      var d = new Date(), mo = d.getMonth(), season = ["winter", "winter", "spring", "spring", "spring", "summer", "summer", "summer", "autumn", "autumn", "autumn", "winter"][mo], out = {};
      out.when = DOWL[d.getDay()].charAt(0) + DOWL[d.getDay()].slice(1).toLowerCase() + " " + hm(d) + ", " + (d.getDate() <= 10 ? "early" : d.getDate() <= 20 ? "mid" : "late") + " " + ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][mo] + ", " + season;
      try { var j = wxData(), c = j && j.current; if (c) out.weather = (wxText(c.weather_code) || "").toLowerCase() + ", " + Math.round(c.temperature_2m) + " F, wind " + Math.round(c.wind_speed_10m) + " mph"; } catch (e) { /* no weather */ }
      try {
        var t = dayEvents(visible(eventsFor(bridgeRange())), d).timed, left = t.filter(function (e) { return e._e > d; });
        out.day = (t.length ? t.length + (t.length === 1 ? " timed event" : " timed events") + " today" : "nothing timed on the calendar today") + (left.length ? ", " + left.length + " still ahead, the next at " + hm(left[0]._s) : t.length ? ", none left" : "");
      } catch (e) { /* no calendar */ }
      return out;
    }
    function guideDecode(b64) {
      return new Promise(function (ok, no) {
        var a = audio(); if (!a) { no(new Error("no audio")); return; }
        var bin = atob(b64), buf = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) buf[i] = bin.charCodeAt(i);
        try { var pr = a.decodeAudioData(buf.buffer, ok, no); if (pr && pr.then) pr.then(ok, no); } catch (e) { no(e); }
      });
    }
    function guideOff(r, why) {
      if (X.run !== r) return;
      r.guide = { st: "off" }; chrome();
      toast("The spoken guide isn't available (" + why + "). Sound only today.");
    }
    function guideWhy(err) {
      var c = err && (err.code || err.message);
      return c === "guide_not_configured" ? "the bridge needs its Claude and ElevenLabs keys" : c === "ai_budget" ? "Claude is paused at this month's reminder" : c === "voice_daily_cap" ? "today's 30 voice requests are used" :
        c === "voice_no_credit" ? "the ElevenLabs plan's characters are used up" : c === "voice_unauthorized" ? "ElevenLabs didn't accept the key" : /^ai_/.test(c || "") ? "Claude couldn't write it just now" : describe(err);
    }
    function guideAsk(r) {
      r.guide = { st: "arriving" };
      apiPost({ action: "meditationguide", len: r.plan, br: r.br, snd: r.snd, ctx: guideCtx() }, GD.WAIT_MS).then(function (j) {
        if (X.run !== r) return null;
        if (!j || !j.ok) throw { code: (j && j.error) || "bridge_error" };
        var items = (j.lines || []).map(function (l) { return { at: l.at, text: l.text, clip: l.clip }; }).concat([{ close: true, text: j.closing.text, clip: j.closing.clip }]);
        return Promise.all(items.map(function (it) { return guideDecode(it.clip).then(function (b) { it.buf = b; return it; }); })).then(function (got) {
          if (X.run !== r) return;
          if (j.voice) { if (!X.data) X.data = { fetched: 0, sessions: [] }; X.data.voice = String(j.voice).slice(0, 40); lsSet(LS_LOUNGES, X.data); }
          r.guide = { st: "guided", mantra: j.mantra || "", theme: j.theme || "", text: "Mantra: " + (j.mantra || "") + "\nTheme: " + (j.theme || "") + (j.opening ? "\nOpening: " + j.opening : "") + (j.deal ? "\nDeal: " + j.deal : "") + (j.voice ? "\nVoice: " + j.voice : "") + "\n\n" + got.map(function (it) { return it.text; }).join("\n") };
          guidePlace(r, got);
          chrome();
        });
      }).catch(function (err) { guideOff(r, guideWhy(err)); });
    }
    function guidePlace(r, items) {
      var T = r.plan * 60, close = items[items.length - 1], cs = T - GD.TAIL - close.buf.duration, at = GD.FIRST, now = sat(), n = 0;
      items.slice(0, -1).forEach(function (it, i) {
        var d = it.buf.duration, want = i ? GD.FIRST + it.at * (cs - GD.FIRST - d) : GD.FIRST, st = Math.max(want, at);
        if (st + d + GD.GAP > cs) return;   /* no room before the closing */
        at = st + d + GD.GAP;
        if (st < now + 0.5) return;   /* its moment has passed (the guide came late) */
        guidePlay(st, it.buf); n++;
      });
      if (now < T - 1) guidePlay(Math.max(cs, now + 0.5), close.buf);   /* the closing, always */
      r.guide.n = n;
    }
    function guidePlay(st, buf) {
      var a = X.ac; if (!a) return;
      if (!X.vg) { X.vg = a.createGain(); X.vg.gain.value = 1; X.vg.connect(a.destination); }
      var src = a.createBufferSource(), when = a.currentTime + Math.max(0.05, st - sat());
      src.buffer = buf; src.connect(X.vg); src.start(when); X.vsrc.push(src);
      if (X.out) { try { X.out.gain.setTargetAtTime(GD.DUCK, Math.max(a.currentTime, when - 0.4), 0.25); X.out.gain.setTargetAtTime(1, when + buf.duration + 0.3, 0.6); } catch (e) { /* the sound stays as it is */ } }
    }
    function guideStop() {
      X.vsrc.forEach(function (s) { try { s.stop(); } catch (e) { /* already done */ } });
      X.vsrc = [];
    }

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
      if (X.run.plan && cfg.voice === "guide" && canGuide() && state.conn) guideAsk(X.run);
      wakeOn();
      clearInterval(X.tk); X.tk = setInterval(obTick, 500);
      render(false); $("content").scrollTop = 0;   /* the window in view */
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
      guideStop(); soundStop(); wakeOff(); acDone();
      noteTouch();   /* the end counts as a touch: Standby (counted from BEGIN) would cover the question at once (2.98, CI) */
      if (r.bell !== "none") bell();
      if (min < 1) { X.done = null; if (X.big) fullOff(); toast("Under a minute: not kept"); render(false); return; }
      var gd = r.guide && r.guide.st === "guided" ? r.guide : null;
      var ses = { id: r.id, at: new Date(r.t0).toISOString(), min: min, plan: r.plan, br: r.br, snd: r.snd, calm: null, note: "", early: early, guide: gd ? gd.text : "", mantra: gd ? gd.mantra : "" };
      X.done = ses;
      put(ses);
      if (min >= HABIT_MIN) tickHabit(ymd(new Date(r.t0)));
      render(false);
    }
    function answer(c) {
      var s = X.done; if (!s) return;
      var n = el("obNote"), line = n ? n.value.trim().slice(0, 500) : "";
      X.done = null;
      if (c || line) put({ id: s.id, at: s.at, min: s.min, plan: s.plan, br: s.br, snd: s.snd, calm: c || null, note: line, guide: s.guide || "", mantra: s.mantra || "" });
      if (X.big) fullOff();
      toast(c ? "Saved · calm " + c : "Saved");
      render(false);
    }
    /* ---- OBSERVE (2.97): the window and the sound, nothing on the glass; never a session ---- */
    function observe() {
      if (X.run || X.obs) return;
      X.done = null; X.arm = null; X.obs = { t0: Date.now() };
      audio(); soundStart(cfg.snd); wakeOn();
      render(false); $("content").scrollTop = 0;   /* the window in view */
    }
    function obsStop(quiet) {
      if (!X.obs) return;
      X.obs = null; soundStop(); wakeOff(); acDone();
      if (X.big) fullOff();
      if (!quiet) render(false);
    }
    function leave() {   /* off to another station: a session ends there (the minutes sat count); the question waits */
      obsStop(true);
      if (X.run) finish(true);
      if (X.big) fullOff();
      if (X.raf) { cancelAnimationFrame(X.raf); X.raf = 0; }
      if (X.glw) X.glw.rest();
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
        return '<button type="button" class="ob-chip" data-obset="' + key + '" data-v="' + o[0] + '" aria-pressed="' + (String(cfg[key]) === String(o[0]) && !o[2]) + '"' + (X.run || o[2] ? " disabled" : "") + ">" + o[1] + "</button>";
      }).join("") + "</div></div>";
    }
    function html() {
      var list = all(), st = stats(list), n = new Date();
      var h = '<div class="ob">' + phead("THE WINDOW", X.run ? "IN SESSION" : X.obs ? "OBSERVING" : "BREATHE WITH THE RING, OR JUST LOOK", "chrome-a");
      if (!state.conn || !can()) h += '<div class="ob-msg">' + (state.conn ? "Sessions wait on this iPad until the Google bridge is updated to 1.55 and Meditation is connected. Steps are in the README under <b>OBSERVATION LOUNGE</b>." : "Connect the bridge to keep sessions in Notion.") + "</div>";
      if (X.err) h += '<div class="ob-err">' + esc(X.err.msg) + (X.err.write ? " Sessions are kept on this iPad and sent when it works." : "") + "</div>";
      if (X.q.length && can() && !X.err) h += '<div class="ob-msg">' + X.q.length + (X.q.length === 1 ? " session" : " sessions") + " on the way to Notion.</div>";
      h += '<div class="ob-stage"><div class="ob-slot" id="obSlot"></div><div class="ob-set">' +
        chips("len", LENS.map(function (m) { return [m, m ? m + (m === 5 ? " MIN" : "") : "OPEN"]; }), "HOW LONG") +
        chips("voice", Object.keys(VOICES).map(function (k) { return [k, VOICES[k], k === "guide" && (!canGuide() || !cfg.len)]; }), "VOICE") +
        (cfg.voice === "guide" || !canGuide() ? '<p class="ob-hint">' + (!canGuide() ? "SPOKEN GUIDE needs the Google bridge at 1.57 with its Claude and ElevenLabs keys." : !cfg.len ? "SPOKEN GUIDE needs a set length: OPEN has no end for the closing." :
          esc((X.data && X.data.voice) || "A calm voice") + " reads a guide written for this sit, with silences between. The session starts at once; the first words come after about 45 seconds.") + "</p>" : "") +
        chips("br", BR_ORDER.map(function (k) { return [k, BR[k][0]]; }), "BREATHING") +
        chips("snd", Object.keys(SND).map(function (k) { return [k, SND[k][0]]; }), "SOUND") +
        chips("bell", Object.keys(BELLS).map(function (k) { return [k, BELLS[k]]; }), "BELLS") +
        chips("win", Object.keys(WINS).map(function (k) { return [k, WINS[k]]; }), "WINDOW") +
        (X.run ? '<button type="button" class="ob-go on" data-obact="end">END SESSION</button>' : X.obs ? '<button type="button" class="ob-go on" data-obact="stopobs">STOP OBSERVING</button>' :
          '<button type="button" class="ob-go" data-obact="begin">BEGIN</button><button type="button" class="ob-go ob-alt" data-obact="observe">OBSERVE</button><p class="ob-hint">OBSERVE: the window and the sound, nothing else. Not a session.</p>') + "</div></div>";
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
          var sd = new Date(s.at), what = (BR[s.br] || BR.quiet)[1], sub = [(SND[s.snd] || SND.none)[1]].concat(s.calm ? ["calm " + s.calm] : [], s.plan && s.min < s.plan ? ["ended early"] : [], s.mantra ? ["guided, “" + s.mantra + "”"] : [], s.note ? ["“" + s.note + "”"] : []).join(" · ");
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
      skyGo();
    }
    function click(b) {
      var d = b.dataset;
      if (d.obset) {
        if (X.run) return true;
        var was = cfg.snd;
        cfg[d.obset] = d.obset === "len" ? +d.v : d.v; save();
        if (X.obs && d.obset === "snd" && cfg.snd !== was) { soundStop(); soundStart(cfg.snd); }   /* OBSERVE: change the sound as it plays */
        if (d.obset === "win" && cfg.win === "stars" && X.sight) { X.sight = null; if (X.win) delete X.win.dataset.sight; }
        render(!X.obs); return true;   /* while observing, a background redraw is held off, so this one is asked for outright */
      }
      if (d.obact === "begin") { begin(); return true; }
      if (d.obact === "end") { finish(true); return true; }
      if (d.obact === "observe") { observe(); return true; }
      if (d.obact === "stopobs") { obsStop(false); return true; }
      if (d.obact === "full") { if (X.big) fullOff(); else fullOn(); return true; }
      if (d.obcalm !== undefined) { answer(+d.obcalm); return true; }
      if (d.obrm) { if (X.arm === d.obrm) remove(d.obrm); else { X.arm = d.obrm; render(true); } return true; }
      return false;
    }
    function head() {
      var st = stats(all());
      return { e: X.run ? "QUARTERS · IN SESSION" : X.obs ? "QUARTERS · OBSERVING" : "QUARTERS · " + (st.streak ? st.streak + "-DAY STREAK" : "MEDITATION"), t: "OBSERVATION LOUNGE" };
    }
    return { render: draw, head: head, click: click, leave: leave, begin: begin, observe: observe, busy: function () { return !!(X.run || X.obs); }, holdRedraw: function () { return !!(X.run || X.obs) && state.screen === "lounge"; }, load: load, flush: flush,
      lens: LENS, name: function () { return BR[cfg.br][1]; }, len: function () { return cfg.len; } };
  })();
  function renderLounge() { obl.render(); }
