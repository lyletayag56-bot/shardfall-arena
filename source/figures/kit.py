"""Pieces that more than one hero wears, each a line where it is used: plate for the chest, the thighs and the shins, helms, hoods, beards,
tabards, gloves. All lengths in metres; colours are the look's names."""
from figure import *
from wear import *
import anime
MET = dict(wa='metal', wb='gold')


def person(key, sex, who='lean', tall=None, grip=(.25, 1), head=None, t=None, **k):
    """a body to begin from: lean, strong, huge, slight; k: what of it is this hero's alone"""
    B = {'f': {'lean': dict(muscle=.46, weight=.30, height=.56, ideal=1.0, cup=.42, firm=.9, shoulders=.95, waist=.88, legs=1.08), 'strong': dict(muscle=.66, weight=.40, height=.6, ideal=.9, cup=.42, firm=.9, shoulders=1.03, waist=.93, legs=1.05), 'slight': dict(muscle=.38, weight=.26, height=.5, ideal=1.0, cup=.30, firm=.9, shoulders=.92, waist=.88, legs=1.08)},
         'm': {'lean': dict(muscle=.52, weight=.30, height=.70, ideal=1.0, shoulders=1.02, waist=.91, legs=1.06), 'strong': dict(muscle=.74, weight=.42, height=.7, ideal=.95, shoulders=1.09, waist=.93, legs=1.03), 'huge': dict(muscle=.86, weight=.62, height=.66, ideal=.7, shoulders=1.16, waist=1.0, legs=.97), 'slight': dict(muscle=.44, weight=.28, height=.66, ideal=1.0, shoulders=1.0, waist=.90, legs=1.06)}}[sex][who]
    H = head or {'f': 1.27, 'm': {'huge': 1.10, 'strong': 1.16}.get(who, 1.22)}[sex]; T = tall or {'f': 1.95, 'm': {'huge': 2.14, 'strong': 2.10}.get(who, 2.06)}[sex]
    f = Figure(key, sex=sex, head=H, tall=T, grip=grip, hand=k.pop('hand', {'huge': 1.14, 'strong': 1.10}.get(who, 1.03)), t=dict({'neck/neck-scale-horiz-decr': .6} if sex == 'f' or who in ('lean', 'slight') else {}, **(t or {})), **dict(B, **k)); return f


def marks(f): s = f.skin; J = f.J; return s, f.P, J, J['neck01'][1], f.P['hips'][1], np.abs(s.V[:, 0]), girth(f)


def show(f, face=True, arms=None, chest=None, legs_=None, belly=False, **k):
    """the skin that is to be seen: arms (from, to), chest: how low the neck is open, legs (from, to)"""
    s = f.skin; F = [np.where(s.wh > .2, 1.0, -1) if face else np.where(s.wh > 2, 1.0, -1)]
    if arms is not None: F.append(np.minimum(s.arm - arms[0], arms[1] - s.arm) * .3)
    if chest is not None: F.append(np.where((s.up > chest) & (s.wa < .55), 1.0, -1))
    if belly: F.append(np.where((s.up > -.15) & (s.wa < .55), 1.0, -1))
    if legs_ is not None: F.append(np.minimum(s.leg - legs_[0], legs_[1] - s.leg) * .3)
    return f.flesh(OR(*F), **k)


def breast(f, a='body', b='trim', lo=.16, hi=.92, arms=.02, off=.024, ridge=.012, neck=(.80, .05), sex=None, trim=.014, k=12, **o):
    """a breastplate, drawn to a ridge down its middle; neck: (from where up, how wide) it is cut away at the throat"""
    s = f.skin; x = np.abs(s.V[:, 0]); fr = s.V[:, 2] > 0; q = AND(torso(f, lo, hi, arms), np.where(fr, x - np.maximum(s.up - neck[0], 0) * neck[1] / .10, 1.0) if neck else 1 + 0 * x)
    return cut(f, q, lambda z: off + ridge * np.exp(-(np.abs(z.V[:, 0]) / .035) ** 2) * (z.V[:, 2] > 0) + .006 * bump(.62, .2, z.up), k, a, b, trim=trim, **dict(MET, **o))


