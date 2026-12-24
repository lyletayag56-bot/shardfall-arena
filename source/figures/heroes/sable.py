"""Sable, the Clockwork Falconer: a navy velvet frock coat edged in gold with fringed epaulettes, a brocade waistcoat, a white cravat, her hair pinned up,
a glass over one eye, and on her left arm the brass launch-gauntlet her hawks fly from."""
from kit import *

SAY = 'an aristocratic steampunk falconer heroine: dark brown hair pinned up in a loose bun with stray locks, beautiful poised semi-realistic face, a round brass monocle with a glowing teal lens over one eye on a thin leather strap, long navy blue velvet frock coat with gold embroidered trim, gold epaulettes with hanging gold fringe, gold brocade waistcoat with buttons, white ruffled cravat with a teal gem brooch, brown leather belts with pouches, a huge polished brass mechanical gauntlet on one arm with cogs and glowing teal glass tubes, brown leather glove on the other hand, dark trousers with knee guards, tall brown leather boots with gold plates'
BACK = 'an aristocratic steampunk falconer heroine: dark brown hair pinned up in a loose bun with a gold hairpin, long navy blue velvet frock coat with gold embroidered trim split at the back in soft folds, gold epaulettes with hanging gold fringe, brown leather belts with pouches, a huge polished brass mechanical gauntlet on one arm with cogs and glowing teal glass tubes, tall brown leather boots'


