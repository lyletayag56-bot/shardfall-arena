"""Ravel, the Spellthief: a smooth porcelain mask with one seam of gold and two green lights in it, dark hair swept back, a long tailcoat of bottle green
over ivory, a high collar and a short mantle, white gloves, threads of light at his cuffs."""
from kit import *

SAY = 'a mysterious masked stage magician sorcerer: smooth white porcelain mask covering the whole face with one thin golden crack and two narrow glowing green eye slits, sleek black hair swept back, long bottle green velvet tailcoat with rich gold embroidered trim, high standing collar, short dark green shoulder mantle with gold edge and a glowing green brooch, ivory silk waistcoat with gold pattern, ivory lace cravat, white gloves, gold cuffs, black trousers, tall black leather boots with gold edges'
BACK = 'a mysterious masked stage magician sorcerer: sleek black hair swept back tied with a green ribbon, high standing collar, short dark green shoulder mantle with gold embroidered edge, long bottle green velvet tailcoat split into two long tails with gold embroidery, white gloves, black trousers, tall black leather boots'


def make():
    f = person('ravel', 'm', 'slight', 2.08, (.3, 1)); anime.head(f, jaw=.90, chin=.9); s, P, J, ny, hy, x, g = marks(f); V = s.V; GO, HI = 'trim', 'trim+0.3'; h = f.head
    f.flesh(np.where(s.wh > .2, 1.0, -1), a='mask', blush='mask')
    # ---- the mask: smooth, a rim to it, a seam of gold from the brow over one cheek, two long lights for eyes
    def face_(X, Y_): return 1 - np.hypot(X / .335, (Y_ - .375) / np.where(Y_ > .375, .315, .365))
    seam = curve([[.055, .690, 0], [.085, .600, 0], [.048, .535, 0], [.100, .470, 0], [.082, .345, 0], [.150, .270, 0], [.128, .180, 0], [.170, .105, 0]], 60)[:, :2]; twig = curve([[.100, .300, 0], [.050, .255, 0], [.062, .200, 0]], 20)[:, :2]
    def paint(z):
        u, v = z.at['dx'], z.at['dy']; z.L *= 1 + .03 * PT.sm(.2, .6, v) - .10 * PT.sm(.22, .33, np.abs(u)); d = np.minimum(np.min(np.hypot(u[:, None] - seam[None, :, 0], v[:, None] - seam[None, :, 1]), 1), np.min(np.hypot(u[:, None] - twig[None, :, 0], v[:, None] - twig[None, :, 1]), 1) + .001)
        z.G = np.maximum(z.G, PT.sm(.011, .006, d)); lp = np.abs(v - (.165 + .30 * u * u)) ; z.L *= 1 - .30 * PT.sm(.006, .002, lp) * PT.sm(.075, .060, np.abs(u)); z.ao = z.edge = 0
    anime.patch(f, h, face_, -.36, .36, -.01, .72, 60, 70, .0045, 'mask', 'seam', paint='plain', extra=paint, res=2.6, keep=.6, glow=1e-4)       # (glow: a thing of its own, not only a drawing for the painter to go by: it is there when he is done, in the colours of the skin)
    for k in (1, -1):
        ex, ey = h.eye[0] * 1.02, h.eye[1] + .012
        def slot(X, Y_, m=1.0): u = (X - ex) / (.098 * m); c = ey + .022 * u; return np.minimum(.030 * m * np.maximum(1 - np.abs(u) ** 2.2, 0) ** .7 * (1 - .22 * u) - np.abs(Y_ - c), .02 * (1.02 - np.abs(u)))
        anime.patch(f, h, lambda X, Y_: slot(X, Y_, 1.28), ex - .14, ex + .14, ey - .08, ey + .09, 40, 26, .0056, '#15201b', paint='plain', side=k, res=2.0, glow=1e-4)
        def lit(z): z.L[:] = 1.2; z.B[:] = .95; z.ao = z.edge = z.shade = 0
        anime.patch(f, h, lambda X, Y_: slot(X, Y_, 1.0), ex - .12, ex + .12, ey - .06, ey + .07, 36, 22, .0068, 'glow', paint='glow', side=k, res=2.0, extra=lit, glow=.95)
    # ---- shirt, waistcoat in points, a cravat of lace with a gem in it, trousers
    cut(f, torso(f, -.05, .97, .1), .007, 7, 'shirt', None, 'cloth'); cut(f, legs(f, -1, 1.2, 0, .06), .008, 7, 'pants', None, 'cloth', fold=.005)
    cut(f, AND(torso(f, -.10, .88, .0), np.where(V[:, 2] > 0, .90 - s.up - np.maximum(.05 - x, 0) * 2.8, 1)), .013, 9, 'shirt-0.06', GO, 'silk', 'gold', trim=.009, motif=('leaf', .016, .030, 2.4))
    for i in range(5): ball(f, [0, ny - .20 - i * .058, g(ny - .20 - i * .058, 0) + .016], .011, 'spine', HI, 'gold', 8, sz=.6)
    for k, (w, l, y0, z0, sd) in enumerate(((.085, .175, -.030, .012, 3), (.070, .125, -.022, .026, 5), (.052, .075, -.016, .038, 8))):
        u = np.linspace(0, 1, 8); G = np.array([[[(v - .5) * w * (1.0 + .65 * t), ny + y0 - l * t, g(ny + y0 - l * t, 0) * .97 + z0 + .011 * np.sin(v * 19 + sd) * (.3 + t)] for v in np.linspace(0, 1, 11)] for t in u]); p = sheet(G, f.w('spine', n=88), a='shirt+0.05', wa='cloth', paint='cloth', fold=.004); orient(p, [0, ny - .1, -.5]); f.add(lining(p, .004), p)
    gem(f, [0, ny - .034, g(ny - .034, 0) + .056], .024, 'spine', (0, .1, 1), 'glow', GO, tall=1.35)
    # ---- the coat: open from the breast, long tails behind, gold along its edges
    mo = ('leaf', .026, .040, 1.9); cut(f, coatbody(f, -.04, .95, 1.86, (.66, .14)), .019, 8, 'body', GO, 'silk', 'gold', trim=.014, fold=.005, gather=1.2, motif=mo)
    collar(f, .175, .66, .070, 'body-0.1', GO, back=1.0, front=.62, point=.040, line='shirt-0.2', trim=.014)
    for k in (1, -1):       # broad lapels of ivory
        sheetq(f, [[k * .060, ny - .070, .102], [k * .142, ny - .080, .080], [k * .134, ny - .245, .152], [k * .080, ny - .325, .166]], 'spine', 'body+0.10', GO, t=.006, trim=.010, n=(7, 6), bulge=.012 * k, near=True)
        for i in range(3): y = hy + .150 + i * .070; ball(f, [k * (.122 + .004 * i), y, g(y, k * .72) * .80 + .028], .0125, 'spine', HI, 'gold', 8, sz=.7)
    cf = lambda A, d: np.where(np.abs(A) < 2.0, np.abs(A) - (.70 + .80 * d), np.maximum(np.abs(np.abs(A) - np.pi) - .025 - .20 * np.maximum(d - .25, 0), .25 - d)); f.chain('tails', [0, hy + .04, -.09], .90, 'hips')
    skirt(f, hy + .060, lambda A: .17 + .10 * np.cos(A) ** 2 * (np.cos(A) > 0), flare=.22, off=.028, fold=.022, nf=8, rows=16, cols=72, a='body', b=GO, wa='silk', wb='gold', line='shirt-0.25', cutf=cf, trim=.017, motif=('leaf', .040, .050, 1.7), back=.14, legw=.46, seed=6)
    band(f, hy + .080, .050, .034, 'cape-0.1', 'silk', GO, 'gold', trim=.007, fold=.006, ff=20); gem(f, [0, hy + .080, g(hy + .08, 0) + .044], .021, 'hips', (0, 0, 1), 'glow', GO, tall=1.0)
    # ---- the mantle: short, over both shoulders, open in front, held by a chain
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; L_ = limb(f, 'arm' + S)
        for n, (t0, t1, o0, fl) in enumerate(((-.26, .56, .034, .044), (-.30, .30, .046, .040))):
            cuff(f, 'arm' + S, t0, t1, o0, 'cape' if n == 0 else 'cape+0.08', GO, 'silk', 'gold', flare=(0, fl), half=132, cut1=lambda A: .16 * np.cos(np.clip(A, -1.57, 1.57)) - .05 * np.abs(np.sin(A * 3)), rows=8, n=30, trim=.013, fold=.010, ff=11, motif=('leaf', .022, .032, 1.6))
        # ---- sleeves turned back, white gloves, a thread of light wound about each wrist
        cuff(f, 'fore' + S, .34, .92, .028, 'body-0.10', GO, 'silk', 'gold', flare=(.030, .002), cut0=lambda A: -.14 * np.cos(np.clip(A, -1.57, 1.57)), trim=.013, motif=('leaf', .022, .032, 1.7)); cuff(f, 'fore' + S, .80, 1.06, .016, 'shirt+0.05', None, 'cloth', flare=(0, .016), fold=.006, ff=13, rows=5)
        glove(f, sd, 'glove', 1.86, .006, 'cloth'); F = limb(f, 'fore' + S); cord(f, [F.at(.30 + .020 * i, i * .9, .046) for i in range(22)], .0052, 'fore' + S, 'thread', 'glow', 5, 60, taper=lambda t: 1, paint='glow', glow=.95)
    pth = [[-.118, ny - .100, .098], [-.060, ny - .150, .150], [0, ny - .168, .160], [.060, ny - .150, .150], [.118, ny - .100, .098]]; cord(f, pth, .0075, 'spine', HI, 'gold', 7, 30, taper=lambda t: 1)
    # ---- a chain and a little book of notes at his hip
    a = 1.05; r = g(hy, a) + .070; c = np.array([np.sin(a) * r, hy - .035, np.cos(a) * r]); O = norm(c * [1, 0, 1]); T = np.cross([0, 1.0, 0], O); W = [('hips', .75), ('legL', .25)]; box(f, c, T, [0, 1, 0], O, (.105, .135, .036), 'cape', W, b=GO, wb='gold'); box(f, c + [0, -.004, 0], T, [0, 1, 0], O, (.098, .130, .026), 'shirt', W); gem(f, c + O * .024, .016, 'hips', O, 'glow', GO); cord(f, [c + [0, .060, 0], c + [0, .105, 0] - O * .02], .007, 'hips', GO, 'gold', 6, 5, taper=lambda t: 1)
    # ---- boots to the knee
    boots(f, .96, 'boot', .014, trim=.011, b=GO, wb='gold', toe=.65, heel=.028)
    for S in 'LR': cuff(f, 'shin' + S, -.02, .15, .026, 'boot+0.10', GO, 'leather', 'gold', cut0=lambda A: -.08 * np.cos(np.clip(A, -1.57, 1.57)), flare=(.012, 0), trim=.009)
    # ---- hair, swept back from the mask and tied at his neck
    ln = dict(hi=.02, side=.06); haircap(f, 'hair', .010, **ln); C = scalp(f); K = np.array([0, C.c[1] - .070, C.back - .012]); R = roots(f, 6, 24, seed=22, u0=.0, u1=.88, **ln); comb(f, R, lambda p, r, t: norm(K - p) * (.9 + .4 * t) + np.array([0, .16 * (1 - t) - .06, -.55 * (1 - t)]), .165, .021, 9, lambda t: .012, .3, seed=5, jit=.04)
    R = roots(f, 2, 13, seed=9, u0=.0, u1=.10, a0=-1.1, a1=1.1, **ln); comb(f, R, lambda p, r, t: np.array([np.sign(p[0] + .001) * .16, .52 - .8 * t, -.80 - .4 * t]), .165, .020, 9, lambda t: .016 + .010 * np.sin(t * 3), .35, seed=12, jit=.05)
    tail(f, 'tail', K, .30, .030, 18, 'head', 'hair', 5, spread=.40, wave=.014); tor(f, K + [0, -.012, -.010], .030, .011, ['head'], 'cape+0.12', 'silk', up=(0, 1, .3), n=16)
    for (px, qx) in ((-.52, -.55), (.60, .60)): r = C.V[C.t.query([px * C.half, C.e[1] + C.u * 2.6, C.c[2] + .80 * (C.front - C.c[2])])[1]]; comb(f, [r], lambda p, r_, t, qx=qx: np.array([qx * (1.3 - 2.4 * t), .15 - 1.2 * t, .42 - .6 * t]), .205, .016, 10, lambda t: .016 + .014 * np.sin(t * 3), .4, seed=int(px * 20) + 40, jit=.02)
    return f
