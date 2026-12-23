"""Everything that moves and is no hero: the little soldiers of the lanes and the beasts of the woods. A Thing has bones of its own (those the game
moves, 05c_models.js) and is unfolded, painted and packed as a hero is (figure.py, art.py). The soldiers are shaped here; the beasts come as the game
built them (Beast: the shapes are kept, the paint is new)."""
import json, os, types
import numpy as np
from figure import Figure
from kit import *
from arms import Grip, UP, ip
import mesh as M


class Thing(Figure):
    def __init__(self, key, bones, pose=None, size=512, tall=1.3):
        """bones: name -> (its parent, where from it); pose: how a bone is turned while it is painted (name -> 3 x 3)"""
        self.key, self.size, self.pieces, self.extra = key, size, [], []; self.bones = list(bones); self.P, R = {}, {}; self.tree = [[n, p, [float(v) for v in at]] for n, (p, at) in bones.items()]
        for n, (p, at) in bones.items(): Rp = R[p] if p else np.eye(3); self.P[n] = (self.P[p] if p else np.zeros(3)) + Rp @ np.asarray(at, float); R[n] = (pose or {}).get(n, np.eye(3))
        self.body = types.SimpleNamespace(R=R, tall=tall, rig=lambda: dict(thing=1)); self.face = dict(eye=np.array([0, -9.0, 0]), eyeR=np.array([0, -9.0, 0]), ew=.01); self.J = {}
    def on(self, bone): return Part(self, bone)


class Part(Grip):
    """what hangs on one bone, built in that bone's own frame"""
    def __init__(self, f, bone): self.f, self.b, self.P, self.R = f, bone, f.P[bone], f.body.R[bone]
    def loft(self, rows, a, wa='cloth', n=22, arc=None, p=2.0, wrap=None, fold=0, nf=9, inside=None, **o):
        """rings one above another: (how high, half its width, half its depth, moved x, moved z); arc: only part of the way round (degrees, 0 the front)"""
        A = np.arange(n) / n * 2 * np.pi if arc is None else np.radians(np.linspace(arc[0], arc[1], n)); G = []
        for i, r in enumerate(rows):
            y, rx, rz, x0, z0 = (list(r) + [0, 0])[:5]; s, c = np.sin(A), np.cos(A); q = (np.abs(s) ** p + np.abs(c) ** p) ** (-1 / p); w = 1 + fold * np.sin(A * nf + i * .15) * (i / max(len(rows) - 1, 1)); G.append(np.stack([x0 + s * q * rx * w, np.full(n, float(y)), z0 + c * q * rz * w], 1))
        ys = [r[0] for r in rows]; m = len(rows) // 2; c = (float(rows[m][3]) if len(rows[m]) > 3 else 0, (min(ys) + max(ys)) / 2, (float(rows[m][4]) if len(rows[m]) > 4 else 0)); b = o.pop('b', None); p_ = self._sheet(G, c, a, wa, wrap=arc is None, b=b, **o)
        if b or arc is not None: hem_dist(p_, None)
        if inside: self.f.add(lining(p_, .008, inside)); lip(p_, .010, .003)
        return p_
    def cape(self, top, w0, w1, y1, z0, z1, a='team', b='steel', curl=.55, fold=.018, nf=5, n=17, rows=10, rag=0, line='team-0.45', seed=1):
        """a cloak down the back: from `top`, w0 wide, to y1, w1 wide"""
        rg = np.random.default_rng(seed); S = np.linspace(-1, 1, n); G = []
        for t in np.linspace(0, 1, rows): w = w0 + (w1 - w0) * t ** .8; end = rag * np.abs(np.sin(S * 7 + .6)) * t; G.append(np.stack([S * w, np.full(n, top + (y1 - top) * t) + end, -(z0 + (z1 - z0) * t ** 1.2) * (1 - curl * S ** 2) + fold * np.sin(S * nf * 3.14 + t) * t], 1))
        p = self._sheet(G, (0, (top + y1) / 2, .4), a, 'cloth', b=b, wb='metal', trim=.022, paint='cloth'); hem_dist(p, None); p.at['fl'] = np.repeat(np.linspace(0, 1, rows), n) * .8; q = lining(p, .006, line); self.f.add(q); lip(p, .008, .003); return p
    def plume(self, C, r0, l, a='team', n=9, a0=.5, a1=-2.1, w=.030, z=(1, 0, 0)):
        for i in range(n): t = i / (n - 1); an = a0 + (a1 - a0) * t; d = np.array([0, np.cos(an), np.sin(an)]); e = np.array([0, np.cos(an - .55), np.sin(an - .55)]); L = l * (.75 + .45 * np.sin(np.pi * min(1, t + .12))); P = np.asarray(C, float) + d * r0; self.blade([P, P + d * L * .55, P + d * L * .8 + e * L * .35], lambda t: w * (1 - .7 * t), lambda t: w * (1 - .7 * t), lambda t: .015 * (1 - .8 * t), a if i % 2 else a + '+0.14', None, 'cloth', n=7, z=z, paint='hair')


def arm_pose(k, out, face='side'):
    """an arm held out to the side to be painted: k: 1 the left, -1 the right. face: 'side': what it holds before it lies in the picture's plane; 'front': it faces us"""
    o = np.radians(out); c, s = np.cos(o), np.sin(o)
    return np.array([[0, -k * s, k * c], [0, c, s], [-k, 0, 0]], float) if face == 'side' else np.array([[c, -k * s, 0], [k * s, c, 0], [0, 0, 1]], float)


