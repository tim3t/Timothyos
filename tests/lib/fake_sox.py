#!/usr/bin/env python3
"""A simulated sox for tests/sdrd.test.js: checks sdrd's fixed spectrogram arguments and writes a tiny PNG."""
import sys
a = sys.argv[1:]
ok = len(a) == 11 and a[0].endswith(".wav") and a[1:7] == ["-n", "spectrogram", "-x", "1200", "-y", "513"] \
    and a[7] == "-t" and a[9] == "-o" and a[10].endswith(".png")
if not ok:
    sys.stderr.write("fake sox: unexpected arguments %r\n" % a)
    sys.exit(2)
with open(a[10], "wb") as f:
    f.write(b"\x89PNG\r\n\x1a\n" + ("spectrogram of " + a[8]).encode())
