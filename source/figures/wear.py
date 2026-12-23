"""What the heroes wear: clothes cut from the body or hung from it, plate, straps, and hair laid lock by lock."""
import numpy as np
from scipy.spatial import cKDTree
from scipy import ndimage
import mesh as M
from mesh import Piece, tube, sheet, curve, clip, hem_dist, lip, lining, shade, norm, normals, smooth
from body import rot, rot_between, BI

sstep = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
bump = lambda c, w, x: np.exp(-((np.asarray(x, float) - c) / w) ** 2)
AND = lambda *a: np.minimum.reduce([np.broadcast_to(x, np.broadcast_shapes(*[np.shape(y) for y in a])) for x in a])
OR = lambda *a: np.maximum.reduce([np.broadcast_to(x, np.broadcast_shapes(*[np.shape(y) for y in a])) for x in a])


# ---------- cut from the body ----------
def cut(f, field, off=.008, k=3, a='body', b=None, wa='cloth', wb=None, paint=None, hem=True, thick=.006, edge=None, keep=.30, **opt):
    """a garment cut from the body where field > 0; keep: what part of the body's triangles it has"""
    p = f.skin.cut(field, off, k, opt.pop('post', {'metal': 12, 'gold': 12, 'leather': 5, 'cloth': 2, 'silk': 3}.get(wa, 0)), a=a, b=b, wa=wa, wb=wb, paint=paint or {'gold': 'metal', 'crystal': 'crystal'}.get(wa, wa), **opt)
    p = M.thin(p, keep)
    if hem: hem_dist(p, edge); lip(p, thick)
    return f.add(p)


def on(f, what):
    """fields for `cut`, in the body's own measures: torso(lo, hi), sleeve(a, b), leg(a, b) ..."""
    s = f.skin; return what(s)


def torso(f, lo=-.12, hi=.95, arms=.12):
    s = f.skin; return AND(s.up - lo, hi - s.up, (arms - s.arm) * .3, (.55 - s.wh) * .15)


def sleeves(f, a=0, b=1.92, side=0):
    s = f.skin; q = AND(s.arm - a, b - s.arm) * .3
    if side: q = np.where(s.side == side, q, -1)
    return q


def coatbody(f, lo=-.05, hi=.93, cuff=1.9, vneck=None):
    """trunk and sleeves together; vneck: (how deep, how wide) it is open at the throat"""
    s = f.skin; q = AND((s.up - lo) * .5, (hi - s.up) * .5, (cuff - s.arm) * .3, (.6 - s.wh) * .15)
    if vneck: d, w = vneck; x = np.abs(s.V[:, 0]); y = (s.up - (hi - d)) / d; op = np.where((s.V[:, 2] > 0), x - np.maximum(y, 0) * w, 1.0); q = AND(q, np.where(y > -.05, op, 1.0))
    return q


def legs(f, a=-1, b=2.0, side=0, top=.02):
    s = f.skin; q = AND(np.where(s.wl > .02, (b - s.leg) * .3, 1.0), (top - s.up) * .6, np.where(s.wa > .02, -1.0, 1.0))
    if a > -1: q = AND(q, np.where(s.wl > .02, (s.leg - a) * .3, -1.0))
    if side: q = np.where(s.side == side, q, -1)
    return q


def boots(f, top=1.35, a='boot', off=.013, sole='boot-0.35', k=14, keep=.3, toe=.35, heel=.012, w=1.0, shoes=True, **opt):
    """boots up to `top` (.1 just over the ankle, 1 the knee, 1.5 half way up the thigh), and the shoes of them. toe: how far they are drawn to a point"""
    s = f.skin; b, wa, wb, pt = opt.pop('b', None), opt.pop('wa', 'leather'), opt.pop('wb', None), opt.pop('paint', None)
    if top > .05: cut(f, legs(f, 2 - top + 0, 2.02), off, k, a, b, wa, wb, pt, keep=keep, **opt)
    if shoes:
        for sd in (1, -1): shoe(f, sd, a, sole, toe, heel, w, b=b, wa=wa, wb=wb, paint=pt, **opt)