def faulds(f, n=3, y=None, h=.062, a='body', b='trim', off=.022, step=.014, trim=.009, **o):
    """bands of plate below the waist, each under the one above"""
    y = f.P['hips'][1] + .02 if y is None else y; out = []
    for i in reversed(range(n)): out.append(skirt(f, y - i * h * .72, y - i * h * .72 - h, flare=.012 + .006 * i, off=off + step * i, fold=0, nf=1, rows=4, cols=40, a=a, b=b, trim=trim, legw=.35 * (i + 1) / n, hang=0, **dict(MET, **o)))
    return out


def tasset(f, a, b='trim', at=.62, w=.36, y0=None, l=.30, off=.045, flare=.05, col='body', point=.05, **o):
    """a plate hanging over each thigh, drawn to a point"""
    y0 = f.P['hips'][1] + .03 if y0 is None else y0; c = lambda A, d: w - np.abs(np.abs(A) - at) + 0 * d
    for sd in (1, -1): skirt(f, y0, lambda A, sd=sd: y0 - l - point * np.cos(np.clip((A - sd * at) / w, -1, 1) * 1.57), sd * at - w, sd * at + w, flare, off, 0, 1, 7, 12, a, b, trim=.011, legw=.8, hang=0, **dict(MET, **o))


def tabard(f, name, k=1, w=.10, l=.50, a='cape', b='trim', flare=.03, y=None, off=.026, hem='flat', hang=.55, **o):
    """a cloth hanging before (k 1) or behind (-1) from the belt, on a hinge of its own"""
    hy = f.P['hips'][1]; g = girth(f); y = -.01 if y is None else y; at = [0, hy + y, k * (g(hy + y, 0 if k > 0 else np.pi) + off)]; f.bones.append(name); f.extra.append((name, 'hips', [0.0, y, float(at[2])])); f.P[name] = np.array(at); f.body.R[name] = np.eye(3); u = np.linspace(0, 1, 13); v = np.linspace(-1, 1, 11)
    e = {'flat': lambda q: 0 * q, 'point': lambda q: .11 * (1 - np.abs(q)), 'tail': lambda q: .10 * np.abs(q), 'rag': lambda q: .045 * np.abs(np.sin(q * 7)) + .03 * np.sin(q * 3 + 1)}[hem]
    G = np.array([[[q * (w + flare * t), at[1] + .04 - (l + e(np.array(q))) * t, at[2] + k * (.010 + .06 * t - .028 * q * q + .007 * np.sin(q * 8 + t * 2) * t)] for q in v] for t in u]); p = sheet(G, f.w(name, n=143), a=a, b=b, wa='cloth', wb='gold', paint='cloth', **dict(dict(trim=.013, fold=.005), **o)); orient(p, [0, at[1] - .2, 0]); hem_dist(p, None); p.at['fl'] = np.repeat(u, 11) * hang; f.add(lining(p)); lip(p, .006, .002); return f.add(p)


def greave(f, sd, a='body', b='trim', t0=.02, t1=.93, off=.018, half=128, point=.05, trim=.010, knee=True, k=1.0, **o):
    """plate on the shin, rising to a point over the knee; the knee's own cop"""
    S = 'L' if sd > 0 else 'R'; o = dict(MET, **o); cuff(f, 'shin' + S, t0 + .06, t1, off, a, b, flare=(.006, .010), half=half, turn=90, cut0=lambda A: -point * np.cos(np.clip(A * 1.3, -1.57, 1.57)), cut1=lambda A: .05 * np.cos(A), rows=6, n=22, belly=.005, trim=trim, **o)
    if knee: cop(f, sd, a, b, k, **o)


def cop(f, sd, a='body', b='trim', k=1.0, **o):
    S = 'L' if sd > 0 else 'R'; o = dict(MET, **o); cuff(f, 'shin' + S, -.12 * k, .10 * k, .034, a, b, flare=(-.012, -.010), half=74, turn=90, cut0=lambda A: -.07 * k * np.cos(np.clip(A * 1.25, -1.57, 1.57)), cut1=lambda A: .07 * k * np.cos(np.clip(A * 1.25, -1.57, 1.57)), rows=6, n=14, belly=.018, trim=.009, **o)


