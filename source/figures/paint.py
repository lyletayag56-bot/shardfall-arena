"""The painting of a hero. Every spot of its texture is found on its body, and is given light from above, shade where little of the sky
is seen, bright worn edges, folds, brush marks and whatever its cloth, leather, metal, skin or hair calls for. What comes out is not a
colour but how light a spot is (L), where the second colour of the piece shows (G) and where it is alight (B): the game puts the colours
in, so that every skin of a hero is painted by the same hand."""
import numpy as np
from numba import njit, prange
from scipy import ndimage


@njit(cache=True)
def raster(uv, F, size, tid, bar):
    for t in range(len(F)):
        a, b, c = uv[F[t, 0]] * size, uv[F[t, 1]] * size, uv[F[t, 2]] * size
        x0 = max(int(min(a[0], b[0], c[0]) - 1.0), 0); x1 = min(int(max(a[0], b[0], c[0]) + 1.5), size - 1); y0 = max(int(min(a[1], b[1], c[1]) - 1.0), 0); y1 = min(int(max(a[1], b[1], c[1]) + 1.5), size - 1)
        d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
        if abs(d) < 1e-12: continue
        h0, h1, h2 = abs(d) / max(np.hypot(b[0] - c[0], b[1] - c[1]), 1e-6), abs(d) / max(np.hypot(a[0] - c[0], a[1] - c[1]), 1e-6), abs(d) / max(np.hypot(a[0] - b[0], a[1] - b[1]), 1e-6)
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                px, py = x + .5, y + .5; w0 = ((b[1] - c[1]) * (px - c[0]) + (c[0] - b[0]) * (py - c[1])) / d; w1 = ((c[1] - a[1]) * (px - c[0]) + (a[0] - c[0]) * (py - c[1])) / d; w2 = 1 - w0 - w1
                if min(w0, w1, w2) >= -1e-4 or (tid[y, x] < 0 and min(w0 * h0, w1 * h1, w2 * h2) > -.62):       # (and what is not quite half a spot outside, where nothing else is)
                    w0, w1, w2 = max(w0, 0.), max(w1, 0.), max(w2, 0.); w = w0 + w1 + w2; tid[y, x] = t; bar[y, x, 0] = w0 / w; bar[y, x, 1] = w1 / w; bar[y, x, 2] = w2 / w


@njit(cache=True)
def _h(x, y, z, s):
    n = (x * 374761393 + y * 668265263 + z * 2147483647 + s * 1274126177) & 0xffffffff; n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff; return ((n ^ (n >> 16)) & 0xffffff) / 16777215.0


@njit(parallel=True, cache=True)
def vnoise(P, s):       # 0..1, smooth, a lump to each metre: scale what is given to it
    out = np.empty(len(P))
    for i in prange(len(P)):
        x, y, z = P[i]; X, Y, Z = int(np.floor(x)), int(np.floor(y)), int(np.floor(z)); u, v, w = x - X, y - Y, z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w); r = 0.0
        for a in range(2):
            for b in range(2):
                for c in range(2): r += (u if a else 1 - u) * (v if b else 1 - v) * (w if c else 1 - w) * _h(X + a, Y + b, Z + c, s)
        out[i] = r
    return out


def fbm(P, f, s=1, o=4):
    P = np.asarray(P, float) * f; r = 0; a = .5; t = 0
    for i in range(o): r = r + a * vnoise(P * (1, 1, 1), s + i); t += a; a *= .5; P = P * 2.03 + 7.3
    return r / t


def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def line(x, at, w): return np.exp(-((x - at) / w) ** 2)


class Spots:
    """the spots of one piece: P where on the body, N which way they face, and the piece's own numbers (hd, hs, u, v, fl, arm, leg, up, ang ...)"""
    def __init__(self, P, N, at, hero, piece): self.P, self.N, self.hero, self.p, self.o = P, N, hero, piece, piece.opt; self.at = at; self.n = len(P); self.h = np.zeros(self.n); self.L = np.ones(self.n); self.G = np.zeros(self.n); self.B = np.zeros(self.n); self.edge = .5; self.lit = 1.0; self.ao = 1.0; self.shade = 0.0

    def __getattr__(self, k):
        if k in self.__dict__.get('at', {}): return self.at[k]
        raise AttributeError(k)

    def seed(self): return self.o.get('seed', 3)