def shoe(f, sd, a='boot', sole='boot-0.35', toe=.35, heel=.012, w=1.0, b=None, wa='leather', wb=None, paint=None, high=.135, **opt):
    """a shoe about a foot: its upper drawn over from edge to edge, station by station from heel to toe, on a sole with a heel"""
    s = f.skin; m = np.isin(np.arange(len(s.V)), s.used) & (s.leg > 1.9) & (s.side == sd); V = s.V[m]; lo = V[V[:, 1] < .05]; z0, z1 = lo[:, 2].min() - .012, lo[:, 2].max() + .022 + .02 * toe; n, m_ = 15, 13; G = []; edge = []; an = f.P['footL'][1] + .02
    c = np.cos(np.radians(6)); bone = 'shinL' if sd > 0 else 'shinR'; ax = f.P['footL' if sd > 0 else 'footR']
    for i in range(n):
        u = i / (n - 1); z = z0 + (z1 - z0) * (.5 - .5 * np.cos(np.pi * u)); q = V[np.abs(V[:, 2] - z) < .018]; ql = q[q[:, 1] < .04]
        xm = (ql[:, 0].min() + ql[:, 0].max()) / 2 if len(ql) > 2 else edge[-1][1] if edge else ax[0]; hw = (ql[:, 0].max() - ql[:, 0].min()) / 2 + .010 if len(ql) > 2 else .02; edge.append([z, xm, hw, q[:, 1].max() if len(q) else .03])
    E = np.array(edge); E[:, 1] = ndimage.gaussian_filter1d(E[:, 1], 1.6, mode='nearest'); U = (E[:, 0] - z0) / (z1 - z0); E[:, 2] = ndimage.gaussian_filter1d(E[:, 2], 1.0, mode='nearest') * w * np.interp(U, [0, .04, .12, .72, .88, .97, 1], [.42, .78, 1.0, 1.0, .92 - .22 * toe, .62 - .28 * toe, .30 - .2 * toe]); T = np.interp(U, [0, .06, .30, .42, .60, .80, .94, 1], [high * .72, high, high, .108, .083, .064, .050, .028])
    th = np.linspace(-1, 1, m_)
    for (z, xm, hw, _), t in zip(E, T): x = np.sin(th * np.pi / 2); y = np.maximum(np.cos(th * np.pi / 2), 0) ** (.72); G.append(np.stack([xm + hw * x * (1 - .16 * y * (t / .12)), .014 + heel * 0 + (t - .014) * y, np.full(m_, z)], 1))
    G = np.array(G); W = f.w(bone, n=n * m_); p = sheet(G, W, a=a, b=b, wa=wa, wb=wb, paint=paint or wa, **opt); p.at['leg'] = np.full(n * m_, 2.2)
    if (normals(p.V, p.F)[:, 1]).mean() < 0: p.flip()
    p.at['hd'] = p.V[:, 1] - .014; p.at['hs'] = p.V[:, 2]; f.add(p)
    L = np.concatenate([E[:, [1, 0]] + np.stack([E[:, 2] + .004, 0 * U], 1), (E[:, [1, 0]] - np.stack([E[:, 2] + .004, 0 * U], 1))[::-1]]); c = L.mean(0); hy = lambda z: np.where((z - z0) / (z1 - z0) < .30, -heel * 0, heel * np.interp((z - z0) / (z1 - z0), [.30, .36, .6, .75, 1], [1.0, 1.2, .5, .0, .25]))
    R = [np.stack([L[:, 0], np.full(len(L), .021), L[:, 1]], 1), np.stack([L[:, 0], hy(L[:, 1]) * .8 - .001, L[:, 1]], 1), np.stack([c[0] + (L[:, 0] - c[0]) * .5, hy(L[:, 1]) * .8 - .002, L[:, 1]], 1)]; q = sheet(np.array(R), f.w(bone, n=3 * len(L)), wrap=True, a=sole, wa='leather', paint='plain')
    if ((normals(q.V, q.F)[:len(L)] * np.stack([L[:, 0] - c[0], 0 * L[:, 0], L[:, 1] - c[1]], 1)).sum()) < 0: q.flip()
    f.add(q)


# ---------- hung from the body ----------
class Girth:
    """how far the body reaches at each height and turn"""
    def __init__(self, f, w=None):
        V = f.skin.V[f.skin.used]; s = f.skin; m = (s.wa[s.used] < .3) & (s.wh[s.used] < .5); V = V[m]; self.y = np.linspace(-.02, 1.75, 90); self.a = np.linspace(-np.pi, np.pi, 73); T = np.zeros((90, 73)); D = np.stack([np.sin(self.a), np.cos(self.a)])
        for i, y in enumerate(self.y):
            q = V[np.abs(V[:, 1] - y) < .03][:, [0, 2]]
            if len(q): T[i] = (q @ D).max(0)
        self.T = ndimage.gaussian_filter(T, (1.2, 1.0), mode=('nearest', 'wrap'))
    def __call__(self, y, a):
        y, a = np.broadcast_arrays(np.asarray(y, float), np.asarray(a, float)); r = ndimage.map_coordinates(self.T, [np.interp(y.ravel(), self.y, np.arange(90)), np.interp((a.ravel() + np.pi) % (2 * np.pi) - np.pi, self.a, np.arange(73))], order=1, mode='nearest').reshape(y.shape); return r if y.ndim else float(r)


def girth(f):
    if not hasattr(f, '_g'): f._g = Girth(f)
    return f._g


def skirt(f, y0, y1, a0=-np.pi, a1=np.pi, flare=.10, off=.012, fold=.018, nf=9, rows=11, cols=44, a='body', b=None, wa='cloth', wb=None, paint=None, line=None, seed=1, legw=.62, hang=1.0, cutf=None, wide=None, back=0.0, chain=None, thick=.006, edge=None, **opt):
    """what hangs from the waist: from height y0 to y1 (a number, or a function of the turn), from turn a0 round to a1 (0 in front, + to the left); flare: how far
    out the hem stands; fold: how deep its folds are; line: the colour of its lining; cutf(turn, depth): cuts its shape (keeps above 0)"""
    g = girth(f); full = (a1 - a0) > 2 * np.pi - .01; A = np.linspace(a0, a1, cols + (1 if full else 0))[:cols if full else None]; t = np.linspace(0, 1, rows); yb = y1(A) if callable(y1) else np.full(len(A), float(y1)); ya = y0(A) if callable(y0) else np.full(len(A), float(y0)); G = np.zeros((rows, len(A), 3)); rng = np.random.default_rng(seed); ph = rng.uniform(0, 6.28, 4); prev = None
    r0 = g(ya, A) + off
    for i, u in enumerate(t):
        y = ya + (yb - ya) * u; r = np.maximum(g(y, A) + off, r0 * (1 - .04 * u)); r = r + flare * u ** 1.15 * (1 if wide is None else wide(A)) + back * u ** 1.6 * np.maximum(-np.cos(A), 0)
        if prev is not None: r = np.maximum(r, prev - .004)
        prev = r; w = u ** .8; r = r + fold * w * (np.cos(nf * A + ph[0]) + .5 * np.cos((nf * 1.7) * A + ph[1] + u * 1.4) + .35 * np.cos(nf * .55 * A + ph[2]))
        G[i] = np.stack([np.sin(A) * r, y, np.cos(A) * r], 1)
    U = np.repeat(t[:, None], len(A), 1); L = (np.sin(A) * .5 + .5)[None].repeat(rows, 0); L = sstep(.18, .82, L); k = sstep(.02, .55, U * (yb[None] * 0 + (ya - yb).max() / .8)) * legw
    if chain: W = chainw(f, chain, G.reshape(-1, 3))[:].reshape(rows, len(A), -1); W = W * sstep(0, .12, U)[..., None] + f.w('hips') * (1 - sstep(0, .12, U)[..., None])
    else: W = f.w('hips') * (1 - k[..., None]) + f.w('legL') * (k * L)[..., None] + f.w('legR') * (k * (1 - L))[..., None]
    p = sheet(G, W, wrap=full, a=a, b=b, wa=wa, wb=wb, paint=paint or {'gold': 'metal'}.get(wa, wa), seed=seed, **opt); p.at['fl'] = (np.clip(U, 0, 1) ** 1.1 * hang).ravel() * .75; p.at['ang'] = np.tile(A, rows); p.at['dep'] = U.ravel()
    if (normals(p.V, p.F) * (p.V * [1, 0, 1])).sum(1).mean() < 0: p.flip()
    if cutf is not None: p = clip(p, cutf(p.at['ang'], p.at['dep']))
    hem_dist(p, edge or (lambda c, P: True)); q = lining(p, .004, line); lip(p, thick, .004); f.add(q, p); return p


