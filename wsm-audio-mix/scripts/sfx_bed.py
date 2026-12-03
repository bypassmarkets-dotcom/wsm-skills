# Procedural music bed + SFX per cut (no samples, no AI): low drone pad, soft pulse, air,
# whoosh 0.45 s before each beat change, tick at each subtitle start, swell under CTA.
# usage: python3 sfx_bed.py cuts.json audio/      (cuts.json from validate_cuts.js --dump)
import numpy as np, json, wave, sys, os
from scipy import signal
SR = 48000
cuts = json.load(open(sys.argv[1])); OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(3)
def filt(x, t, f): return signal.sosfilt(signal.butter(2, f, btype=t, fs=SR, output='sos'), x)
def whoosh(d=0.8):
    n = int(d * SR); x = rng.standard_normal(n); y = np.zeros(n); f = np.geomspace(250, 2800, n)
    for k in range(0, n, 1024):
        c = f[k]; y[k:k + 1024] = filt(x[k:k + 1024], 'band', [c * .6, min(c * 1.7, 20000)])
    return filt(y, 'low', 5000) * np.hanning(n) ** 1.6
def tick():
    n = int(.06 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * 1900 * t) * np.exp(-t * 90) * .6
def swell(d=2.2):
    n = int(d * SR); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * t) for f in [110, 165, 220, 330]) / 4
    return x * np.linspace(0, 1, n) ** 2 * np.hanning(n * 2)[n:] ** .3
for c in cuts:
    D = c['dur']; N = int(D * SR); t = np.arange(N) / SR
    lfo = .5 + .5 * np.sin(2 * np.pi * t / 9)
    pad = (np.sin(2*np.pi*55*t) + .6*np.sin(2*np.pi*82.4*t+.3) + .35*np.sin(2*np.pi*110.3*t) + .2*np.sin(2*np.pi*164.8*t)) * (.6 + .4*lfo)
    air = filt(rng.standard_normal(N), 'band', [400, 2400]) * .25 * (.5 + .5 * lfo)
    pulse = np.sin(2 * np.pi * 55 * t) * np.exp(-((t % 1.6) * 7)) * .8
    bed = (pad * .5 + air + pulse * .6) * np.minimum(1, np.minimum(t / 1.2, (D - t) / 1.8))
    L = bed.copy(); R = bed.copy()
    def put(at, x, g, pan=0):
        i = int(at * SR); j = min(N, i + len(x))
        if i >= N: return
        L[i:j] += x[:j - i] * g * np.sqrt(.5 * (1 - pan)) * 1.41; R[i:j] += x[:j - i] * g * np.sqrt(.5 * (1 + pan)) * 1.41
    for k, (a, b, name) in enumerate(c['beats']):
        if a > 0: put(max(0, a - .45), whoosh(), .9, (-1) ** k * .3)
        if name == 'CTA': put(a + .2, swell(), .55)
    for (a, b) in c['subs']: put(a, tick(), .10, .2)
    st = np.stack([L, R], 1); st /= np.max(np.abs(st)) + 1e-9; st *= .5
    with wave.open(f"{OUT}/a{c['no']}.wav", 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
    print('ok', c['no'], D)