def limb_(A, k, sleeve='team-0.2', r=.066):
    A.loft([(.035, r * .7, r * .7), (0, r * 1.05, r * 1.05), (-.10, r, r), (-.16, r * .92, r * .92)], sleeve, 'cloth', 14); A.loft([(-.14, r * 1.28, r * 1.28), (-.155, r * 1.32, r * 1.32), (-.20, r * 1.02, r * 1.02), (-.255, r * .86, r * .86)], 'steel', 'metal', 14, b='gold', wb='gold', trim=.012); A.ball((0, -.285, .010), .058, 'dark+0.08', 'leather', 12, (1, .95, 1.1))
    A.ball((k * .020, .020, 0), .108, 'steel', 'metal', 18, (1.0, .74, 1.08)); A.ring((k * .022, -.004, 0), .104, .0125, 'gold', 'gold', (k * .25, 1, 0), 24); A.loft([(-.012, .098, .102, k * .018, 0), (-.050, .108, .112, k * .026, 0), (-.085, .102, .106, k * .028, 0)], 'steel-0.08', 'metal', 18, b='gold', wb='gold', trim=.012); A.cord([[k * .06, .070, 0], [k * .12, .125, 0], [k * .13, .19, -.01]], .024, 'steel+0.2', 'metal', 8, 8, taper=lambda t: 1 - .95 * t)


def boot(G, k):
    G.loft([(.03, .070, .070), (-.10, .078, .080), (-.17, .070, .072)], 'dark+0.06', 'cloth', 12); G.loft([(-.135, .090, .094), (-.155, .094, .098), (-.24, .076, .080, 0, .004), (-.31, .070, .078, 0, .010)], 'steel', 'metal', 14, b='gold', wb='gold', trim=.012); G.ball((0, -.345, .045), .080, 'leather', 'leather', 14, (.92, .66, 1.55)); G.ball((0, -.350, .118), .056, 'steel', 'metal', 12, (1.1, .72, .95)); G.cord([[0, -.135, .088], [0, -.10, .118], [0, -.055, .112]], .022, 'steel+0.15', 'metal', 7, 6, taper=lambda t: 1 - .9 * t)


def helm_(H, C, r=.176, wings=True, crest=True):
    y, z = C[1], C[2]; H.ball((0, y - .015, z), r * .86, '#17131c', 'plain', 16, paint='plain', own=1); [H.ball((k * .058, y - .018, z + r * .800), .0245, 'glow', 'glow', 10, (1.25, .72, .5), paint='glow', glow=1.0) for k in (1, -1)]
    H.loft([(y + .235, .003, .003, 0, z), (y + .225, r * .30, r * .32, 0, z), (y + .190, r * .62, r * .66, 0, z), (y + .125, r * .92, r * .97, 0, z), (y + .06, r * 1.03, r * 1.08, 0, z), (y + .025, r * 1.05, r * 1.10, 0, z)], 'steel', 'metal', 26); H.ring((0, y + .028, z), r * 1.06, .0185, 'gold', 'gold', (0, 1, .10), 32)
    H.loft([(y + .03, r * 1.04, r * 1.08, 0, z), (y - .06, r * 1.06, r * 1.08, 0, z), (y - .15, r * .98, r * .98, 0, z - .005)], 'steel-0.06', 'metal', 24, arc=(48, 312), b='gold', wb='gold', trim=.014, inside='dark'); H.blade([[0, y + .10, z + r * 1.04], [0, y + .02, z + r * 1.13], [0, y - .085, z + r * 1.07]], lambda t: ip(t, 0, .010, .4, .026, 1, .012), lambda t: ip(t, 0, .010, .4, .026, 1, .012), .012, 'steel+0.12', 'gold', wb='gold', n=9, z=(0, 0, 1), trim=.007)
    for k in (1, -1):
        H.blade([[k * r * .62, y + .005, z + r * .98], [k * r * .80, y - .07, z + r * .74], [k * r * .62, y - .155, z + r * .80]], .030, .030, .010, 'steel', 'gold', wb='gold', n=9, z=(k * .6, 0, .8), trim=.008); H.gem((k * r * .98, y + .045, z + .02), .026, 'glow', (k, 0, 0), 'gold')
        if wings:
            for i in range(5): t = i / 4; B = np.array([k * r * 1.05, y + .045 + .012 * i, z + .035 - .012 * i]); L = .175 + .075 * t; H.blade([B, B + [k * (.050 + .030 * (1 - t)), L * (.30 + .28 * t), -.035 - .02 * t], B + [k * (.105 + .055 * (1 - t)), L * (.55 + .55 * t), -.105 + .015 * t]], lambda t: ip(t, 0, .018, .5, .046, .85, .030, 1, .004), lambda t: ip(t, 0, .018, .5, .046, .85, .030, 1, .004), .010, 'steel+0.32' if i % 2 else 'steel+0.18', 'gold', wb='gold', n=10, z=(.75 * k, .1, .65), trim=.006)
    if crest: H.plume((0, y + .035, z), r * 1.10, .135)


