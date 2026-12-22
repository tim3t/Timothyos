# Is a steady note in an AM recording WWV, the US time station? (22 Dec) Run by hand on the Pi; reads only.
# WWV sends 500 or 600 Hz most minutes (440 once an hour), cut to silence for 40 ms around every second's tick.
# So: the note's exact pitch, then how far it drops at the same instant each second. Reads ~/captures/fm_*_am.wav.
import glob, os, numpy as np
from scipy.io import wavfile
for p in sorted(glob.glob(os.path.expanduser('~/captures/fm_*_am.wav'))):
    r, x = wavfile.read(p); x = x.astype(float)[r//2:]; x -= x.mean()
    n = os.path.basename(p).split('_'); mi = int(n[3][2:4])
    if len(x) < 5*r: print(n[1], 'too short'); continue
    S = np.abs(np.fft.rfft(x*np.hanning(len(x)))); f = np.fft.rfftfreq(len(x), 1/r)
    k = (f > 90) & (f < 4000); S, f = S[k], f[k]; mid = np.median(S); T = S.copy(); pk = []
    for _ in range(4):
        i = T.argmax(); pk.append((f[i], 20*np.log10(S[i]/mid))); T[abs(f-f[i]) < 15] = 0
    t = np.arange(len(x))/r; w = r//100
    e = np.abs(np.convolve(x*np.exp(-2j*np.pi*pk[0][0]*t), np.ones(w)/w, 'same'))
    b = (t*100).astype(int) % 100; c = np.array([e[b == j].mean() for j in range(100)])
    d = 100*(1-c.min()/np.median(c))
    near = min((500, 600, 440), key=lambda q: abs(q-pk[0][0]))
    ok = abs(near-pk[0][0]) < 2 and pk[0][1] > 25
    print(n[1], 'MHz at minute', mi, '| notes:', ', '.join('%.1f Hz (%.0f dB)' % q for q in pk))
    print('    tick gap %.0f%%  ->' % d, 'WWV' if ok and d > 40 else 'maybe WWV' if ok else 'not WWV')