def chainw(f, c, V, n=None):
    """tied to a chain's three hinges by how far below its root a corner is"""
    y0 = f.P[c][1]; s = f.P[c][1] - f.P[c + '1'][1]; u = np.clip((y0 - V[:, 1]) / s, 0, 2.999); W = np.zeros((len(V), f.w('hips').shape[1]), np.float32); i = u.astype(int); t = sstep(.55, 1.0, u - i); I = np.array([f.bi(c), f.bi(c + '1'), f.bi(c + '2')]); r = np.arange(len(V)); W[r, I[i]] += 1 - t; W[r, I[np.minimum(i + 1, 2)]] += t; return W


def cloak(f, y0, y1, half=1.9, flare=.16, off=.03, a='cape', line=None, fold=.03, nf=7, seed=2, chain='cape', shoulder=.0, **opt):
    """a cloak down the back on the 'cape' chain: half: how far round it comes to either side"""
    if chain not in f.bones: f.chain(chain, [0, y0, f.P['armL'][2] - .10], y0 - y1, 'spine')
    y = f.P[chain][1]; rows, cols = opt.pop('rows', 14), opt.pop('cols', 34); A = np.linspace(np.pi - half, np.pi + half, cols); g = girth(f); t = np.linspace(0, 1, rows); G = np.zeros((rows, cols, 3)); rng = np.random.default_rng(seed); ph = rng.uniform(0, 6.28, 3); yb = y1(A) if callable(y1) else y1; prev = None
    for i, u in enumerate(t):
        yy = y0 + (yb - y0) * u; r = g(yy, A) + off; r = np.maximum(r, (prev if prev is not None else 0) - .012) ; prev = r; r = r + flare * u ** 1.2 + fold * sstep(.03, .5, u) * (np.cos(nf * A + ph[0]) + .5 * np.cos(nf * 1.8 * A + ph[1] + u))
        G[i] = np.stack([np.sin(A) * r * (1 - .1 * u), yy * np.ones(cols), np.cos(A) * r - .02 * u], 1)
    V = G.reshape(-1, 3); W = chainw(f, chain, V); k = sstep(0, .14, np.repeat(t, cols))[:, None]; W = W * k + f.near(V) * (1 - k); p = sheet(G, W, a=a, **dict(dict(wa='cloth', paint='cloth', seed=seed), **opt)); p.at['fl'] = np.repeat(t ** 1.3, cols) * .8; p.at['dep'] = np.repeat(t, cols); p.at['ang'] = np.tile(A, rows)
    if (normals(p.V, p.F)[:, 2]).mean() > 0: p.flip()
    hem_dist(p, None); q = lining(p, .005, line); lip(p, .007, .004); f.add(q, p); return p


def band(f, y, h, off=.014, a='leather', wa='leather', b=None, wb=None, bones=None, tilt=0.0, n=40, prof=None, a0=-np.pi, a1=np.pi, dy=None, paint=None, **opt):
    """a belt or a sash round the trunk at height y, h high. dy(turn): how far it dips"""
    g = girth(f); full = a1 - a0 > 6.28; A = np.linspace(a0, a1, n + (1 if full else 0))[:n if full else None]; pr = prof or [(-.5, .0), (-.46, .8), (-.2, 1.0), (.2, 1.0), (.46, .8), (.5, .0)]; G = []
    for u, o in pr: yy = y + u * h + (dy(A) if dy else 0) + tilt * np.sin(A); r = g(yy * 1.0, A) * .5 + g(np.full(len(A), y), A) * .5 + off * (.35 + .65 * o); G.append(np.stack([np.sin(A) * r, yy, np.cos(A) * r], 1))
    G = np.array(G)[::-1]; V = G.reshape(-1, 3); W = f.near(V) if bones is None else f.w(*bones, n=len(V)); p = sheet(G, W, wrap=full, a=a, b=b, wa=wa, wb=wb, paint=paint or {'gold': 'metal'}.get(wa, wa), **opt)
    if (normals(p.V, p.F) * (p.V * [1, 0, 1])).sum(1).mean() < 0: p.flip()
    hem_dist(p, None); return f.add(p)