def melee():
    f = Thing('u_melee', dict(hips=(None, (0, .40, 0)), armR=('hips', (-.22, .34, 0)), armL=('hips', (.22, .34, 0)), legL=('hips', (.085, 0, 0)), legR=('hips', (-.085, 0, 0))), dict(armR=arm_pose(-1, 48), armL=arm_pose(1, 36, 'front'))); H = f.on('hips')
    [boot(f.on('leg' + s), k) for s, k in (('L', 1), ('R', -1))]; H.loft([(.10, .165, .130), (.02, .180, .145), (-.08, .215, .180), (-.17, .245, .210)], 'team-0.12', 'cloth', 30, fold=.05, nf=11, b='steel', wb='metal', trim=.020, inside='team-0.5'); H.loft([(.40, .085, .075), (.375, .155, .110), (.30, .205, .145), (.18, .190, .140), (.06, .160, .125)], 'dark+0.05', 'cloth', 24)
    H.loft([(.375, .120, .108), (.33, .195, .152), (.24, .208, .168), (.13, .185, .152), (.08, .168, .140)], 'steel', 'metal', 26, arc=(-112, 112), b='gold', wb='gold', trim=.016); H.blade([[0, .355, .128], [0, .22, .182], [0, .09, .150]], lambda t: ip(t, 0, .05, .3, .075, 1, .004), lambda t: ip(t, 0, .05, .3, .075, 1, .004), .012, 'team', 'gold', 'cloth', 'gold', n=11, trim=.012); H.gem((0, .245, .188), .032, 'glow', (0, .1, 1), 'gold', tall=1.3)
    H.loft([(.085, .180, .146), (.075, .190, .156), (.020, .192, .158), (.010, .184, .150)], 'leather', 'leather', 26); H.ball((0, .048, .160), .040, 'gold', 'gold', 14, (1.1, 1, .45)); [H.loft([(.02, .062, .02, k * .150, .125), (-.10, .070, .022, k * .180, .150), (-.15, .040, .015, k * .188, .158)], 'steel', 'metal', 14, b='gold', wb='gold', trim=.012) for k in (1, -1)]
    H.ring((0, .405, .005), .118, .048, 'team', 'cloth', (0, 1, .12), 26, 9, paint='cloth'); H.cape(.400, .185, .30, -.300, .158, .30, curl=.45, rag=.05); helm_(H, (0, .575, .015)); [limb_(f.on('arm' + s), k) for s, k in (('L', 1), ('R', -1))]
    A = f.on('armR'); d = norm(np.array([0, .20, 1.0])); g = np.array([0, -.285, .015]); X = np.array([1.0, 0, 0]); u = np.cross(X, d); at = lambda t, o=0: g + d * t + u * o; A.cord([at(-.085), at(.075)], .0165, 'leather', 'leather', 8, 4); A.ball(at(-.10), .026, 'gold', 'gold', 10); A.blade([at(.085, -.095), at(.075, 0), at(.085, .095)], .020, .020, .017, 'gold', None, 'gold', n=7, z=X)
    A.blade([at(.08), at(.30), at(.50), at(.64)], lambda t: ip(t, 0, .032, .7, .046, .86, .040, 1, .001), lambda t: ip(t, 0, .032, .7, .046, .86, .040, 1, .001), lambda t: ip(t, 0, .014, 1, .003), 'steel+0.35', 'steel+0.7', n=16, z=X, trim=.012); A.gem(at(.085) + X * .014, .017, 'glow', X, 'gold')
    S = f.on('armL'); c = np.array([.045, -.215, .115]); U = np.linspace(-1, 1, 11); T = np.linspace(-1, 1, 13); fc = lambda s, t, k=1: c + [s * .185 * np.clip(1 - .85 * max(-t, 0) ** 2.6 - .10 * max(t, 0) ** 3, 0, 1) * k, .235 * t * k, .055 * (1 - s * s) + .012 * (1 - t * t)]
    p = S._sheet([[fc(s, t) for s in U] for t in T[::-1]], c - [0, 0, .3], 'team', 'metal', b='steel', wb='metal', trim=.026, paint='metal'); hem_dist(p, None); f.add(lining(p, .010, 'leather')); lip(p, .012, .004); S.cord([fc(s, 1) for s in U] + [fc(1, t) for t in T[::-1][1:]] + [fc(-1, t) for t in T[1:]], .0145, 'steel+0.1', 'metal', 7, 44); S.ball(c + [0, .02, .062], .052, 'gold', 'gold', 16, (1, 1, .6)); S.gem(c + [0, .02, .090], .024, 'glow', (0, 0, 1), None)
    [S.cord([c + [np.sin(a) * .045, .02 + np.cos(a) * .045, .066], c + [np.sin(a) * (.10 if i % 2 else .145), .02 + np.cos(a) * (.10 if i % 2 else .165), .052 if i % 2 else .030]], .014, 'gold', 'gold', 6, 5, taper=lambda t: 1 - .9 * t) for i, a in enumerate(np.arange(8) / 8 * 6.283)]; return f


