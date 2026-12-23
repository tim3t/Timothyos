#!/usr/bin/env python3
"""LISTENING POST check: why is the live sound choppy, noisy, or a recording silent? About a minute, by hand.

    python3 lp_check.py MHZ        (with LISTEN running on that frequency in Bridge)

Asks the tuner service on this Pi only, with its own token (never printed). It makes one recording of about 25 s,
trying five gains, then puts gain and squelch back. Prints numbers and OK or LOOK; names and addresses stay out.
"""
import json
import os
import subprocess
import sys
import time
import urllib.error
import urllib.request

import numpy as np

BASE = "http://127.0.0.1:%s/sdr/v1/" % os.environ.get("SDRD_PORT", "8766")
TOKEN = open(os.environ.get("SDRD_TOKEN_FILE", "/etc/listening-post/token")).read().strip()
CG = "/sys/fs/cgroup/system.slice/listening-post-sdr.service/cpu.stat"
NEED = 104.0                       # kB/s the live sound and spectrum take
TRY = (6, 11, 15, 19, 26)          # 8.7, 19.7, 28.0, 36.4 and 44.5 dB


def api(path, body=None):
    r = urllib.request.Request(BASE + path, None if body is None else json.dumps(body).encode(),
                               {"Authorization": "Bearer " + TOKEN, "Content-Type": "application/json"})
    try:
        return json.load(urllib.request.urlopen(r, timeout=10))
    except urllib.error.HTTPError as e:
        raise SystemExit("The tuner refused %s: %s" % (path, e.read().decode()[:200]))


def say(label, text, ok=None):
    print("%-10s %s%s" % (label, text, "" if ok is None else "   OK" if ok else "   LOOK"), flush=True)


def run(*cmd):
    try:
        return subprocess.run(cmd, capture_output=True, text=True, timeout=20).stdout
    except (OSError, subprocess.SubprocessError):
        return ""


def peers():
    try:
        p = json.loads(run("tailscale", "status", "--json")).get("Peer") or {}
    except ValueError:
        return {}
    return {k: v for k, v in p.items() if v.get("Online")}


def cpu():
    try:
        return {a: int(b) for a, b in (line.split() for line in open(CG))}
    except (OSError, ValueError):
        return {}


def link():
    """15 s of the live sound: what leaves for the iPad, and whether the service is held back."""
    s = api("status")
    say("SERVICE", "API %s, %s, %.3f MHz %s, gain %.1f dB" % (s["api"], s["state"], s["freq_hz"] / 1e6, s["mode"], s["gain_db"]))
    if not s.get("listener"):
        say("LINK", "nobody is listening, so not measured. Tap LISTEN in Bridge, then run this again.", False)
    p0, c0, t0 = peers(), cpu(), time.time()
    time.sleep(15)
    p1, c1, dt = peers(), cpu(), time.time() - t0
    if c0 and c1:
        thr = (c1.get("throttled_usec", 0) - c0.get("throttled_usec", 0)) / 1e6 / dt * 100
        say("PROCESSOR", "%.0f%% of a core, held back %.0f%% of the time" % ((c1["usage_usec"] - c0["usage_usec"]) / 1e4 / dt, thr), thr < 2)
    if not s.get("listener"):
        return
    rates = sorted(((v["TxBytes"] - p0[k]["TxBytes"]) / dt / 1000, k) for k, v in p1.items() if k in p0)
    if not rates:
        return say("LINK", "Tailscale gave no figures", False)
    rate, k = rates[-1]
    say("LINK", "%.0f kB/s to the iPad (about %.0f needed)" % (rate, NEED), rate > 0.95 * NEED)
    ip = (p1[k].get("TailscaleIPs") or [""])[0]
    pongs = [x for x in run("tailscale", "ping", "-c", "4", "--until-direct=false", "--timeout", "3s", ip).splitlines() if "pong" in x]
    ms = [x.split(" in ")[-1] for x in pongs]
    relay = bool(pongs) and "DERP" in pongs[-1]
    say("ROUTE", ("RELAYED through Tailscale's servers" if relay else "direct" if pongs else "no answer") + (", " + " ".join(ms) if ms else ""), bool(pongs) and not relay)


def gains(freq_hz):
    s0 = api("status")
    if s0["state"] == "busy" or s0.get("recording"):
        raise SystemExit("The receiver is busy or recording. Try again when it is free.")
    api("tune", {"freq_hz": freq_hz, "mode": "am"})
    g0 = api("status")
    api("squelch", {"enabled": False})
    api("record/start", {"seconds": 60})
    marks, t0 = [], time.time()
    try:
        for i in TRY:
            g = api("gain", {"index": i})["gain_db"]
            a = time.time() - t0 + 1
            time.sleep(2)
            m = []
            for _ in range(5):
                time.sleep(0.5)
                m.append(api("status")["meter"])
            marks.append((g, a, time.time() - t0, np.mean([x["snr_db"] for x in m]), max(x["clip_pct"] for x in m)))
    finally:
        rec = api("record/stop", {}).get("last_recording") or {}
        api("gain", {"index": g0["gain_index"]})
        api("squelch", {"enabled": g0["squelch"]["enabled"]})
        api("tune", {"freq_hz": s0["freq_hz"], "mode": s0["mode"]})
    return rec.get("id"), marks