def collar(f, h=.12, open_=.5, flare=.05, a='body', b='trim', back=1.0, front=.7, low=.0, point=.0, wa='cloth', wb='gold', line=None, r0=.012, trim=.012, n=30, tilt=0.0, **opt):
    """a collar standing about the neck, open in front by `open_` to either side; h: its height at the back; point: how much higher where it ends"""
    J = f.J; c = J['neck01']; A = np.linspace(open_, 2 * np.pi - open_, n); S = f.skin; m = (S.up > .82) & (S.wa < .5) & (S.wh < .98); V = S.V[m]; D = np.stack([np.sin(A), np.cos(A)]); G = []
    y0 = c[1] - .022 + low; rows = 7
    for i, u in enumerate(np.linspace(0, 1, rows)):
        hh = h * (front + (back - front) * (.5 - .5 * np.cos(A))) + point * np.exp(-((np.minimum(A, 2 * np.pi - A) - open_) / .5) ** 2); y = y0 + hh * u - .045 * (1 - u) * np.cos(A) * .9; r = []
        for k in range(n): q = V[np.abs(V[:, 1] - min(y[k], c[1] + .05)) < .022][:, [0, 2]] - [0, c[2]]; r.append((q @ D[:, k]).max() if len(q) else .07)
        r = ndimage.gaussian_filter1d(np.array(r), 2.0, mode='nearest') if i == 0 else r_; r_ = r; rr = r * (1 - .10 * np.sin(u * 3.14)) + r0 + flare * u ** 1.6; G.append(np.stack([np.sin(A) * rr, y, c[2] + np.cos(A) * rr - tilt * u], 1))
    G = np.array(G)[::-1]; p = sheet(G, f.w(('spine', .85), ('head', .15), n=rows * n), a=a, b=b, wa=wa, wb=wb, paint={'gold': 'metal'}.get(wa, wa), trim=trim, **opt)
    if (normals(p.V, p.F) * ((p.V - c) * [1, 0, 1])).sum(1).mean() < 0: p.flip()
    hem_dist(p, None); q = lining(p, .007, line); lip(p, .007, .003); f.add(q, p); return p


class Limb:
    """how thick a limb is at each depth down it and each turn round it (0 outward, + to the front)"""
    def __init__(self, f, bone):
        s = f.skin; sd = 1 if bone[-1] == 'L' else -1; self.R = R = f.body.R[bone]; self.C = C = f.P[bone]; self.X, self.Y, self.Z = R[:, 0] * sd, R[:, 1], R[:, 2]; nx = {'arm': 'fore', 'fore': 'hand', 'leg': 'shin', 'shin': 'foot'}[bone[:-1]] + bone[-1]; self.len = np.linalg.norm(f.P[nx] - C); i = np.isin(np.arange(len(s.V)), s.used) & (s.side == sd); W = s.W[:, f.bi(bone)] + (s.W[:, f.bi(nx)] if nx in f.bones else 0); V = s.V[i & (W > .35)] - C; ln = -(V @ self.Y) / self.len
        self.t = np.linspace(-.25, 1.2, 40); self.a = np.linspace(-np.pi, np.pi, 37); D = np.cos(self.a)[:, None] * self.X + np.sin(self.a)[:, None] * self.Z; T = np.full((40, 37), np.nan)
        for k, t in enumerate(self.t):
            q = V[np.abs(ln - t) < .045]
            if len(q) > 6: T[k] = (q @ D.T).max(0)
        ok = ~np.isnan(T[:, 0]); T = np.stack([np.interp(self.t, self.t[ok], T[ok, j]) for j in range(37)], 1); self.T = ndimage.gaussian_filter(T, (.8, 1.0), mode=('nearest', 'wrap')); self.bone = bone; self.nx = nx
    def r(self, t, a): t, a = np.broadcast_arrays(np.asarray(t, float), np.asarray(a, float)); return ndimage.map_coordinates(self.T, [np.interp(t.ravel(), self.t, np.arange(40)), np.interp((a.ravel() + np.pi) % (2 * np.pi) - np.pi, self.a, np.arange(37))], order=1, mode='nearest').reshape(t.shape)
    def at(self, t, a, off=0.0): t, a = np.broadcast_arrays(np.asarray(t, float), np.asarray(a, float)); r = self.r(t, a) + off; return self.C - (t * self.len)[..., None] * self.Y + (np.cos(a) * r)[..., None] * self.X + (np.sin(a) * r)[..., None] * self.Z


def limb(f, bone):
    if not hasattr(f, '_l'): f._l = {}
    if bone not in f._l: f._l[bone] = Limb(f, bone)
    return f._l[bone]


def cuff(f, bone, t0, t1, off=.012, a='leather', b=None, wa='leather', wb=None, flare=(0, 0), half=180, cut0=None, cut1=None, rows=4, n=20, turn=0, belly=.0, paint=None, edge=None, **opt):
    """a band, a cuff, a greave: round a limb from t0 to t1 down it (0 .. 1). flare: how much further its two ends stand off; half: how far round it comes
    (degrees either way of `turn`: 0 outward, 90 in front); cut0, cut1(turn): how its ends are cut"""
    L = limb(f, bone); full = half >= 180; A = (np.linspace(-np.pi, np.pi, n + 1)[:-1] if full else np.radians(np.linspace(-half, half, n))) + np.radians(turn); u = np.linspace(0, 1, rows)[:, None]; T0 = t0 + (cut0(A - np.radians(turn)) if cut0 else 0) * np.ones(len(A)); T1 = t1 + (cut1(A - np.radians(turn)) if cut1 else 0) * np.ones(len(A)); t = T0 * (1 - u) + T1 * u; o = off + flare[0] * (1 - u) ** 2 + flare[1] * u ** 2 + belly * np.sin(np.pi * u); G = L.at(t, np.broadcast_to(A, t.shape), o); W = f.near(G.reshape(-1, 3)) if (t0 < .12 or t1 > .9) and bone[:-1] in ('arm', 'leg') else f.w(bone, n=G.shape[0] * G.shape[1])
    p = sheet(G, W, wrap=full, a=a, b=b, wa=wa, wb=wb, paint=paint or {'gold': 'metal'}.get(wa, wa), **opt); ax = L.C - (t * L.len)[..., None] * L.Y
    if (normals(p.V, p.F) * (p.V - ax.reshape(-1, 3))).sum() < 0: p.flip()
    hem_dist(p, edge); lip(p, .006, .008); return f.add(p)


