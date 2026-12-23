#!/usr/bin/env python3
"""LISTENING POST Live Tuner service, sdrd (P4; docs/notes/listening-post.md, Live Tuner v1).

Bridge tunes, listens, records and sees the spectrum through this service. It runs on the Pi as his own user,
on 127.0.0.1 only; `tailscale serve` gives it the tailnet https address under /sdr, exactly as stationd.

What it does:
- Holds the receiver only while something needs it, through the one lock the terminal also uses
  (/run/listening-post/dongle.lock, P3): first come, first served, and it never stops anyone else's run.
  While it holds the receiver it runs rtl_tcp on 127.0.0.1 and the chain in lp_bench.py (installed beside it).
- One listener: the newest LIVE socket gets the sound and the spectrum; an older one is told it moved.
- Recordings go to ~/captures as fmrec's do (fm_<MHz>_<YYYYmmdd_HHMMSS>.wav, latest.wav), their details and
  spectrogram in ~/captures/.lp/. The mover copies every finished recording (the terminal's too) to the NAS
  (<NAS>/recordings/YYYY/MM/), checks the copy byte for byte, and deletes the Pi's copy after KEEP_DAYS.
  It never overwrites or deletes anything on the NAS.
- Releases the receiver RELEASE_S after the last listener leaves, unless recording or measuring.

Rules it keeps: a fixed list of routes; nothing runs a shell; the only programs it starts are rtl_tcp and sox,
with fixed argument lists; every input is checked (frequency 24 to 1,766 MHz, gain one of the tuner's 29 steps,
recordings 10 to 3,600 s, ids only the server's own file names); the token (Authorization: Bearer) on every
request, compared in constant time; a browser's sound socket and audio files take a short-lived ticket, because a
WebSocket and an <audio> element can't send the header.

Environment (the service needs none; tests set them): SDRD_PORT, SDRD_ORIGINS, SDRD_TOKEN_FILE, SDRD_CAPTURES,
SDRD_NAS, SDRD_GAIN_FILE, SDRD_SOX, SDRD_RELEASE_S, SDRD_MOVER_S, SDRD_SETTLE_S, SDRD_KEEP_DAYS, SDRD_MIN_FREE_GB,
SDRD_FIND_SKIP, SDRD_FIND_BLOCKS, LP_LOCK_DIR, LP_RTL_TCP.
Self-test (no receiver): python3 sdrd.py --selftest
"""
import base64
import datetime
import hashlib
import hmac
import json
import os
import queue
import re
import secrets
import signal as pysig
import socket
import struct
import subprocess
import sys
import tempfile
import threading
import time
import wave
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

try:
    import fcntl
except ImportError:
    fcntl = None

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np        # noqa: E402
import lp_bench as dsp    # noqa: E402  the chain, the inputs, rtl_tcp's commands (P2)

API = "1.2"
PREFIX = "/sdr/v1/"
MAX_BODY = 1024
MODES = ("wfm", "am")                  # USB, LSB and CW come with HF, NFM with an antenna for it
AM_GAIN = 28.0                         # airband is weak beside broadcast FM: its own gain, never the terminal's ~/.fmgain
RATE = 1024000
BLOCK_S = dsp.BLOCK_S
STEM_RE = re.compile(r"^fm_(\d{1,4}(?:\.\d{1,6})?)_(\d{8})_(\d{6})(?:_([a-z0-9]{1,12}))?$")
REC_RE = re.compile(r"^" + re.escape(PREFIX) + r"recordings/([A-Za-z0-9_.]{1,60})/(audio|spectrogram\.png)$")
FIND_STEPS = [1, 3, 5, 6, 7, 8, 10, 11, 13, 14, 15, 17, 19, 22, 26]   # 0.9 to 44.5 dB: the steps gain/find tries
WS_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
LIVE_TICKET_S, AUDIO_TICKET_S = 30, 900


def config():
    e = os.environ.get
    home = os.path.expanduser("~")
    return {
        "PORT": int(e("SDRD_PORT", "8766")),
        "BIND": "127.0.0.1",
        "ORIGINS": [o for o in e("SDRD_ORIGINS", "https://tim3t.github.io").split(",") if o],
        "TOKEN_FILE": e("SDRD_TOKEN_FILE", "/etc/listening-post/token"),
        "CAPTURES": e("SDRD_CAPTURES", os.path.join(home, "captures")),
        "NAS": e("SDRD_NAS", "/mnt/listening-post"),
        "GAIN_FILE": e("SDRD_GAIN_FILE", os.path.join(home, ".fmgain")),
        "LOCK_DIR": dsp.LOCK_DIR,
        "RTL_TCP": dsp.RTL_TCP,
        "SOX": e("SDRD_SOX", "/usr/bin/sox"),
        "RELEASE_S": float(e("SDRD_RELEASE_S", "60")),
        "MOVER_S": float(e("SDRD_MOVER_S", "60")),
        "SETTLE_S": float(e("SDRD_SETTLE_S", "90")),
        "KEEP_DAYS": float(e("SDRD_KEEP_DAYS", "7")),
        "MIN_FREE_GB": float(e("SDRD_MIN_FREE_GB", "2")),
        "FIND_SKIP": int(e("SDRD_FIND_SKIP", "5")),
        "FIND_BLOCKS": int(e("SDRD_FIND_BLOCKS", "10")),
    }


def now_iso():
    return datetime.datetime.now().astimezone().isoformat(timespec="seconds")


def log(msg):
    print(msg, flush=True)


# ---------- small pieces (each checked by --selftest) ----------

def ws_accept(key):
    return base64.b64encode(hashlib.sha1((key + WS_GUID).encode()).digest()).decode()


def ws_frame(op, payload):
    n = len(payload)
    if n < 126:
        head = struct.pack(">BB", 0x80 | op, n)
    elif n < 65536:
        head = struct.pack(">BBH", 0x80 | op, 126, n)
    else:
        head = struct.pack(">BBQ", 0x80 | op, 127, n)
    return head + payload


def ws_read(rfile, limit=4096):
    """One frame from the browser: (opcode, payload), or None when the connection ends."""
    h = rfile.read(2)
    if len(h) < 2:
        return None
    op, n = h[0] & 0x0F, h[1] & 0x7F
    masked = h[1] & 0x80
    if n == 126:
        n = struct.unpack(">H", rfile.read(2))[0]
    elif n == 127:
        n = struct.unpack(">Q", rfile.read(8))[0]
    if n > limit:
        raise ValueError("frame too large")
    mask = rfile.read(4) if masked else b""
    data = rfile.read(n)
    if len(data) < n:
        return None
    if masked:
        data = bytes(b ^ mask[i % 4] for i, b in enumerate(data))
    return op, data


def stem_info(stem):
    """fm_90.1_20261221_100348[_x] -> (MHz, datetime) or None."""
    m = STEM_RE.match(stem)
    if not m:
        return None
    try:
        t = datetime.datetime.strptime(m.group(2) + m.group(3), "%Y%m%d%H%M%S")
    except ValueError:
        return None
    return float(m.group(1)), t


def mode_of(stem, info=None):
    """A recording's mode. An ending in the name (_am, _nfm) wins: older details files called everything wfm."""
    end = re.sub(r"\d+$", "", stem.split("_")[4]) if stem.count("_") > 3 else ""
    if end == "nfmg":                           # his gain trials of 21 Dec
        end = "nfm"
    return end if end in ("am", "nfm") else (info or {}).get("mode", "wfm")


def lock_holder_pids(lock_path, text=None):
    """Process ids holding a flock on lock_path, from /proc/locks; None if that can't be read."""
    try:
        ino = os.stat(lock_path).st_ino
        if text is None:
            with open("/proc/locks") as f:
                text = f.read()
    except OSError:
        return None
    pids = []
    for line in text.splitlines():
        parts = line.split()
        if len(parts) >= 6 and parts[1] == "FLOCK" and parts[0].endswith(":") and parts[2] != "->":
            try:
                if int(parts[5].rsplit(":", 1)[1]) == ino:
                    pids.append(int(parts[4]))
            except (ValueError, IndexError):
                pass
    return pids


