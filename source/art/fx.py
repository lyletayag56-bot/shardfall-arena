"""fx.py ask <jobs.jsonl> | cut <painted folder> <art folder>: what the effects of the skills are drawn with (05d_fx.js: fxPics). Painted in greys on black, laid on one sheet
(fx.webp, fx.json: name -> x, y, w, h); the game gives each its colour. A name with s_ is the circle of a hero's great skills (SEAL)."""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HOW = 'pure black background, hand-painted game VFX texture in white and light grey only, glowing, crisp painterly brush shapes, high contrast, centered, nothing cut off, no text, no people'
TOP = 'Seen exactly from above, perfectly circular and symmetrical, filling the picture. '; SEAL = TOP + 'An ornate magic circle emblem of glowing lines and filled shapes: '
SAY = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fx_say.json')))
C = 320; ROUND = {'burst', 'vortex', 'cracks', 'splash'}; ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def grey(p): a = np.asarray(Image.open(p).convert('RGB'), float).max(2) / 255; lo = np.percentile(a, 8); a = np.clip((a - lo - .05) / (np.percentile(a, 99.3) - lo - .05), 0, 1); return a
def size(a, w, h): return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).resize((w, h), Image.LANCZOS), float) / 255
def tone(a, mid):      # the painter's whites are white all through: here only what lies deep inside one stays so (its core), and it falls off toward the edge, so that a thing is of its own colour and hot in the middle
    k = a.shape[0] / 320; core = nd.gaussian_filter(ss(.80, .98, a), 5.5 * k); b = a * (.60 + .06 * nd.gaussian_filter(a, 2)) + .36 * ss(.55, 1.0, core) * a; m = b[b > .12]; g = np.log(mid) / np.log(max(.05, min(.95, np.median(m)))) if len(m) else 1; return b ** np.clip(g, .75, 1.7)


def round_(a, r=.97):      # its middle in the middle, its rim at the picture's own
    H, W = a.shape; m = a > .22; ys, xs = np.nonzero(m); cy, cx = (np.percentile(ys, .5) + np.percentile(ys, 99.5)) / 2, (np.percentile(xs, .5) + np.percentile(xs, 99.5)) / 2; R = np.percentile(np.hypot(ys - cy, xs - cx), 99.4) / r
    g = np.linspace(-1, 1, C); Y, X = np.meshgrid(g, g, indexing='ij'); o = nd.map_coordinates(nd.gaussian_filter(a, max(.01, R / C * .8 - .5)), [cy + Y * R, cx + X * R], order=1, mode='constant'); return o * ss(1.0, .95, np.hypot(X, Y))


def wave(a):      # the ring's crest at 0.84 of the picture; and the same drawn in to a thin one
    a = round_(a, .99); g = np.linspace(-1, 1, C); Y, X = np.meshgrid(g, g, indexing='ij'); r, t = np.hypot(X, Y), np.arctan2(Y, X); prof = np.array([a[(r > q - .02) & (r < q + .02)].mean() for q in np.linspace(0, 1, 51)]); pk = np.linspace(0, 1, 51)[int(np.argmax(prof))]
    at = lambda rr: nd.map_coordinates(a, [(np.sin(t) * rr + 1) / 2 * (C - 1), (np.cos(t) * rr + 1) / 2 * (C - 1)], order=1, mode='constant'); k = pk / .84; return at(r * k) * ss(.55, .66, r) * ss(1., .96, r), at((.84 + (r - .92) * 2.4) * k) * ss(.76, .82, r) * ss(1., .985, r)


def strip(a, w, h):
    m = a > .2; ys, xs = np.nonzero(m); y0, y1 = np.percentile(ys, [.5, 99.5]).astype(int); x0, x1 = np.percentile(xs, [.3, 99.7]).astype(int); return size(a[max(0, y0 - 2):y1 + 3, max(0, x0 - 2):x1 + 3], w, h)