def bracer(f, sd, a='body', b='trim', t0=.10, t1=.94, off=.014, flare=.022, point=.06, trim=.009, **o):
    """plate or leather on the forearm, standing off and drawn to a point at the elbow"""
    S = 'L' if sd > 0 else 'R'; return cuff(f, 'fore' + S, t0, t1, off, a, b, flare=(flare, .004), cut0=lambda A: -point * np.cos(np.clip(A - 0, -3.14, 3.14)) * (np.abs(A) < 1.57), rows=6, n=20, belly=.003, trim=trim, **dict(MET, **o))


def glove(f, sd, a='boot', lo=1.80, off=.006, wa='leather', keep=.45, **o): return cut(f, sleeves(f, lo, 3.2, sd), off, 2, a, None, wa, keep=keep, **o)


def cape(f, a='cape', b='trim', y0=None, y1=.30, half=1.75, line=None, flare=.20, off=.040, fold=.032, nf=7, seed=2, trim=.018, hem=None, **o):
    """a cloak from the shoulders to y1 (hem(turn): how much of it is wanting there)"""
    ny = f.J['neck01'][1]; y0 = ny - .035 if y0 is None else y0; ('cape' in f.bones) or f.chain('cape', [0, y0, f.P['armL'][2] - .10], y0 - y1, 'spine'); return cloak(f, y0, (lambda A: y1 + hem(A)) if hem else y1, half, flare, off, a, line, fold, nf, seed, b=b, wb=o.pop('wb', 'gold') if b else None, trim=trim if b else None, **o)


def helm(f, a='body', b='trim', off=.024, face='t', nasal=True, crest=0, brim=True, k=14, **o):
    """a helm drawn over the head. face: 't' open for the eyes and down to the chin, 'open' the whole face, 'cap' only the crown of it, 'shut' a slit for the eyes"""
    S = scalp(f); s = f.skin; V = s.V; e, u = S.e, S.u; x = np.abs(V[:, 0]); y = V[:, 1]; fr = V[:, 2] > S.c[2] + .02; hd = np.where((s.wh > .62) & (y > e[1] - u * 6.6 if face != 'cap' else y > e[1] + u * 1.4), 1.0, -1.0) if face != 'cap' else AND(np.where(s.wh > .6, 1.0, -1), y - (e[1] + u * 1.25))
    if face == 't': hole = OR(AND(e[1] + u * 1.1 - y, y - (e[1] - u * 1.2), (e[0] + u * 2.1) - x), AND(e[1] + u * .4 - y, u * 1.5 - x))
    elif face == 'open': hole = AND(e[1] + u * 2.3 - y, (e[0] + u * 1.9) - x)
    elif face == 'shut': hole = AND(e[1] + u * .55 - y, y - (e[1] - u * .55), (e[0] + u * 1.5) - x)
    else: hole = -1 + 0 * x
    q = AND(hd, np.where(fr, -hole, 1.0)); p = cut(f, q, lambda z: off + .010 * np.exp(-(np.abs(z.V[:, 0]) / .016) ** 2) * (z.V[:, 1] > e[1] + u), k, a, b, **dict(MET, trim=.009, **o))
    if brim: pth = [[np.sin(A) * (S.half + off + .006), e[1] + u * (1.55 if face == 'cap' else 2.5) - .012 * (1 - np.cos(A)), S.c[2] + np.cos(A) * (S.front - S.c[2] + off + .008)] for A in np.linspace(-np.pi, np.pi, 25)]; cord(f, pth, .012, 'head', a=b, steps=34, flat=.7, up=[0, 1, 0], taper=lambda t: 1.0)
    if nasal: cord(f, [[0, e[1] + u * 2.6, S.front + off + .008], [0, e[1] + u * .6, S.front + off + .012], [0, e[1] - u * .9, S.front + off + .016]], .013, 'head', a=b, steps=8, flat=.55, taper=lambda t: 1 - .35 * t)
    return S


