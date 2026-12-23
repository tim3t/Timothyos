#!/usr/bin/env python3
"""LISTENING POST: the P2 bench for the Live Tuner (docs/notes/listening-post.md, Live Tuner v1).

Runs the signal chain the station's tuner service will use, on the real receiver, for a fixed time, and reports
whether the Pi keeps up, how much of one core it takes, and what it heard. It saves a short WAV so the sound can be
compared by ear with fmrec on the same station.

The chain:
  rtl_tcp, started here on 127.0.0.1 only, sends 8-bit IQ at 1.024 MS/s (or 2.048)
  -> spectrum rows: 2048-point FFTs, 8 averaged, pooled to 512 bins, one row a block (about 15 a second)
  -> the station shifted to the middle (the receiver is tuned 250 kHz below it, so its DC spike stays out)
  -> channel filter, down to 256 kS/s -> FM discriminator -> 75 us de-emphasis (the US standard)
  -> 256 kS/s to 48 kHz (up 3, down 16, 15 kHz low-pass) -> high-pass 50 Hz -> notch filters -> 16-bit audio

Rules it keeps: it never listens on the network (rtl_tcp is bound to 127.0.0.1 and stopped when the bench ends), it
runs no shell, and every input is checked (frequency 24 to 1,766 MHz, gain one of the tuner's 29 steps, a fixed
list of sample rates, 10 to 600 seconds). If /run/listening-post exists (the receiver lock, P3), it takes the lock
and refuses to run while anything else holds it.

Usage:  python3 lp_bench.py                          90.1 MHz, gain 8.7 dB, 60 s, 10 s saved to the NAS archive
        python3 lp_bench.py --freq 97.7 --gain 12.5 --seconds 30
        python3 lp_bench.py --rate 2048000           the wider view, to see what it costs
        python3 lp_bench.py --notch none             no notch filters
        python3 lp_bench.py --selftest               no receiver: a made-up FM signal through the same chain
Needs numpy and scipy (Debian: python3-numpy python3-scipy) and, for a real run, rtl_tcp (Debian: rtl-sdr).
"""
import argparse
import datetime
import json
import os
import resource
import socket
import struct
import subprocess
import sys
import tempfile
import time
import wave

try:
    import fcntl
except ImportError:  # not on Linux: the lock is simply not used
    fcntl = None

import numpy as np
from scipy import signal

GAINS = [0.0, 0.9, 1.4, 2.7, 3.7, 7.7, 8.7, 12.5, 14.4, 15.7, 16.6, 19.7, 20.7, 22.9, 25.4, 28.0, 29.7, 32.8,
         33.8, 36.4, 37.2, 38.6, 40.2, 42.1, 43.4, 43.9, 44.5, 48.0, 49.6]   # the R820T2's steps, in dB
RATES = (1024000, 2048000)
OFFSET = 250000          # the receiver sits this far below the station
FS1 = 256000             # the rate after the channel filter
AUDIO = 48000            # the audio rate, as fmrec's
BLOCK_S = 0.064          # one block: 65,536 samples at 1.024 MS/s
FREQ_MIN, FREQ_MAX = 24.0, 1766.0
SQL_OPEN, SQL_CLOSE = 5.0, 3.5     # AM squelch: dB of the 8 kHz channel over the view's floor
SQL_CAP = 12.0                     # one block counts for no more than this, so a click or two can't open it (23 Dec)
AM_LATE = 4                        # AM sound runs this many blocks late (0.26 s): the start of a call is kept
LOCK_DIR = os.environ.get("LP_LOCK_DIR", "/run/listening-post")
RTL_TCP = os.environ.get("LP_RTL_TCP", "/usr/bin/rtl_tcp")   # tests point this at a simulated rtl_tcp
DEFAULT_NOTCH = "2000,4000,6000,8000,10000"
TUNERS = {1: "E4000", 2: "FC0012", 3: "FC0013", 4: "FC2580", 5: "R820T/R820T2", 6: "R828D"}


# ---------- inputs ----------

def parse_freq(text):
    """MHz as typed (90.1) -> float, or ValueError."""
    f = float(text)
    if not (FREQ_MIN <= f <= FREQ_MAX):
        raise ValueError("frequency must be %g to %g MHz" % (FREQ_MIN, FREQ_MAX))
    return f