def ranged():
    b_ = .5; R = np.array([[0, np.sin(b_), -np.cos(b_)], [0, np.cos(b_), np.sin(b_)], [1, 0, 0]]); f = Thing('u_ranged', dict(hips=(None, (0, .40, 0)), armR=('hips', (-.22, .34, 0)), armL=('hips', (.22, .34, 0)), legL=('hips', (.085, 0, 0)), legR=('hips', (-.085, 0, 0))), dict(armR=R, armL=arm_pose(1, 40, 'front'))); H = f.on('hips')
    [boot(f.on('leg' + s), k) for s, k in (('L', 1), ('R', -1))]; H.loft([(.34, .150, .115), (.20, .172, .135), (.06, .160, .130), (-.06, .195, .165), (-.18, .235, .205), (-.29, .265, .235)], 'dark+0.07', 'cloth', 34, fold=.045, nf=12, b='team', wb='cloth', trim=.030, inside='dark')
    H.loft([(.085, .178, .146), (.075, .186, .154), (.025, .188, .156), (.015, .180, .148)], 'leather', 'leather', 26); H.ball((0, .050, .158), .036, 'gold', 'gold', 14, (1.1, 1, .45)); H.blade([[0, .02, .162], [0, -.12, .196], [0, -.27, .236]], lambda t: ip(t, 0, .055, .85, .070, 1, .002), lambda t: ip(t, 0, .055, .85, .070, 1, .002), .010, 'team', 'steel', 'cloth', 'metal', n=12, trim=.014)
    H.loft([(.425, .115, .100), (.39, .190, .150), (.32, .262, .205), (.235, .285, .225)], 'team', 'cloth', 32, fold=.05, nf=8, b='steel', wb='metal', trim=.024, inside='team-0.5'); H.loft([(.44, .120, .105), (.40, .160, .130), (.35, .205, .165)], 'steel', 'metal', 26, arc=(-75, 75), b='gold', wb='gold', trim=.014); H.gem((0, .375, .158), .034, 'glow', (0, .2, 1), 'gold', tall=1.2); H.cape(.40, .22, .33, -.330, .165, .33, curl=.45, rag=.07, nf=6)
    # the hood: open before, drawn to a point behind; the winged helm over it
    y, z, r = .585, .010, .172; H.ball((0, y - .015, z), r * .84, '#17131c', 'plain', 16, paint='plain', own=1); [H.ball((k * .058, y - .042, z + r * .775), .0265, 'glow', 'glow', 10, (1.25, .72, .5), paint='glow', glow=1.0) for k in (1, -1)]
    G = []; TH = np.radians(np.linspace(40, 320, 25))
    for t in np.linspace(0, 1, 13): v = np.pi * (.002 + .768 * t); rr = r * 1.20 * (1 + .06 * np.sin(v)); op = np.radians(50) * float(np.interp(t, [0, .22, .42, 1], [0, 0, .92, .88])); A_ = np.linspace(op, 2 * np.pi - op, 25); bk = np.clip(-np.cos(A_), 0, 1); G.append(np.stack([np.sin(A_) * np.sin(v) * rr, y + np.cos(v) * rr * 1.08 + .05 * bk * (t < .35) * t / .35, z + np.cos(A_) * np.sin(v) * rr * 1.06 - .075 * bk ** 2 * np.sin(v) ** 2 - .01], 1))
    p = H._sheet(G, (0, y, z), 'team', 'cloth', b='steel', wb='metal', trim=.018, paint='cloth'); hem_dist(p, None); f.add(lining(p, .010, 'team-0.5')); lip(p, .014, .004)
    H.loft([(y + .125, r * 1.04, r * 1.10, 0, z), (y + .095, r * 1.20, r * 1.27, 0, z), (y + .070, r * 1.23, r * 1.30, 0, z)], 'steel', 'metal', 26, arc=(-118, 118), b='gold', wb='gold', trim=.012); H.blade([[0, y + .225, z + r * .70], [0, y + .16, z + r * 1.12], [0, y + .070, z + r * 1.33], [0, y + .005, z + r * 1.28]], lambda t: ip(t, 0, .006, .4, .040, 1, .004), lambda t: ip(t, 0, .006, .4, .040, 1, .004), .014, 'steel+0.14', 'gold', wb='gold', n=12, trim=.009); H.gem((0, y + .110, z + r * 1.32), .026, 'glow', (0, .2, 1), 'gold', tall=1.3)
    for k in (1, -1):
        for i in range(5): t = i / 4; B = np.array([k * r * 1.17, y + .075 + .012 * i, z + .05 - .012 * i]); L = .19 + .075 * t; H.blade([B, B + [k * (.055 + .030 * (1 - t)), L * (.30 + .28 * t), -.035 - .02 * t], B + [k * (.115 + .055 * (1 - t)), L * (.55 + .55 * t), -.105 + .015 * t]], lambda t: ip(t, 0, .018, .5, .048, .85, .032, 1, .004), lambda t: ip(t, 0, .018, .5, .048, .85, .032, 1, .004), .010, 'steel+0.32' if i % 2 else 'steel+0.18', 'gold', wb='gold', n=10, z=(.75 * k, .1, .65), trim=.006)
        limb_(f.on('arm' + ('L' if k > 0 else 'R')), k)
    A = f.on('armR'); d = np.array([0, np.cos(b_), np.sin(b_)]); g = np.array([0, -.285, .050]); at = lambda t: g + d * t; X = np.array([1.0, 0, 0]); n_ = np.cross(X, d); A.cord([at(-.42), at(-.1), at(.25), at(.58)], .0185, 'wood', 'wood', 9, 12, paint='wood'); A.cord([at(-.43), at(-.50)], .024, 'steel', 'metal', 8, 4, taper=lambda t: 1 - .9 * t); [A.ring(at(t), .021, .0085, 'gold', 'gold', d, 16) for t in (-.38, -.08, .10, .50)]
    c = at(.72); A.ball(c, .074, 'glow', 'crystal', 18, paint='crystal', glow=.95); [A.cord([at(.56), at(.60) + (X * np.sin(a) + n_ * np.cos(a)) * .070, c + (X * np.sin(a) + n_ * np.cos(a)) * .100, c + d * .075 + (X * np.sin(a) + n_ * np.cos(a)) * .085, c + d * .165 + (X * np.sin(a) + n_ * np.cos(a)) * .035], .0155, 'steel', 'metal', 7, 12, taper=lambda t: 1.1 - .9 * t) for a in np.arange(5) / 5 * 6.283 + .3]; A.ring(c, .096, .010, 'gold', 'gold', d, 26); return f