# ---------- what things are made of ----------
def trim(s, w=.018, bead=True):
    """an edging in the second colour along the hem, a dark line at its inner side"""
    w = w * 1.15; d = s.hd; m = sm(w + .0010, w - .0010, d); s.G = np.maximum(s.G, m); s.L *= 1 - .55 * line(d, w + .0012, .0020); s.L *= 1 + .16 * m * sm(w * .35, w * .45, d)


def motif(s, kind, at, size, rep=None):
    """a figure in the second colour, over and over along the hem: 'key', 'leaf', 'dia', 'wave', 'rays', 'scale'"""
    d = (s.hd - at) / size; k = rep or 1.0; x = (s.hs / (size * k)) % 1; a = np.abs(x - .5) * 2; r = None
    if kind == 'dia': r = sm(.08, -.02, np.abs(d - .5) * 1.0 + a * .5 - .42) * (1 - sm(.1, 0, np.abs(d - .5) + a * .5 - .2))
    elif kind == 'leaf': r = sm(.05, -.03, np.abs(d - .5 - .32 * np.sin(x * 6.283)) - .10) + sm(.05, -.03, np.hypot((x - .25) * 1.6, d - .52) - .16) + sm(.05, -.03, np.hypot((x - .75) * 1.6, d - .48) - .16)
    elif kind == 'wave': r = sm(.05, -.03, np.abs(d - .5 - .3 * np.sin(x * 6.283)) - .09)
    elif kind == 'key': u = (x * 4) % 4; q = (d * 4); r = (((u < 3) & (q > 3) & (q < 4)) | ((u < 1) & (q > 0) & (q < 4)) | ((u > 1) & (u < 3) & (q > 1) & (q < 2)) | ((u > 2) & (u < 3) & (q > 1) & (q < 3)) | ((q > 0) & (q < 1) & (u > 0) & (u < 4) & (u > 3))).astype(float)
    elif kind == 'rays': r = sm(.05, -.04, a * .5 - .38 * (1 - np.clip(d, 0, 1)))
    elif kind == 'scale': r = 1 - sm(.0, .1, np.abs(np.hypot((x - .5) * 1.1, d) - .5))
    r = np.clip(r, 0, 1) * ((d > 0) & (d < 1)); s.G = np.maximum(s.G, r); s.h += .0006 * r; return r


def folds(s, amp=.004, f=16, along=(0, 1, 0), stretch=.28, seed=0):
    """the creases of cloth, long the way it hangs: few, broad, clean"""
    A = np.asarray(along, float); P = s.P - np.outer(s.P @ A, A) * (1 - stretch); w = fbm(P, f * .35, seed + 11, 2); q = vnoise((P + (w[:, None] - .5) * .10) * f * .55, seed + 5); r = 1 - np.abs(q * 2 - 1); r = sm(.55, 1, r); s.h += amp * 1.1 * r; return r


def cloth(s):
    o = s.o; sd = s.seed(); a = o.get('fold', .0045)
    if a: folds(s, a, o.get('ff', 13), o.get('along', (0, 1, 0)), o.get('stretch', .25), sd)
    for k, c in (('arm', 1.0), ('leg', 1.0)):       # it gathers at the elbow and behind the knee
        if k in s.at and s.p.paint != 'metal': q = s.at[k]; s.h += o.get('gather', 1) * .0035 * line(q, c, .18) * np.sin((q - c) * 26 + 5 * fbm(s.P, 7, sd + 3, 2) + s.P[:, 2] * 20) * (q > 0)
    s.edge = .3
    if o.get('trim'): trim(s, o['trim'], False)
    if o.get('motif'): motif(s, *o['motif'])