# ---------- plate ----------
def pauldron(f, side, size=1.0, lames=3, a='metal', b='trim', wa='metal', wb='gold', off=.02, trimw=.010, step=.062, flare=.016, up=.0, half=118, point=.0, cup=(1.0, 1.0, 1.0), **opt):
    """plates over a shoulder: a cup, and under it so many lames one below another down the arm. half: how far round the arm they come (degrees);
    point: how much longer they are at their middle"""
    S = 'L' if side > 0 else 'R'; R = f.body.R['arm' + S]; C = f.P['arm' + S]; X, Y, Z = R[:, 0] * side, R[:, 1], R[:, 2]; s = f.skin; V = s.V[s.used]; V = V[(s.side[s.used] == side) & (s.wa[s.used] > .4)] - C; ln = -(V @ Y); pt = {'gold': 'metal'}.get(wa, wa)
    def reach(t, ph):       # how far the arm goes at a depth t down it, turned ph from outward
        q = V[np.abs(ln - t) < .025]; D = np.cos(ph)[:, None] * X + np.sin(ph)[:, None] * Z; return (q @ D.T).max(0) if len(q) else np.full(len(ph), .05)
    n = 17; ph = np.radians(np.linspace(-half, half, n)); base = np.max([reach(t, ph) for t in (.0, .03, .06)], 0); base = ndimage.gaussian_filter1d(base, 1.5, mode='nearest'); out = []
    for i in range(lames, 0, -1):       # the lowest first
        t0 = .010 + (i - 1) * step * size; h = step * 1.75 * size; G = []
        for u in np.linspace(0, 1, 6): r = (base + (off + flare * u ** 1.6 + (lames - i) * .004 + .006 * np.sin(u * 3.14)) * size) * (1 - .05 * u); t = t0 + h * u + point * u * np.cos(ph / np.radians(half) * 1.57); G.append(C + np.outer(r * np.cos(ph), X) + np.outer(r * np.sin(ph), Z) - t[:, None] * Y)
        out.append(sheet(np.array(G), f.w(('arm' + S, .92), ('spine', .08), n=6 * n), a=a, b=b, wa=wa, wb=wb, paint=pt, trim=trimw, **opt))
    A = norm(X * .80 + Y * .75); B = norm(np.cross(Z, A)); m = 20; th = np.arange(m) / m * 2 * np.pi; c = C + Y * (.012 + up) - X * .012; rx, ry, rz = (.098 * size * k + off * .8 for k in cup); G = []; mx = np.radians(98)
    for u in np.linspace(1, .02, 7): q = mx * u; G.append(c + A * (np.cos(q) * rx * .92) + np.outer(np.sin(q) * np.cos(th) * ry * 1.02 * (1 + .10 * u ** 6), B) + np.outer(np.sin(q) * np.sin(th) * rz * 1.10 * (1 + .10 * u ** 6), Z))
    out.append(sheet(np.array(G), f.w(('arm' + S, .62), ('spine', .38), n=7 * m), wrap=True, a=a, b=b, wa=wa, wb=wb, paint=pt, trim=trimw * 1.15, **opt))
    for i, p in enumerate(out):
        orient(p, C - Y * .05 if i < len(out) - 1 else c)
        if i == len(out) - 1: hem_dist(p, lambda k, P: len(P) > 20 and np.linalg.norm(P - P.mean(0), axis=1).mean() > .04)
        else: hem_dist(p)
        lip(p, .008, .012); f.add(p)
    return out


def ball(f, at, r, bone, a='trim', wa='gold', n=8, sx=1, sy=1, sz=1, **opt):
    m = n // 2 + 1; T = np.linspace(0, np.pi, m); A = np.arange(n) / n * 2 * np.pi; G = np.stack([np.stack([np.sin(t) * np.sin(A) * sx, np.full(n, np.cos(t)) * sy, np.sin(t) * np.cos(A) * sz], 1) for t in T]) * r + np.asarray(at); W = f.w(*(bone if isinstance(bone, list) else [bone]), n=m * n)
    p = sheet(G, W, wrap=True, a=a, wa=wa, paint=opt.pop('paint', {'gold': 'metal'}.get(wa, wa)), **opt)
    if (normals(p.V, p.F) * (p.V - np.asarray(at))).sum() < 0: p.flip()
    return f.add(p)


def tor(f, at, R, r, bone, a='trim', wa='gold', up=(0, 1, 0), n=18, m=5, sx=1.0, arc=1.0, **opt):
    """a ring round `up`"""
    u = norm(np.asarray(up, float)); x = norm(np.cross(u, [0, 0, 1.0] if abs(u[2]) < .9 else [1.0, 0, 0])); z = np.cross(x, u); A = np.arange(n) / n * 2 * np.pi; B = np.arange(m) / m * 2 * np.pi; G = np.array([[np.asarray(at) + (np.cos(a_) * x * sx + np.sin(a_) * z) * (R + r * np.cos(b_)) + u * r * np.sin(b_) for a_ in A] for b_ in B] + [[np.asarray(at) + (np.cos(a_) * x * sx + np.sin(a_) * z) * (R + r) for a_ in A]]); p = sheet(G, f.w(*(bone if isinstance(bone, list) else [bone]), n=(m + 1) * n), wrap=True, a=a, wa=wa, paint=opt.pop('paint', {'gold': 'metal'}.get(wa, wa)), **opt); c = np.array([(np.asarray(at) + (np.cos(a_) * x * sx + np.sin(a_) * z) * R) for _ in range(m + 1) for a_ in A])
    if (normals(p.V, p.F) * (p.V - c)).sum() < 0: p.flip()
    return f.add(p)