def fetch(rid):
    t = api("session", {"purpose": "audio", "id": rid})["ticket"]
    t0 = time.time()
    r = urllib.request.urlopen(urllib.request.Request(BASE + "recordings/%s/audio?ticket=%s" % (rid, t), headers={"Range": "bytes=0-"}), timeout=20)
    b = r.read(1 << 16)
    first = time.time() - t0
    while len(b) < 20e6:
        c = r.read(1 << 20)
        if not c:
            break
        b += c
    return r.status, first, len(b) / 1e6 / max(1e-3, time.time() - t0), b, r.headers.get("Content-Range")


def wav(b):
    """(channels, rate, samples) from the header a browser reads; samples from data actually there."""
    if b[:4] != b"RIFF" or b[36:40] != b"data":
        return None
    return int.from_bytes(b[22:24], "little"), int.from_bytes(b[24:28], "little"), int.from_bytes(b[40:44], "little") // 2


def sound(x, fs=48000):
    """Loudness, share under 1 kHz (hiss is about 23%, a voice well over half), holes, and the strongest pulse rate."""
    x = x.astype(np.float64)
    p = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2
    f = np.fft.rfftfreq(len(x), 1 / fs)
    low = p[(f > 100) & (f < 1000)].sum() / max(1e-9, p[(f > 100) & (f < 4000)].sum())
    e = np.sqrt(np.mean(x[: len(x) // 48 * 48].reshape(-1, 48) ** 2, axis=1))      # each millisecond's loudness
    holes = int(np.count_nonzero(np.diff(np.r_[0, np.convolve(e < 0.02 * (np.median(e) + 1), np.ones(8), "valid") >= 8, 0].astype(int)) == 1))
    q = np.abs(np.fft.rfft((e - e.mean()) * np.hanning(len(e)))) ** 2
    qf = np.fft.rfftfreq(len(e), 1e-3)
    w = (qf > 3) & (qf < 400)
    k = int(np.argmax(np.where(w, q, 0)))
    return 20 * np.log10(np.sqrt(np.mean(x ** 2)) / 32768 + 1e-9), 100 * low, holes, qf[k], q[k] / np.median(q[w])


def main():
    try:
        mhz = float(sys.argv[1])
    except (IndexError, ValueError):
        raise SystemExit("Give the frequency in MHz, 118 to 137.") from None
    if not 118 <= mhz <= 137:
        raise SystemExit("Give an airband frequency, 118 to 137 MHz.")
    link()
    print("\nTrying five gains on %.3f MHz (about 25 s)..." % mhz, flush=True)
    rid, marks = gains(int(round(mhz * 1e6)))
    st, first, speed, b, _ = fetch(rid)
    x = np.frombuffer(b[44: 44 + (len(b) - 44) // 2 * 2], "<i2")
    print("GAIN dB    SNR dB   CLIP %   LEVEL   UNDER 1K   HOLES   PULSE")
    for g, a, z, snr, clip in marks:
        c = x[int(a * 48000): int(z * 48000)]
        lv, low, holes, hz, much = sound(c) if len(c) > 48000 else (0, 0, 0, 0, 0)
        print("%6.1f %10.1f %8.2f %7.0f %8.0f%% %7d   %s" % (g, snr, clip, lv, low, holes, "%.0f Hz x%.0f" % (hz, much) if much > 40 else "none"))
    print()
    recs = api("recordings")["recordings"]
    for label, q in (("THIS ONE", [r for r in recs if r["id"] == rid]), ("ON THE PI", [r for r in recs if r["where"] == "both"]),
                     ("NAS ONLY", [r for r in recs if r["where"] == "nas"])):
        if not q:
            say(label, "no such recording")
            continue
        try:
            st, first, speed, b, rng = fetch(q[0]["id"])
            h = wav(b)
            say(label, "answer %d in %.2f s, %.0f MB/s, %s" % (st, first, speed, "%d Hz, %.0f s" % (h[1], h[2] / h[0] / h[1]) if h else "header NOT as expected"),
                st == 206 and first < 2 and speed > 0.5 and bool(h) and h[2] > 0)
        except (OSError, urllib.error.URLError) as e:
            say(label, "failed: %s" % e, False)
    print("\nDone. Gain and squelch are back as they were.")


if __name__ == "__main__":
    main()