def choose_gain(rows):
    """rows: [(dB, SNR, clipped fraction)]. The lowest gain within 1 dB of the best SNR among the safe steps:
    clean, with the step above clean too (headroom, his call 21 Dec: the first real search picked 16.6 dB, one step
    below a 12.8% overload). Falls back to clean steps, then to the least clipped."""
    rows = sorted(rows)
    clean = [r[2] < 1e-4 for r in rows]
    pool = [r for i, r in enumerate(rows) if clean[i] and (i + 1 == len(rows) or clean[i + 1])] \
        or [r for i, r in enumerate(rows) if clean[i]] or [min(rows, key=lambda r: r[2])]
    best = max(r[1] for r in pool)
    return min(r[0] for r in pool if r[1] >= best - 1.0)


def find_tones(x, fs=dsp.AUDIO):
    """Steady narrow tones (interference) in audio, 500 to 15,000 Hz: at most 12, in Hz."""
    sig = dsp.signal
    x = np.asarray(x, np.float64)
    if len(x) < 4 * 8192:
        return []

    def prominence(seg):
        f, p = sig.welch(seg, fs, nperseg=8192)
        db = 10 * np.log10(p + 1e-20)
        return f, db - sig.medfilt(db, 101)

    f, pr = prominence(x)
    _, a = prominence(x[: len(x) // 2])
    _, b = prominence(x[len(x) // 2:])
    peaks, _ = sig.find_peaks(pr, height=12, distance=max(1, int(150 / (fs / 8192))))
    keep = [k for k in peaks if 500 <= f[k] <= 15000 and a[k] > 8 and b[k] > 8]
    keep = sorted(keep, key=lambda k: -pr[k])[:12]
    return sorted(int(round(f[k])) for k in keep)


def wav_seconds(path):
    try:
        with wave.open(path) as w:
            n, r = w.getnframes(), w.getframerate()
        if n:
            return round(n / r, 1)
        return round(max(0, os.path.getsize(path) - 44) / (2 * r), 1)   # a header never closed
    except (OSError, EOFError, wave.Error):
        return None


def fix_wav_header(path):
    """A recording cut off before its header was written (power lost): set the sizes from the file."""
    try:
        with open(path, "r+b") as f:
            head = f.read(44)
            if len(head) < 44 or head[:4] != b"RIFF" or head[36:40] != b"data":
                return False
            size = os.fstat(f.fileno()).st_size
            data = size - 44
            if struct.unpack("<I", head[40:44])[0] == data:
                return False
            f.seek(4)
            f.write(struct.pack("<I", size - 8))
            f.seek(40)
            f.write(struct.pack("<I", data))
            return True
    except OSError:
        return False


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def free_gb(path):
    try:
        s = os.statvfs(path)
        return s.f_bavail * s.f_frsize / 1e9
    except OSError:
        return None


def read_gain_file(path):
    try:
        with open(path) as f:
            return dsp.snap_gain(f.read().split()[0])
    except (OSError, ValueError, IndexError):
        return 8.7


# ---------- the receiver: rtl_tcp and the chain ----------

class Radio:
    def __init__(self, cfg, on_block, on_fail):
        self.c, self.on_block, self.on_fail = cfg, on_block, on_fail
        self.proc = self.sock = self.thread = None
        self.stopping = False
        self.send_mu = threading.Lock()
        self.chain = None

    def start(self, freq_hz, gain_db, notches, mode="wfm", squelch=True):
        if not os.path.exists(self.c["RTL_TCP"]):
            raise RuntimeError("rtl_tcp not found at %s (Debian package rtl-sdr)" % self.c["RTL_TCP"])
        self.chain = dsp.Chain(RATE, notches)
        self.chain.set_mode(mode)
        self.chain.squelch = squelch
        port = dsp.free_port()
        self.log = tempfile.TemporaryFile(mode="w+")
        self.proc = subprocess.Popen([self.c["RTL_TCP"], "-a", "127.0.0.1", "-p", str(port), "-s", str(RATE),
                                      "-f", str(freq_hz - dsp.OFFSET), "-g", "%.1f" % gain_db],
                                     stdout=self.log, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL)
        t_end = time.time() + 8
        while True:
            if self.proc.poll() is not None:
                self.log.seek(0)
                out = self.log.read()
                if "usb_claim_interface" in out:
                    raise RuntimeError("the receiver is in use by a program outside the lock")
                raise RuntimeError("rtl_tcp stopped: " + " ".join(out.strip().splitlines()[-2:])[:200])
            try:
                self.sock = socket.create_connection(("127.0.0.1", port), timeout=2)
                break
            except OSError:
                if time.time() > t_end:
                    self.stop()
                    raise RuntimeError("rtl_tcp did not answer within 8 seconds")
                time.sleep(0.2)
        self.sock.settimeout(5)
        head = bytearray(12)
        dsp.recv_exact(self.sock, memoryview(head))
        self.send(dsp.rtl_cmd(0x03, 1) + dsp.rtl_cmd(0x08, 0) + dsp.rtl_cmd(0x04, int(round(gain_db * 10))) +
                  dsp.rtl_cmd(0x01, freq_hz - dsp.OFFSET))
        self.thread = threading.Thread(target=self.run, name="dsp", daemon=True)
        self.thread.start()

    def send(self, data):
        with self.send_mu:
            self.sock.sendall(data)

    def tune(self, freq_hz, mode):
        self.pending_mode = mode               # applied by the dsp thread between blocks, when it differs
        self.send(dsp.rtl_cmd(0x01, freq_hz - dsp.OFFSET))

    def set_gain(self, db):
        self.send(dsp.rtl_cmd(0x04, int(round(db * 10))))

    def set_notches(self, notches):
        self.pending_notches = list(notches)   # applied by the dsp thread between blocks

    def run(self):
        raw = bytearray(2 * self.chain.n)
        view = memoryview(raw)
        try:
            while not self.stopping:
                dsp.recv_exact(self.sock, view)
                pn = getattr(self, "pending_notches", None)
                if pn is not None:
                    self.pending_notches = None
                    self.chain.set_notches(pn)
                pm = getattr(self, "pending_mode", None)
                if pm is not None:
                    self.pending_mode = None
                    if pm != self.chain.mode:
                        self.chain.set_mode(pm)
                pcm, row, info = self.chain.block(bytes(raw))
                self.on_block(self, pcm, row, info)
        except (OSError, ConnectionError, ValueError) as e:
            if not self.stopping:
                self.on_fail(self, "the receiver stopped sending (%s)" % e.__class__.__name__)

    def stop(self):
        self.stopping = True
        if self.sock:
            try:
                self.sock.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass
            self.sock.close()
        if self.proc and self.proc.poll() is None:
            self.proc.terminate()
            try:
                self.proc.wait(timeout=3)
            except subprocess.TimeoutExpired:
                self.proc.kill()
                self.proc.wait()
        if self.thread and self.thread is not threading.current_thread():
            self.thread.join(timeout=3)


# ---------- one listener's sending side ----------

class Listener:
    def __init__(self, conn):
        self.conn = conn
        self.q = queue.Queue(maxsize=32)       # about 2 s of blocks; older ones are dropped, never queued forever
        self.alive = True
        self.dropped = 0
        self.since = now_iso()
        self.done = threading.Event()
        threading.Thread(target=self.pump, name="ws-send", daemon=True).start()

    def put(self, frame):
        if not self.alive:
            return
        try:
            self.q.put_nowait(frame)
        except queue.Full:
            self.dropped += 1

    def text(self, obj):
        self.put(ws_frame(0x1, json.dumps(obj, separators=(",", ":")).encode()))

    def close(self, reason):
        if self.alive:
            self.text({"type": "bye", "reason": reason})
            self.put(ws_frame(0x8, struct.pack(">H", 1000) + reason.encode()[:100]))
            self.put(None)

    def pump(self):
        try:
            while True:
                f = self.q.get()
                if f is None:
                    break
                self.conn.sendall(f)
        except OSError:
            pass
        self.alive = False
        try:
            self.conn.shutdown(socket.SHUT_RDWR)
        except OSError:
            pass
        self.done.set()


# ---------- one recording being written ----------

class Recording:
    def __init__(self, path, seconds, info):
        self.path, self.stem = path, os.path.basename(path)[:-4]
        self.limit = int(seconds * dsp.AUDIO)
        self.frames = 0
        self.info = info
        self.started = time.time()
        self.w = wave.open(path, "wb")
        self.w.setnchannels(1)
        self.w.setsampwidth(2)
        self.w.setframerate(dsp.AUDIO)
        self.mu = threading.Lock()
        self.closed = False

    def write(self, pcm):
        with self.mu:
            if self.closed or self.frames >= self.limit:
                return
            part = pcm[: self.limit - self.frames]
            self.w.writeframesraw(part.astype("<i2").tobytes())
            self.frames += len(part)

    def full(self):
        return self.frames >= self.limit

    def close(self):
        with self.mu:
            if not self.closed:
                self.closed = True
                self.w.close()
        return round(self.frames / dsp.AUDIO, 1)


# ---------- the mover: Pi -> NAS ----------

class Mover:
    def __init__(self, st):
        self.st, self.c = st, st.c
        self.lp = os.path.join(self.c["CAPTURES"], ".lp")
        self.index_path = os.path.join(self.lp, "archive.json")
        self.kick_ev = threading.Event()
        self.nas_state = "unknown"
        self.nas_list = {}
        self.last_error = None
        self.last_run = None
        self.busy = set()                        # stems having a spectrogram made
        self.mu = threading.Lock()
        self.json_cache = {}

    def kick(self):
        self.kick_ev.set()

    def loop(self):
        while True:
            self.kick_ev.wait(self.c["MOVER_S"])
            self.kick_ev.clear()
            try:
                self.run_once()
            except Exception as e:          # the mover must never stop: report and try again later
                self.last_error = "%s: %s" % (e.__class__.__name__, e)
                log("mover: " + self.last_error)

    def index(self):
        try:
            with open(self.index_path) as f:
                return json.load(f)
        except (OSError, ValueError):
            return {}

    def save_index(self, idx):
        tmp = self.index_path + ".tmp"
        with open(tmp, "w") as f:
            json.dump(idx, f, indent=0, sort_keys=True)
        os.replace(tmp, self.index_path)

    def local_wavs(self):
        out = {}
        try:
            names = os.listdir(self.c["CAPTURES"])
        except OSError:
            return out
        for n in names:
            if not n.endswith(".wav"):
                continue
            stem, p = n[:-4], os.path.join(self.c["CAPTURES"], n)
            if stem_info(stem) and os.path.isfile(p) and not os.path.islink(p):
                out[stem] = p
        return out

    def nas_dir(self, stem):
        t = stem_info(stem)[1]
        return os.path.join(self.c["NAS"], "recordings", t.strftime("%Y"), t.strftime("%m"))

    def sidecars(self, stem):
        return [(os.path.join(self.lp, stem + ext), ext) for ext in (".json", ".spec.png")]

    def ensure_details(self, stem, wav):
        """A terminal recording gets the details file and spectrogram a Bridge one has."""
        js = os.path.join(self.lp, stem + ".json")
        if not os.path.exists(js):
            mhz, t = stem_info(stem)
            write_json(js, {"id": stem, "freq_hz": int(round(mhz * 1e6)), "mode": mode_of(stem), "source": "terminal",
                            "started": t.astimezone().isoformat(timespec="seconds"), "seconds": wav_seconds(wav)})
        png = os.path.join(self.lp, stem + ".spec.png")
        if not os.path.exists(png):
            self.st.spectrogram(stem, wav, wait=True)

    def copy_one(self, src, dst):
        """src to dst through dst.part, checked byte for byte. Never replaces a different file."""
        if os.path.exists(dst):
            if os.path.getsize(dst) == os.path.getsize(src) and sha256_file(dst) == sha256_file(src):
                return "same"
            return "conflict"
        part = dst + ".part"
        h = hashlib.sha256()
        with open(src, "rb") as a, open(part, "wb") as b:
            for chunk in iter(lambda: a.read(1 << 20), b""):
                h.update(chunk)
                b.write(chunk)
            b.flush()
            os.fsync(b.fileno())
        if sha256_file(part) != h.hexdigest():
            os.remove(part)
            raise OSError("copy of %s did not read back the same" % os.path.basename(src))
        os.rename(part, dst)
        return "copied"

    def nas_ok(self):
        root = self.c["NAS"]
        if not root or not os.path.isdir(root):
            self.nas_state = "absent" if not root or not os.path.exists(root) else "offline"
            return False
        rec = os.path.join(root, "recordings")
        try:
            os.makedirs(rec, exist_ok=True)
            probe = os.path.join(rec, ".probe-%d" % os.getpid())
            with open(probe, "w") as f:
                f.write("ok")
            os.remove(probe)
        except OSError:
            self.nas_state = "offline"
            return False
        self.nas_state = "ok"
        return True

    def run_once(self):
        self.last_run = now_iso()
        os.makedirs(self.lp, exist_ok=True)
        idx = self.index()
        local = self.local_wavs()
        current = self.st.recording_stem()
        settled = {s: p for s, p in local.items()
                   if s != current and time.time() - os.path.getmtime(p) > self.c["SETTLE_S"]}
        for s, p in settled.items():
            fix_wav_header(p)
            self.ensure_details(s, p)
        if self.nas_ok():
            for s, p in sorted(settled.items()):
                if s in idx:
                    continue
                d = self.nas_dir(s)
                os.makedirs(d, exist_ok=True)
                for side, ext in self.sidecars(s):
                    if os.path.exists(side):
                        self.copy_one(side, os.path.join(d, s + ext))
                r = self.copy_one(p, os.path.join(d, s + ".wav"))
                if r == "conflict":
                    self.last_error = "%s: a different file of that name is already on the NAS; left on the Pi" % s
                    log("mover: " + self.last_error)
                    continue
                idx[s] = {"nas": os.path.relpath(os.path.join(d, s + ".wav"), self.c["NAS"]), "at": now_iso(),
                          "bytes": os.path.getsize(p)}
                self.save_index(idx)
                log("mover: %s %s to the NAS" % (s, r))
            self.scan_nas()
        # the Pi's copy goes once it is safely on the NAS and older than the keep window
        for s, p in local.items():
            if s in idx and s != current:
                age_days = (datetime.datetime.now() - stem_info(s)[1]).total_seconds() / 86400
                if age_days >= self.c["KEEP_DAYS"]:
                    for f in [p] + [x for x, _ in self.sidecars(s)]:
                        try:
                            os.remove(f)
                        except FileNotFoundError:
                            pass
                    log("mover: %s removed from the Pi (on the NAS since %s)" % (s, idx[s]["at"]))

    def scan_nas(self):
        out = {}
        base = os.path.join(self.c["NAS"], "recordings")
        for y in sorted(os.listdir(base)):
            if not re.match(r"^\d{4}$", y):
                continue                       # #recycle and anything else not ours
            for m in sorted(os.listdir(os.path.join(base, y))):
                d = os.path.join(base, y, m)
                if not re.match(r"^\d{2}$", m) or not os.path.isdir(d):
                    continue
                names = set(os.listdir(d))
                for n in names:
                    if not n.endswith(".wav") or not stem_info(n[:-4]):
                        continue
                    s, p = n[:-4], os.path.join(d, n)
                    st = os.stat(p)
                    key = (p, st.st_size, st.st_mtime)
                    info = self.json_cache.get(key)
                    if info is None:
                        info = read_json(os.path.join(d, s + ".json")) or {}
                        info["seconds"] = info.get("seconds") or wav_seconds(p)
                        self.json_cache[key] = info
                    out[s] = {"path": p, "bytes": st.st_size, "spec": os.path.join(d, s + ".spec.png")
                              if s + ".spec.png" in names else None, "info": info}
        with self.mu:
            self.nas_list = out

    def waiting(self):
        idx = self.index()
        return sum(1 for s in self.local_wavs() if s not in idx)


def write_json(path, obj):
    tmp = path + ".tmp"
    with open(tmp, "w") as f:
        json.dump(obj, f, indent=1)
    os.replace(tmp, path)


def read_json(path):
    try:
        with open(path) as f:
            j = json.load(f)
        return j if isinstance(j, dict) else None
    except (OSError, ValueError):
        return None


# ---------- the station: state, lock, jobs ----------

class Station:
    def __init__(self, cfg):
        self.c = cfg
        with open(cfg["TOKEN_FILE"], "rb") as f:
            self.token = f.read().strip()
        if len(self.token) < 16:
            raise SystemExit("token in %s is too short (16 characters at least)" % cfg["TOKEN_FILE"])
        self.mu = threading.RLock()
        self.start_mu = threading.Lock()
        self.lp = os.path.join(cfg["CAPTURES"], ".lp")
        os.makedirs(self.lp, exist_ok=True)
        self.settings_path = os.path.join(self.lp, "sdrd.json")
        s = read_json(self.settings_path) or {}
        g = s.get("gain_db", read_gain_file(cfg["GAIN_FILE"]))
        self.set = {
            "freq_hz": s.get("freq_hz", 90100000),
            "mode": s.get("mode") if s.get("mode") in MODES else "wfm",
            "gain_db": dsp.snap_gain(g),
            "gains": dict({"wfm": dsp.snap_gain(g), "am": AM_GAIN}, **(s.get("gains") or {})),   # each mode keeps its own
            "squelch": bool(s.get("squelch", True)),
            "filters": bool(s.get("filters", False)),          # off by default: the whine went with rtl_fm (21 Dec)
            "tones": s.get("tones", dsp.parse_notch(dsp.DEFAULT_NOTCH)),
        }
        self.radio = self.lockfh = self.listener = self.rec = None
        self.what = None
        self.since = None
        self.starting = False
        self.err = None
        self.job = None
        self.job_cancel = False
        self.job_progress = 0.0
        self.job_result = None
        self.acc = None
        self.acc_ev = threading.Event()
        self.tone_buf = None
        self.meter = {"snr_db": None, "clip_pct": None, "level_dbfs": None}
        self.last_active = time.time()
        self.tickets = {}
        self.fails = []
        self.fail_mu = threading.Lock()
        self.mover = Mover(self)
        self.last_rec = None

    # --- the lock ---
    def lock_path(self):
        return os.path.join(self.c["LOCK_DIR"], "dongle.lock")

    def acquire(self, what):
        if fcntl is None or not os.path.isdir(self.c["LOCK_DIR"]):
            return {"who": "?", "what": "the lock folder %s is missing" % self.c["LOCK_DIR"]}
        fh = open(self.lock_path(), "a+")          # its own descriptor, never one inherited (P3)
        try:
            fcntl.flock(fh, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError:
            fh.close()
            return self.holder() or {"who": "?", "what": "?"}
        self.lockfh = fh
        self.write_holder(what)
        return None

    def write_holder(self, what):
        self.what = what
        try:
            write_json(os.path.join(self.c["LOCK_DIR"], "holder.json"),
                       {"who": "bridge", "what": what, "pid": os.getpid(), "since": self.since or now_iso()})
        except OSError:
            pass

    def release_lock(self):
        if self.lockfh:
            self.lockfh.close()
            self.lockfh = None
        self.what = None

    def holder(self):
        """Who holds the receiver if not us: {who, what, pid, since}, or None when it is free."""
        if self.lockfh:
            return {"who": "bridge", "what": self.what, "pid": os.getpid(), "since": self.since}
        lp = self.lock_path()
        if not os.path.exists(lp):
            return None
        pids = lock_holder_pids(lp)
        if pids is None and fcntl is not None:           # no /proc/locks: a quick try instead
            with open(lp, "a+") as fh:
                try:
                    fcntl.flock(fh, fcntl.LOCK_EX | fcntl.LOCK_NB)
                    pids = []
                except OSError:
                    pids = [0]
        if not pids:
            return None
        h = read_json(os.path.join(self.c["LOCK_DIR"], "holder.json")) or {}
        return {"who": h.get("who", "?"), "what": h.get("what", "?"), "pid": h.get("pid", pids[0]),
                "since": h.get("since")}

    # --- the receiver ---
    def ensure_running(self, what):
        with self.start_mu:
            with self.mu:
                if self.radio:
                    return None
            h = self.acquire(what)
            if h:
                return {"error": "busy", "holder": h}
            with self.mu:
                self.starting, self.since = True, now_iso()
            self.write_holder(what)
            r = Radio(self.c, self.on_block, self.on_fail)
            with self.mu:
                f0, g0, n0, m0, q0 = self.set["freq_hz"], self.set["gain_db"], self.notches(), self.set["mode"], self.set["squelch"]
            try:
                r.start(f0, g0, n0, m0, q0)
            except (RuntimeError, OSError) as e:
                r.stop()
                self.release_lock()
                with self.mu:
                    self.starting, self.err, self.since = False, str(e), None
                log("receiver: not started: %s" % e)
                return {"error": "receiver_failed", "detail": str(e)}
            with self.mu:
                self.radio, self.starting, self.err = r, False, None
                self.last_active = time.time()
                # A change made in the second or two the receiver took to start found no radio to tell (23 Dec: Bridge
                # said AM with the squelch on while the old station played through the FM decoder). Tell it now.
                try:
                    r.chain.squelch = self.set["squelch"]
                    if (self.set["freq_hz"], self.set["mode"]) != (f0, m0):
                        r.tune(self.set["freq_hz"], self.set["mode"])
                    if self.set["gain_db"] != g0:
                        r.set_gain(self.set["gain_db"])
                    if self.notches() != n0:
                        r.set_notches(self.notches())
                except OSError:
                    pass                               # it stopped already: on_fail says so
            log("receiver: on, %.3f MHz, %.1f dB (%s)" % (self.set["freq_hz"] / 1e6, self.set["gain_db"], what))
            return None

    def notches(self):
        return self.set["tones"] if self.set["filters"] else []

    def stop_receiver(self, reason):
        with self.mu:
            r, self.radio = self.radio, None
            lst, self.listener = self.listener, None
            self.job_cancel = True
        if lst:
            lst.close(reason)
        if self.rec:
            self.finish_record("receiver stopped")
        if r:
            r.stop()
            log("receiver: off (%s)" % reason)
        with self.mu:
            self.since = None
            self.meter = {"snr_db": None, "clip_pct": None, "level_dbfs": None}
        self.release_lock()

    def on_fail(self, radio, why):
        with self.mu:
            if radio is not self.radio:
                return
            self.err = why
        threading.Thread(target=self.stop_receiver, args=(why,), daemon=True).start()

    def on_block(self, radio, pcm, row, info):
        with self.mu:
            if radio is not self.radio:
                return
            lst, rec, acc, tb = self.listener, self.rec, self.acc, self.tone_buf
        lvl = float(np.sqrt(np.mean(pcm.astype(np.float64) ** 2)))
        clip = 100.0 * info["clipped"] / (2 * radio.chain.n)
        m = self.meter
        m["snr_db"] = round(info["snr_db"] if m["snr_db"] is None else 0.8 * m["snr_db"] + 0.2 * info["snr_db"], 1)
        m["clip_pct"] = round(clip, 3)
        m["level_dbfs"] = round(20 * np.log10(lvl / 32767 + 1e-9), 1)
        if rec:
            rec.write(pcm)
        if acc is not None:
            if acc["skip"] > 0:
                acc["skip"] -= 1
            else:
                acc["n"] += 1
                acc["snr"] += info["snr_db"]
                acc["clip"] += info["clipped"] / (2 * radio.chain.n)
                if acc["n"] >= acc["want"]:
                    self.acc_ev.set()
        if tb is not None and len(tb["blocks"]) < tb["want"]:
            tb["blocks"].append(np.array(radio.chain.last, np.float32))
            if len(tb["blocks"]) >= tb["want"]:
                tb["ev"].set()
        if lst:
            lst.put(ws_frame(0x2, b"\x01\x00" + row.tobytes() + pcm.astype("<i2").tobytes()))   # sound from byte 514: even, so Int16Array reads it in place

    # --- status ---
    def state(self):
        if self.rec:
            return "recording"
        if self.radio:
            return "live"
        if self.starting:
            return "starting"
        return "idle"

    def status(self):
        with self.mu:
            h = self.holder()
            st = self.state()
            if st == "idle" and h:
                st = "busy"
            rec = None
            if self.rec:
                rec = {"id": self.rec.stem, "elapsed_s": round(self.rec.frames / dsp.AUDIO, 1),
                       "seconds": round(self.rec.limit / dsp.AUDIO)}
            f = self.set["freq_hz"]
            return {
                "api": API, "state": st, "holder": h, "error": self.err,
                "freq_hz": f, "mode": self.set["mode"], "modes": list(MODES), "gain_db": self.set["gain_db"],
                "squelch": {"enabled": self.set["squelch"], "open": bool(self.radio and self.radio.chain and self.radio.chain.open)},
                "gain_index": dsp.GAINS.index(self.set["gain_db"]), "gains": dsp.GAINS,
                "filters": self.set["filters"], "tones": self.set["tones"],
                "listener": {"active": True, "since": self.listener.since} if self.listener else None,
                "recording": rec, "last_recording": self.last_rec,
                "job": self.job, "job_progress": round(self.job_progress, 2), "job_result": self.job_result,
                "meter": dict(self.meter),
                "view": {"lo_hz": f - dsp.OFFSET - RATE // 2, "hi_hz": f - dsp.OFFSET + RATE // 2, "bins": 512,
                         "station_bin": 256 + int(round(dsp.OFFSET / RATE * 512)), "rows_per_s": round(1 / BLOCK_S, 1)},
                "release_s": self.c["RELEASE_S"],
                "disk_free_gb": round(free_gb(self.c["CAPTURES"]) or 0, 1),
                "nas": {"state": self.mover.nas_state, "waiting": self.mover.waiting(),
                        "last_run": self.mover.last_run, "error": self.mover.last_error},
            }

    def recording_stem(self):
        r = self.rec
        return r.stem if r else None

    # --- settings ---
    def save_settings(self):
        try:
            write_json(self.settings_path, {k: self.set[k] for k in ("freq_hz", "mode", "gain_db", "gains", "squelch", "filters", "tones")})
        except OSError:
            pass

    def tune(self, body):
        f, mode = body.get("freq_hz"), body.get("mode", self.set["mode"])
        if not isinstance(f, int) or isinstance(f, bool) or not (dsp.FREQ_MIN * 1e6 <= f <= dsp.FREQ_MAX * 1e6):
            return 400, {"error": "freq_hz_24_to_1766_mhz"}
        if mode not in MODES:
            return 400, {"error": "mode_not_available", "modes": list(MODES)}
        with self.mu:
            if self.rec:
                return 409, {"error": "recording"}
            if mode != self.set["mode"] and self.job:
                return 409, {"error": "job_running", "job": self.job}
            regain = mode != self.set["mode"]
            self.set["freq_hz"], self.set["mode"] = f, mode
            self.set["gain_db"] = self.set["gains"][mode]
            self.last_active = time.time()
            self.meter["snr_db"] = None
            r = self.radio
        if r:
            r.tune(f, mode)
            if regain:
                r.set_gain(self.set["gain_db"])
        self.save_settings()
        return 200, self.status()

    def gain(self, body):
        i = body.get("index")
        if not isinstance(i, int) or isinstance(i, bool) or not (0 <= i < len(dsp.GAINS)):
            return 400, {"error": "index_0_to_28"}
        with self.mu:
            if self.job == "gain-find":
                return 409, {"error": "job_running", "job": self.job}
            self.set["gain_db"] = self.set["gains"][self.set["mode"]] = dsp.GAINS[i]
            self.last_active = time.time()
            r = self.radio
        if r:
            r.set_gain(dsp.GAINS[i])
        self.save_settings()
        return 200, self.status()

    def filters(self, body):
        on = body.get("enabled")
        if not isinstance(on, bool):
            return 400, {"error": "enabled_true_or_false"}
        with self.mu:
            self.set["filters"] = on
            r = self.radio
        if r:
            r.set_notches(self.notches())
        self.save_settings()
        return 200, self.status()

    def squelch(self, body):
        on = body.get("enabled")
        if not isinstance(on, bool):
            return 400, {"error": "enabled_true_or_false"}
        with self.mu:
            self.set["squelch"] = on
            r = self.radio
        if r and r.chain:
            r.chain.squelch = on
        self.save_settings()
        return 200, self.status()

    # --- jobs: find the best gain, measure the tones ---
    def start_job(self, name, fn):
        with self.mu:
            if self.job:
                return 409, {"error": "job_running", "job": self.job}
            if name == "gain-find" and self.rec:
                return 409, {"error": "recording"}
            if name == "gain-find" and self.set["mode"] != "wfm":
                return 409, {"error": "needs_steady_station"}      # airband comes and goes: nothing to compare
        e = self.ensure_running(name if not self.radio else self.what or name)
        if e:
            return 409 if e["error"] == "busy" else 503, e
        with self.mu:
            if self.job:
                return 409, {"error": "job_running", "job": self.job}
            self.job, self.job_progress, self.job_result, self.job_cancel = name, 0.0, None, False
        threading.Thread(target=self.run_job, args=(name, fn), daemon=True).start()
        return 202, self.status()

    def run_job(self, name, fn):
        try:
            res = fn()
        except Exception as e:     # a job's failure is reported, never kills the service
            res = {"error": "%s: %s" % (e.__class__.__name__, e)}
        with self.mu:
            self.job_result = dict(res, job=name, at=now_iso())
            self.job, self.acc, self.tone_buf = None, None, None
            self.last_active = time.time()
        log("%s: %s" % (name, json.dumps(res)[:300]))

    def measure(self, skip, want):
        self.acc_ev.clear()
        with self.mu:
            self.acc = {"skip": skip, "want": want, "n": 0, "snr": 0.0, "clip": 0.0}
        self.acc_ev.wait(timeout=(skip + want) * BLOCK_S * 4 + 3)
        with self.mu:
            a, self.acc = self.acc, None
        if not a or not a["n"]:
            raise RuntimeError("the receiver sent nothing to measure")
        return a["snr"] / a["n"], a["clip"] / a["n"]

    def gain_find(self):
        rows = []
        for k, i in enumerate(FIND_STEPS):
            with self.mu:
                r = self.radio
            if self.job_cancel or not r:
                return {"error": "stopped"}
            r.set_gain(dsp.GAINS[i])
            snr, clip = self.measure(self.c["FIND_SKIP"], self.c["FIND_BLOCKS"])
            rows.append((dsp.GAINS[i], round(snr, 1), clip))
            self.job_progress = (k + 1) / len(FIND_STEPS)
        best = choose_gain(rows)
        with self.mu:
            self.set["gain_db"] = self.set["gains"]["wfm"] = best
            r = self.radio
        if r:
            r.set_gain(best)
        self.save_settings()
        saved = False
        try:
            with open(self.c["GAIN_FILE"], "w") as f:     # in place: the service may write this one file
                f.write("%g\n" % best)
            saved = True
        except OSError:
            pass
        return {"best_db": best, "saved_to_terminal": saved,
                "rows": [{"gain_db": g, "snr_db": s, "clip_pct": round(100 * c, 4)} for g, s, c in rows]}

    def tones_measure(self):
        ev = threading.Event()
        want = int(round(3.0 / BLOCK_S))
        with self.mu:
            self.tone_buf = {"want": want, "blocks": [], "ev": ev}
        ev.wait(timeout=want * BLOCK_S * 4 + 3)
        with self.mu:
            tb, self.tone_buf = self.tone_buf, None
        if not tb or len(tb["blocks"]) < want // 2:
            raise RuntimeError("the receiver sent too little audio to measure")
        found = find_tones(np.concatenate(tb["blocks"]))
        with self.mu:
            if found:
                self.set["tones"] = found
            r = self.radio
        if found:
            self.save_settings()
            if r and self.set["filters"]:
                r.set_notches(self.notches())
        return {"tones": found, "kept": self.set["tones"], "filters": self.set["filters"]}

    # --- recordings ---
    def record_start(self, body):
        s = body.get("seconds")
        if not isinstance(s, int) or isinstance(s, bool) or not (10 <= s <= 3600):
            return 400, {"error": "seconds_10_to_3600"}
        fg = free_gb(self.c["CAPTURES"])
        if fg is not None and fg < self.c["MIN_FREE_GB"]:
            return 507, {"error": "low_disk", "free_gb": round(fg, 1), "min_gb": self.c["MIN_FREE_GB"]}
        with self.mu:
            if self.rec:
                return 409, {"error": "already_recording", "id": self.rec.stem}
            if self.job == "gain-find":
                return 409, {"error": "job_running", "job": self.job}
        e = self.ensure_running("record")
        if e:
            return 409 if e["error"] == "busy" else 503, e
        with self.mu:
            if self.rec:
                return 409, {"error": "already_recording", "id": self.rec.stem}
            f = self.set["freq_hz"]
            stamp = datetime.datetime.now().strftime("%Y%m%d_%H%M%S")
            am = "_am" if self.set["mode"] == "am" else ""
            stem = "fm_%.10g_%s%s" % (f / 1e6, stamp, am)
            k = 2
            while os.path.exists(os.path.join(self.c["CAPTURES"], stem + ".wav")):
                stem = "fm_%.10g_%s%s%d" % (f / 1e6, stamp, am or "_", k)
                k += 1
            info = {"id": stem, "freq_hz": f, "mode": self.set["mode"], "gain_db": self.set["gain_db"],
                    "filters": self.set["filters"], "tones": self.notches(), "source": "bridge",
                    "started": now_iso(), "seconds": s}
            self.rec = Recording(os.path.join(self.c["CAPTURES"], stem + ".wav"), s, info)
            self.write_holder("record")
            write_json(os.path.join(self.lp, stem + ".json"), info)
        log("record: %s for %d s" % (stem, s))
        return 201, self.status()

    def finish_record(self, why="done"):
        with self.mu:
            rec, self.rec = self.rec, None
            if not rec:
                return
            self.last_active = time.time()
            if self.radio:
                self.write_holder("listen" if self.listener else "standby")   # held until the release, nobody using it
        secs = rec.close()
        info = dict(rec.info, seconds=secs, ended=now_iso(), ended_by=why, snr_db=self.meter["snr_db"])
        write_json(os.path.join(self.lp, rec.stem + ".json"), info)
        latest = os.path.join(self.c["CAPTURES"], "latest.wav")
        tmp = latest + ".new"
        try:
            if os.path.lexists(tmp):
                os.remove(tmp)
            os.symlink(rec.path, tmp)
            os.replace(tmp, latest)
        except OSError:
            pass
        with self.mu:
            self.last_rec = {"id": rec.stem, "seconds": secs, "ended_by": why}
        log("record: %s finished, %.1f s (%s)" % (rec.stem, secs, why))
        self.spectrogram(rec.stem, rec.path, wait=False)

    def spectrogram(self, stem, wav, wait):
        sox = self.c["SOX"]
        if not os.path.exists(sox):
            return

        def make():
            out = os.path.join(self.lp, stem + ".spec.png")
            with self.mover.mu:
                if stem in self.mover.busy:
                    return
                self.mover.busy.add(stem)
            try:
                subprocess.run(["nice", "-n", "10", sox, wav, "-n", "spectrogram", "-x", "1200", "-y", "513",
                                "-t", stem, "-o", out + ".tmp.png"], stdin=subprocess.DEVNULL,
                               stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=300, check=False)
                if os.path.exists(out + ".tmp.png"):
                    os.replace(out + ".tmp.png", out)
            except (OSError, subprocess.SubprocessError):
                pass
            finally:
                with self.mover.mu:
                    self.mover.busy.discard(stem)
        if wait:
            make()
        else:
            threading.Thread(target=make, daemon=True).start()

    def recordings(self):
        out = {}
        idx = self.mover.index()
        cur = self.recording_stem()
        for s, p in self.mover.local_wavs().items():
            if s == cur:
                continue
            mhz, t = stem_info(s)
            info = read_json(os.path.join(self.lp, s + ".json")) or {}
            out[s] = {"id": s, "freq_hz": info.get("freq_hz", int(round(mhz * 1e6))),
                      "started": info.get("started", t.astimezone().isoformat(timespec="seconds")),
                      "seconds": wav_seconds(p), "bytes": os.path.getsize(p), "mode": mode_of(s, info),
                      "source": info.get("source", "terminal"), "where": "both" if s in idx else "pi",
                      "spectrogram": os.path.exists(os.path.join(self.lp, s + ".spec.png"))}
        with self.mover.mu:
            nas = dict(self.mover.nas_list)
        for s, n in nas.items():
            if s in out:
                out[s]["where"] = "both"
                continue
            mhz, t = stem_info(s)
            i = n["info"]
            out[s] = {"id": s, "freq_hz": i.get("freq_hz", int(round(mhz * 1e6))),
                      "started": i.get("started", t.astimezone().isoformat(timespec="seconds")),
                      "seconds": i.get("seconds"), "bytes": n["bytes"], "mode": mode_of(s, i), "source": i.get("source", "terminal"),
                      "where": "nas", "spectrogram": bool(n["spec"])}
        rows = sorted(out.values(), key=lambda r: r["id"].split("_", 2)[2], reverse=True)[:300]
        return {"recordings": rows, "nas": self.mover.nas_state}

    def find_file(self, stem, kind):
        """The path of a recording's audio or spectrogram, the Pi's copy first. Only names from our own lists."""
        if not stem_info(stem):
            return None
        if kind == "audio":
            p = os.path.join(self.c["CAPTURES"], stem + ".wav")
            if stem != self.recording_stem() and os.path.isfile(p) and not os.path.islink(p):
                return p
        else:
            p = os.path.join(self.lp, stem + ".spec.png")
            if os.path.isfile(p):
                return p
        with self.mover.mu:
            n = self.mover.nas_list.get(stem)
        if not n:
            return None
        return n["path"] if kind == "audio" else n["spec"]

    # --- tickets and the token ---
    def ticket(self, purpose, rec_id=None):
        now = time.time()
        with self.mu:
            self.tickets = {k: v for k, v in self.tickets.items() if v["exp"] > now}
            if len(self.tickets) > 64:
                return None
            t = secrets.token_urlsafe(24)
            self.tickets[t] = {"purpose": purpose, "id": rec_id,
                               "exp": now + (LIVE_TICKET_S if purpose == "live" else AUDIO_TICKET_S)}
            return t

    def use_ticket(self, t, purpose, rec_id=None):
        if not isinstance(t, str):
            return False
        with self.mu:
            v = self.tickets.get(t)
            if not v or v["exp"] < time.time() or v["purpose"] != purpose or v["id"] != rec_id:
                return False
            if purpose == "live":
                del self.tickets[t]           # one socket per ticket
            return True

    def auth_ok(self, header):
        with self.fail_mu:
            now = time.time()
            self.fails = [t for t in self.fails if now - t < 60]
            if len(self.fails) >= 10:
                return None
        ok = isinstance(header, str) and header.startswith("Bearer ") and \
            hmac.compare_digest(header[7:].strip().encode(), self.token)
        if not ok:
            with self.fail_mu:
                self.fails.append(time.time())
        return ok

    # --- the clock: recordings end, the receiver is released, the listener hears the status ---
    def tick_loop(self):
        n = 0
        while True:
            time.sleep(0.5)
            n += 1
            try:
                self.tick(n)
            except Exception as e:     # never let the clock stop
                log("tick: %s: %s" % (e.__class__.__name__, e))

    def tick(self, n):
        rec = self.rec
        if rec and rec.full():
            self.finish_record("done")
        elif rec and n % 20 == 0:
            fg = free_gb(self.c["CAPTURES"])
            if fg is not None and fg < self.c["MIN_FREE_GB"] / 2:
                self.finish_record("low disk")
        with self.mu:
            idle = (self.radio and not self.listener and not self.rec and not self.job
                    and time.time() - self.last_active > self.c["RELEASE_S"])
            lst = self.listener
        if idle:
            self.stop_receiver("idle")
        if lst and n % 2 == 0:
            if not lst.alive:
                with self.mu:
                    if self.listener is lst:
                        self.listener = None
                        self.last_active = time.time()
            else:
                lst.text(dict(self.status(), type="status"))

    # --- the live socket ---
    def live(self, conn, rfile):
        e = self.ensure_running("listen")
        lst = Listener(conn)
        if e:
            lst.text(dict(e, type="refused"))
            lst.close("refused")
            lst.done.wait(3)               # the reason is sent before the connection ends
            return
        with self.mu:
            old, self.listener = self.listener, lst
            self.last_active = time.time()
            if not self.rec and not self.job:
                self.write_holder("listen")
        if old:
            old.close("moved")
        lst.text(dict(self.status(), type="status"))
        try:
            while lst.alive:
                fr = ws_read(rfile)
                if fr is None or fr[0] == 0x8:
                    break
                if fr[0] == 0x9:
                    lst.put(ws_frame(0xA, fr[1]))
        except (OSError, ValueError, struct.error):
            pass
        finally:
            with self.mu:
                if self.listener is lst:
                    self.listener = None
                    self.last_active = time.time()
            lst.close("closed")
            lst.done.wait(3)

    def listen_stop(self):
        with self.mu:
            lst, self.listener = self.listener, None
            self.last_active = time.time()
        if lst:
            lst.close("stopped")
        return 200, self.status()

    def release(self):
        with self.mu:
            if self.rec:
                return 409, {"error": "recording", "id": self.rec.stem}
            if not self.radio:
                return 200, self.status()
        self.stop_receiver("released")
        return 200, self.status()


# ---------- HTTP ----------

def handler_for(st):
    class H(BaseHTTPRequestHandler):
        server_version = "listening-post-sdr"
        sys_version = ""
        timeout = 15
        protocol_version = "HTTP/1.1"

        def log_message(self, fmt, *args):     # quiet: no tokens, tickets or bodies in the journal
            pass

        def cors(self):
            o = self.headers.get("Origin")
            if o and o in st.c["ORIGINS"]:
                self.send_header("Access-Control-Allow-Origin", o)
                self.send_header("Vary", "Origin")

        def reply(self, code, obj):
            body = json.dumps(obj, separators=(",", ":")).encode()
            self.send_response(code)
            self.cors()
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            if self.close_connection:
                self.send_header("Connection", "close")   # the unread body must not be taken for a request
            self.end_headers()
            self.wfile.write(body)

        def do_OPTIONS(self):
            self.send_response(204)
            self.cors()
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type, Range")
            self.send_header("Access-Control-Max-Age", "600")
            self.send_header("Content-Length", "0")
            self.end_headers()

        def gate(self):
            ok = st.auth_ok(self.headers.get("Authorization"))
            if ok is None:
                self.reply(429, {"error": "too_many_tries"})
                return False
            if not ok:
                self.reply(401, {"error": "unauthorized"})
                return False
            return True

        def origin_ok(self):
            o = self.headers.get("Origin")
            return not o or o in st.c["ORIGINS"]

        def do_GET(self):
            u = urlparse(self.path)
            q = parse_qs(u.query)
            if u.path == PREFIX + "live":
                return self.live(q)
            m = REC_RE.match(u.path)
            if m and m.group(2) == "audio":
                return self.audio(m.group(1), q)
            if u.path not in (PREFIX + "status", PREFIX + "recordings") and not m:
                return self.reply(404, {"error": "not_found"})
            if not self.gate():
                return
            if u.path == PREFIX + "status":
                return self.reply(200, st.status())
            if u.path == PREFIX + "recordings":
                return self.reply(200, st.recordings())
            p = st.find_file(m.group(1), "spec")
            if not p:
                return self.reply(404, {"error": "no_spectrogram"})
            return self.send_file(p, "image/png")

        def live(self, q):
            if not self.origin_ok():
                return self.reply(403, {"error": "origin"})
            if (self.headers.get("Upgrade") or "").lower() != "websocket" or not self.headers.get("Sec-WebSocket-Key"):
                return self.reply(400, {"error": "websocket_only"})
            if not st.use_ticket((q.get("ticket") or [None])[0], "live"):
                return self.reply(401, {"error": "ticket"})
            self.send_response(101)
            self.send_header("Upgrade", "websocket")
            self.send_header("Connection", "Upgrade")
            self.send_header("Sec-WebSocket-Accept", ws_accept(self.headers["Sec-WebSocket-Key"].strip()))
            self.end_headers()
            self.wfile.flush()
            self.connection.settimeout(None)
            self.close_connection = True
            st.live(self.connection, self.rfile)

        def audio(self, stem, q):
            if not st.use_ticket((q.get("ticket") or [None])[0], "audio", stem):
                return self.reply(401, {"error": "ticket"})
            p = st.find_file(stem, "audio")
            if not p:
                return self.reply(404, {"error": "no_recording"})
            return self.send_file(p, "audio/wav")

        def send_file(self, path, ctype):
            try:
                f = open(path, "rb")
            except OSError:
                return self.reply(404, {"error": "unreadable"})
            with f:
                size = os.fstat(f.fileno()).st_size
                start, end = 0, size - 1
                m = re.match(r"^bytes=(\d*)-(\d*)$", self.headers.get("Range") or "")
                code = 200
                if m and (m.group(1) or m.group(2)):
                    if m.group(1):
                        start = int(m.group(1))
                        end = min(int(m.group(2)), size - 1) if m.group(2) else size - 1
                    else:
                        start = max(0, size - int(m.group(2)))
                    if start > end or start >= size:
                        self.send_response(416)
                        self.cors()
                        self.send_header("Content-Range", "bytes */%d" % size)
                        self.send_header("Content-Length", "0")
                        self.end_headers()
                        return
                    code = 206
                self.send_response(code)
                self.cors()
                self.send_header("Content-Type", ctype)
                self.send_header("Accept-Ranges", "bytes")
                self.send_header("Cache-Control", "private, max-age=300")
                if code == 206:
                    self.send_header("Content-Range", "bytes %d-%d/%d" % (start, end, size))
                self.send_header("Content-Length", str(end - start + 1))
                self.end_headers()
                f.seek(start)
                left = end - start + 1
                while left > 0:
                    chunk = f.read(min(1 << 16, left))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    left -= len(chunk)

        POSTS = ("session", "tune", "gain", "gain/find", "filters", "squelch", "tones/measure", "listen/stop", "release",
                 "record/start", "record/stop")

        def do_POST(self):
            u = urlparse(self.path)
            name = u.path[len(PREFIX):] if u.path.startswith(PREFIX) else None
            try:
                size = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                size = -1
            if size < 0 or size > MAX_BODY:
                self.close_connection = True
                return self.reply(413, {"error": "too_large", "max": MAX_BODY})
            raw = self.rfile.read(size) if size else b""      # read first, so no answer leaves a body unread
            if name not in self.POSTS:
                return self.reply(404, {"error": "not_found"})
            if not self.gate():
                return
            try:
                body = json.loads(raw.decode("utf-8")) if raw else {}
                if not isinstance(body, dict):
                    raise ValueError
            except ValueError:
                return self.reply(400, {"error": "bad_json"})
            if name == "session":
                purpose = body.get("purpose", "live")
                if purpose == "live":
                    h = st.holder()
                    if h and h.get("who") != "bridge":
                        return self.reply(409, {"error": "busy", "holder": h})
                    t = st.ticket("live")
                elif purpose == "audio":
                    rid = body.get("id")
                    if not isinstance(rid, str) or not st.find_file(rid, "audio"):
                        return self.reply(404, {"error": "no_recording"})
                    t = st.ticket("audio", rid)
                else:
                    return self.reply(400, {"error": "purpose_live_or_audio"})
                if not t:
                    return self.reply(429, {"error": "too_many_tickets"})
                return self.reply(201, {"ticket": t, "expires_s": LIVE_TICKET_S if purpose == "live" else AUDIO_TICKET_S})
            code, obj = {
                "tune": lambda: st.tune(body),
                "gain": lambda: st.gain(body),
                "filters": lambda: st.filters(body),
                "squelch": lambda: st.squelch(body),
                "gain/find": lambda: st.start_job("gain-find", st.gain_find),
                "tones/measure": lambda: st.start_job("tones", st.tones_measure),
                "listen/stop": st.listen_stop,
                "release": st.release,
                "record/start": lambda: st.record_start(body),
                "record/stop": lambda: (st.finish_record("stopped") if st.rec else None, (200, st.status()))[1],
            }[name]()
            return self.reply(code, obj)
    return H


class Server(ThreadingHTTPServer):
    daemon_threads = True

    def handle_error(self, request, client_address):
        e = sys.exc_info()[1]
        if isinstance(e, (ConnectionError, TimeoutError, BrokenPipeError)):
            return                       # a browser that went away: nothing to report
        log("request failed: %s: %s" % (e.__class__.__name__, e))


def serve():
    cfg = config()
    st = Station(cfg)
    srv = Server((cfg["BIND"], cfg["PORT"]), handler_for(st))
    threading.Thread(target=st.tick_loop, name="tick", daemon=True).start()
    threading.Thread(target=st.mover.loop, name="mover", daemon=True).start()
    st.mover.kick()

    def stop(signum, frame):
        threading.Thread(target=srv.shutdown, daemon=True).start()
    pysig.signal(pysig.SIGTERM, stop)
    pysig.signal(pysig.SIGINT, stop)
    log("listening-post sdr API %s on %s:%d" % (API, cfg["BIND"], cfg["PORT"]))
    try:
        srv.serve_forever()
    finally:
        st.stop_receiver("service stopping")
        log("listening-post sdr API stopped")


# ---------- self-test (python3 sdrd.py --selftest) ----------

def selftest():
    assert ws_accept("dGhlIHNhbXBsZSBub25jZQ==") == "s3pPLMBiTxaQ9kYGzzhZRbK+xOo="   # RFC 6455's example
    assert ws_frame(0x1, b"hi") == b"\x81\x02hi"
    assert ws_frame(0x2, b"x" * 300)[:4] == b"\x82\x7e\x01\x2c"
    assert ws_frame(0x2, b"x" * 70000)[:2] == b"\x82\x7f"
    import io
    mask = b"\x01\x02\x03\x04"
    msg = b"ping!"
    fr = bytes([0x89, 0x80 | len(msg)]) + mask + bytes(b ^ mask[i % 4] for i, b in enumerate(msg))
    assert ws_read(io.BytesIO(fr)) == (0x9, b"ping!")
    assert ws_read(io.BytesIO(b"")) is None
    try:
        ws_read(io.BytesIO(bytes([0x82, 0xFE]) + struct.pack(">H", 5000) + mask))
        raise AssertionError("took a 5,000-byte frame")
    except ValueError:
        pass
    assert stem_info("fm_90.1_20261221_100348") == (90.1, datetime.datetime(2026, 12, 21, 10, 3, 48))
    assert stem_info("fm_1090_20261221_100348_2")[0] == 1090.0
    for bad in ("fm_90.1_20261321_100348", "../fm_90.1_20261221_100348", "fm_90.1_20261221_100348.wav",
                "latest", "fm_90.1_20261221_100348_UP", "fm_x_20261221_100348"):
        assert stem_info(bad) is None, bad
    assert not REC_RE.match(PREFIX + "recordings/../etc/audio")
    a = "fm_118.325_20261222_100348"
    assert stem_info(a + "_am")[0] == 118.325 and stem_info(a + "_am2")[0] == 118.325
    assert [mode_of(a), mode_of(a + "_2", {"mode": "am"}), mode_of(a + "_am", {"mode": "wfm"}), mode_of(a + "_am2"),
            mode_of(a + "_nfmg40", {"mode": "wfm"}), mode_of(a + "_nfm")] == ["wfm", "am", "am", "am", "nfm", "nfm"]
    assert REC_RE.match(PREFIX + "recordings/fm_90.1_20261221_100348/spectrogram.png")
    locks = ("1: FLOCK  ADVISORY  WRITE 4242 b3:02:555 0 EOF\n"
             "1: -> FLOCK  ADVISORY  WRITE 4343 b3:02:555 0 EOF\n"
             "2: POSIX  ADVISORY  WRITE 99 b3:02:555 0 EOF\n3: FLOCK  ADVISORY  WRITE 77 b3:02:556 0 EOF\n")
    with tempfile.TemporaryDirectory() as d:
        lp = os.path.join(d, "dongle.lock")
        open(lp, "w").close()
        ino = os.stat(lp).st_ino
        assert lock_holder_pids(lp, locks.replace(":555 ", ":%d " % ino)) == [4242]
        assert lock_holder_pids(lp, "") == []
        assert lock_holder_pids(os.path.join(d, "none"), locks) is None
        # a recording cut off before its header was finished
        p = os.path.join(d, "fm_90.1_20261221_100348.wav")
        w = wave.open(p, "wb")
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(48000)
        w.writeframesraw(b"\0\0" * 4800)
        w._file.flush()
        with open(p, "r+b") as f:
            f.seek(40)
            f.write(b"\0\0\0\0")
        assert fix_wav_header(p) and not fix_wav_header(p)
        assert wav_seconds(p) == 0.1, wav_seconds(p)
    assert choose_gain([(0.9, 20, 0), (8.7, 39.5, 0), (12.5, 40, 0), (28.0, 41, 0.01)]) == 8.7
    assert choose_gain([(0.9, 10, 0.2), (8.7, 30, 0.5)]) == 0.9
    first = [(0.9, 32.0, 0), (2.7, 35.8, 0), (7.7, 38.9, 0), (8.7, 38.6, 0), (12.5, 39.5, 0), (14.4, 38.8, 0),
             (16.6, 40.9, 0), (19.7, 39.8, 0.128), (22.9, 42.3, 0.476), (44.5, 36.2, 0.544)]   # his antenna, 21 Dec
    assert choose_gain(first) == 7.7, choose_gain(first)           # not 16.6: the step above it overloads
    assert choose_gain([(0.9, 20, 0), (8.7, 30, 0), (44.5, 31, 0)]) == 8.7   # the top step, nothing above it
    assert choose_gain([(0.9, 20, 0), (8.7, 30, 0.01)]) == 0.9      # only one clean step, no headroom: still it
    t = np.arange(48000 * 3) / 48000
    rng = np.random.default_rng(1)
    x = 0.05 * rng.standard_normal(len(t)) + 0.02 * np.sin(2 * np.pi * 4000 * t) + 0.02 * np.sin(2 * np.pi * 6000 * t)
    got = find_tones(x)
    assert len(got) == 2 and abs(got[0] - 4000) < 10 and abs(got[1] - 6000) < 10, got
    assert find_tones(0.05 * rng.standard_normal(len(t))) == []
    # a chirp (music-like, moving) is not a steady tone
    chirp = 0.05 * rng.standard_normal(len(t)) + 0.05 * np.sin(2 * np.pi * (1000 + 1000 * t) * t)
    assert all(abs(f - 4000) > 10 for f in find_tones(chirp))
    print("sdrd selftest: ok")
    return 0


if __name__ == "__main__":
    if "--selftest" in sys.argv:
        sys.exit(selftest())
    serve()