def gem(f, at, r, bone, out=(0, 0, 1), a='glow', setting='trim', h=1.0, tall=1.0, glow=.9):
    """a cut stone in a setting, facing `out`"""
    o = norm(np.asarray(out, float)); u = np.array([0, 1.0, 0]) - o * o[1]; u = norm(u); x = np.cross(u, o); at = np.asarray(at, float); w = lambda n: f.w(*(bone if isinstance(bone, list) else [bone]), n=n); n = 8; A = (np.arange(n) + .5) / n * 2 * np.pi
    rg = lambda q, d: at + o * d + np.cos(A)[:, None] * x * q + np.sin(A)[:, None] * u * q * tall
    if setting: f.add(orient(sheet(np.array([rg(r * 1.0, r * .32), rg(r * 1.18, r * .4), rg(r * 1.42, r * .12), rg(r * 1.4, -r * .3)]), w(4 * n), wrap=True, a=setting, wa='gold', paint='metal'), at - o * r))
    P = np.concatenate([rg(r * 1.02, r * .2), rg(r * .62, r * .62 * h), [at + o * r * .66 * h]]); F = []
    for i in range(n): j = (i + 1) % n; F += [[i, j, n + i], [j, n + j, n + i], [n + i, n + j, 2 * n]]
    F = np.array(F); V = P[F.ravel()]; p = Piece(V, np.arange(len(V)).reshape(-1, 3), w(len(V)), a, None, 'crystal', None, 'crystal', glow=glow); return f.add(orient(p, at - o * r))


def orient(p, c):
    if (normals(p.V, p.F) * (p.V - np.asarray(c))).sum() < 0: p.flip()
    return p


def cord(f, path, r, bone=None, a='trim', wa='gold', n=6, steps=14, flat=1.0, up=None, taper=None, **opt):
    """a cord, a chain, a spike, a horn: a round thing along a curve"""
    P = curve(path, steps) if len(path) > 2 or steps != 14 else np.linspace(path[0], path[-1], 2 if len(path) == 2 and taper is None else steps); q = np.full(len(P), r) if taper is None else r * np.array([taper(t) for t in np.linspace(0, 1, len(P))]); W = f.near(P) if bone is None else f.w(*(bone if isinstance(bone, list) else [bone]), n=len(P))
    p = tube(P, q, n, W, flat=flat, up=up, a=a, wa=wa, paint=opt.pop('paint', {'gold': 'metal'}.get(wa, wa)), **opt); ax = P[np.minimum((p.at['u'] * (len(P) - 1)).round().astype(int), len(P) - 1)]
    if (normals(p.V, p.F) * (p.V - ax)).sum() < 0: p.flip()
    return f.add(p)


# ---------- hair ----------
class Scalp:
    def __init__(self, f):
        s = f.skin; self.f = f; m = np.isin(np.arange(len(s.V)), s.used) & (s.wh > .55); self.V = s.V[m]; self.N = s.N[m]; self.t = cKDTree(self.V); self.e = f.face['eye']; self.u = f.face['ew']; c = self.V[self.V[:, 1] > self.e[1]]; self.c = np.array([0, self.e[1] + self.u * 1.2, (c[:, 2].min() + c[:, 2].max()) / 2]); self.top = c[:, 1].max(); self.back = c[:, 2].min(); self.front = c[:, 2].max(); self.half = c[:, 0].max()
        b = np.isin(np.arange(len(s.V)), s.used) & (s.wa < .9); self.bV, self.bN = s.V[b], s.N[b]; self.bt = cKDTree(self.bV)
    def ang(self, V): return np.arctan2(V[..., 0], V[..., 2] - self.c[2])
    def line(self, a, hi=0.0, side=0.0, nape=0.0, burn=0.0):
        """how low hair grows at each turn round the head"""
        a = np.abs(np.degrees(a)); u = self.u; return self.e[1] + u * np.interp(a, [0, 25, 48, 62, 76, 88, 104, 118, 140, 180], [3.9 + hi, 3.75 + hi, 3.0 + hi * .8 + side, 1.8 + side, .1 + burn, .9 + side, .6, -1.6 + nape, -3.2 + nape, -3.5 + nape])
    def out(self, p, h):
        """pushes a point out of the head and shoulders until it stands h off them"""
        d, i = self.bt.query(p, 4); n = norm(self.bN[i].mean(0)); q = ((p - self.bV[i]) @ n).mean(); return p + n * (h - q) if q < h else p


def scalp(f):
    if not hasattr(f, '_sc'): f._sc = Scalp(f)
    return f._sc


def haircap(f, a='hair', off=.006, field=None, **ln):
    """the hair close to the head, under the locks"""
    S = scalp(f); s = f.skin; V = s.V; q = V[:, 1] - S.line(S.ang(V), **ln); q = np.where(s.wh > .55, q, -1.0); q = q if field is None else AND(q, field(V)); p = f.skin.cut(q, lambda _: off * (1 + 0 * V[:, 0]), 2, a=a, wa='hair', paint='hair', strands=26); p.at['u'] = np.clip((S.top - p.V[:, 1]) / (S.top - S.e[1]), 0, 1) * .7 + .1; p.at['v'] = S.ang(p.V) / 2; p = M.thin(p, .3); hem_dist(p); return f.add(p)


def lock(f, P, w, flat=.24, a='hair', b=None, up=None, n=5, W=None, prof=None, seed=0, curl=0.0, **opt):
    """one lock of hair along P (its points), w across at its widest"""
    t = np.linspace(0, 1, len(P)); pr = prof(t) if prof else np.interp(t, [0, .12, .45, .8, 1], [.18, .7, 1.0, .62, .04]); 
    if W is None: W = f.w('head', n=len(P))
    p = tube(P, w * pr, n, W, flat=flat, up=up, a=a, b=b, wa='hair', paint='hair', seed=seed, **opt); ax = P[np.minimum((p.at['u'] * (len(P) - 1)).round().astype(int), len(P) - 1)]
    if (normals(p.V, p.F) * (p.V - ax)).sum() < 0: p.flip()
    return p