def siege():
    a_ = -.4; Rb = np.array([[1, 0, 0], [0, np.cos(a_), -np.sin(a_)], [0, np.sin(a_), np.cos(a_)]]); f = Thing('u_siege', dict(chassis=(None, (0, .30, 0)), barrel=('chassis', (0, .30, .08))), dict(barrel=Rb)); C = f.on('chassis')
    for i in range(5): C.box(((i - 2) * .098, .055, -.03), (.094, .085, .90), 'wood' if i % 2 else 'wood+0.12', 'wood')
    for k in (1, -1): C.box((k * .270, .075, -.03), (.055, .165, .96), 'wood-0.1', 'wood'); [C.box((k * .274, .075, z), (.066, .185, .055), 'steel-0.2', 'metal') for z in (-.44, -.03, .38)]
    [C.cord([[-.37, y, z], [.37, y, z]], .026, 'steel-0.3', 'metal', 9, 3) for y, z in ((-.03, -.25), (-.10, .33))]
    for k in (1, -1):
        for y, z, r in ((-.03, -.25, .268), (-.10, .33, .198)):
            c = np.array([k * .365, y, z]); C.ring(c, r - .038, .030, 'wood', 'wood', (1, 0, 0), 28, 7, paint='wood'); C.ring(c, r - .012, .0165, 'steel', 'metal', (1, 0, 0), 32, 6); C.turned([(-.045, .001), (-.045, .055), (.045, .055), (.075, .035), (.13, .001)][::1] if k > 0 else [(-.13, .001), (-.075, .035), (-.045, .055), (.045, .055), (.045, .001)], 'steel', 'metal', c, 'x', 14); [C.cord([c + [0, np.cos(a) * .04, np.sin(a) * .04], c + [0, np.cos(a) * (r - .045), np.sin(a) * (r - .045)]], .0165, 'wood+0.15', 'wood', 6, 3, paint='wood') for a in np.arange(7) / 7 * 6.283]; [C.cord([c + [0, np.cos(a) * r, np.sin(a) * r], c + [0, np.cos(a) * (r + .032), np.sin(a) * (r + .032)]], .017, 'steel+0.2', 'metal', 5, 3, taper=lambda t: 1 - .9 * t) for a in np.arange(12) / 12 * 6.283]
    # the prow: a shield of steel with two horns, the side's cloth over its flanks
    U = np.linspace(-1, 1, 13); T = np.linspace(0, 1, 9); p = C._sheet([[[u * (.34 - .10 * t ** 2 - .03 * (1 - t)), .34 - .47 * t, .475 + .10 * (1 - u * u) + .05 * np.sin(np.pi * t)] for u in U] for t in T], (0, .1, .1), 'steel', 'metal', b='gold', wb='gold', trim=.022); hem_dist(p, None); f.add(lining(p, .014, 'steel-0.4')); lip(p, .018, .005); C.gem((0, .135, .625), .055, 'glow', (0, .1, 1), 'gold', tall=1.35); [C.blade([[0, .135 + q * .09, .620], [0, .135 + q * .19, .585]], .030, .030, .012, 'gold', None, 'gold', n=6) for q in (1, -1)]
    for k in (1, -1): C.cord([[k * .25, .26, .52], [k * .40, .32, .60], [k * .45, .45, .72], [k * .38, .56, .80]], .048, 'bone', 'bone', 10, 14, taper=lambda t: 1 - .96 * t, paint='bone'); C.ring((k * .285, .272, .54), .050, .013, 'gold', 'gold', (k, .4, .4), 18); q = C._sheet([[[k * (.300 + .016 * np.sin(z * 22) * t), .155 - .24 * t + .03 * abs(np.sin(z * 9)) * t, z] for z in np.linspace(-.42, .36, 13)] for t in np.linspace(0, 1, 6)], (0, 0, 0), 'team', 'cloth', b='gold', wb='gold', trim=.018, paint='cloth'); hem_dist(q, None); f.add(lining(q, .005, 'team-0.4'))
    C.turned([(.10, .13), (.13, .15), (.20, .13), (.27, .075), (.30, .07)], 'steel-0.15', 'metal', (0, 0, .08), n=20); C.ring((0, .135, .08), .142, .014, 'gold', 'gold', n=26)
    # the one who drives it: a hood, two lit eyes, a small helm
    D = np.array([0, .30, -.33]); C.loft([(.40, .085, .08, 0, -.33), (.33, .15, .125, 0, -.33), (.20, .165, .15, 0, -.33), (.10, .20, .185, 0, -.33)], 'team-0.1', 'cloth', 24, fold=.05, nf=7, b='steel', wb='metal', trim=.018); C.ball((0, .47, -.315), .112, '#17131c', 'plain', 14, paint='plain', own=1); [C.ball((k * .042, .468, -.212), .018, 'glow', 'glow', 8, (1.2, .75, .5), paint='glow', glow=1.0) for k in (1, -1)]
    G = []
    for t in np.linspace(0, 1, 9): v = np.pi * (.002 + .768 * t); rr = .145; op = np.radians(50) * float(np.interp(t, [0, .22, .42, 1], [0, 0, .92, .92])); A_ = np.linspace(op, 2 * np.pi - op, 21); bk = np.clip(-np.cos(A_), 0, 1); G.append(np.stack([np.sin(A_) * np.sin(v) * rr, np.full(21, .475 + np.cos(v) * rr * 1.08), -.32 + np.cos(A_) * np.sin(v) * rr - .05 * bk ** 2 * np.sin(v) ** 2], 1))
    p = C._sheet(G, (0, .475, -.32), 'team', 'cloth', b='steel', wb='metal', trim=.015, paint='cloth'); hem_dist(p, None); f.add(lining(p, .008, 'team-0.5')); lip(p, .012, .004); C.loft([(.64, .002, .002, 0, -.32), (.63, .06, .065, 0, -.32), (.595, .118, .125, 0, -.32), (.555, .150, .160, 0, -.32)], 'steel', 'metal', 22, b='gold', wb='gold', trim=.012)
    for k in (1, -1): C.cord([[k * .14, .33, -.32], [k * .21, .26, -.22], [k * .14, .27, -.10]], .042, 'team-0.15', 'cloth', 9, 9, paint='cloth'); C.ball((k * .13, .275, -.085), .042, 'steel', 'metal', 10); [C.blade([[k * .135, .575 + .012 * i, -.30], [k * (.20 + .02 * (3 - i)), .62 + .04 * i, -.345], [k * (.235 + .02 * (3 - i)), .67 + .06 * i, -.40]], lambda t: ip(t, 0, .012, .5, .032, .85, .020, 1, .003), lambda t: ip(t, 0, .012, .5, .032, .85, .020, 1, .003), .008, 'steel+0.3', 'gold', wb='gold', n=7, z=(.75 * k, .1, .65), trim=.005) for i in range(4)]
    # the ballista
    B = f.on('barrel'); B.box((0, -.01, .16), (.100, .075, .84), 'wood', 'wood'); [B.box((0, -.01, z), (.115, .092, .045), 'steel', 'metal') for z in (-.22, .10, .52)]; [B.box((k * .058, .035, .16), (.016, .022, .80), 'gold', 'gold') for k in (1, -1)]; B.box((0, .0, .43), (.24, .10, .12), 'steel', 'metal', b='gold')
    for k in (1, -1): B.blade([[k * .10, .01, .44], [k * .24, .02, .47], [k * .40, .03, .39], [k * .50, .035, .24], [k * .535, .035, .15]], lambda t: ip(t, 0, .040, .3, .046, .8, .026, 1, .010), lambda t: ip(t, 0, .040, .3, .046, .8, .026, 1, .010), lambda t: ip(t, 0, .034, .7, .022, 1, .010), 'wood+0.05', 'steel', 'wood', 'metal', n=20, z=(0, 1, 0), trim=.012); [B.ring((k * x, y, z), .050, .012, 'gold', 'gold', (k, 0, zz), 14) for x, y, z, zz in ((.17, .012, .46, .1), (.36, .028, .425, -.6))]; B.cord([[k * .525, .040, .17], [0, .055, -.13]], .0065, '#e9e0c8', 'cloth', 5, 3, taper=lambda t: 1, paint='cloth')
    B.cord([[0, .062, -.14], [0, .062, .62]], .020, 'wood+0.25', 'wood', 9, 4, paint='wood'); B.cord([[0, .062, .56], [0, .062, .63], [0, .062, .72], [0, .062, .90]], .062, 'glow', 'crystal', 6, 9, taper=lambda t: np.interp(t, [0, .25, .5, 1], [.4, 1, .85, .02]), paint='crystal', glow=.9); [B.cord([[np.sin(a) * .03, .062 + np.cos(a) * .03, .56], [np.sin(a) * .075, .062 + np.cos(a) * .075, .66]], .014, 'gold', 'gold', 6, 4, taper=lambda t: 1 - .8 * t) for a in np.arange(4) / 4 * 6.283 + .78]; [B.blade([[k * .012, .062, -.13], [k * .055, .075, -.18]], .020, .020, .004, 'team+0.1', None, 'cloth', n=5, z=(0, 1, 0), paint='cloth') for k in (1, -1)]; return f