def plume(f, S, a='#c23b2a', h=.16, n=26, l=.20, back=.10, off=.03, w=.026, seed=5):
    """a crest standing along the crown and falling behind"""
    R = [];
    for t in np.linspace(-.55, 2.0, n): R.append([0, S.c[1] + (S.top - S.c[1] + off) * np.cos(t * .82), S.c[2] + np.sin(-t * .82) * (S.c[2] - S.back + off) if t > 0 else S.c[2] - np.sin(t * .82) * (S.front - S.c[2] + off)])
    L = []; rg = np.random.default_rng(seed)
    for i, r in enumerate(R): d = norm(np.array(r) - S.c); P = np.array([np.array(r) + d * h * t * rg.uniform(.8, 1.1) + np.array([rg.normal(0, .010) * t, -.06 * t * t * l / .2, -back * t * t - .02 * t]) for t in np.linspace(0, 1, 7)]); L.append(lock(f, P, w, .5, a, None, up=np.array([1.0, 0, 0]), W=f.w('head', n=7), seed=i))
    q = L[0].join(*L[1:]); return f.add(q)


def horn(f, path, r, a='#d9cfb4', bone='head', steps=16, bands=0, b='trim'):
    p = cord(f, path, r, bone, a, 'bone', 9, steps, taper=lambda t: (1 - t) ** .75 * .97 + .03, paint='bone'); P = curve(path, 40)
    for i in range(bands): j = int(2 + i * 4); tor(f, P[j], r * (1 - j / 39) ** .75 * 1.05, r * .16, [bone], b, up=P[j + 1] - P[j])
    return p