def make():
    f = person('sable', 'f', 'lean', 1.98, (.45, 1)); anime.head(f); s, P, J, ny, hy, x, g = marks(f); V = s.V; GO, HI, BR, LE = 'trim', 'trim+0.3', 'brass', 'leather'
    show(f, chest=.92); anime.eyes(f, '#6a4a34', tilt=.14, open_=.88); anime.brows(f, 'hair-0.2', tilt=.30, thick=1.1); anime.mouth(f, .032, smile=.12, lip='#b8544e')
    # ---- shirt, trousers, the brocade waistcoat with its points and buttons, the cravat
    cut(f, torso(f, -.05, .97, .1), .007, 7, 'cravat', None, 'cloth'); cut(f, legs(f, -1, 1.2, 0, .06), .008, 7, 'pants', None, 'cloth', fold=.005)
    cut(f, AND(torso(f, -.06, .88, .0), np.where(V[:, 2] > 0, .90 - s.up - np.maximum(.05 - x, 0) * 2.6, 1)), .013, 9, 'vest', GO, 'silk', 'gold', trim=.008, motif=('leaf', .016, .030, 2.0))
    for i in range(5): ball(f, [0, ny - .19 - i * .056, g(ny - .19 - i * .056, 0) + .016], .011, 'spine', HI, 'gold', 8, sz=.6)
    nz = J['neck01'][2]; A = np.linspace(0, 2 * np.pi, 30) + np.pi; pth = np.stack([np.sin(A) * .082, ny + .004 - .022 * np.cos(A), nz + .010 + np.cos(A) * .080], 1); p = tube(pth, .024, 10, f.w(('spine', .8), ('head', .2), n=30), cap=False, flat=.8, a='cravat', wa='cloth', paint='cloth', fold=.004, ff=16, stretch=.6, seed=3); f.add(p if (normals(p.V, p.F) * (p.V - pth[(p.at['u'] * 29).round().astype(int)])).sum() > 0 else p.flip())
    for k, (w, l, y0, z0, sd) in enumerate(((.075, .150, -.030, .012, 3), (.062, .105, -.022, .024, 5))):
        u = np.linspace(0, 1, 8); G = np.array([[[(v - .5) * w * (1.0 + .55 * t), ny + y0 - l * t, g(ny + y0 - l * t, 0) * .97 + z0 + .010 * np.sin(v * 19 + sd) * (.3 + t)] for v in np.linspace(0, 1, 11)] for t in u]); p = sheet(G, f.w('spine', n=88), a='cravat', wa='cloth', paint='cloth', fold=.003); orient(p, [0, ny - .1, 0]); hem_dist(p, None); f.add(lining(p)); lip(p, .005, .002); f.add(p)
    gem(f, [0, ny - .030, g(ny - .03, 0) + .046], .020, 'spine', (0, .1, 1), 'glow', GO, tall=1.2)
    # ---- the coat: open down the front, turned back at the cuffs, long skirts split behind, gold along every edge
    mo = ('leaf', .024, .036, 1.8); cut(f, coatbody(f, -.04, .95, 1.86, (.62, .15)), .018, 8, 'body', GO, 'cloth', 'gold', trim=.013, fold=.005, gather=1.2, motif=mo); collar(f, .120, .74, .050, 'body-0.1', GO, back=1.0, front=.72, point=.030, line='body-0.5', trim=.011)
    for k in (1, -1):       # its lapels, laid open
        sheetq(f, [[k * .062, ny - .060, .100], [k * .135, ny - .075, .080], [k * .128, ny - .225, .150], [k * .088, ny - .285, .160]], 'spine', 'body+0.06', GO, t=.006, trim=.009, n=(7, 6), bulge=.012 * k, near=True)
        for i in range(4): y = hy + .150 + i * .060; ball(f, [k * (.122 + .004 * i), y, g(y, k * .72) * .80 + .026], .0115, 'spine', HI, 'gold', 8, sz=.7)
    cf = lambda A, d: np.where(np.abs(A) < 2.0, np.abs(A) - (.46 + .52 * d), np.maximum(np.abs(np.abs(A) - np.pi) - .025 - .11 * np.maximum(d - .25, 0), .25 - d))
    skirt(f, hy + .060, lambda A: .27 + .05 * np.cos(A), flare=.20, off=.026, fold=.022, nf=8, rows=14, cols=72, a='body', b=GO, wa='cloth', wb='gold', line='body-0.45', cutf=cf, trim=.015, motif=('leaf', .040, .046, 1.6), back=.13, legw=.52, seed=6)
    # ---- epaulettes: a gold board on each shoulder and the fringe that hangs from it
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; pauldron(f, sd, .84, 0, GO, HI, 'gold', 'gold', .016, trimw=.012, cup=(1.0, .92, 1.08)); R = f.body.R['arm' + S]; C = P['arm' + S]; L = limb(f, 'arm' + S)
        for row, (n, r0, lo) in enumerate(((22, .038, .30), (23, .046, .27))):
            for i in range(n): a = np.radians(-126 + (i + .5 * row) * 252 / (n - .5)); q = [L.at(v, a, o) for v, o in ((-.03, r0 - .006), (.12, r0 + .004), (lo + .015 * (i % 2), r0 - .002))]; cord(f, q, .0072, [('arm' + S, .92), ('spine', .08)], GO if (i + row) % 2 else HI, 'gold', 5, 4, taper=lambda t: .85 + .35 * t)
        cuff(f, 'arm' + S, .74, .82, .024, LE, None, 'leather', rows=3)
    # ---- the right cuff, turned back; a glove
    cuff(f, 'foreR', .42, .90, .024, 'body-0.12', GO, 'cloth', 'gold', flare=(.016, .002), cut0=lambda A: -.10 * np.cos(np.clip(A, -1.57, 1.57)), trim=.011, motif=('leaf', .020, .030, 1.6)); glove(f, -1, LE + '-0.25', 1.80, .007)
    # ---- the launch-gauntlet: plate over plate from the elbow to the knuckles, tubes of aether alight in it, a rail on top with a small gun on it, two cogs
    S = 'foreL'; F = limb(f, S); cut(f, sleeves(f, 1.60, 3.2, 1), .010, 3, BR, None, 'metal', keep=.5)
    for a, b, o, fl in ((.62, .96, .020, .006), (.34, .70, .030, .008), (.02, .44, .040, .026)): cuff(f, S, a, b, o, BR, HI, 'metal', 'gold', flare=(fl, 0), trim=.009, belly=.006)
    cuff(f, S, -.10, .10, .052, BR + '-0.1', HI, 'metal', 'gold', flare=(.020, 0), half=100, cut0=lambda A: -.20 * np.cos(np.clip(A * 1.0, -1.57, 1.57)), trim=.009)
    for t in (.48, .74): cuff(f, S, t, t + .030, .042, 'lens', None, 'glow', rows=3, paint='glow', glow=.85)
    for a in (.62, -.62): cord(f, [F.at(.10, a, .058), F.at(.30, a, .058), F.at(.52, a, .050)], .0125, S, 'lens', 'crystal', 8, 6, taper=lambda t: 1, paint='crystal', glow=.85); [cord(f, [F.at(t - .03, a, .056), F.at(t + .03, a, .056)], .0165, S, HI, 'gold', 9, 3, taper=lambda t: 1) for t in (.10, .52)]
    cord(f, [F.at(-.02, 0, .072), F.at(.30, 0, .078), F.at(.64, 0, .070)], .020, S, BR + '-0.15', 'metal', 8, 8, flat=.6, taper=lambda t: 1); AX = norm(F.at(.6, 0, .1) - F.at(.2, 0, .1)); B0 = F.at(.04, 0, .112); GL = F.len * 1.12; at = lambda q: B0 + AX * GL * q; cord(f, [at(0), at(.35), at(.7), at(1)], .0165, S, BR + '-0.25', 'metal', 10, 12, taper=lambda t: np.interp(t, [0, .3, .32, .9, .92, 1], [1.5, 1.5, .9, .9, 1.35, 1.35])); [tor(f, at(t), .025, .007, [S], HI, 'gold', up=AX, n=14) for t in (.06, .28, .58)]; ball(f, at(.17) + F.X * .024, .019, S, 'lens', 'crystal', 10, paint='crystal', glow=.9)
    for t, a, r in ((-.02, 1.15, .050), (.10, -1.15, .042)):
        c = F.at(t, a, .066); o = norm(c - F.at(t, a, .0)); tor(f, c, r, .010, [S], HI, 'gold', up=o, n=18); tor(f, c, r * .45, .010, [S], BR, 'gold', up=o, n=12); X_ = norm(np.cross(o, [0, 0, 1.0])); Y_ = np.cross(o, X_)
        for i in range(9): q = i / 9 * 6.283; d = X_ * np.cos(q) + Y_ * np.sin(q); ball(f, c + d * (r + .012), .0095, S, HI, 'gold', 5)
    H = P['handL']; [cord(f, [f.body.R['handL'] @ np.array([.030, .018 - i * .006, (i - 1.5) * .026]) + H, f.body.R['handL'] @ np.array([.040, -.040, (i - 1.5) * .024]) + H], .0125, 'handL', BR, 'metal', 7, 4, taper=lambda t: 1.1 - .3 * t) for i in range(4)]
    # ---- belts, a strap across her, pouches, the band on her thigh
    strap(f, [[.120, ny - .100, .10], [.045, ny - .235, .155], [-.060, ny - .340, .155], [-.125, hy + .10, .11]], .040, .034, LE, GO, 'leather', 'gold', trim=.004); [ball(f, q, .010, 'spine', HI, 'gold', 6) for q in ([.045, ny - .235, g(ny - .235, .3) + .040], [-.060, ny - .34, g(ny - .34, -.4) + .040])]
    band(f, hy + .085, .052, .034, LE + '-0.1', 'leather', GO, 'gold', trim=.006); band(f, hy + .030, .036, .042, LE + '-0.2', 'leather', GO, 'gold', tilt=.034, trim=.004); z = g(hy + .08, 0) + .040; box(f, [0, hy + .085, z], [1, 0, 0], [0, 1, 0], [0, 0, 1], (.062, .056, .014), GO, 'hips', wa='gold'); ball(f, [0, hy + .085, z + .008], .012, 'hips', LE + '-0.3', 'leather', 8, sz=.5)
    for a, w, h in ((1.15, .080, .095), (1.62, .066, .080), (-1.20, .085, .105)): r = g(hy, a) + .066; c = np.array([np.sin(a) * r, hy - .020, np.cos(a) * r]); O = norm(c * [1, 0, 1]); T = np.cross([0, 1.0, 0], O); W = [('hips', .75), ('legL' if a > 0 else 'legR', .25)]; box(f, c, T, [0, 1, 0], O, (w, h, .046), LE, W); box(f, c + np.array([0, h * .28, 0]) + O * .006, T, [0, 1, 0], O, (w * 1.1, h * .44, .050), LE + '+0.1', W); ball(f, c + O * .034 + [0, h * .08, 0], .010, 'hips', GO, 'gold', 6)
    cuff(f, 'legR', .40, .455, .018, LE, GO, 'leather', 'gold', trim=.004); ball(f, limb(f, 'legR').at(.428, 1.1, .024), .016, 'legR', GO, 'gold', 8, sz=.6)
    # ---- boots to the knee, a guard drawn to a point over each, a plate on the instep
    boots(f, .92, 'boot', .014, trim=.010, b=GO, wb='gold', toe=.45, heel=.030)
    for sd in (1, -1): S_ = 'L' if sd > 0 else 'R'; cop(f, sd, LE + '-0.15', GO, 1.0, wa='leather'); cuff(f, 'shin' + S_, .20, .30, .022, LE, GO, 'leather', 'gold', cut1=lambda A: .10 * np.cos(np.clip((A) * 1.2, -1.57, 1.57)), half=118, turn=90, trim=.008); cuff(f, 'shin' + S_, .84, .92, .024, GO, HI, 'gold', 'gold', half=150, turn=90, rows=3, trim=.005)
    # ---- her hair, pinned up in a loose knot with a pin through it, a few locks let fall; the glass at her left eye and its strap
    ln = dict(hi=-.02, side=.05); haircap(f, 'hair', .010, **ln); C = scalp(f); K = np.array([0, C.top - .020, C.back + .035]); R = roots(f, 5, 22, seed=22, u0=.02, u1=.86, **ln); comb(f, R, lambda p, r, t: norm(K - p) * (.9 + .4 * t) + np.array([0, .30 * (1 - t), 0]), np.linalg.norm(R - K, axis=1) * 1.02, .027, 9, lambda t: .014 + .020 * np.sin(t * 3), 0, seed=6, jit=.03, vary=.05)
    fringe(f, 'hair', .070, 12, .024, part=-.018, seed=8, spread=1.25, lift=.022, wide=.92, **ln)
    bun(f, K + [0, .030, -.030], .070, 'hair', 9, 4, .80); cord(f, [K + [.105, .115, -.030], K + [-.020, .030, -.030], K + [-.100, -.020, -.030]], .0052, 'head', GO, 'gold', 6, 8, taper=lambda t: 1); gem(f, K + [.108, .118, -.030], .013, 'head', (.6, .6, .3), 'glow', GO)
    for (px, py, pz), (qx, qy, qz), l, w in (((-.42, 2.9, .88), (-.42, -1.0, .30), .19, .017), ((-.12, 3.2, .95), (-.75, -.75, .42), .15, .016), ((.16, 3.2, .95), (.95, -.55, .40), .14, .016), ((.66, 2.6, .72), (.34, -1.0, .16), .19, .015), ((-.92, .5, .30), (-.10, -1.0, .10), .21, .017), ((.94, .5, .28), (.10, -1.0, .06), .22, .017), ((.45, -2.6, -.75), (.15, -1.0, -.25), .12, .015), ((-.40, -2.7, -.78), (-.2, -1.0, -.22), .13, .015)):
        r = C.V[C.t.query([px * C.half, C.e[1] + C.u * py, C.c[2] + pz * (C.front - C.c[2])])[1]]; comb(f, [r], lambda p, r_, t: np.array([qx * (1.6 - 2.2 * t), qy * (.35 + t), qz * (1 - 1.6 * t)]), l, w, 9, lambda t: .010 + .016 * np.sin(t * 3), .4, seed=int(40 + px * 9), jit=.05, hug=1)
    h = f.head; e, n_ = h.on(h.eye[0], h.eye[1] + .006, .027); e, n_ = np.asarray(e).reshape(3), norm(np.asarray(n_).reshape(3) + [0, 0, .5]); tor(f, e, .038, .0085, ['head'], GO, 'gold', up=n_, n=24, m=7); tor(f, e + n_ * .008, .030, .005, ['head'], HI, 'gold', up=n_, n=22); ball(f, e - n_ * .002, .0315, 'head', 'lens', 'crystal', 14, sz=.32, paint='crystal', glow=.75); [ball(f, e + norm(np.cross(n_, [np.cos(q), np.sin(q), .2])) * .040, .0065, 'head', HI, 'gold', 6) for q in np.arange(6) / 6 * 6.283]
    A = np.linspace(-1, 1, 25); st = []
    for a in A: th = h.eye[0] * 2.2 + a * np.pi * .98 + .25; y = C.e[1] + .004 + .110 * np.clip(-np.sin(th - .15), -.25, .62); st.append([np.sin(th) * (C.half + .018), y, C.c[2] + np.cos(th) * ((C.front - C.c[2]) + .016 if np.cos(th) > 0 else (C.c[2] - C.back) + .016)])
    cord(f, st, .0065, 'head', LE + '-0.3', 'leather', 6, 40, flat=.5, taper=lambda t: 1)
    return f