LOOK = dict(team='#8a2a2e', glow='#ff9a3c', steel='#98a2b3', gold='#c9a050', dark='#2a2630', leather='#5a4030', wood='#6b4a30', bone='#d9cfb4')
SAYT = dict(
    u_melee=('a stout little armoured lane minion soldier with short legs and a big head: large polished silver winged helmet with golden rim and red horsehair crest, dark face with two glowing orange eyes, thick red scarf and red cloak with silver border, silver breastplate with red cloth and an orange gem, silver shoulder plates with gold trim, red kite shield with silver rim and golden sun emblem, short broad steel sword, dark leather boots with steel toes', 'a stout little armoured lane minion soldier: large polished silver winged helmet with golden rim and red horsehair crest, a wide red cloak with silver border and soft folds, silver shoulder plates with gold trim, steel boots'),
    u_ranged=('a little hooded lane minion mage with a big head: deep crimson red hood with a silver winged circlet and an orange gem, dark face with two glowing orange eyes, red shoulder mantle with silver border, silver breastplate, dark robe with a red tabard, silver gauntlets, a wooden staff with a silver torch cage holding a blazing glowing orange orb, steel boots', 'a little hooded lane minion mage: deep crimson red pointed hood with a silver winged circlet, red shoulder mantle and wide red cloak with silver border and soft folds, a wooden staff with a silver torch cage holding a glowing orange orb'),
    u_siege=('a small siege ballista war cart on four spiked wooden wheels with steel tyres: curved polished steel prow shield with golden rim, orange gem and two bone horns, red cloth drapes with golden hem, big wooden crossbow with steel tips loaded with a bolt with a glowing orange crystal head, driven by a little hooded goblin in red with a small winged silver helmet and glowing orange eyes', 'a small siege ballista war cart on four spiked wooden wheels with steel tyres, seen from behind: wooden plank body with iron bands, red cloth drapes with golden hem, big wooden crossbow with steel tips, driven by a little hooded goblin in a red cloak with a small winged silver helmet'))
VIEWS = dict(u_siege=((38, 34), (218, 42)))
MAKE = dict(u_melee=melee, u_ranged=ranged, u_siege=siege)


def say(who, side, thing='creature'):
    if side == 'f': return f'Repaint this {thing}, seen a little from above, as a finished high quality unit from a mobile MOBA game. Keep exactly the same pose, proportions, outline and position. Rich hand-painted textures with painted light and shade: {who}. Crisp clean details, soft even studio light, same plain grey background.'
    return f'Repaint this {thing}, seen from behind and from above, as a finished high quality unit from a mobile MOBA game. Keep exactly the same pose, proportions, outline, position, and the colour every part has now. Add no new parts. Rich hand-painted textures with painted light and shade: {who}. Crisp clean details, soft even studio light, same plain grey background.'