def cut(P, O):
    f = lambda n: next((p for p in (f'{P}/fx_{n}.webp', f'{P}/fx_{n}.png') if os.path.exists(p)), None); out = {}
    for n in SAY:
        if not f(n): print('not painted:', n); continue
        a = grey(f(n))
        if n == 'wave': out['wave'], out['waveT'] = (tone(q, .50) for q in wave(a))
        elif n[:2] == 's_': out[n] = tone(round_(a), .46)
        elif n == 'cracks': q = round_(a, .98); d = np.clip(nd.gaussian_filter(q, 7) - q, 0, 1) * 3.2; g = np.linspace(-1, 1, C); r = np.hypot(*np.meshgrid(g, g)); out[n] = np.clip(np.maximum(ss(.62, .95, q), ss(.10, .75, d) * .75), 0, 1) * ss(.99, .72, r)       # (of the ground only where it is broken)
        elif n in ROUND: out[n] = tone(round_(a, .98), .50)
        elif n == 'swipe':
            q = strip(a, 640, 160); s = q.mean(1); q = q if s[:60].sum() > s[-60:].sum() else q[::-1]; u = np.linspace(0, 1, 640); v = np.linspace(0, 1, 160)[:, None]; out[n] = tone(q, .5) * np.minimum(1, np.minimum(ss(0, .10, u), ss(1, .90, u))) * ss(0, .03, v) * ss(1, .80, v)
        elif n == 'dash': q = strip(a, 640, 160); q = q if q[:, 400:].sum() > q[:, :240].sum() else q[:, ::-1]; u = np.linspace(0, 1, 640); v = np.linspace(0, 1, 160)[:, None]; out[n] = tone(q, .5) * ss(0, .16, u) * ss(1, .97, u) * ss(0, .08, v) * ss(1, .92, v)
        elif n == 'flame': m = a > .25; ys, xs = np.nonzero(m); s = max(np.ptp(ys), np.ptp(xs)) / 2 * 1.06; cy, cx = (ys.min() + ys.max()) / 2, (xs.min() + xs.max()) / 2; g = np.linspace(-1, 1, 160); Y, X = np.meshgrid(g, g, indexing='ij'); out[n] = tone(nd.map_coordinates(a, [cy + Y * s, cx + X * s], order=1, mode='constant'), .55)
        elif n == 'rise':       # one column of it painted: five of them side by side and over one another, so that it goes round
            xs = np.nonzero((a > .15).any(0))[0]; q = a[:, xs.min():xs.max() + 1]; T = np.zeros((320, 320)); rg = np.random.default_rng(3)
            for k in range(6): w, h = int(rg.uniform(80, 130)), int(320 * rg.uniform(.7, 1.0)); p = size(q[:, ::(-1 if k % 2 else 1)], w, h); x0 = int(k * 320 / 6 + rg.uniform(-10, 10)); ix = (x0 + np.arange(w)) % 320; T[320 - h:, ix] = np.maximum(T[320 - h:, ix], p * rg.uniform(.75, 1))
            v = np.linspace(0, 1, 320)[:, None]; out[n] = tone(T, .46) * ss(0, .25, v) * ss(1, .97, v)
        elif n == 'puff':
            m = nd.gaussian_filter((a > .13).astype(float), 2); lab, k = nd.label(m > .5); m = nd.binary_fill_holes(lab == 1 + int(np.argmax(nd.sum(m > .5, lab, range(1, k + 1))))); ys, xs = np.nonzero(m); s = max(np.ptp(ys), np.ptp(xs)) / 2 * 1.05; cy, cx = (ys.min() + ys.max()) / 2, (xs.min() + xs.max()) / 2; g = np.linspace(-1, 1, 160); Y, X = np.meshgrid(g, g, indexing='ij'); at = lambda q: nd.map_coordinates(q, [cy + Y * s, cx + X * s], order=1, mode='constant'); out['puff'] = .38 + .62 * at(nd.gaussian_filter(np.where(m, a, .6), 5)); q = at(nd.gaussian_filter(m.astype(float), 15)); out['puffA'] = ss(.30, 1.0, q) * .92       # (soft at its edge: several of them over one another are one cloud, and not so many bubbles)
    x = y = row = 0; at = {}; W = 1920
    for n, a in sorted(out.items(), key=lambda q: (-q[1].shape[0], -q[1].shape[1], q[0])):
        h, w = a.shape
        if x + w > W: x, y, row = 0, y + row, 0
        at[n] = [x, y, w, h]; x += w; row = max(row, h)
    S = np.zeros((y + row, W))
    for n, (x, y, w, h) in at.items(): S[y:y + h, x:x + w] = out[n]
    Image.fromarray((np.clip(S, 0, 1) * 255 + .5).astype('uint8')).convert('RGB').save(f'{O}/fx.webp', quality=82, method=6); json.dump(at, open(f'{O}/fx.json', 'w'), separators=(',', ':')); print(S.shape, len(at), os.path.getsize(f'{O}/fx.webp') // 1024, 'K')


if __name__ == '__main__':
    if sys.argv[1] == 'cut': cut(*sys.argv[2:4])
    else: open(sys.argv[2], 'w').write(''.join(json.dumps(dict(p='3', force=1, out=f'o/fx_{n}.png', w=768 if n in ('swipe', 'dash') else 512, h=256 if n in ('swipe', 'dash') else 512, seed=11, refs=[], prompt=(SEAL if n[:2] == 's_' else TOP if n in ROUND | {'wave'} else '') + t + ' ' + HOW)) + '\n' for n, t in SAY.items()))