def silk(s): cloth(s); s.edge = .4


def leather(s):
    o = s.o; s.edge = .5
    if o.get('trim'): trim(s, o['trim'], False)
    if o.get('stitch', 1): d = o.get('trim', .004) + .008; s.L *= 1 - .45 * line(s.hd, d, .0013) * ((s.hs * 90) % 1 < .6)
    if o.get('motif'): motif(s, *o['motif'])


def metal(s):
    o = s.o; s.edge = .8
    if o.get('trim'): trim(s, o['trim'], False)
    if o.get('groove'): s.L *= 1 - .5 * line(s.hd, o['groove'], .003)
    if o.get('motif'): motif(s, *o['motif'])


def _h1(x): return np.modf(np.sin(np.asarray(x, float) * 12.9898) * 43758.5453)[0] % 1


def hair(s):
    u, v = s.u, s.v; sd = s.seed(); k = s.o.get('strands', 3); a = vnoise(np.stack([v * k * 2.2, u * .8, np.full(s.n, sd * 1.7)], 1), 3); b = np.abs(((v * k + .10 * np.sin(u * 5 + sd)) % 1) - .5) * 2
    s.L *= (.80 + .26 * sm(.0, .75, u)) * (1 + .10 * (_h1(sd) - .5) * 2); s.L *= 1 - .30 * sm(.90, .97, b) * sm(.10, .3, u); s.L *= 1 + .16 * (a - .5) * 2; s.edge = .3; s.lit = 1.0


def fur(s): q = vnoise(s.P * (60, 24, 60), 3); s.L *= 1 - .25 * sm(.62, .70, q); s.edge = .2


def wood(s): q = vnoise(np.stack([s.v * 12, s.u * 3, s.v * 0], 1), 3); s.L *= 1 - .28 * sm(.62, .68, q); s.edge = .6


def bone(s): s.edge = .5


def crystal(s): q = vnoise(s.P * 34, s.seed()); s.L *= np.where(q > .62, 1.35, np.where(q < .36, .66, 1.0)); s.B = (vnoise(s.P * 21, s.seed() + 3) > .58) * s.o.get('glow', .5) * .6; s.edge = .8


def plain(s): s.edge = s.o.get('edge', .4)


def glow(s): s.B[:] = s.o.get('glow', 1.0); s.edge = 0


def skin(s): s.edge = .1; s.lit = .8; s.ao = .8


def face(s): import anime; anime.drawface(s)


def eye(s):
    """the ball of an eye: the second colour is its iris"""
    c, r = s.o['c'], s.o['r']; g = s.o.get('gaze', np.array([0, -.03, 1.0])); g = g / np.linalg.norm(g); d = (s.P - c) / r; d /= np.linalg.norm(d, axis=1)[:, None]; a = np.arccos(np.clip(d @ g, -1, 1)); R = s.o.get('iris', .60); s.G = sm(R + .03, R - .03, a); an = np.arctan2(d[:, 1], d[:, 0]); fib = vnoise(np.stack([an * 7, a * 3, a * 0], 1), 4)
    ir = (.75 + .7 * fib) * (.55 + .95 * sm(.35, -.35, d[:, 1])) * (1 - .55 * line(a, R - .02, .07)); s.L = np.where(a < R + .03, ir, 1.0); pu = s.o.get('pupil', .26); s.L *= 1 - .96 * sm(pu + .04, pu - .03, a); s.L *= 1 - .42 * sm(-.02, .42, d[:, 1]) * (a > .0)
    for (x, y, q, k) in ((-.20, .26, .115, 3.6), (.17, -.20, .06, 1.6)): e = sm(q, q * .55, np.hypot(d[:, 0] - x, d[:, 1] - y)); s.L = s.L * (1 - e) + k * e; s.G *= 1 - e
    s.B = s.G * s.o.get('glow', 0); s.edge = 0; s.lit = .2; s.ao = .55


