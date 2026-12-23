"""Mira, the Wildwood Trapper: a huntress in tanned hide and fur, black hair cut at the jaw with a mint feather in it, a stripe of paint across her eyes, a quiver."""
from kit import *

SAY = 'a wild huntress: jaw-length black bob hair with a long mint green feather and beads, beautiful semi-realistic tanned face with a mint green war paint stripe across the nose and cheeks and green eyes, brown leather corset laced at the front with mint green ribbons, a fur-lined short hide cloak on the shoulders, bare arms with leather bracers and mint armbands, layered leather skirt with fringe and feathers, belts with pouches, knee-high fur-topped leather boots, a leather quiver on the back with mint-feathered arrows'
BACK = 'a wild huntress: jaw-length black bob hair with a long mint green feather, a fur-lined short hide cloak on the shoulders, a leather quiver with mint-feathered arrows on the back, brown leather corset, layered leather skirt with fringe and feathers, leather bracers, knee-high fur-topped leather boots'


def make():
    f = person('mira', 'f', 'lean', 1.95, (1, .5), muscle=.56); anime.head(f); s, P, J, ny, hy, x, g = marks(f); V = s.V; HD = 'body'; MT = 'trim'
    show(f, arms=(-.3, 3.2), chest=.62, belly=True, legs_=(.1, 1.1)); anime.eyes(f, '#4fae86', tilt=.18, open_=1.0, wing=1.1); anime.brows(f, 'hair', tilt=.3, thick=1.2); anime.mouth(f, .032, smile=.35, lip='#b8604a')
    anime.patch(f, f.head, lambda X, Y: np.minimum(.020 - np.abs(Y - .325 - .06 * np.abs(X)), .30 - np.abs(X)), -.32, .32, .26, .42, 34, 9, .0020, MT)
    neck = np.where(V[:, 2] > 0, .80 - s.up - np.maximum(.08 - x, 0) * 1.8, 1.0); cut(f, AND(torso(f, .16, .80, .0), neck), .014, 9, HD, MT, 'leather', 'cloth', trim=.010)
    for i in range(6): y = hy + .20 + i * .040; [cord(f, [[-k * .030, y, g(y, 0) + .022], [k * .030, y + .034, g(y + .03, 0) + .024]], .0050, 'spine', MT, 'cloth', 5, 4, taper=lambda t: 1) for k in (1, -1)]
    for k in (1, -1): strap(f, [[k * .085, ny - .02, -.02], [k * .092, ny - .09, .08], [k * .085, ny - .20, .13]], .026, .016, 'body-0.25'); 
    # ---- a short cloak of hide, fur at its edge
    cut(f, AND(torso(f, .76, .99, .42), np.where(V[:, 2] > 0, x - .045, 1)), .026, 12, 'cape', None, 'leather'); rg = np.random.default_rng(3); L = []
    for i in range(120):
        a = rg.uniform(.35, 2 * np.pi - .35); r = rg.uniform(.35, 1); w = 1 + .55 * abs(np.sin(a)); at = np.array([np.sin(a) * (.115 + .095 * r) * w, ny - .040 - .095 * r, J['neck01'][2] + np.cos(a) * (.090 + .070 * r)]); o = norm(np.array([np.sin(a), -.7 - .4 * r, np.cos(a) * .8])); L.append(lock(f, np.array([at + o * .080 * t + np.array([0, .014 * np.sin(t * 3), 0]) for t in np.linspace(0, 1, 5)]), .034, .5, '#c9b08a' if i % 3 else '#a88a62', None, up=[0, 1, 0], W=f.near(np.tile(at, (5, 1))), seed=i))
    for c in ('#c9b08a', '#a88a62'):
        A = [l for l in L if l.a == c]; q = A[0].join(*A[1:]); q.wa = 'fur'; q.paint = 'fur'; f.add(q)
    cape(f, 'cape', MT, ny - .06, .82, 1.15, 'cape-0.35', .10, .055, .020, 6, trim=.010, wb='cloth', hem=lambda A: .05 * np.abs(np.sin(A * 7)))
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; cuff(f, 'arm' + S, .58, .66, .009, MT, None, 'cloth', rows=3); bracer(f, sd, HD, MT, .14, .94, .012, .012, .05, wa='leather', wb='cloth'); 
        for t in (.34, .56, .76): cuff(f, 'fore' + S, t, t + .05, .019, 'body-0.25', None, 'leather', rows=3)
    # ---- belts, the skirt of strips, feathers among them
    band(f, hy + .075, .060, .024, 'body-0.25', 'leather', MT, 'cloth', trim=.007); band(f, hy + .025, .030, .030, 'body-0.35', 'leather', tilt=.028); ball(f, [0, hy + .075, g(hy + .07, 0) + .026], .030, 'hips', '#d9cfb4', 'bone', 10, sz=.5, paint='bone')
    skirt(f, hy + .05, hy - .20, flare=.070, off=.014, fold=.010, nf=10, a='cape', b=None, wa='leather', legw=.66, rows=8); skirt(f, hy + .055, lambda A: hy - .23 - .05 * np.cos(A * 9), flare=.095, off=.024, fold=0, nf=1, cols=110, a=HD, b='body-0.3', wa='leather', wb='leather', trim=.008, legw=.68, cutf=lambda A, d: .43 - np.abs(((A / (2 * np.pi) * 15) % 1) - .5))
    for a in (.55, -.75, 1.6, -1.7, 2.6): r = g(hy, a) + .050; at = np.array([np.sin(a) * r, hy + .02, np.cos(a) * r]); f.add(lock(f, curve([at, at + [np.sin(a) * .03, -.13, np.cos(a) * .03], at + [np.sin(a) * .06, -.26, np.cos(a) * .06]], 8), .036, .16, MT, None, up=[np.sin(a), 0, np.cos(a)], W=f.w(('hips', .6), ('legL' if a > 0 else 'legR', .4), n=8), seed=int(a * 9) + 40))
    a = 1.25; r = g(hy, a) + .046; c = np.array([np.sin(a) * r, hy - .03, np.cos(a) * r]); O = norm(c * [1, 0, 1]); box(f, c, np.cross([0, 1.0, 0], O), [0, 1, 0], O, (.080, .10, .046), 'body-0.2', [('hips', .7), ('legL', .3)])
    # ---- boots
    boots(f, .92, 'body-0.35', .014, sole='#2b2119', trim=.008, b=MT, wb='cloth', toe=.35, heel=.015)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; L = []
        for i in range(30): a = i / 30 * 6.283; q = limb(f, 'shin' + S).at(.10 + .025 * np.sin(i * 7), a, .018); o = norm(q - (P['shin' + S] + [0, -.05, 0])) * [1, 0, 1]; L.append(lock(f, np.array([q + (o * .32 + [0, -1, 0]) * .10 * t for t in np.linspace(0, 1, 5)]), .032, .4, '#c9b08a', None, up=o, W=f.w('shin' + S, n=5), seed=i))
        q = L[0].join(*L[1:]); q.wa = 'fur'; q.paint = 'fur'; f.add(q); 
        for t in (.42, .66): cuff(f, 'shin' + S, t, t + .05, .020, MT, None, 'cloth', rows=3)
    # ---- the quiver
    d = norm(np.array([-.42, 1.0, -.12])); C = np.array([.03, ny - .22, -.185]); cord(f, [C - d * .23, C + d * .17], .052, 'spine', HD, 'leather', 12, 8, taper=lambda t: .78 + .25 * t, paint='leather'); tor(f, C + d * .16, .052, .010, ['spine'], MT, 'cloth', up=d); tor(f, C - d * .05, .048, .007, ['spine'], 'body-0.35', 'leather', up=d)
    for i in range(6): an = i * 1.05; o = np.array([np.cos(an), 0, np.sin(an)]) * .026 * (i > 0); q = C + d * .15 + o; cord(f, [q, q + d * .17 + o * .5], .005, 'spine', '#c9a878', 'wood', 5, 3, taper=lambda t: 1); f.add(lock(f, np.array([q + d * (.10 + .10 * t) + o * .5 for t in np.linspace(0, 1, 6)]), .030, .18, MT, None, up=[np.sin(an), 0, np.cos(an)], W=f.w('spine', n=6), seed=i + 70, prof=lambda t: np.interp(t, [0, .2, .8, 1], [.1, 1, 1, .5])))
    # ---- hair
    ln = dict(hi=-.05, side=.05); haircap(f, 'hair', .012, **ln); S = scalp(f); mane(f, 'hair', .185, 7, 24, .032, 5, .15, .05, 0, .024, grav=.9, jit=.03, a0=.42, a1=2 * np.pi - .42, **ln); fringe(f, 'hair', .052, 13, .024, spread=.45, **ln)
    B = np.array([S.half + .012, S.e[1] + .050, S.c[2] - .01]); ball(f, B, .018, 'head', '#d9cfb4', 'bone', 8, paint='bone'); f.add(lock(f, curve([B, B + [.045, .13, -.06], B + [.050, .30, -.15]], 10), .052, .14, MT, None, up=[1, 0, .2], W=f.w('head', n=10), seed=3)); f.add(lock(f, curve([B, B + [.050, -.08, -.02], B + [.055, -.19, -.03]], 8), .034, .14, MT, None, up=[1, 0, .2], W=f.w('head', n=8), seed=5))
    return f
