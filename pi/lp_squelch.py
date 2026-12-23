#!/usr/bin/env python3
"""LISTENING POST squelch check: why is there static with the squelch on? About 45 seconds, by hand.

    python3 lp_squelch.py MHZ        (best with LISTEN running in Bridge and the static in your ears)

Asks the tuner service on this Pi only, with its own token (never printed). It looks at the AM recordings already
here, records 12 s of what is playing now without touching a setting, then 15 s on MHZ from a clean start with the
squelch on, and puts the frequency, mode and squelch back. Two short recordings join the list.
"""
import glob
import json
import os
import sys
import time
import urllib.error
import urllib.request
import wave

import numpy as np

BASE = "http://127.0.0.1:%s/sdr/v1/" % os.environ.get("SDRD_PORT", "8766")
TOKEN_FILE = os.environ.get("SDRD_TOKEN_FILE", "/etc/listening-post/token")
CAPTURES = os.environ.get("SDRD_CAPTURES", os.path.expanduser("~/captures"))
RATE, BLOCK = 48000, 3072


def api(path, body=None):
    with open(TOKEN_FILE) as f:
        head = {"Authorization": "Bearer " + f.read().strip(), "Content-Type": "application/json"}
    r = urllib.request.Request(BASE + path, None if body is None else json.dumps(body).encode(), head)
    try:
        return json.load(urllib.request.urlopen(r, timeout=20))
    except urllib.error.HTTPError as e:
        raise SystemExit("The tuner refused %s: %s" % (path, e.read().decode()[:200]))


def judge(x):
    """(share silent %, level of the rest in dBFS, share above 9 kHz %, a word). The AM path passes almost nothing
    above 9 kHz (hiss about 1%); the FM path about 6%, so AM sound with that much was never decoded as AM here."""
    x = x[: len(x) // BLOCK * BLOCK].astype(np.float64).reshape(-1, BLOCK)
    if not len(x):
        return 0, 0, 0, "too short"
    loud = x[x.any(axis=1)]
    quiet = 100 * (1 - len(loud) / len(x))
    if not len(loud):
        return 100, -99, 0, "SILENT"
    p = np.mean(np.abs(np.fft.rfft(loud * np.hanning(BLOCK), axis=1)) ** 2, axis=0)
    f = np.fft.rfftfreq(BLOCK, 1 / RATE)
    high = 100 * p[f > 9000].sum() / max(1e-9, p[f > 100].sum())
    level = 20 * np.log10(np.sqrt(np.mean(loud ** 2)) / 32768 + 1e-9)
    word = "FM DECODER" if high > 3 else "OPEN" if quiet < 2 else "OPENS AND SHUTS"
    return quiet, level, high, word


def show(label, x):
    quiet, level, high, word = judge(x)
    print("%-24s silent %3.0f%%   level %4.0f   above 9k %4.1f%%   %s" % (label, quiet, level, high, word), flush=True)


def load(path):
    try:
        with wave.open(path, "rb") as w:
            return np.frombuffer(w.readframes(60 * RATE), "<i2")
    except (OSError, EOFError, wave.Error):
        return np.zeros(0, np.int16)


def record(label, seconds):
    """Record what the tuner sends now, watching its squelch and signal meanwhile."""
    s = api("record/start", {"seconds": 60})
    rid, seen = s["recording"]["id"], []
    try:
        end = time.time() + seconds
        while time.time() < end:
            time.sleep(0.25)
            s = api("status")
            seen.append((s["squelch"]["open"], s["meter"]["snr_db"]))
    finally:
        api("record/stop", {})
    show(label, load(os.path.join(CAPTURES, rid + ".wav")))
    snr = [b for _, b in seen if b is not None]
    print("%-24s says %s, squelch %s, open %.0f%%, SNR %s" % (
        "", s["mode"], "on" if s["squelch"]["enabled"] else "off", 100 * np.mean([a for a, _ in seen]),
        "%.1f to %.1f dB" % (min(snr), max(snr)) if snr else "none"), flush=True)


def main():
    try:
        mhz = float(sys.argv[1])
    except (IndexError, ValueError):
        raise SystemExit("Give the frequency in MHz, 118 to 137.") from None
    if not 118 <= mhz <= 137:
        raise SystemExit("Give an airband frequency, 118 to 137 MHz.")
    s0 = api("status")
    if s0["state"] in ("busy", "starting") or s0.get("recording") or s0.get("job"):
        raise SystemExit("The receiver is busy (%s). Try again when it is free." % s0["state"])
    print("EARLIER AM RECORDINGS")
    old = sorted(glob.glob(os.path.join(CAPTURES, "fm_*_am*.wav")), key=os.path.getmtime)[-8:]
    for p in old:
        show(os.path.basename(p)[3:-4], load(p))
    if not old:
        print("none on the Pi")
    print("\nNOW, NOTHING CHANGED")
    if s0["state"] == "live":
        record("%.3f MHz" % (s0["freq_hz"] / 1e6), 12)
    else:
        print("nobody is listening, so skipped")
    print("\nCLEAN START, SQUELCH ON", flush=True)
    try:
        api("squelch", {"enabled": True})
        api("tune", {"freq_hz": int(round(mhz * 1e6)), "mode": "am"})
        if s0["state"] == "live":
            time.sleep(2)
        record("%.3f MHz" % mhz, 15)
    finally:
        api("tune", {"freq_hz": s0["freq_hz"], "mode": s0["mode"]})
        api("squelch", {"enabled": s0["squelch"]["enabled"]})
    print("\nDone. Frequency, mode and squelch are back as they were.")


if __name__ == "__main__":
    main()
