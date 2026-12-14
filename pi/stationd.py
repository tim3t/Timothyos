#!/usr/bin/env python3
"""LISTENING POST station API (v1, Bridge 2.111).

A small HTTP service on the Raspberry Pi that Bridge reads through Tailscale (`tailscale serve` gives it an
https address and hands each request to this service on 127.0.0.1). Python's standard library only.

Rules it keeps:
- A fixed list of routes. Nothing here runs a shell, and no request can name a command, a file or a path.
  The one program it starts is `vcgencmd get_throttled`, with that fixed argument list.
- Every request needs the token (Authorization: Bearer ...), compared in constant time, never logged.
- Only the origins in ORIGINS may call it from a web page (CORS).
- It never waits on the internet while answering: the band report (hamqsl.com) and the ISS position
  (wheretheiss.at) are read in the background and served from the last copy, with its age.
- The station's coordinates stay in the config file on the Pi; answers carry only range and elevation.

Config: /etc/listening-post/station.conf (KEY=value lines; STATION_CONF overrides the path).
Token:  /etc/listening-post/token (STATION_TOKEN_FILE overrides the path).
Self-test (no Pi needed): python3 stationd.py --selftest
"""
import datetime
import hmac
import json
import math
import os
import re
import socket
import subprocess
import sys
import threading
import time
import urllib.request
import xml.etree.ElementTree as ET
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

API = "1.0"
DEFAULTS = {
    "PORT": "8765",
    "BIND": "127.0.0.1",
    "ORIGINS": "https://tim3t.github.io",
    "LOG_FILE": os.path.expanduser("~/captains_log.txt"),
    "LED": "/sys/class/leds/ACT",
    "LED_DARK": "1",              # the Pi 5's ACT light is inverted: brightness 1 is dark, 0 is lit
    "LIGHTS_ON_TRIGGER": "mmc0",  # what "lights on" gives back to the light (its shipped activity blink)
    "THERMAL": "/sys/class/thermal/thermal_zone0/temp",
    "VCGENCMD": "/usr/bin/vcgencmd",
    "BANDS_URL": "https://www.hamqsl.com/solarxml.php",
    "ISS_URL": "https://api.wheretheiss.at/v1/satellites/25544",
    "LAT": "", "LON": "", "ALT_M": "0",
    "NAME": "",
}
BANDS_TTL, ISS_TTL, FETCH_S, MAX_BODY, LOG_MAX = 1800, 20, 6, 1024, 280
BEACON_S = 15
LOG_RE = re.compile(r"^Stardate (\d{4}\.\d{3}) (\d{2}:\d{2}) \| (.*)$")


