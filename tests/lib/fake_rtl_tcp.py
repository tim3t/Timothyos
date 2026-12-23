#!/usr/bin/env python3
"""A simulated rtl_tcp for tests/sdrd.test.js: the same arguments and header, 8-bit IQ paced in real time.

Two made-up FM stations (90.1 and 97.7 MHz), each a 1 kHz programme with a weaker steady 4 kHz whine. It follows
the commands sdrd sends: 0x01 tunes (a station shows only within 400 kHz of where it sits), 0x04 sets the gain
(the signal and the tuner's noise grow with it; past about 26 dB the samples clip, as a real overload does).
Two made-up AM voices (2.116): 118.3 MHz always on (600 Hz), 119.1 MHz on 2 s in every 4 (900 Hz).
While the file named by FAKE_RTL_SLOW_FILE exists, it takes 1.5 s longer to start, as a real one does.
While the file named by FAKE_RTL_FAIL_FILE exists, it fails as a receiver held outside the lock does.
"""
import os
import socket
import struct
import sys
import time

import numpy as np

a = dict(zip(sys.argv[1::2], sys.argv[2::2]))
if os.path.exists(os.environ.get("FAKE_RTL_FAIL_FILE") or "/nonexistent"):
    print("Found 1 device(s):\nusb_claim_interface error -6\nFailed to open rtlsdr device #0.", flush=True)
    sys.exit(1)
if os.path.exists(os.environ.get("FAKE_RTL_SLOW_FILE") or "/nonexistent"):
    time.sleep(1.5)                                      # a real receiver takes a second or two to start
fs, port = int(a["-s"]), int(a["-p"])
center, gain = int(a["-f"]), float(a.get("-g", "20"))
STATIONS = (90100000, 97700000)
AM = ((118300000, 600, False), (119100000, 900, True))   # Hz, tone, comes and goes
t = np.arange(fs) / fs                                   # one second, a whole number of every cycle
prog = 0.5 * np.sin(2 * np.pi * 1000 * t) + 0.1 * np.sin(2 * np.pi * 4000 * t)
fm = 2 * np.pi * 75e3 * np.cumsum(prog) / fs
rng = np.random.default_rng(7)
noise = ((rng.standard_normal(fs) + 1j * rng.standard_normal(fs)) / np.sqrt(2)).astype(np.complex64)
cache = {}


def station_at(c, quiet=False):
    if (c, quiet) not in cache:
        x = np.zeros(fs, np.complex64)
        for s, hz, part in AM:
            if abs(s - c) < 400000 and not (part and quiet):
                x += (0.1 * (1 + 0.8 * np.sin(2 * np.pi * hz * t)) * np.exp(2j * np.pi * (s - c) * t)).astype(np.complex64)
        for s in STATIONS:
            off = s - c
            if abs(off) < 400000:
                x += np.exp(1j * (2 * np.pi * off * t + fm)).astype(np.complex64)
        cache[(c, quiet)] = x
    return cache[(c, quiet)]


srv = socket.socket()
srv.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
srv.bind((a["-a"], port))
srv.listen(1)
print("Listening...", flush=True)
c, _ = srv.accept()
c.sendall(b"RTL0" + struct.pack(">II", 5, 29))
c.setblocking(False)
chunk, pos, sent, t0, pending = 16384, 0, 0, time.time(), b""
while True:
    try:
        d = c.recv(256)
        if not d:
            break
        pending += d
        while len(pending) >= 5:
            cmd, val = struct.unpack(">BI", pending[:5])
            pending = pending[5:]
            if cmd == 0x01:
                center = val
            elif cmd == 0x04:
                gain = val / 10
    except BlockingIOError:
        pass
    except OSError:
        break
    if sent / fs > time.time() - t0:
        time.sleep(0.003)
        continue
    k = 10 ** ((gain - 20) / 20)
    idx = (np.arange(chunk) + pos) % fs
    x = 0.5 * k * station_at(center, sent / fs % 4 >= 2)[idx] + (0.02 * k + 0.01) * noise[(idx * 7) % fs]
    out = np.empty(2 * chunk, np.uint8)
    out[0::2] = np.clip(np.round(127.5 + 127.5 * x.real), 0, 255)
    out[1::2] = np.clip(np.round(127.5 + 127.5 * x.imag), 0, 255)
    c.setblocking(True)
    try:
        c.sendall(out.tobytes())
    except OSError:
        break
    c.setblocking(False)
    pos, sent = (pos + chunk) % fs, sent + chunk