# ---------- the beasts ----------
SHAPES = os.environ.get('SHAPES', os.path.dirname(os.path.abspath(__file__)) + '/../work/beasts/')       # (tools/beasts.js writes them out of the game)
BEASTS = dict(
    sprite=('a cute round forest spirit monster: body covered in soft green moss and layered leaves, big curious yellow eyes, two pointed leaf ears, a glowing golden flower bud on a stalk on its head, pale green belly, small root feet', '#ffd76a'),
    skitter=('a river crab monster: turquoise armoured shell with barnacles, algae and ridges, glowing green gem on top, strong orange claws, eyes on stalks, segmented teal legs', '#7dffb0'),
    azure=('a massive ancient stone golem guardian of cracked blue-grey boulders with moss in the seams and carved glowing blue runes, huge glowing blue crystals growing out of its back, a glowing blue crystal heart in its chest, glowing blue eyes in a dark slit under a heavy stone brow', '#4f9dff'),
    warden=('a massive ancient forest golem of mossy green-brown boulders bound with roots, antlers of twisted wood, thick bright green moss on the shoulders, huge glowing golden crystals growing out of its back, a glowing golden crystal heart, glowing eyes in a dark slit', '#e9c46a'),
    turtle=('a giant ancient river turtle: dark teal carved shell with golden green rim and engraved patterns, glowing aquamarine crystals on its back, green scaly skin, wise yellow eyes', '#8fe6d6'),
    turtle0=('a fearsome frost snapping turtle dragon: dark blue scaly hide, rows of long sharp white-blue ice spikes along its shell, icy fins, white claws and fangs, glowing pale blue eyes', '#bfeaff'),
    turtle1=('a fearsome war turtle dragon: rough brown scaly hide, golden armour plates, bone spikes, a spiked club tail, leather straps, ivory claws and fangs, glowing amber eyes', '#ffc45a'),
    turtle2=('a fearsome abyssal turtle dragon: dark violet scaly hide, a shell overgrown with tall glowing magenta crystal spikes, a forked tail with magenta crystal stingers, pale lilac claws and fangs, glowing pink eyes', '#ff8ac0'),
    turtle3=('an ancient royal turtle dragon: emerald green scaly hide, a shell of golden plates with violet, pink and green gem crystals, golden rings, ivory bone spikes, a golden spiked club tail, pale translucent fins, ivory claws and fangs', '#ffe08a'),
    lord=('a gigantic demon beast lord: dark violet muscular leathery hide, heavy bone armour plates grown over shoulders and forearms, huge curved ivory horns, glowing violet crystal in its chest and crystals on its back, golden belt with a torn purple loincloth, fangs, ivory claws', '#c070ff'),
    burster=('a bloated poisonous swamp creature: swollen olive green warty skin, angry red boils, dark thorns, glowing acid green eyes and a stitched glowing acid green mouth, stubby legs', '#c8ff4a'),
    crawler=('a giant black-violet spider: bristly body with faint violet pattern, a cluster of glowing red eyes, ivory fangs, long jointed glossy legs', '#ff4a3c'),
    brood=('a huge brood mother spider: swollen dark crimson abdomen with a pale pattern and a crest of bone spikes, cluster of glowing red eyes, big ivory mandibles, glowing amber egg sacs, long jointed dark legs', '#ff5a3c'),
    hoard=('a giant golden scarab beetle: polished golden wing cases with engraved ornaments, dark bronze head with golden mandibles, jointed golden legs, a big glowing amber crystal on its back', '#ffe08a'),
    wraith=('a ghostly wraith: tattered dark blue-grey hooded cloak with a ragged hem fading at the end, black empty face with glowing icy blue eyes, long bony claws', '#8fe8ff'),
    shaman=('a sinister forest shaman: white animal skull mask with glowing green eyes and big twisted wooden antlers, brown fur mantle, long rough brown robe hung with bone fangs, a wooden staff with a ring holding a glowing green crystal', '#7dffa0'),
    golgoth=('an ancient rotten tree giant: hunched hulking body of twisted dark bark and braided roots, huge gnarled arms ending in long wooden claws, a gaping jaw full of splintered wooden fangs, glowing amber eyes deep in the bark, thick green moss, clusters of glowing teal mushrooms and glowing spore pods growing on its back, a hollow broken stump on the shoulders', '#8dffd0'),
    pup=('a cute fluffy white wolf pup sitting, thick soft snowy fur with pale blue shading, big bright icy blue eyes, black nose, little pink tongue, bushy tail', '#8fe0ff'),
    ward=('a magical golden beetle shell totem split open with a glowing blue crystal eye inside, engraved golden shell, dark bronze legs, a golden ring', '#7fd0ff'))
LOW = ('turtle', 'turtle0', 'turtle1', 'turtle2', 'turtle3', 'skitter', 'crawler', 'brood', 'hoard')       # those that go on all fours are seen from a corner