def beard(f, a='hair', l=.14, n=30, w=.022, full=1.0, wild=.08, mous=True, point=0.0, seed=4):
    """a beard: locks from ear to ear along the jaw and from under the lip, all falling; mous: and over the lip"""
    S = scalp(f); e, u = S.e, S.u; rg = np.random.default_rng(seed); m = f.face['mouth']; R = []; ln = []
    for row, (y, k) in enumerate(((-3.0, .75), (-3.9, .92), (-4.7, 1.0))):
        for i in range(n // 3): A = (i + .5) / (n // 3) * 2 - 1; ang = A * (1.32 - .10 * row); q = np.array([np.sin(ang) * S.half * 1.0, e[1] + u * (y + 1.9 * abs(A) ** 2.2), S.c[2] + np.cos(ang) * (S.front - S.c[2])]); j = S.t.query(q)[1]; R.append(S.V[j]); ln.append(l * k * (1 - .45 * abs(A) ** 1.5) * (1 + point * (1 - abs(A))))
    c = lambda p, r, t: np.array([r[0] * (1.5 - 3.6 * t * (point > 0)) , -1.0, .55 * (1 - t) * (1 if r[2] > S.c[2] else .2)]); q = comb(f, np.array(R), c, np.array(ln), w * full, 8, lambda t: .010 + .020 * np.sin(t * 2.4), .35, a=a, seed=seed, jit=wild, hug=1)
    if mous:
        for sd in (1, -1):
            for i in range(3): P = curve([[sd * .004, m[1] + .016 + .002 * i, m[2] + .007], [sd * (.020 + .006 * i), m[1] + .010, m[2] + .006], [sd * (.040 + .010 * i), m[1] - .020 - .012 * i, m[2] - .012]], 8); f.add(lock(f, P, .013, .6, a, up=np.array([0, .3, 1.0]), W=f.w('head', n=8), seed=i + 40))
    return q


def hood(f, a='cape', b='trim', off=.050, open_=62, peak=.035, back=.05, line=None, low=-.10, trim=.012, sag=.0, **o):
    """a hood up over the head: a shell about it, open in front by so many degrees, drawn to a peak over the brow, its foot on the shoulders"""
    S = scalp(f); c = S.c + [0, -.015, -.005]; rx, ry, rz = S.half + off, S.top - c[1] + off, c[2] - S.back + off; rf = S.front - c[2] + off * .8; n = 34; TH = np.linspace(-np.pi, np.pi, n + 1)[:-1]; G = []; ax = norm(np.array([0, .10, 1.0])); up = norm(np.array([0, 1.0, -.10]))
    for i, v in enumerate(np.linspace(0, 1, 13)):
        row = []
        for th in TH:
            q0 = np.radians(open_ + 6 * np.cos(th) * 0 + 16 * (np.cos(th) < -.2) * (-np.cos(th) - .2)); q = q0 + (np.pi * .998 - q0) * v; d = ax * np.cos(q) + (np.array([1.0, 0, 0]) * np.sin(th) + up * np.cos(th)) * np.sin(q); r = 1 / np.sqrt((d[0] / rx) ** 2 + (d[1] / (ry if d[1] > 0 else ry * 1.25)) ** 2 + (d[2] / (rf if d[2] > 0 else rz)) ** 2); p = c + d * r
            if v < .5: p = p + np.array([0, .25, 1.0]) * peak * max(0, np.cos(th)) ** 1.5 * (1 - v / .5) ** 1.4
            if d[2] < 0: p = p + np.array([0, -.4, -1.0]) * back * max(0, -d[2]) ** 2 * (1 if d[1] < .6 else .5)
            row.append(p)
        G.append(row)
    wb = o.pop('wb', 'gold'); p = sheet(np.array(G), f.w(('head', .86), ('spine', .14), n=13 * n), wrap=True, a=a, b=b, wa='cloth', wb=wb if b else None, paint='cloth', trim=trim if b else None, fold=.004, ff=14, **o); orient(p, c); hem_dist(p, lambda c_, P_: len(P_) > 6 and c_[2] > c[2]); f.add(lining(p, .006, line)); lip(p, .008, .003); f.add(p)
    s = f.skin; return cut(f, AND(torso(f, .80, 1.02, .30), np.where(s.wh > .6, -1, 1)), lambda z: .034 + .012 * np.cos(z.ang * 7), 16, a, b, 'cloth', wb if b else None, trim=.010 if b else None, fold=.006)


def swept(f, a='hair', to=.8, l=.11, n=9, w=.024, seed=3, fall=1.0, lift=.02, **ln):
    """a fringe thrown to one side"""
    S = scalp(f); A = np.linspace(-.85, .85, n); R = np.array([S.V[S.t.query([np.sin(x) * S.half * .8, S.line(x, **ln) + .006, S.front])[1]] for x in A]); return comb(f, R, lambda p, r, t: np.array([to * (1.1 - .3 * t) + r[0] * 2, .55 * (1 - 1.9 * t * fall), .55 - 1.0 * t]), l, w, 10, lambda t: .010 + lift * np.sin(t * 3), .45, a=a, seed=seed, jit=.05)


def fringe(f, a='hair', l=.085, n=13, w=.020, part=0.0, seed=3, spread=.5, lift=.012, wide=1.0, **ln):
    """a fringe hanging over the brow, parted at `part`"""
    S = scalp(f); A = np.linspace(-1.0, 1.0, n) * wide; R = np.array([S.V[S.t.query([np.sin(x) * S.half * .9, S.line(x, **ln) + .012, S.c[2] + np.cos(x) * (S.front - S.c[2])])[1]] for x in A]); return comb(f, R, lambda p, r, t: np.array([np.sign(r[0] - part + 1e-4) * spread * (1 - .6 * t) + r[0] * 2, -.35 - .9 * t, .75 - 1.0 * t]), l * (1 + .35 * np.abs(A)), w, 9, lambda t: .008 + lift * np.sin(t * 3), .4, a=a, seed=seed, jit=.05)


def mane(f, a='hair', l=.20, rows=6, n=22, w=.026, seed=7, out=.0, fwd=.25, wave=0.0, lift=.016, hug=1, a0=-np.pi, a1=np.pi, grav=.6, jit=.05, u1=.93, weights=None, **ln):
    """hair falling all round from the crown, longer behind"""
    S = scalp(f); R = roots(f, rows, n, a0, a1, seed, .02, u1, **ln); an = np.abs(S.ang(R)); L = l * (.62 + .38 * np.clip(an / 2.2, 0, 1)); return comb(f, R, lambda p, r, t: np.array([r[0] * 6 * (.7 - .4 * t) + wave * np.sin(t * 9 + r[2] * 40), -.55 - 1.0 * t, (r[2] - S.c[2]) * 6 * (.7 - .4 * t) - fwd * (1 - t)]) + out * norm(r - S.c) * (1 - t), L, w, 10, lambda t: .010 + lift * np.sin(np.clip(t * 1.2, 0, 1) * 2.8), grav, a=a, seed=seed, jit=jit, hug=hug, weights=weights)


def spikes(f, a='hair', l=.13, rows=5, n=14, w=.030, seed=5, back=.4, up=.9, jit=.16, **ln):
    """short hair that stands"""
    S = scalp(f); R = roots(f, rows, n, seed=seed, u0=.04, u1=.95, **ln); hh = np.clip((R[:, 1] - S.e[1]) / (S.top - S.e[1]), 0, 1); return comb(f, R, lambda p, r, t: norm(r - S.c) * (1.0 - .3 * t) + np.array([0, up * (.6 - .5 * t), -back * (.5 + t)]), l * (.55 + .6 * hh), w, 7, lambda t: .010 + .05 * t, 0, a=a, seed=seed + 1, jit=jit, hug=1, flat=.34)


def euler(x, y, z):       # as three.js turns things: x, then y, then z, each about the thing's own axes
    c, s = np.cos, np.sin; return np.array([[1, 0, 0], [0, c(x), -s(x)], [0, s(x), c(x)]]) @ np.array([[c(y), 0, s(y)], [0, 1, 0], [-s(y), 0, c(y)]]) @ np.array([[c(z), -s(z), 0], [s(z), c(z), 0], [0, 0, 1]])


def hinge(f, name, parent, at, turn=(0, 0, 0)):
    """a bone of the hero's own that the game turns (a wing's, a feeler's): at: where, from its parent; turn: how it lies as it is painted. What
    hangs on it is built as it stands unturned, about its own foot, and laid in by .put"""
    Rp = f.body.R.get(parent, np.eye(3)); f.bones.append(name); f.extra.append((name, parent, [float(v) for v in at])); f.P[name] = f.P[parent] + Rp @ np.asarray(at, float); f.body.R[name] = Rp @ euler(*turn)

    class H:
        P, R = f.P[name], f.body.R[name]
        def put(self, v): return self.P + np.asarray(v, float) @ self.R.T
    return H()


def feather(f, h, path, w, a, bone, up=(0, 0, 1), seed=0, tip=.12, b=None):
    P = curve([h.put(p) for p in path], 9); p = lock(f, P, w, .14, a, b, up=h.R @ np.asarray(up, float), W=f.w(bone, n=9), seed=seed, prof=lambda t: np.interp(t, [0, .12, .65, .9, 1], [.35, .8, 1.0, .72, tip])); p.wa = 'cloth'; return f.add(p)


def fluff(f, pts, l, w, a='fur', a2=None, seed=1, bone=None, down=.5, flat=.55, curl=.014):
    """a ruff of tufts: pts: (where, which way out)"""
    rg = np.random.default_rng(seed); L = []
    for i, (at, o) in enumerate(pts): at = np.asarray(at, float); o = norm(np.asarray(o, float) + np.array([0, -down, 0])); k = l * rg.uniform(.75, 1.25); L.append(lock(f, np.array([at + o * k * t + np.array([0, curl * np.sin(t * 3), 0]) for t in np.linspace(0, 1, 5)]), w, flat, a if (i % 3 or not a2) else a2, None, up=[0, 1, 0], W=f.near(np.tile(at, (5, 1))) if bone is None else f.w(*(bone if isinstance(bone, list) else [bone]), n=5), seed=i))
    for c in {q.a for q in L}: A = [q for q in L if q.a == c]; p = A[0].join(*A[1:]); p.wa = 'fur'; p.paint = 'fur'; f.add(p)


def ruff(f, n, r0, r1, y0, y1, wide=1.35, front=1.0, a0=-np.pi, a1=np.pi, seed=2):
    """places round the neck and shoulders for a ruff to stand on"""
    rg = np.random.default_rng(seed); ny, nz = f.J['neck01'][1], f.J['neck01'][2]; out = []
    for i in range(n): a = rg.uniform(a0, a1); q = rg.uniform(0, 1); w = 1 + (wide - 1) * abs(np.sin(a)); r = r0 + (r1 - r0) * q; out.append(([np.sin(a) * r * w, ny + y0 + (y1 - y0) * q - .045 * max(0, np.cos(a)) * q, nz + np.cos(a) * r * front], [np.sin(a), .3 - .8 * q, np.cos(a)]))
    return out