def snap_gain(g):
    """The tuner's step nearest to g (it can only use these)."""
    g = float(g)
    if not (0 <= g <= 50):
        raise ValueError("gain must be 0 to 49.6 dB")
    return min(GAINS, key=lambda s: abs(s - g))


def parse_notch(text):
    if text.strip().lower() in ("none", "off", ""):
        return []
    out = []
    for part in text.split(","):
        f = float(part)
        if not (100 <= f <= 15000):
            raise ValueError("notch tones must be 100 to 15,000 Hz")
        out.append(f)
    if len(out) > 12:
        raise ValueError("at most 12 notch tones")
    return out


def rtl_cmd(cmd, value):
    """One rtl_tcp command: a byte, then a 32-bit big-endian value."""
    return struct.pack(">BI", cmd, value & 0xFFFFFFFF)


# ---------- the chain ----------

class Chain:
    """IQ bytes in, 16-bit audio and spectrum rows out. Keeps its own state between blocks."""

    def __init__(self, fs, notches=()):
        if fs not in RATES:
            raise ValueError("rate must be one of %s" % (RATES,))
        self.fs = fs
        self.n = int(round(fs * BLOCK_S))                  # samples a block: a whole number of oscillator turns
        self.d1 = fs // FS1                                # 4 or 8
        self.osc = np.exp(-2j * np.pi * OFFSET * np.arange(self.n) / fs).astype(np.complex64)
        self.h1 = signal.firwin(24 * self.d1 + 1, 100e3, fs=fs).astype(np.float32)
        self.t1 = np.zeros(len(self.h1) - 1, np.complex64)
        self.prev = np.complex64(1)
        self.k_fm = FS1 / (2 * np.pi * 75e3)               # 75 kHz deviation reads as 1.0
        a = np.exp(-1.0 / (FS1 * 75e-6))
        self.de_b, self.de_a, self.de_z = [1 - a], [1, -a], np.zeros(1)
        self.h2 = (signal.firwin(301, 15e3, fs=3 * FS1) * 3).astype(np.float32)
        self.t2 = np.zeros(len(self.h2) - 1, np.float32)
        self.set_notches(notches)
        self.last = np.zeros(0, np.float32)                # the last block's audio before high-pass and notches
        self.win = np.hanning(2048).astype(np.float32)
        lo = 1024 + int(round((OFFSET - 75e3) / fs * 2048))
        hi = 1024 + int(round((OFFSET + 75e3) / fs * 2048))
        self.chan = slice(lo, hi + 1)                      # the station's bins, for the SNR estimate

        self.mode, self.squelch, self.open = "wfm", True, True
        # AM (P6, 22 Dec): 256 kS/s down 4, then up 3 with the 4 kHz voice channel, then down 4 to 48 kHz
        self.h3 = signal.firwin(129, 12e3, fs=FS1).astype(np.float32)
        self.h4 = (signal.firwin(501, 4e3, fs=3 * FS1 // 4) * 3).astype(np.float32)
        self.car_b, self.car_a = [1 - np.exp(-1 / (AUDIO * 0.1))], [1, -np.exp(-1 / (AUDIO * 0.1))]
        self.reset_am()
        c = 1024 + int(round(OFFSET / fs * 2048))
        w = int(round(4e3 / fs * 2048))
        self.chan_am = slice(c - w, c + w + 1)

    def reset_am(self):
        self.t3 = np.zeros(len(self.h3) - 1, np.complex64)
        self.t4 = np.zeros(len(self.h4) - 1, np.complex64)
        self.car_z, self.hang, self.edge = None, 0, 0.0
        self.avg, self.late = None, []

    def set_mode(self, mode):
        """wfm or am, between blocks. Each starts clean, so nothing of the last station is heard in the next."""
        if mode not in ("wfm", "am"):
            raise ValueError("mode must be wfm or am")
        self.mode, self.open = mode, mode == "wfm"
        self.reset_am()

    def am(self, y, snr):
        """The channel at 256 kS/s to 48 kHz sound: the envelope, levelled by its carrier, muted between calls.

        The squelch opens on a running average, not on one block: on the real antenna short bursts of interference
        opened it a third of the time (23 Dec). The sound runs AM_LATE blocks behind the measurement, so the time
        the average takes to rise costs a call none of its start, and the wait before closing plays none of the hiss.
        """
        buf = np.concatenate((self.t3, y))
        self.t3 = buf[-(len(self.h3) - 1):]
        d = signal.oaconvolve(buf, self.h3, mode="valid")[::4]
        up = np.zeros(3 * len(d), np.complex64)
        up[::3] = d
        buf = np.concatenate((self.t4, up))
        self.t4 = buf[-(len(self.h4) - 1):]
        env = np.abs(signal.oaconvolve(buf, self.h4, mode="valid")[::4]) + 1e-9
        top = min(snr, SQL_CAP)
        self.avg = top if self.avg is None else 0.8 * self.avg + 0.2 * top
        need = SQL_CLOSE if self.open else SQL_OPEN
        if min(snr, self.avg) >= need:
            self.open, self.hang = True, AM_LATE           # stay open about a quarter second through a fade
        elif self.hang > 0:
            self.hang -= 1
        else:
            self.open = False
        self.late.append(env)
        if len(self.late) <= AM_LATE:
            return np.zeros(len(env), np.float32), np.zeros(len(env))    # just tuned to AM: nothing to play yet
        env = self.late.pop(0)
        nxt = float(self.late[0].mean()) * -self.car_a[1]
        if self.car_z is None or nxt > 1.5 * self.car_z[0]:
            self.car_z = np.array([nxt])                   # a new carrier in this block or the next: level to it at once
        car, self.car_z = signal.lfilter(self.car_b, self.car_a, env, zi=self.car_z)
        a = np.clip(env / np.maximum(car, 1e-9) - 1, -1.2, 1.2)
        goal = 1.0 if self.open or not self.squelch else 0.0
        ramp = np.full(len(a), goal)
        if goal != self.edge:
            ramp[:480] = np.linspace(self.edge, goal, 480)         # 10 ms, so it doesn't click
        self.edge = goal
        return a.astype(np.float32), ramp

    def set_notches(self, notches):
        """High-pass 50 Hz plus a notch at each tone. Safe between blocks; the high-pass keeps its state."""
        sos = [signal.butter(2, 50, "highpass", fs=AUDIO, output="sos")]
        for f in notches:
            b, an = signal.iirnotch(f, 30, fs=AUDIO)
            sos.append(signal.tf2sos(b, an))
        zs = np.zeros((len(sos), 2))
        if getattr(self, "zs", None) is not None:
            zs[0] = self.zs[0]
        self.sos, self.zs = np.vstack(sos), zs

    def block(self, raw):
        """raw: 2 * self.n bytes (I, Q, I, Q...). Returns (audio int16, spectrum row uint8, info dict)."""
        u = np.frombuffer(raw, dtype=np.uint8)
        clipped = int(np.count_nonzero((u == 0) | (u == 255)))
        f = (u.astype(np.float32) - 127.5) / 127.5
        iq = (f[0::2] + 1j * f[1::2]).astype(np.complex64)

        # spectrum: 8 averaged FFTs of 2048 from this block
        seg = iq[: 8 * 2048].reshape(8, 2048) * self.win
        p = np.mean(np.abs(np.fft.fft(seg, axis=1)) ** 2, axis=0)
        p = np.fft.fftshift(p) / (2048 * 2048 / 4) + 1e-12
        snr = 10 * np.log10(np.mean(p[self.chan_am if self.mode == "am" else self.chan]) / np.median(p))
        db = 10 * np.log10(p)
        row = np.clip((db.reshape(512, 4).max(axis=1) + 110) * (255 / 110), 0, 255).astype(np.uint8)

        # to the station, channel filter, down to 256 kS/s
        x = iq * self.osc
        buf = np.concatenate((self.t1, x))
        self.t1 = buf[-(len(self.h1) - 1):]
        y = signal.oaconvolve(buf, self.h1, mode="valid")[:: self.d1].astype(np.complex64)

        if self.mode == "am":
            a48, ramp = self.am(y, snr)
            self.last = a48
            a48, self.zs = signal.sosfilt(self.sos, a48, zi=self.zs)
            pcm = (np.clip(a48 * ramp * 0.8, -1, 1) * 32767).astype(np.int16)
            return pcm, row, {"clipped": clipped, "snr_db": float(snr)}

        # FM discriminator and de-emphasis
        z = np.concatenate(([self.prev], y))
        self.prev = y[-1]
        d = np.angle(z[1:] * np.conj(z[:-1])) * self.k_fm
        d, self.de_z = signal.lfilter(self.de_b, self.de_a, d, zi=self.de_z)

        # 256 kS/s to 48 kHz: up 3, 15 kHz low-pass, down 16
        up = np.zeros(3 * len(d), np.float32)
        up[::3] = d
        buf2 = np.concatenate((self.t2, up))
        self.t2 = buf2[-(len(self.h2) - 1):]
        a48 = signal.oaconvolve(buf2, self.h2, mode="valid")[::16]

        # high-pass 50 Hz and the notches
        self.last = a48
        a48, self.zs = signal.sosfilt(self.sos, a48, zi=self.zs)
        pcm = (np.clip(a48 * 0.8, -1, 1) * 32767).astype(np.int16)
        return pcm, row, {"clipped": clipped, "snr_db": float(snr)}


# ---------- helpers ----------

def write_wav(path, pcm):
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(AUDIO)
        w.writeframes(pcm.tobytes())


def tone_level(pcm, hz):
    """Level of one tone in the audio, in dB (relative)."""
    x = pcm.astype(np.float64) * np.hanning(len(pcm))
    sp = np.abs(np.fft.rfft(x))
    k = int(round(hz * len(pcm) / AUDIO))
    return 20 * np.log10(sp[k - 3: k + 4].max() + 1e-9)


def peak_hz(pcm):
    x = pcm.astype(np.float64) * np.hanning(len(pcm))
    sp = np.abs(np.fft.rfft(x))
    sp[:10] = 0
    return np.argmax(sp) * AUDIO / len(pcm)


def proc_cpu_s(pid):
    try:
        with open("/proc/%d/stat" % pid) as f:
            parts = f.read().rsplit(")", 1)[1].split()
        return (int(parts[11]) + int(parts[12])) / os.sysconf("SC_CLK_TCK")
    except (OSError, IndexError, ValueError):
        return None


def proc_peak_mb(pid):
    try:
        with open("/proc/%d/status" % pid) as f:
            for line in f:
                if line.startswith("VmHWM:"):
                    return int(line.split()[1]) / 1024
    except OSError:
        pass
    return None


def cpu_temp():
    try:
        with open("/sys/class/thermal/thermal_zone0/temp") as f:
            return int(f.read().strip()) / 1000
    except (OSError, ValueError):
        return None


def take_lock():
    """The receiver lock, once P3 has made its folder. Returns the open file (kept until exit) or None."""
    if os.environ.get("LP_LOCK_HELD"):
        print("Lock: already held for this run by sdr-hold (%s)." % os.environ["LP_LOCK_HELD"])
        return None
    if not os.path.isdir(LOCK_DIR) or fcntl is None:
        print("Lock: %s is missing (the P3 lock is not installed), so this run is not locked." % LOCK_DIR)
        print("      Make sure nothing else is using the receiver (fmrec, fmscan, fmtune, planes).")
        return None
    fh = open(os.path.join(LOCK_DIR, "dongle.lock"), "a+")
    try:
        fcntl.flock(fh, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        holder = "something else"
        try:
            with open(os.path.join(LOCK_DIR, "holder.json")) as h:
                j = json.load(h)
            holder = "%s (%s) since %s" % (j.get("what", "?"), j.get("who", "?"), j.get("since", "?"))
        except (OSError, ValueError):
            pass
        print("Receiver busy: held by %s. Nothing was started." % holder)
        sys.exit(75)
    try:
        tmp = os.path.join(LOCK_DIR, "holder.json.%d" % os.getpid())
        with open(tmp, "w") as h:
            json.dump({"who": "terminal", "what": "lp_bench", "pid": os.getpid(),
                       "since": datetime.datetime.now().astimezone().isoformat(timespec="seconds")}, h)
        os.replace(tmp, os.path.join(LOCK_DIR, "holder.json"))
    except OSError:
        pass
    print("Lock: taken.")
    return fh


def free_port():
    s = socket.socket()
    s.bind(("127.0.0.1", 0))
    port = s.getsockname()[1]
    s.close()
    return port


def recv_exact(sock, view):
    got = 0
    while got < len(view):
        k = sock.recv_into(view[got:])
        if not k:
            raise ConnectionError("rtl_tcp closed the connection")
        got += k


def save_dir(preferred):
    for d in (preferred, os.path.expanduser("~/captures/bench")):
        try:
            os.makedirs(d, exist_ok=True)
            probe = os.path.join(d, ".probe")
            with open(probe, "w") as f:
                f.write("ok")
            os.remove(probe)
            if d != preferred:
                print("Note: %s was not writable (is the NAS on?), so the WAV goes to %s." % (preferred, d))
            return d
        except OSError:
            continue
    return None


# ---------- the real run ----------

def bench(args):
    freq = parse_freq(args.freq)
    gain = snap_gain(args.gain)
    if abs(gain - float(args.gain)) > 0.05:
        print("Gain %s dB is not a tuner step; using %.1f dB, the nearest." % (args.gain, gain))
    rate = int(args.rate)
    if rate not in RATES:
        raise ValueError("rate must be one of %s" % (RATES,))
    secs = int(args.seconds)
    if not (10 <= secs <= 600):
        raise ValueError("seconds must be 10 to 600")
    keep = int(args.save_seconds)
    if not (0 <= keep <= 30):
        raise ValueError("save-seconds must be 0 to 30")
    notches = parse_notch(args.notch)
    if not os.path.exists(RTL_TCP):
        print("rtl_tcp was not found at %s (Debian package rtl-sdr)." % RTL_TCP)
        return 2

    lock = take_lock()
    chain = Chain(rate, notches)
    center = int(round(freq * 1e6)) - OFFSET
    port = free_port()
    log = tempfile.TemporaryFile(mode="w+")
    print("Starting the receiver: %.3f MHz, gain %.1f dB, %.3f MS/s, notch %s, %d s." % (
        freq, gain, rate / 1e6, ",".join("%g" % (n / 1000) for n in notches) + " kHz" if notches else "none", secs))
    proc = subprocess.Popen([RTL_TCP, "-a", "127.0.0.1", "-p", str(port), "-s", str(rate), "-f", str(center),
                             "-g", "%.1f" % gain], stdout=log, stderr=subprocess.STDOUT)
    sock = None
    try:
        t_end = time.time() + 8
        while True:
            if proc.poll() is not None:
                log.seek(0)
                out = log.read()
                print("rtl_tcp stopped before it was ready:")
                print("  " + "\n  ".join(out.strip().splitlines()[-6:]))
                if "usb_claim_interface" in out:
                    print("The receiver is in use by another program (fmrec, fmscan, fmtune or planes?).")
                return 3
            try:
                sock = socket.create_connection(("127.0.0.1", port), timeout=2)
                break
            except OSError:
                if time.time() > t_end:
                    print("rtl_tcp did not answer within 8 seconds.")
                    return 3
                time.sleep(0.2)
        sock.settimeout(5)
        head = bytearray(12)
        recv_exact(sock, memoryview(head))
        magic, tuner, ngains = struct.unpack(">4sII", bytes(head))
        print("Receiver: %s tuner, %d gain steps (%s)." % (TUNERS.get(tuner, "type %d" % tuner), ngains, magic.decode("ascii", "replace")))
        # the commands the service will use, sent once to prove the path
        sock.sendall(rtl_cmd(0x03, 1) + rtl_cmd(0x08, 0) + rtl_cmd(0x04, int(round(gain * 10))) + rtl_cmd(0x01, center))

        raw = bytearray(2 * chain.n)
        view = memoryview(raw)
        recv_exact(sock, view)          # the first block starts the clock
        t0 = time.time()
        c0 = time.process_time()
        k0 = proc_cpu_s(proc.pid) or 0.0
        blocks, worst, busy_s, clipped, snrs, levels = 0, 0.0, 0.0, 0, [], []
        settle, saved = int(2 / BLOCK_S), []
        want = int(keep / BLOCK_S)
        while time.time() - t0 < secs:
            recv_exact(sock, view)
            s = time.perf_counter()
            pcm, row, info = chain.block(bytes(raw))
            took = time.perf_counter() - s
            busy_s += took
            worst = max(worst, took)
            blocks += 1
            clipped += info["clipped"]
            snrs.append(info["snr_db"])
            levels.append(float(np.sqrt(np.mean(pcm.astype(np.float64) ** 2))))
            if blocks > settle and len(saved) < want:
                saved.append(pcm)
            if blocks % int(10 / BLOCK_S) == 0:
                print("  %3.0f s  SNR %4.1f dB  clip %.3f %%" % (blocks * BLOCK_S, np.mean(snrs[-50:]),
                                                           100 * info["clipped"] / (2 * chain.n)))
        wall = time.time() - t0
        cpu_me = time.process_time() - c0
        k1 = proc_cpu_s(proc.pid)
        cpu_rtl = (k1 - k0) if k1 is not None else None
        rtl_mb = proc_peak_mb(proc.pid)
    finally:
        if sock:
            sock.close()
        proc.terminate()
        try:
            proc.wait(timeout=3)
        except subprocess.TimeoutExpired:
            proc.kill()
        if lock:
            lock.close()

    got = blocks * chain.n
    expected = wall * rate
    kept_up = got >= 0.98 * expected
    pct_me = 100 * cpu_me / wall
    pct_rtl = 100 * cpu_rtl / wall if cpu_rtl is not None else None
    me_mb = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024
    rms = np.mean(levels) if levels else 0
    print("")
    print("RESULTS (%.0f s, %d blocks of %d ms)" % (wall, blocks, BLOCK_S * 1000))
    print("  Kept up with the receiver: %s (%.1f%% of the samples it sent in that time)" % (
        "YES" if kept_up else "NO", 100 * got / expected))
    print("  Work per block: average %.1f ms, worst %.1f ms, of %d ms available" % (
        1000 * busy_s / max(blocks, 1), 1000 * worst, BLOCK_S * 1000))
    print("  CPU, this bench: %.0f%% of one core" % pct_me)
    if pct_rtl is not None:
        print("  CPU, rtl_tcp:    %.0f%% of one core" % pct_rtl)
    print("  Memory, peak: bench %.0f MB%s" % (me_mb, (", rtl_tcp %.0f MB" % rtl_mb) if rtl_mb else ""))
    print("  Signal: SNR about %.1f dB (station against the median of the view); clipped samples %.3f%%" % (
        float(np.mean(snrs)) if snrs else 0, 100 * clipped / max(1, blocks * 2 * chain.n)))
    print("  Audio level: %.1f dBFS average" % (20 * np.log10(rms / 32767 + 1e-9)))
    t = cpu_temp()
    if t is not None:
        print("  CPU temperature now: %.1f C" % t)
    if saved:
        d = save_dir(args.out)
        if d:
            name = "fm_%g_%s_bench.wav" % (freq, datetime.datetime.now().strftime("%Y%m%d_%H%M%S"))
            path = os.path.join(d, name)
            write_wav(path, np.concatenate(saved))
            print("  Saved %d s of audio: %s" % (keep, path))
    total = pct_me + (pct_rtl or 0)
    ok = kept_up and total < 30
    print("")
    print("RESULT: %s (%.0f%% of one core in all; the pass mark is under 30%% and keeping up)" % (
        "PASS" if ok else "CHECK", total))
    return 0 if ok else 1


# ---------- the self-test: no receiver ----------

def synth(fs, seconds, tones):
    """A made-up FM station 250 kHz above the receiver, as 8-bit IQ bytes. tones: [(Hz, level)]."""
    n = int(fs * seconds)
    t = np.arange(n) / fs
    m = sum(a * np.sin(2 * np.pi * f * t) for f, a in tones)
    phase = 2 * np.pi * 75e3 * np.cumsum(m) / fs + 2 * np.pi * OFFSET * t
    i = np.clip(np.round(127.5 + 100 * np.cos(phase)), 0, 255).astype(np.uint8)
    q = np.clip(np.round(127.5 + 100 * np.sin(phase)), 0, 255).astype(np.uint8)
    out = np.empty(2 * n, np.uint8)
    out[0::2], out[1::2] = i, q
    return out.tobytes()


def synth_am(fs, seconds, hz, depth, level, on=(0, 1e9)):
    """A made-up AM voice channel at the station's place, on the air between on[0] and on[1] seconds, in noise."""
    n = int(fs * seconds)
    t = np.arange(n) / fs
    rng = np.random.default_rng(3)
    x = level * (1 + depth * np.sin(2 * np.pi * hz * t)) * np.exp(2j * np.pi * (OFFSET + 300) * t)   # 300 Hz off, as real ones are
    x = x * ((t >= on[0]) & (t < on[1])) + 0.05 * (rng.standard_normal(n) + 1j * rng.standard_normal(n))
    out = np.empty(2 * n, np.uint8)
    out[0::2] = np.clip(np.round(127.5 + 127.5 * x.real), 0, 255)
    out[1::2] = np.clip(np.round(127.5 + 127.5 * x.imag), 0, 255)
    return out.tobytes()


def selftest_am(fs):
    def run(raw, squelch=True):
        ch = Chain(fs)
        ch.set_mode("am")
        ch.squelch = squelch
        step = 2 * ch.n
        t = time.perf_counter()
        out = [ch.block(raw[k:k + step]) for k in range(0, len(raw) - step + 1, step)]
        return np.concatenate([o[0] for o in out]), ch, time.perf_counter() - t
    rms = lambda x: float(np.sqrt(np.mean(np.asarray(x, np.float64) ** 2)))
    loud, ch, took = run(synth_am(fs, 2, 1000, 0.8, 0.3))
    weak, _, _ = run(synth_am(fs, 2, 1000, 0.8, 0.01))
    tail = slice(48000, None)
    assert len(loud) % 3072 == 0 and ch.open
    assert abs(peak_hz(loud[tail]) - 1000) < 15 and abs(peak_hz(weak[tail]) - 1000) < 15, "AM tone wrong"
    assert abs(20 * np.log10(rms(loud[tail]) / rms(weak[tail]))) < 3, "a weak voice should be about as loud as a strong one"
    assert tone_level(loud[tail], 1000) - tone_level(loud[tail], 2000) > 30, "AM distorts"
    call, ch, _ = run(synth_am(fs, 3, 1000, 0.8, 0.05, on=(1, 2)))
    assert rms(call[:40000]) == 0 and rms(call[-24000:]) == 0, "the squelch should be silent between calls"
    assert rms(call[58000:90000]) > 5000 and not ch.open, "the call should be heard, then the squelch close"
    v = np.abs(call.astype(np.float64))
    at = 48000 + AM_LATE * 3072                                    # where the call starts and ends in the late sound
    assert np.sqrt(np.mean(v[at + 480:at + 2880] ** 2)) > 5000, "the first 60 ms of a call should be heard"
    assert v[at + 48000 + 6144:].max() == 0, "no hiss after a call"
    for level, blocks in ((1.0, (20,)), (0.3, (20, 21)), (0.012, (12, 13, 14, 24, 25))):    # short interference
        raw = bytearray(synth_am(fs, 3, 1000, 0.8, 0))
        hit = synth_am(fs, 3, 1000, 0.8, level)
        step = 2 * ch.n
        for k in blocks:
            raw[k * step:(k + 1) * step] = hit[k * step:(k + 1) * step]
        assert rms(run(bytes(raw))[0]) == 0, "short bursts of interference should not open the squelch"
    assert rms(run(synth_am(fs, 1, 1000, 0.8, 0), False)[0]) > 500, "squelch off: the hiss is heard"
    return 2 / took


def run_chain(fs, raw, notches):
    ch = Chain(fs, notches)
    step = 2 * ch.n
    pcm, rows = [], []
    t = time.perf_counter()
    for k in range(0, len(raw) - step + 1, step):
        a, r, _ = ch.block(raw[k:k + step])
        pcm.append(a)
        rows.append(r)
    return np.concatenate(pcm), rows, time.perf_counter() - t


def selftest():
    # inputs
    assert parse_freq("90.1") == 90.1
    for bad in ("5", "2000", "abc"):
        try:
            parse_freq(bad)
            raise AssertionError("accepted frequency " + bad)
        except ValueError:
            pass
    assert snap_gain("10") == 8.7 and snap_gain(20) == 19.7 and snap_gain(0) == 0.0
    for bad in ("-1", "60"):
        try:
            snap_gain(bad)
            raise AssertionError("accepted gain " + bad)
        except ValueError:
            pass
    assert parse_notch("none") == [] and parse_notch(DEFAULT_NOTCH) == [2000, 4000, 6000, 8000, 10000]
    for bad in ("50", "20000", ",".join(["1000"] * 13)):
        try:
            parse_notch(bad)
            raise AssertionError("accepted notch " + bad)
        except ValueError:
            pass
    try:
        Chain(2400000)
        raise AssertionError("accepted rate 2400000")
    except ValueError:
        pass
    assert rtl_cmd(0x04, 87) == b"\x04\x00\x00\x00\x57"
    assert rtl_cmd(0x01, 89850000) == b"\x01" + struct.pack(">I", 89850000)

    for fs in RATES:
        # a 1 kHz programme with a 4 kHz whine, as his comb
        raw = synth(fs, 1.5, [(1000, 0.5), (4000, 0.15)])
        plain, rows, took = run_chain(fs, raw, [])
        notched, _, _ = run_chain(fs, raw, [4000])
        tail = slice(len(plain) // 3, None)
        hz = peak_hz(plain[tail])
        assert abs(hz - 1000) < 15, "demodulated tone at %.1f Hz, not 1000 (fs %d)" % (hz, fs)
        cut = tone_level(plain[tail], 4000) - tone_level(notched[tail], 4000)
        assert cut > 20, "the 4 kHz notch took only %.1f dB off (fs %d)" % (cut, fs)
        keep = tone_level(plain[tail], 1000) - tone_level(notched[tail], 1000)
        assert abs(keep) < 1, "the notch changed the 1 kHz programme by %.1f dB (fs %d)" % (keep, fs)
        expect = 256 + int(round(OFFSET / fs * 512))
        peak = int(np.argmax(rows[-1].astype(int)))
        assert abs(peak - expect) <= 20, "the station shows at bin %d, not near %d (fs %d)" % (peak, expect, fs)
        am_x = selftest_am(fs)
        n48 = len(plain)
        assert n48 == len(rows) * 3072, "audio %d samples for %d blocks (fs %d)" % (n48, len(rows), fs)
        print("fs %d: tone %.1f Hz, notch -%.1f dB, programme %+.2f dB, station bin %d, %.2fx real time, AM %.2fx" % (
            fs, hz, cut, -keep, peak, (len(raw) / 2 / fs) / took, am_x))
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, "t.wav")
        write_wav(p, np.zeros(480, np.int16))
        with wave.open(p) as w:
            assert w.getframerate() == AUDIO and w.getnchannels() == 1 and w.getnframes() == 480
    print("lp_bench selftest: OK")
    return 0


def main():
    ap = argparse.ArgumentParser(description="LISTENING POST: the P2 bench for the Live Tuner's signal chain.")
    ap.add_argument("--freq", default="90.1", help="station in MHz (24 to 1766), default 90.1")
    ap.add_argument("--gain", default="8.7", help="tuner gain in dB, snapped to its nearest step, default 8.7")
    ap.add_argument("--rate", default="1024000", help="1024000 (default) or 2048000 samples a second")
    ap.add_argument("--seconds", default="60", help="10 to 600, default 60")
    ap.add_argument("--notch", default=DEFAULT_NOTCH, help="tones in Hz, comma-separated, or none")
    ap.add_argument("--save-seconds", default="10", help="audio to save, 0 to 30, default 10")
    ap.add_argument("--out", default="/mnt/listening-post/bench", help="where the WAV goes")
    ap.add_argument("--selftest", action="store_true", help="check the chain with a made-up signal, no receiver")
    args = ap.parse_args()
    if args.selftest:
        return selftest()
    try:
        return bench(args)
    except ValueError as e:
        print("Not started: %s" % e)
        return 2
    except KeyboardInterrupt:
        print("\nStopped. The receiver is free again.")
        return 130


if __name__ == "__main__":
    sys.exit(main())