def load_conf(path):
    c = dict(DEFAULTS)
    try:
        with open(path, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                k, v = k.strip().upper(), v.strip().strip('"').strip("'")
                if k in DEFAULTS:
                    c[k] = v
    except FileNotFoundError:
        pass
    c["LOG_FILE"] = os.path.expanduser(c["LOG_FILE"])
    return c


def read(path, limit=4096):
    try:
        with open(path, encoding="utf-8", errors="replace") as f:
            return f.read(limit)
    except OSError:
        return None


# ---------- vital signs ----------
def vitals(c):
    out = {"uptime_s": None, "cpu_c": None, "mem_used_mb": None, "mem_total_mb": None, "disk_used_gb": None, "disk_total_gb": None, "ip": None, "load": None}
    up = read("/proc/uptime")
    if up:
        out["uptime_s"] = int(float(up.split()[0]))
    t = read(c["THERMAL"])
    if t and t.strip().lstrip("-").isdigit():
        out["cpu_c"] = round(int(t.strip()) / 1000, 1)
    mi = read("/proc/meminfo", 8192)
    if mi:
        kv = dict((m.group(1), int(m.group(2))) for m in re.finditer(r"^(\w+):\s+(\d+) kB", mi, re.M))
        if "MemTotal" in kv and "MemAvailable" in kv:
            out["mem_total_mb"] = kv["MemTotal"] // 1024
            out["mem_used_mb"] = (kv["MemTotal"] - kv["MemAvailable"]) // 1024
    try:
        s = os.statvfs("/")
        out["disk_total_gb"] = round(s.f_blocks * s.f_frsize / 1e9, 1)
        out["disk_used_gb"] = round((s.f_blocks - s.f_bfree) * s.f_frsize / 1e9, 1)
    except OSError:
        pass
    la = read("/proc/loadavg")
    if la:
        out["load"] = [float(x) for x in la.split()[:3]]
    try:  # the address the Pi would use to reach the world; a UDP "connect" sends nothing
        k = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        k.settimeout(0.2)
        k.connect(("192.0.2.1", 9))
        out["ip"] = k.getsockname()[0]
        k.close()
    except OSError:
        pass
    return out


# ---------- power ----------
FLAGS = [(0, "under-voltage"), (1, "CPU speed capped"), (2, "throttled"), (3, "temperature limit")]


def power_from(raw):
    try:
        v = int(raw, 16)
    except (TypeError, ValueError):
        return {"raw": raw, "now": [], "since_boot": [], "summary": "Power status unknown (vcgencmd gave no answer)."}
    now = [n for b, n in FLAGS if v >> b & 1]
    past = [n for b, n in FLAGS if v >> (b + 16) & 1]
    if not now and not past:
        s = "Healthy. No under-voltage or throttling now, none since boot."
    elif now:
        s = "Attention: " + ", ".join(now) + " now." + (" Since boot: " + ", ".join(past) + "." if past else "")
    else:
        s = "Healthy now. Since boot: " + ", ".join(past) + "."
    return {"raw": raw, "now": now, "since_boot": past, "summary": s}


def power(c):
    try:
        r = subprocess.run([c["VCGENCMD"], "get_throttled"], capture_output=True, text=True, timeout=2, check=False)
        m = re.search(r"throttled=(0x[0-9a-fA-F]+)", r.stdout or "")
        return power_from(m.group(1) if m else None)
    except (OSError, subprocess.SubprocessError):
        return power_from(None)


# ---------- copies of outside reports, read in the background ----------
class Cache:
    def __init__(self, ttl, fetch):
        self.ttl, self.fetch, self.data, self.at, self.err, self.busy = ttl, fetch, None, 0.0, "", False
        self.lock = threading.Lock()

    def get(self):
        """The last copy (or None), and a background read when it is old. Never waits."""
        with self.lock:
            stale = time.time() - self.at > self.ttl
            if stale and not self.busy:
                self.busy = True
                threading.Thread(target=self._run, daemon=True).start()
            if self.data is None:
                return None, None, self.err
            return self.data, int(time.time() - self.at), self.err

    def _run(self):
        try:
            d = self.fetch()
            with self.lock:
                self.data, self.at, self.err = d, time.time(), ""
        except Exception as e:  # any failure keeps the last copy
            with self.lock:
                self.err = type(e).__name__
        finally:
            with self.lock:
                self.busy = False


def fetch_url(url, limit=65536):
    req = urllib.request.Request(url, headers={"User-Agent": "listening-post-station/" + API})
    with urllib.request.urlopen(req, timeout=FETCH_S) as r:
        return r.read(limit + 1)[:limit]


def parse_bands(xml_bytes):
    root = ET.fromstring(xml_bytes)
    sd = root.find("solardata") if root.tag != "solardata" else root
    if sd is None:
        raise ValueError("no solardata")

    def num(tag):
        t = (sd.findtext(tag) or "").strip()
        try:
            return int(float(t))
        except ValueError:
            return None
    rows = {}
    for b in sd.findall("calculatedconditions/band"):
        name, when = b.get("name", ""), b.get("time", "")
        if name and when in ("day", "night"):
            rows.setdefault(name, {"band": name})[when] = (b.text or "").strip()
    return {"sfi": num("solarflux"), "ssn": num("sunspots"), "k": num("kindex"), "a": num("aindex"),
            "updated": (sd.findtext("updated") or "").strip(), "rows": list(rows.values()), "source": "hamqsl.com"}


def look(lat, lon, alt_m, slat, slon, salt_km):
    """Range (km) and elevation (degrees) from the station to a satellite, on a round Earth."""
    R = 6371.0

    def xyz(la, lo, r):
        la, lo = math.radians(la), math.radians(lo)
        return (r * math.cos(la) * math.cos(lo), r * math.cos(la) * math.sin(lo), r * math.sin(la))
    o = xyz(lat, lon, R + alt_m / 1000.0)
    s = xyz(slat, slon, R + salt_km)
    d = tuple(s[i] - o[i] for i in range(3))
    rng = math.sqrt(sum(x * x for x in d))
    n = math.sqrt(sum(x * x for x in o))
    up = sum(d[i] * o[i] / n for i in range(3)) / rng
    return round(rng), round(math.degrees(math.asin(max(-1.0, min(1.0, up)))), 1)


def parse_iss(body):
    j = json.loads(body)
    return {"lat": float(j["latitude"]), "lon": float(j["longitude"]), "altitude_km": round(float(j["altitude"])),
            "speed_kmh": round(float(j["velocity"])), "daylight": j.get("visibility") == "daylight"}


# ---------- the light ----------
class Light:
    def __init__(self, c):
        self.dir, self.dark, self.on_trig = c["LED"], c["LED_DARK"].strip(), c["LIGHTS_ON_TRIGGER"].strip()
        self.lit = "0" if self.dark == "1" else "1"
        self.lock = threading.Lock()
        self.until = 0.0

    def _get(self, name):
        v = read(os.path.join(self.dir, name))
        return None if v is None else v.strip()

    def _set(self, name, value):
        with open(os.path.join(self.dir, name), "w", encoding="ascii") as f:
            f.write(value)

    def trigger(self):
        t = self._get("trigger") or ""
        m = re.search(r"\[([^\]]+)\]", t)
        return m.group(1) if m else (t or None)

    def state(self):
        if self._get("brightness") is None:
            return {"state": "unknown", "beacon": self.beacon_left()}
        dark = self.trigger() == "none" and self._get("brightness") == self.dark
        return {"state": "off" if dark else "on", "beacon": self.beacon_left()}

    def beacon_left(self):
        return max(0, int(math.ceil(self.until - time.time())))

    def set(self, want):
        with self.lock:
            if self.beacon_left():
                return False
            if want == "off":
                self._set("trigger", "none")
                self._set("brightness", self.dark)
            else:
                self._set("trigger", self.on_trig)
                if self.on_trig == "none":
                    self._set("brightness", self.lit)
            return True

    def beacon(self):
        with self.lock:
            if self.beacon_left():
                return False
            trig, bright = self.trigger() or self.on_trig, self._get("brightness") or self.dark
            self._set("trigger", "none")
            self.until = time.time() + BEACON_S
        threading.Thread(target=self._blink, args=(trig, bright), daemon=True).start()
        return True

    def _blink(self, trig, bright):
        on = True
        try:
            while time.time() < self.until:
                self._set("brightness", self.lit if on else self.dark)
                on = not on
                time.sleep(0.25)
        except OSError:
            pass
        finally:
            with self.lock:
                try:
                    self._set("trigger", trig)
                    if trig == "none":
                        self._set("brightness", bright)
                except OSError:
                    pass
                self.until = 0.0


# ---------- the station log (the same file and lines as the terminal's `log`) ----------
def stardate(now):
    return "%04d.%03d" % (now.year, now.timetuple().tm_yday)


def log_read(path, n):
    try:
        with open(path, "rb") as f:
            f.seek(0, 2)
            size = f.seek(max(0, f.tell() - 65536))
            text = f.read().decode("utf-8", errors="replace")
    except FileNotFoundError:
        return []
    lines = text.splitlines()[1:] if size else text.splitlines()
    out = []
    for line in reversed(lines):
        m = LOG_RE.match(line.strip())
        if m:
            out.append({"stardate": m.group(1), "time": m.group(2), "text": m.group(3)})
            if len(out) >= n:
                break
    return out


def clean_text(t):
    """One line of plain text, 1 to LOG_MAX characters, or (None, reason)."""
    if not isinstance(t, str):
        return None, "text_required"
    t = t.strip()
    if not t:
        return None, "empty"
    if len(t) > LOG_MAX:
        return None, "too_long"
    if any((ord(ch) < 32) or (127 <= ord(ch) < 160) or ch in "\u2028\u2029" for ch in t):
        return None, "not_plain_text"
    return t, ""


class Station:
    def __init__(self, conf_path, token_path):
        self.c = load_conf(conf_path)
        tok = (read(token_path) or "").strip()
        if len(tok) < 32:
            raise SystemExit("The token file %s is missing or shorter than 32 characters." % token_path)
        self.token = tok.encode()
        self.origins = [o.strip() for o in self.c["ORIGINS"].split(",") if o.strip()]
        self.bands = Cache(BANDS_TTL, lambda: parse_bands(fetch_url(self.c["BANDS_URL"])))
        self.iss = Cache(ISS_TTL, lambda: parse_iss(fetch_url(self.c["ISS_URL"])))
        self.light = Light(self.c)
        self.log_lock = threading.Lock()
        self.last_log = 0.0
        self.fails = []
        self.fail_lock = threading.Lock()

    def name(self):
        return self.c["NAME"] or socket.gethostname()

    def hail(self):
        d, age, err = self.iss.get()
        if d is None:
            return {"pending": True, "error": err or None}
        out = {"altitude_km": d["altitude_km"], "speed_kmh": d["speed_kmh"], "daylight": d["daylight"], "age_s": age}
        try:
            lat, lon, alt = float(self.c["LAT"]), float(self.c["LON"]), float(self.c["ALT_M"] or 0)
            out["range_km"], out["elevation_deg"] = look(lat, lon, alt, d["lat"], d["lon"], d["altitude_km"])
            out["above"] = out["elevation_deg"] > 0
        except ValueError:
            out["no_coordinates"] = True
        return out

    def band_report(self):
        d, age, err = self.bands.get()
        if d is None:
            return {"pending": True, "error": err or None}
        return dict(d, age_s=age)

    def status(self):
        return {"ok": True, "station": self.name(), "api": API, "at": datetime.datetime.now().astimezone().isoformat(timespec="seconds"),
                "vitals": vitals(self.c), "power": power(self.c), "bands": self.band_report(), "hail": self.hail(),
                "lights": self.light.state(), "log": log_read(self.c["LOG_FILE"], 10)}

    def add_log(self, text):
        t, why = clean_text(text)
        if not t:
            return None, why
        with self.log_lock:
            if time.time() - self.last_log < 1.0:
                return None, "too_fast"
            now = datetime.datetime.now()
            line = "Stardate %s %s | %s\n" % (stardate(now), now.strftime("%H:%M"), t)
            with open(self.c["LOG_FILE"], "a", encoding="utf-8") as f:
                f.write(line)
            self.last_log = time.time()
        return {"stardate": stardate(now), "time": now.strftime("%H:%M"), "text": t}, ""

    def auth_ok(self, header):
        with self.fail_lock:
            now = time.time()
            self.fails = [t for t in self.fails if now - t < 60]
            if len(self.fails) >= 10:
                return None  # too many wrong tokens this minute
        ok = isinstance(header, str) and header.startswith("Bearer ") and hmac.compare_digest(header[7:].strip().encode(), self.token)
        if not ok:
            with self.fail_lock:
                self.fails.append(time.time())
        return ok


def handler_for(st):
    class H(BaseHTTPRequestHandler):
        server_version = "listening-post"
        sys_version = ""
        timeout = 10
        protocol_version = "HTTP/1.1"

        def log_message(self, fmt, *args):  # quiet: no tokens or bodies in the journal
            pass

        def cors(self):
            o = self.headers.get("Origin")
            if o and o in st.origins:
                self.send_header("Access-Control-Allow-Origin", o)
                self.send_header("Vary", "Origin")

        def reply(self, code, obj):
            body = json.dumps(obj, separators=(",", ":")).encode()
            self.send_response(code)
            self.cors()
            self.send_header("Content-Type", "application/json")
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def do_OPTIONS(self):
            self.send_response(204)
            self.cors()
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type")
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

        def do_GET(self):
            u = urlparse(self.path)
            if u.path not in ("/v1/status", "/v1/log"):
                return self.reply(404, {"error": "not_found"})
            if not self.gate():
                return
            if u.path == "/v1/status":
                return self.reply(200, st.status())
            try:
                n = max(1, min(50, int(parse_qs(u.query).get("n", ["10"])[0])))
            except ValueError:
                n = 10
            return self.reply(200, {"entries": log_read(st.c["LOG_FILE"], n)})

        def do_POST(self):
            u = urlparse(self.path)
            if u.path not in ("/v1/log", "/v1/beacon", "/v1/lights"):
                return self.reply(404, {"error": "not_found"})
            if not self.gate():
                return
            try:
                size = int(self.headers.get("Content-Length") or 0)
            except ValueError:
                size = -1
            if size < 0 or size > MAX_BODY:
                self.close_connection = True
                return self.reply(413, {"error": "too_large", "max": MAX_BODY})
            raw = self.rfile.read(size) if size else b""
            try:
                body = json.loads(raw.decode("utf-8")) if raw else {}
                if not isinstance(body, dict):
                    raise ValueError
            except ValueError:
                return self.reply(400, {"error": "bad_json"})
            if u.path == "/v1/log":
                entry, why = st.add_log(body.get("text"))
                if not entry:
                    return self.reply(429 if why == "too_fast" else 400, {"error": why, "max": LOG_MAX})
                return self.reply(201, {"entry": entry})
            try:
                if u.path == "/v1/beacon":
                    if not st.light.beacon():
                        return self.reply(409, {"error": "already_blinking", "left_s": st.light.beacon_left()})
                    return self.reply(202, {"active": True, "left_s": BEACON_S})
                want = body.get("state")
                if want not in ("on", "off"):
                    return self.reply(400, {"error": "state_on_or_off"})
                if not st.light.set(want):
                    return self.reply(409, {"error": "beacon_running", "left_s": st.light.beacon_left()})
                return self.reply(200, st.light.state())
            except OSError:
                return self.reply(503, {"error": "light_not_writable"})
    return H


def serve(conf_path, token_path):
    st = Station(conf_path, token_path)
    srv = ThreadingHTTPServer((st.c["BIND"], int(st.c["PORT"])), handler_for(st))
    srv.daemon_threads = True
    st.bands.get()
    st.iss.get()
    print("listening-post station API %s on %s:%s" % (API, st.c["BIND"], st.c["PORT"]), flush=True)
    srv.serve_forever()


# ---------- self-test (python3 stationd.py --selftest) ----------
def selftest():
    import tempfile
    assert power_from("0x0")["summary"].startswith("Healthy. No")
    p = power_from("0x50005")
    assert p["now"] == ["under-voltage", "throttled"] and p["since_boot"] == ["under-voltage", "throttled"], p
    assert power_from("0x50000")["summary"] == "Healthy now. Since boot: under-voltage, throttled."
    assert power_from(None)["summary"].startswith("Power status unknown")
    r, e = look(0, 0, 0, 0, 0, 400)
    assert r == 400 and e == 90.0, (r, e)
    r, e = look(0, 0, 0, 0, 90, 400)
    assert e < 0, e
    assert clean_text("Mast up.") == ("Mast up.", "")
    assert clean_text("x" * 281)[1] == "too_long" and clean_text("a\nb")[1] == "not_plain_text" and clean_text("  ")[1] == "empty"
    assert clean_text(5)[1] == "text_required"
    xml = b"""<?xml version="1.0"?><solar><solardata><updated>14 Dec 2026 1200 GMT</updated><solarflux>142</solarflux>
      <aindex>8</aindex><kindex>2</kindex><sunspots>96</sunspots><calculatedconditions>
      <band name="80m-40m" time="day">Fair</band><band name="80m-40m" time="night">Good</band>
      <band name="12m-10m" time="day">Fair</band><band name="12m-10m" time="night">Poor</band></calculatedconditions></solardata></solar>"""
    b = parse_bands(xml)
    assert b["sfi"] == 142 and b["k"] == 2 and b["rows"][0] == {"band": "80m-40m", "day": "Fair", "night": "Good"}, b
    with tempfile.TemporaryDirectory() as d:
        lf = os.path.join(d, "log.txt")
        with open(lf, "w") as f:
            f.write("not a log line\nStardate 2026.340 09:00 | First entry. | with a bar\n")
        assert log_read(lf, 10) == [{"stardate": "2026.340", "time": "09:00", "text": "First entry. | with a bar"}]
        led = os.path.join(d, "led")
        os.mkdir(led)
        with open(os.path.join(led, "trigger"), "w") as f:
            f.write("none rc-feedback [mmc0] timer heartbeat")
        with open(os.path.join(led, "brightness"), "w") as f:
            f.write("0")
        lt = Light(dict(DEFAULTS, LED=led))
        assert lt.trigger() == "mmc0" and lt.state()["state"] == "on"
        assert lt.set("off") and read(os.path.join(led, "trigger")) == "none" and read(os.path.join(led, "brightness")) == "1"
        assert lt.state()["state"] == "off"
        assert lt.set("on") and read(os.path.join(led, "trigger")) == "mmc0"
    print("stationd selftest: ok")


if __name__ == "__main__":
    if "--selftest" in sys.argv:
        selftest()
    else:
        serve(os.environ.get("STATION_CONF", "/etc/listening-post/station.conf"),
              os.environ.get("STATION_TOKEN_FILE", "/etc/listening-post/token"))
