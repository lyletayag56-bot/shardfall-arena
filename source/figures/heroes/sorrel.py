"""Sorrel, the Shardlock Sniper: a peaked cap, a rust-red plait, a long olive field coat belted with shells, a scarf, a glass at one eye."""
from kit import *

SAY = 'a fantasy sniper heroine: olive green peaked cap with a brass badge and goggles, auburn hair in a long thick braid over the shoulder, beautiful focused semi-realistic face with green eyes and freckles, thick rust red scarf, long olive green field coat with brown leather trim and brass buttons, leather harness with glowing blue crystal cartridges, brown leather gloves, wide belt with pouches, dark trousers with knee guards, tall laced brown boots'
BACK = 'a fantasy sniper heroine: olive green peaked cap, auburn hair in a long thick braid, thick rust red scarf with a long hanging end, long olive green field coat with brown leather trim split at the back in soft folds, leather harness straps, tall brown boots'


def make():
    f = person('sorrel', 'f', 'lean', 1.96, (.4, 1)); anime.head(f); s, P, J, ny, hy, x, g = marks(f); V = s.V; LE = '#6b4a30'
    show(f, chest=.90); anime.eyes(f, '#5f9a5a', tilt=.12, open_=.92); anime.brows(f, 'hair-0.3', tilt=.25, thick=1.1); anime.mouth(f, .032, smile=.1)
    cut(f, torso(f, -.05, .96, .1), .008, 7, 'pants', None, 'cloth'); cut(f, legs(f, -1, 1.2, 0, .06), .009, 7, 'pants', None, 'cloth', fold=.005)
    cut(f, coatbody(f, -.04, .94, 1.86, (.74, .10)), .016, 7, 'body', LE, 'cloth', 'leather', trim=.016, fold=.005, gather=1.2)
    for i in range(4):
        for k in (1, -1): ball(f, [k * .055, ny - .15 - i * .070, g(ny - .15 - i * .07, .4) * .96 + .018], .012, 'spine', 'trim', 'gold', 8, sz=.6)
    for sd in (1, -1): S = 'L' if sd > 0 else 'R'; pauldron(f, sd, .98, 1, LE, 'trim', 'leather', 'gold', .012, trimw=.008, stitch=0); cuff(f, 'fore' + S, .52, .92, .020, LE, 'trim', 'leather', 'gold', flare=(.014, 0), trim=.008); glove(f, sd, '#523722', 1.80, .007); cuff(f, 'arm' + S, .66, .73, .020, LE, None, 'leather', rows=3)
    cf = lambda A, d: OR(np.abs(np.pi - A % (2 * np.pi)) * 0 + np.where(np.abs(A) < 2.0, np.abs(A) - (.16 + .55 * d), np.abs(np.abs(A) - np.pi) - .04 - .20 * np.maximum(d - .3, 0)), .0 * A - (d > .3) + .0)
    skirt(f, hy + .055, lambda A: .34 + .05 * np.cos(A), flare=.17, off=.022, fold=.020, nf=8, rows=13, cols=64, a='body', b=LE, wa='cloth', wb='leather', line='body-0.4', cutf=lambda A, d: np.where(np.abs(A) < 2.0, np.abs(A) - (.16 + .55 * d), np.maximum(np.abs(np.abs(A) - np.pi) - .03 - .16 * np.maximum(d - .3, 0), .3 - d)), trim=.018, back=.10, legw=.55, seed=6)
    # ---- harness with cartridges, belts, pouches
    strap(f, [[.13, ny - .05, .04], [.08, ny - .17, .13], [-.02, ny - .32, .14], [-.12, hy + .10, .10]], .046, .030, LE, 'trim', 'leather', 'gold', trim=.004); pth = curve([[.12, ny - .08, .085], [.08, ny - .17, .158], [-.02, ny - .32, .165], [-.11, hy + .12, .13]], 12)
    for i in range(1, 11): d = norm(np.array([.7, .7, 0])); cord(f, [pth[i] - d * .022, pth[i] + d * .024], .0085, 'spine', 'glow', 'crystal', 6, 4, taper=lambda t: 1 - .4 * t, paint='crystal', glow=.6)
    band(f, hy + .085, .055, .030, LE + '-0.15', 'leather', 'trim', 'gold', trim=.006); band(f, hy + .035, .040, .036, LE + '-0.25', 'leather', tilt=.030); z = g(hy + .08, 0) + .034; tor(f, [0, hy + .085, z], .028, .007, ['hips'], 'trim', 'gold', up=(0, 0, 1))
    for a, w, h in ((1.0, .085, .10), (1.5, .07, .085), (-1.1, .09, .11), (-1.6, .07, .08)): r = g(hy, a) + .058; c = np.array([np.sin(a) * r, hy - .025, np.cos(a) * r]); O = norm(c * [1, 0, 1]); T = np.cross([0, 1.0, 0], O); W = [('hips', .75), ('legL' if a > 0 else 'legR', .25)]; box(f, c, T, [0, 1, 0], O, (w, h, .046), LE, W); box(f, c + np.array([0, h * .28, 0]) + O * .006, T, [0, 1, 0], O, (w * 1.1, h * .44, .050), LE + '+0.1', W); ball(f, c + O * .034 + [0, h * .08, 0], .010, 'hips', 'trim', 'gold', 6)
    boots(f, .98, 'boot', .014, trim=.010, b='trim', wb='gold', toe=.4, heel=.022)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; cop(f, sd, LE, 'trim', .95, wa='leather')
        for t in (.26, .42, .58): cuff(f, 'shin' + S, t, t + .035, .022, LE, None, 'leather', rows=3)
    # ---- scarf, its end behind
    nz = J['neck01'][2]
    for i, (y, R_, r) in enumerate([(-.052, .120, .042), (-.014, .104, .038), (.022, .090, .032)]):
        A = np.linspace(0, 2 * np.pi, 34) + np.pi; pth = np.stack([np.sin(A) * R_ * 1.06, ny + y + .012 * np.sin(A * 2 + i) - .035 * np.cos(A) * (1 - i * .3), nz + .008 + np.cos(A) * R_ * .98], 1); p = tube(pth, r * (1 + .13 * np.sin(A * 3 + i * 2)), 12, f.w(('spine', .85), ('head', .15), n=34), cap=False, flat=.86, a='cape', wa='cloth', paint='cloth', fold=.007, ff=20, stretch=.6, seed=i + 2); f.add(p if (normals(p.V, p.F) * (p.V - pth[(p.at['u'] * 33).round().astype(int)])).sum() > 0 else p.flip())
    f.chain('scarf', [-.06, ny - .02, nz - .13], .58, 'spine'); u = np.linspace(0, 1, 12); G = np.array([[[-.06 + (v - .5) * (.13 + .05 * t) + .02 * np.sin(t * 5), ny - .02 - .58 * t, nz - .145 - .012 * np.sin(v * 9 + t * 3) - .03 * t] for v in np.linspace(0, 1, 9)] for t in u]); p = sheet(G, chainw(f, 'scarf', G.reshape(-1, 3)), a='cape', b='cape+0.3', wa='cloth', wb='cloth', paint='cloth', trim=.012); orient(p, [0, ny - .3, 0]); hem_dist(p, None); p.at['fl'] = np.repeat(u, 9) * .7; f.add(lining(p)); lip(p, .006, .002); f.add(p)
    # ---- hair in one plait over her shoulder, the cap
    ln = dict(hi=-.05, side=.05); haircap(f, 'hair', .010, **ln); S = scalp(f); fringe(f, 'hair', .085, 11, .022, part=.02, spread=.75, wide=.9, **ln); R = roots(f, 3, 22, .7, 2 * np.pi - .7, 4, .02, .4, **ln); bk = np.array([.06, S.e[1] - .10, S.back + .01]); comb(f, R, lambda p, r, t: norm(bk - p), np.linalg.norm(R - bk, axis=1) * 1.05, .024, 8, .012, 0, seed=5, jit=.02, vary=.04)
    pth = curve([[.06, S.e[1] - .11, S.back + .005], [.115, ny - .01, nz - .06], [.135, ny - .10, .085], [.105, ny - .24, .150], [.090, ny - .37, .150]], 15); L = []
    for i in range(14):
        for k in (1, -1): a = pth[i]; b = pth[min(i + 2, 14)]; T = norm(b - a); sd_ = norm(np.cross(T, [0, 0, 1.0])); w = .030 * (1 - .035 * i); L.append(lock(f, curve([a - sd_ * k * w * .9, (a + b) / 2 + sd_ * k * w * .5 + [0, 0, .012], b - sd_ * k * w * .1], 6), .030 * (1 - .03 * i), .7, 'hair', None, up=[0, 0, 1], W=f.w('spine', n=6) if i > 2 else f.w(('head', .5), ('spine', .5), n=6), seed=i * 2 + (k > 0), prof=lambda t: np.interp(t, [0, .2, .8, 1], [.4, 1, 1, .4])))
    q = L[0].join(*L[1:]); f.add(q); tor(f, pth[-1], .022, .007, ['spine'], 'trim', 'gold', up=(0, 1, 0)); f.add(lock(f, np.array([pth[-1] + [0, -.10 * t, .006 * t] for t in np.linspace(0, 1, 6)]), .034, .7, 'hair', None, up=[0, 0, 1], W=f.w('spine', n=6), seed=77))
    c = np.array([0, S.line(0, **ln) + .036, S.c[2] - .005]); rx, rz = S.half + .032, (S.front - S.back) / 2 + .036; A = np.linspace(-np.pi, np.pi, 37)[:-1]; pr = [(.02, .080), (.6, .088), (1.02, .078), (1.18, .056), (1.10, .030), (1.0, .018), (1.0, -.020)]; G = np.array([np.stack([np.sin(A) * rx * r, c[1] + h + .018 * np.cos(A) * r, c[2] + np.cos(A) * rz * r], 1) for r, h in pr]); p = sheet(G, f.w('head', n=G.shape[0] * 36), wrap=True, a='body+0.05', b=LE, wa='cloth', wb='leather', paint='cloth', fold=.003); orient(p, c); hem_dist(p, None); f.add(p)
    hb = np.array([np.stack([np.sin(A) * rx * 1.02, np.full(36, c[1] + h) + .018 * np.cos(A), c[2] + np.cos(A) * rz * 1.02], 1) for h in (.022, -.018)]); p = sheet(hb, f.w('head', n=72), wrap=True, a=LE, wa='leather', paint='leather', stitch=0); orient(p, c); f.add(p)
    B = np.linspace(-1.05, 1.05, 15); G = np.array([[[np.sin(a) * rx * (1.0 + q * .10), c[1] - .012 + .018 * np.cos(a) - .030 * q, c[2] + np.cos(a) * rz * 1.0 + q * .085 * np.cos(a * 1.35)] for a in B] for q in np.linspace(0, 1, 4)]); p = sheet(G, f.w('head', n=60), a='body-0.35', wa='leather', paint='leather', stitch=0); orient(p, c + [0, -.5, 0]); hem_dist(p, None); f.add(lining(p)); lip(p, .006, .002); f.add(p)
    ball(f, [0, c[1] + .030, c[2] + rz + .016], .018, 'head', 'trim', 'gold', 10, sz=.5)
    for k in (1, -1): o = norm(np.array([k * .30, .45, .85])); e = c + [k * .046, .074, rz * 1.06]; tor(f, e, .032, .010, ['head'], 'trim', 'gold', up=o); ball(f, e, .029, 'head', 'glow', 'crystal', glow=.35, sz=.7)
    return f
