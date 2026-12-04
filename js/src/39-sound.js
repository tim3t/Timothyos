  /* ---------- SOUND KIT (2.107, D97) ----------
     Timothy's picks from the 4 Dec listening page (ElevenLabs takes, trimmed and levelled to about -29 LUFS, the
     page's LEVEL 70): eight short sounds that mark moments, never every tap. arrive (a station opens from his tap),
     done (a task or priority crossed out, a habit kept), sent (CAPTURE, INBOX and LOG saved), refused (any "Not
     saved:" style toast: a write that didn't take), listen (COMPUTER opens), answer (an ASK or Log Ask reply),
     condition (the Bridge's Condition rises: GREEN to YELLOW, YELLOW to RED) and update (UPDATE READY appears).
     One setting, tos.sfx.v1 = "off" | "quiet" | "full" (QUIET unless set; QUIET plays at half the level), in SYSTEMS
     → PREFERENCES → SOUNDS, kept alike on both iPads by PROFILE SYNC and kept in backups. Silent while anything else
     makes sound (the Lounge, HOLODECK, AUDIO, RESSIKAN, LISTENING POST, a voice reading), in Standby and with Bridge
     in the background. One Web Audio context, made on the first touch (iPadOS lets sound start only from a touch,
     and reliably only at its end, so touchend and click wake it too); the files are read and decoded once, then
     played from memory.
     The audio session is left alone, so the iPad's silent setting mutes these, unless a station with sound of its
     own has set "playback" this visit. Files in sound/ui, cached by the service worker with the Lounge's. */
  var LS_SFX = "tos.sfx.v1";
  var sfx = (function () {
    var NAMES = ["arrive", "done", "sent", "refused", "listen", "answer", "condition", "update"];
    var GAIN = { quiet: .5, full: 1 };
    var A = null, out = null, bufs = {}, loading = null, last = {}, lastAt = 0, born = Date.now(), cond = null;
    function mode() { var v = lsGet(LS_SFX); return v === "off" || v === "full" ? v : "quiet"; }
    function busy() {   /* anything else making sound: these give way */
      try {
        return !!(obl.busy() || holo.onAir() || (pl.el && !pl.el.paused) || rs.sounding() || lp.on() || br.speaking || as.speaking);
      } catch (e) { return false; }
    }
    function load() {
      if (loading) return loading;
      loading = Promise.all(NAMES.map(function (n) {
        return fetch("sound/ui/" + n + ".mp3").then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.arrayBuffer(); })
          .then(function (ab) { return new Promise(function (ok, no) { A.decodeAudioData(ab, ok, no); }); })
          .then(function (b) { bufs[n] = b; }, function () { /* a file missing: that sound stays silent */ });
      }));
      return loading;
    }
    function wake() {   /* the first touch: the context, resumed inside the touch, and the files */
      if (mode() === "off") return;
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      try {
        if (!A) { A = new C(); out = A.createGain(); out.connect(A.destination); }
        if (A.state === "suspended") A.resume();
      } catch (e) { A = null; return; }
      load();
    }
    ["pointerdown", "touchend", "click"].forEach(function (t) { document.addEventListener(t, wake, true); });   /* iPadOS unlocks sound on a touch's end; each wake after the first only resumes */
    function sound(n, g, wait) {
      var s = A.createBufferSource(), v = A.createGain();
      s.buffer = bufs[n]; v.gain.value = g; s.connect(v); v.connect(out);
      s.start(A.currentTime + .01 + wait / 1000);
    }
    /* play(name): only when it's allowed now; a file still loading plays if it arrives within half a second. The same
       sound never twice within 0.6 s; a different one within 0.15 s of the last waits its turn (a "done" and the
       "refused" that follows it at once are both heard). */
    function play(n) {
      var m = mode(), now = Date.now();
      if (m === "off" || !A || document.hidden || sb.on || busy()) return false;
      if (now - (last[n] || 0) < 600) return false;
      var wait = Math.max(0, lastAt + 150 - now);
      last[n] = now; lastAt = now + wait;
      if (A.state === "suspended") { try { A.resume(); } catch (e) { /* resumes with the next touch */ } }
      if (bufs[n]) { sound(n, GAIN[m], wait); return true; }
      load().then(function () { if (bufs[n] && Date.now() - now < 500 && !busy()) sound(n, GAIN[mode()] || 0, 0); });
      return true;
    }
    /* The Bridge's Condition: a sound when it rises, not when it clears, and never for the first reading. */
    var RANK = { green: 0, yellow: 1, red: 2 };
    function condition(level) {
      var was = cond; cond = level;
      if (was !== null && RANK[level] > RANK[was] && Date.now() - born > 15000) play("condition");
    }
    function section() {
      var m = mode(), CH = [["off", "OFF"], ["quiet", "QUIET"], ["full", "FULL"]];
      return "<section>" + phead("SOUNDS", m.toUpperCase()) +
        '<dl class="kv"><dt>SOUND EFFECTS</dt><dd><div class="chips">' + CH.map(function (c) {
          return '<button type="button" class="chip" data-sfx="' + c[0] + '" aria-pressed="' + (c[0] === m) + '">' + c[1] + "</button>";
        }).join("") + "</div></dd></dl>" +
        '<small class="muted">Short sounds for a few moments: a station opening, a task or habit done, a note or LOG entry saved, a save that didn\'t take, COMPUTER listening, an answer from Claude, the Condition rising, and an update ready. QUIET plays them at half the level. They stay silent while anything else plays, in Standby, and when the iPad\'s silent setting is on. Kept alike on your iPads by PROFILE SYNC.</small></section>';
    }
    function set(m) { lsSet(LS_SFX, m); if (m !== "off") { wake(); last.arrive = 0; lastAt = 0; play("arrive"); } }
    return { play: play, condition: condition, section: section, set: set, mode: mode };
  })();