def comb(f, roots, flow, length, w, steps=9, lift=.012, grav=.0, flat=.24, a='hair', seed=3, jit=.06, weights=None, hug=1.0, b=None, vary=.25, **opt):
    """locks grown from the head: roots (points on it), flow(p, root, t) the way they lie, length and w for each (or one for all); they keep off the head
    and the shoulders by lift(t). weights(P): what they are tied to"""
    S = scalp(f); rng = np.random.default_rng(seed); L = []; ln = np.broadcast_to(length, (len(roots),)); ww = np.broadcast_to(w, (len(roots),))
    for j, r in enumerate(np.asarray(roots, float)):
        p = S.out(r, .004); P = [p]; l = ln[j] * (1 + rng.uniform(-vary, vary) * .5); st = l / (steps - 1); jv = rng.normal(0, jit, 3); d0 = None; vol = rng.uniform(.75, 1.3)
        for i in range(1, steps):
            t = i / (steps - 1); d = norm(np.asarray(flow(p, r, t), float) + jv * (.4 + t)); d = norm(d + np.array([0, -1, 0]) * grav * t); d = d if d0 is None else norm(d0 * .45 + d * .55); d0 = d; q = p + d * st; h = (lift(t) if callable(lift) else lift) * vol; q = S.out(q, h) if hug else q; p = q; P.append(p)
        P = np.array(P); n = norm(P[len(P) // 2] - S.c); L.append(lock(f, P, ww[j] * rng.uniform(.8, 1.2), flat, a, b, up=np.cross(norm(P[1] - P[0]), n) if 0 else n, W=weights(P) if weights else None, seed=int(rng.integers(1, 900)), **opt))
    q = L[0].join(*L[1:]) if len(L) > 1 else L[0]; q.opt['ao'] = opt.get('ao', .8); return f.add(q)


def roots(f, rows, n, a0=-np.pi, a1=np.pi, seed=1, u0=0.02, u1=.97, **ln):
    """places on the head for locks to grow from: in rows from the hairline (0) up to the crown (1)"""
    S = scalp(f); rng = np.random.default_rng(seed); R = []
    for i, u in enumerate(np.linspace(u0, u1, rows)):
        m = max(3, int(round(n * np.cos(u * 1.35)))); A = a0 + (np.arange(m) + .5 + (i % 2) * .5 * 0 + rng.uniform(-.22, .22, m)) / m * (a1 - a0)
        for a in A:
            y0 = S.line(a, **ln); y = y0 + (S.top - y0) * (u ** .8); el = np.sqrt(max(0, 1 - ((y - S.c[1]) / (S.top - S.c[1] + 1e-6)) ** 2)) if y > S.c[1] else 1.0; q = np.array([np.sin(a) * S.half * el, y, S.c[2] + np.cos(a) * (S.front - S.c[2]) * el]); d, k = S.t.query(q); R.append(S.V[k])
    return np.array(R)


# ---------- faces to begin from ----------
def face_f(**k):
    """a young woman's face, fine-boned; k: what is hers alone"""
    d = {'head/head-oval': .45, 'head/head-scale-horiz-decr': .12, 'chin/chin-triangle': .30, 'chin/chin-width-decr': .35, 'chin/chin-height-decr': .12, '*cheek/?-cheek-bones-incr': .45, '*cheek/?-cheek-volume-decr': .15, 'nose/nose-scale-horiz-decr': .45, 'nose/nose-point-width-decr': .5, 'nose/nose-scale-depth-decr': .2, 'nose/nose-point-up': .25, 'nose/nose-width2-decr': .4,
         '*eyes/?-eye-scale-incr': .95, '*eyes/?-eye-height2-incr': .25, '*eyes/?-eye-corner2-up': .45, 'mouth/mouth-upperlip-volume-incr': .35, 'mouth/mouth-lowerlip-volume-incr': .45, 'mouth/mouth-scale-horiz-decr': .15, 'mouth/mouth-angles-up': .12, 'neck/neck-scale-horiz-decr': .35, 'forehead/forehead-scale-vert-decr': .1}
    d.update({n.replace('__', '/').replace('_', '-') if '/' not in n else n: v for n, v in k.pop('t', {}).items()}); return d


def face_m(**k):
    """a young man's, squarer and leaner"""
    d = {'head/head-oval': .15, 'chin/chin-prominent-incr': .35, 'chin/chin-bones-incr': .35, 'chin/chin-height-incr': .1, '*cheek/?-cheek-bones-incr': .5, '*cheek/?-cheek-volume-decr': .4, 'nose/nose-scale-horiz-decr': .3, 'nose/nose-point-width-decr': .3, 'nose/nose-width2-decr': .3, '*eyes/?-eye-scale-incr': .45, '*eyes/?-eye-corner2-up': .2, 'eyebrows/eyebrows-trans-down': .25, 'mouth/mouth-lowerlip-volume-incr': .15}
    d.update(k.pop('t', {})); return d


def bun(f, at, r, a='hair', turns=8, seed=3, sy=.86, bone='head', w=.42):
    """hair wound into a knot"""
    at = np.asarray(at, float); ball(f, at, r * .92, bone, a + '-0.15' if '+' not in a and '-' not in a else a, 'hair', 14, sy=sy, paint='hair', strands=14); L = []; rng = np.random.default_rng(seed)
    for i in range(turns * 2):
        th = rng.uniform(0, 6.28); ax = norm(np.array([rng.normal(0, .5), 1.0, rng.normal(0, .5)])); u = norm(np.cross(ax, [0, 0, 1.0])); v = np.cross(ax, u); h = (i / (turns * 2 - 1) - .5) * 1.5; q = np.linspace(0, rng.uniform(2.6, 4.2), 12) + th; R = np.sqrt(max(.05, 1 - h * h * .9)); P = at + (np.cos(q)[:, None] * u * R + np.sin(q)[:, None] * v * R + ax * h * .9) * r * .84 * np.array([1, sy, 1]); L.append(lock(f, P, r * w, .34, a, up=norm(P[6] - at), W=f.w(bone, n=12), seed=seed * 7 + i, prof=lambda t: np.interp(t, [0, .15, .85, 1], [.2, 1, 1, .2])))
    q = L[0].join(*L[1:]); return f.add(q)


def tail(f, chain, at, length, r, n=16, parent='head', a='hair', seed=5, spread=.55, taper=1.0, wave=.02, dirn=(0, -1, 0), b=None, w=.5, curl=0.0, steps=14):
    """a tail of hair hanging on a chain of its own"""
    at = np.asarray(at, float)
    if chain not in f.bones: f.chain(chain, at, length, parent)
    rng = np.random.default_rng(seed); L = []; d = norm(np.asarray(dirn, float)); x = norm(np.cross(d, [0, 0, 1.0])); z = np.cross(d, x)
    for i in range(n):
        an = i * 2.39996; q = np.sqrt((i + .5) / n); o = np.cos(an) * x + np.sin(an) * z; ln = length * rng.uniform(.78, 1.05); t = np.linspace(0, 1, steps); body = np.interp(t, [0, .06, .3, .7, 1], [.45, .8, 1.0, .72 * taper, .30 * taper]); P = at + np.outer(t * ln, d) + (o * r * q)[None] * body[:, None] * (1 + spread * t[:, None] * .5) + np.outer(np.sin(t * (5 + 2 * curl) + an) * wave * t, x) + np.outer(np.cos(t * (4.4 + 2 * curl) + an * 1.3) * wave * t, z)
        if curl: P += r * curl * .5 * t[:, None] * (np.cos(t * 14 * curl + an)[:, None] * x + np.sin(t * 14 * curl + an)[:, None] * z)
        W = chainw(f, chain, P); L.append(lock(f, P, r * w * rng.uniform(.8, 1.15), .36, a, b, up=o, W=W, seed=int(rng.integers(1, 900)), prof=lambda t: np.interp(t, [0, .1, .5, .85, 1], [.55, .9, 1, .6, .05])))
    q = L[0].join(*L[1:]); q.at['fl'] = np.clip((at[1] - q.V[:, 1]) / length, 0, 1) * .5; return f.add(q)


def sheetq(f, pts, bone, a='body', b='trim', wa='cloth', wb='gold', t=.006, trim=.010, n=(6, 6), bulge=0.0, both=True, near=False, **opt):
    """a flat sheet between four corners (top left, top right, bottom right, bottom left), bowed out by `bulge`"""
    A, B, C, D = (np.asarray(p, float) for p in pts); m, k = n; u = np.linspace(0, 1, m)[:, None, None]; v = np.linspace(0, 1, k)[None, :, None]; G = (A * (1 - v) + B * v) * (1 - u) + (D * (1 - v) + C * v) * u; N = norm(np.cross(B - A, D - A)); G = G + N * bulge * np.sin(np.pi * u) * np.sin(np.pi * v) if bulge else G
    W = f.near(G.reshape(-1, 3)) if near else f.w(*(bone if isinstance(bone, list) else [bone]), n=m * k); p = sheet(G, W, a=a, b=b, wa=wa, wb=wb, paint=opt.pop('paint', {'gold': 'metal'}.get(wa, wa)), trim=trim, **opt); hem_dist(p, None)
    if both: q = lining(p, t, dark=-.1); f.add(q)
    lip(p, t, .002); return f.add(p)


def strap(f, pts, w=.03, off=.022, a='leather', b=None, wa='leather', wb=None, n=22, closed=False, stitch=1, paint=None, **opt):
    """a strap laid on the body through a few points: drawn to it and standing off it by `off`"""
    P = curve(np.asarray(pts, float), n); t = cKDTree(f.skin.V[f.skin.used]); S = f.skin; Vu, Nu = S.sm(8)[S.used], None
    if not hasattr(f, '_n8'): N = np.zeros_like(S.V); N[S.used] = normals(S.sm(8), S.F)[S.used]; f._n8 = N[S.used]
    Nu = f._n8; t = cKDTree(Vu); d, i = t.query(P, 6); N = norm(Nu[i].mean(1)); C = Vu[i].mean(1); P = P - ((P - C) * N).sum(1)[:, None] * N + N * off; P = ndimage.gaussian_filter1d(P, 1.0, axis=0, mode='nearest'); T = norm(np.gradient(P, axis=0)); X = norm(np.cross(T, N)); G = np.stack([P + X * w * u + N * o for u, o in ((-.5, -.008), (-.47, .001), (0, .003), (.47, .001), (.5, -.008))], 1); W = f.near(G.reshape(-1, 3)); p = sheet(G, W, a=a, b=b, wa=wa, wb=wb, paint=paint or {'gold': 'metal'}.get(wa, wa), stitch=stitch, **opt)
    if (normals(p.V, p.F).reshape(-1, 5, 3)[:, 2] * N).sum() < 0: p.flip()
    p.at['hd'] = np.tile(np.array([0, .003, w / 2, .003, 0]), n); p.at['hs'] = np.repeat(np.linspace(0, 1, n) * np.linalg.norm(np.diff(P, axis=0), axis=1).sum(), 5); return f.add(p)


def box(f, c, X, Y, Z, size, a, bone, b=None, wa='leather', wb=None, bev=.18, paint=None, **opt):
    """a small case with rounded edges (a pouch, a book): c its middle, X, Y, Z its sides, size its width, height and depth"""
    X, Y, Z = (norm(np.asarray(q, float)) for q in (X, Y, Z)); w, h, d = (q / 2 for q in size); n = 16; A = (np.arange(n) + .5) / n * 2 * np.pi; k = lambda v: np.sign(v) * np.abs(v) ** .35; cx, cy = k(np.cos(A)), k(np.sin(A)); G = []
    for z, q in ((-1, .55), (-1, .90), (-.72, 1.0), (.72, 1.0), (1, .90), (1.03, .5), (1.05, .01)): G.append(np.asarray(c) + np.outer(cx * w * q, X) + np.outer(cy * h * q, Y) + Z * d * z)
    p = sheet(np.array(G), f.w(*(bone if isinstance(bone, list) else [bone]), n=7 * n), wrap=True, a=a, b=b, wa=wa, wb=wb, paint=paint or {'gold': 'metal'}.get(wa, wa), **opt); return f.add(orient(p, c))