PAINT = dict(cloth=cloth, silk=silk, leather=leather, metal=metal, hair=hair, fur=fur, wood=wood, bone=bone, crystal=crystal, plain=plain, glow=glow, skin=skin, face=face, eye=eye)


def paint(hero, V, N, F, uv, at, pid, ao, curv, size):
    """the three sheets of the hero's texture"""
    tid = np.full((size, size), -1, np.int32); bar = np.zeros((size, size, 3)); raster(uv.astype(np.float64), F.astype(np.int64), size, tid, bar); yy, xx = np.nonzero(tid >= 0); t = tid[yy, xx]; b = bar[yy, xx]; f = F[t]
    I = lambda A: (A[f] * (b[..., None] if A.ndim > 1 else b)).sum(1); P = I(V); n = I(N); n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]; pc = pid[t]
    H = np.zeros((size, size)); L = np.ones(len(t)); G = np.zeros(len(t)); B = np.zeros(len(t)); E = np.zeros(len(t)); T = np.ones(len(t)); A = np.ones(len(t)); D = np.zeros(len(t)); o_ = I(ao); c_ = I(curv); hh = np.zeros(len(t)); at_ = {k: I(v) for k, v in at.items()}; at_['curv'] = c_
    for i, p in enumerate(hero.pieces):
        m = np.nonzero(pc == i)[0]
        if not len(m): continue
        s = Spots(P[m], n[m], {k: v[m] for k, v in at_.items()}, hero, p); PAINT[p.paint](s)
        if p.opt.get('extra'): p.opt['extra'](s)
        hh[m] = s.h; L[m] = s.L; G[m] = s.G; B[m] = s.B; E[m] = s.edge; T[m] = s.lit; A[m] = s.ao * p.opt.get('ao', 1); D[m] = s.shade
        if p.opt.get('inside'): D[m] = -.8
    # the relief of it, lit from above and a little in front
    H[yy, xx] = hh; pd = np.full((size, size), -1); pd[yy, xx] = pc; X = np.zeros((size, size, 3)); X[yy, xx] = P; g = np.zeros((len(t), 3))
    for ax in (0, 1):
        a_, b_ = np.roll(pd, -1, ax), np.roll(pd, 1, ax); ok = (a_ == pd) & (b_ == pd); dh = (np.roll(H, -1, ax) - np.roll(H, 1, ax)); dX = np.roll(X, -1, ax) - np.roll(X, 1, ax); l2 = (dX ** 2).sum(2); ok &= (l2 > 1e-10) & (l2 < 6e-4); g += np.where(ok, dh / np.maximum(l2, 1e-10), 0)[yy, xx, None] * dX[yy, xx]
    key = np.array([.30, .78, .55]); key /= np.linalg.norm(key); nb = n - g * 1.0; nb /= np.maximum(np.linalg.norm(nb, axis=1), 1e-9)[:, None]; rel = nb @ key - n @ key; cv = np.clip(-c_ * 3.4, -1, 1); oc = 1 - np.clip(o_, 0, 1)
    bias = np.clip(rel * .55, -.35, .30) * T - A * np.maximum(oc - .22, 0) * 1.25 + E * np.maximum(cv - .1, 0) * .30 + D       # where shade falls: into folds, under what lies over it; and off worn edges
    y = P[:, 1] / hero.body.tall; out = L * (1 - .42 * A * sm(.62, .86, oc)) * (1 + .22 * E * sm(.30, .42, cv)) * (.90 + .13 * sm(.0, .75, y))
    S = np.zeros((4, size, size)); mask = np.zeros((size, size), bool); mask[yy, xx] = True; S[0][yy, xx] = np.clip(.5 * np.sqrt(np.maximum(out, 0)), 0, 1); S[1][yy, xx] = np.clip(G, 0, 1); S[2][yy, xx] = np.clip(.5 + .5 * bias, 0, 1); S[3][yy, xx] = np.clip(B, 0, 1)
    idx = ndimage.distance_transform_edt(~mask, return_distances=False, return_indices=True); return np.stack([a[idx[0], idx[1]] for a in S])