def beast(name, d):
    """one of the woods' creatures, its shape as the game has always built it"""
    import props
    bones = {n: (p, np.array(w), np.array(m).reshape(3, 3)) for n, p, w, m in d['bones']}; f = Thing('u_' + name, {n: (None, w) for n, (p, w, _) in bones.items()}, tall=max(max(p['V'][1::3]) for p in d['parts'])); f.tree = [[n, p, [round(float(v), 4) for v in w]] for n, (p, w, _) in bones.items()]
    for n, (_, w, m) in bones.items(): f.P[n] = w; s = np.cbrt(max(np.linalg.det(m), 1e-9)); f.body.R[n] = m / s
    f.scale = {n: round(float(np.cbrt(max(np.linalg.det(m), 1e-9))), 4) for n, (_, w, m) in bones.items()}
    for p in d['parts']:
        V = np.array(p['V']).reshape(-1, 3); C = np.array(p['C']).reshape(-1, 3); F = np.array(p['F'] if p['F'] else np.arange(len(V))).reshape(-1, 3); q = np.round(V * 2500).astype(np.int64); _, at, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); F2 = inv[F]; ok = (F2[:, 0] != F2[:, 1]) & (F2[:, 1] != F2[:, 2]) & (F2[:, 0] != F2[:, 2]); F2 = F2[ok]; V2 = V[at]; C2 = np.zeros((len(at), 3)); k = np.zeros(len(at)); np.add.at(C2, inv, C); np.add.at(k, inv, 1); C2 /= k[:, None]; NG = np.zeros((len(at), 3)); np.add.at(NG, inv, np.array(p['N']).reshape(-1, 3)); fn = np.cross(V2[F2[:, 1]] - V2[F2[:, 0]], V2[F2[:, 2]] - V2[F2[:, 0]]); bad = (fn * NG[F2].sum(1)).sum(1) < 0; F2[bad] = F2[bad][:, ::-1]
        cr = 62 if p['glow'] == 0 else 20; V3, F3, N3 = props.crease(V2, F2, cr); from_ = M.cKDTree(V2).query(V3)[1]; g = p['glow']; o = Piece(V3, F3, f.w(p['bone'], n=len(V3)), 'glow' if g else 'main', None, 'glow' if g else 'cloth', None, 'plain', **(dict(glow=.9) if g else {})); o.paint = 'glow' if g else 'plain'; o.N = N3; c = C2[from_]
        for j, a in enumerate(('vr', 'vg', 'vb')): o.at[a] = c[:, j]
        f.add(o)
    for o in f.pieces:       # (a sheet seen from both sides in the game: the side that can be seen is its outside)
        V, F = o.V, o.F; c = V[F].mean(1); nf = norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])); A = np.concatenate([q.V for q in f.pieces]); k = np.cumsum([0] + [len(q.V) for q in f.pieces]); FA = np.concatenate([q.F + k[i] for i, q in enumerate(f.pieces)]); a, b = (f.shadeof(c, s * nf, FA, 40, .8, True, A) for s in (1, -1)); fl = b > a + .22
        if fl.any(): cc = M.sparse.csgraph.connected_components(M.adj(len(V), F), directed=False)[1][F[:, 0]] if hasattr(M.sparse, 'csgraph') else np.zeros(len(F), int); n = np.bincount(cc); q = np.bincount(cc, fl) / np.maximum(n, 1); fl = q[cc] > .5; F[fl] = F[fl][:, ::-1]; o.N = None if fl.all() else o.N; u = np.unique(F[fl]); o.N = o.nrm().copy() if o.N is None else o.N; o.N[u] = -o.N[u] if not fl.all() else o.N[u]
    f.look = dict(main='#8a8a8a', glow=BEASTS[name][1]); f.say = (BEASTS[name][0],) * 2; f.thing = 'monster'; f.views = ((32, 36), (212, 46)) if name in LOW else ((12, 28), (192, 42)); return f


def dyed(name, n=14):
    """a beast that comes in several skins (golgoth0.json, 1, 2: the same shapes in other colours): its corners sorted by what they are in all of them, a slot of
    the plan to each sort, so that the game can go from the one to the other (looks: what each sort is in each skin)"""
    D = [json.load(open(SHAPES + f'{name}{i}.json')) for i in range(3)]; f = beast(name, D[0]); from scipy.cluster.vq import kmeans2; from view import srgb
    off = [np.concatenate([np.array(p['C']).reshape(-1, 3) for p in d['parts']]) for d in D]; pos = np.concatenate([np.array(p['V']).reshape(-1, 3) for p in D[0]['parts']]); lab = lambda c: __import__('view').oklab(c); X = np.concatenate([lab(c) for c in off], 1); rg = np.random.default_rng(1); C, _ = kmeans2(X[rg.permutation(len(X))[:20000]], n, seed=2, minit='++', iter=25); tree = M.cKDTree(C); own = tree.query(X)[1]; t = M.cKDTree(np.concatenate([pos * 40, off[0]], 1)); looks = [{} for _ in D]; new = []
    for p in f.pieces:
        vc = np.stack([p.at[k] for k in ('vr', 'vg', 'vb')], 1); c = own[t.query(np.concatenate([p.V * 40, vc], 1))[1]]; tri = np.array([np.bincount(q, minlength=n).argmax() for q in c[p.F]])
        for s in np.unique(tri): q = p.copy(); q.N = p.nrm().copy(); q.F = p.F[tri == s]; q.compact(); q.a = q.b = f's{s}' if p.wa != 'glow' else f'g{s}'; new.append(q)
    f.pieces = new
    for s in range(n):
        for i, c in enumerate(off): m = np.median(c[own == s], 0) if (own == s).any() else np.array([.5, .5, .5]); looks[i][f's{s}'] = looks[i][f'g{s}'] = '#%02x%02x%02x' % tuple(int(round(v * 255)) for v in srgb(m))
    f.look = looks[0]; f.looks = looks; return f


BIG = {'lord', 'turtle0', 'turtle1', 'turtle2', 'turtle3'}       # (as big as a house: a sheet twice as wide)


def get(k, S=None):
    n = k[2:] if k.startswith('u_') else k
    if n in ('golgoth', 'pup'): f = dyed(n); f.key = 'golgoth' if n == 'golgoth' else 'u_pup'; f.size = 1024 if n == 'golgoth' else 512; f.views = ((14, 18), (194, 34)) if n == 'golgoth' else ((28, 14), (208, 34)); f.cell = (640, 640) if n == 'golgoth' else (512, 512); return f
    f = beast(n, json.load(open(SHAPES + n + '.json'))); f.size = 1024 if n in BIG else 512; f.dye = n == 'azure'; return f
