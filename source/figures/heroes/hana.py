"""Hana, the Origami Phantom: black hair in a knot with two gold pins, a porcelain mask at the side of her head, an ivory blouse under a black
bodice laced in gold, a crimson collar and sheets of folded paper at her shoulders, a skirt of paper pleats, tall black boots."""
from figure import *
from wear import *
import anime

BACK = 'white silk blouse with puffed sleeves, crimson and gold folded-paper shoulder pieces, black lacquered corset with a big black and gold bow, pleated crimson skirt with golden hems and deep shadows between the pleats, black thigh boots with red ribbons, glossy black hair in a high bun with red tassel pins'
SAY = 'white silk blouse with puffed sleeves, crimson and gold folded-paper shoulder pieces, black lacquered corset with gold patterns and red cords, pleated crimson skirt with gold hems and deep shadows between the pleats, black thigh boots with red ribbons, glossy black hair in a high bun with red tassel pins, beautiful semi-realistic face with red eyes and red lips, a white fox mask at the side of her head'


def make():
    f = Figure('hana', sex='f', muscle=.42, weight=.30, height=.55, ideal=1.0, cup=.42, firm=.9, head=1.28, hand=1.0, shoulders=.94, waist=.88, hips=1.0, legs=1.08, grip=(1, 1), tall=1.94, t={'neck/neck-scale-horiz-decr': .7})
    anime.head(f)
    s = f.skin; P = f.P; J = f.J; ny = J['neck01'][1]; hy = P['hips'][1]; V = s.V
    f.flesh(OR(np.where(s.wh > .2, 1.0, -1), (s.arm - 1.80) * .3, np.where((s.up > .70) & (s.wa < .5), 1.0, -1), AND(s.leg - .22, .80 - s.leg) * .3))
    anime.eyes(f, '#b8323c', tilt=.24, open_=.95, wing=1.25); anime.brows(f, 'hair', tilt=.35, thick=.85); anime.mouth(f, .030, smile=.3, lip='lip')
    # ---- the blouse: ivory, crossed at the throat, sleeves that open wide and are caught at the wrist
    x = np.abs(V[:, 0]); y = s.up
    cut(f, AND(torso(f, .16, .985, 1.02), x - np.maximum(y - .60, 0) * .20 + np.maximum(.03 - V[:, 2], 0) * 3), .008, 5, 'mask-0.12', None, 'cloth', fold=.0055, ff=16)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; b = f.body.R['arm' + S]; q = cut(f, sleeves(f, -.05, 1.0, sd), lambda k: .010 + .030 * bump(.75, .35, k.arm), 9, 'mask-0.1', 'body', 'cloth', 'cloth', trim=.022, bead=False, fold=.007, ff=14, stretch=.12)
        cut(f, sleeves(f, 1.02, 1.80, sd), .009, 5, 'robe', 'trim', 'leather', 'gold', trim=.010, stitch=0, motif=('dia', .016, .034, 1.0))       # black guards laced on her forearms
        for t in (.16, .38, .60): cuff(f, 'fore' + S, t, t + .055, .013, 'body', None, 'cloth', fold=0, rows=3)
    # ---- the collar: crimson, one edge over the other, gold along it
    for sd, o in ((-1, .016), (1, .021)):
        a = [[-sd * .02, ny + .035, J['neck01'][2] - .072], [sd * .066, ny + .030, J['neck01'][2] - .02], [sd * .070, ny - .035, .052], [sd * .045, ny - .115, .125], [-sd * .006, ny - .215, .14], [-sd * .050, ny - .30, .135]]; strap(f, a, .046, o, 'body', 'trim', 'cloth', 'gold', 34, trim=.007, bead=False)
    # ---- the bodice and the broad sash, a gold cord round it, its bow behind
    cut(f, torso(f, .10, .56, .02), .014, 8, 'obi', 'trim', 'leather', 'gold', trim=.010, stitch=0, motif=('dia', .05, .05, .9))
    band(f, hy + .115, .13, .022, 'obi', 'silk', 'trim', 'gold', trim=.010, motif=('wave', .022, .045, 2.4), fold=.004); band(f, hy + .115, .018, .034, 'trim', 'gold'); ball(f, [0, hy + .115, girth(f)(hy + .115, 0) + .036], .017, 'spine', 'lip', 'silk', sz=.7); 
    for k in (1, -1): cord(f, [[0, hy + .11, girth(f)(hy + .11, 0) + .036], [k * .018, hy + .03, girth(f)(hy + .03, 0) + .05], [k * .03, hy - .10, girth(f)(hy - .10, 0) + .075]], .0055, 'hips', a='trim'); ball(f, [k * .03, hy - .115, girth(f)(hy - .10, 0) + .076], .013, 'hips', 'lip', 'silk', sy=1.6)
    g0 = -girth(f)(hy + .13, np.pi)
    for k in (1, -1):
        sheetq(f, [[k * .012, hy + .175, g0 - .045], [k * .155, hy + .235, g0 - .040], [k * .165, hy + .085, g0 - .050], [k * .012, hy + .10, g0 - .045]][::k], ['spine'], 'obi', 'trim', 'silk', 'gold', bulge=.03 * -k * k, trim=.009)
        sheetq(f, [[k * .005, hy + .12, g0 - .035], [k * .07, hy + .12, g0 - .035], [k * .115, hy - .27, g0 - .10], [k * .03, hy - .24, g0 - .10]][::k], [('hips', .7), ('spine', .3)], 'obi', 'trim', 'silk', 'gold', trim=.009, n=(8, 4))
    ball(f, [0, hy + .138, g0 - .055], .032, 'spine', 'trim', 'gold', sx=.8, sy=1.25, sz=.7)
    # ---- the skirt: paper pleats, crimson and dark by turns, gold at the foot; points of paper over them
    def pleat(z): q = (z.ang / (2 * np.pi) * 22) % 1; z.L *= .62 + .55 * PT.sm(.0, .55, q) * PT.sm(1.0, .9, q); z.L *= 1 + .5 * PT.line(q, .97, .02)
    tri = lambda A, n: np.abs(((A / (2 * np.pi) * n) % 1) * 2 - 1)
    skirt(f, hy + .055, lambda A: hy - .30 - .05 * np.cos(A * 2) - .03 * np.cos(A), flare=.115, off=.018, fold=.006, nf=22, rows=10, cols=88, a='body', b='trim', wa='cloth', wb='gold', line='robe', trim=.014, seed=4, legw=.5, wide=lambda A: 1 + .13 * (tri(A, 22) - .5), extra=pleat, folds=0)
    for i in range(7):
        a = (i + .5) / 7 * 2 * np.pi + .22; r = lambda y: girth(f)(y, a) + .052; d = lambda q, y, e=0: np.array([np.sin(a + q) * (r(y) + e), y, np.cos(a + q) * (r(y) + e)])
        sheetq(f, [d(-.34, hy + .05), d(.34, hy + .05), d(.05, hy - .21 - .03 * (i % 2), .082), d(-.05, hy - .21 - .03 * (i % 2), .082)], [('hips', .8), ('legL' if np.sin(a) > 0 else 'legR', .2)], 'body+0.12' if i % 2 else 'trim-0.1', 'trim+0.1' if i % 2 else 'body', 'cloth' if i % 2 else 'gold', 'gold', bulge=.016, trim=.008)
    # ---- sheets of paper folded over her shoulders
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; C = P['arm' + S]; R = f.body.R['arm' + S]; X, Y, Z = R[:, 0] * sd, R[:, 1], R[:, 2]
        for i, (l, w, h, o) in enumerate([(.195, .094, .054, .030), (.155, .080, .078, .052), (.112, .064, .102, .074)]):
            q = lambda u, v: C + Y * (h - .012) - X * .035 + Z * v * w + X * (u * l * .62 + .01) - Y * (u * u * l * .78) + X * o * .3; pts = [q(0, -1), q(0, 1), q(1, .72), q(1, -.72)]
            G = np.array([[q(u, v * (1 - .28 * u)) + (X + Y) * .010 * (1 - v * v) for v in np.linspace(-1, 1, 7)] for u in np.linspace(0, 1, 7)]); p = sheet(G, f.w(('arm' + S, .6), ('spine', .4), n=49), a='body' if i % 2 == 0 else 'mask-0.08', b='trim', wa='cloth', wb='gold', paint='cloth', fold=0, trim=.009, bead=False); orient(p, C - Y * .1); hem_dist(p, None); f.add(lining(p, .004, dark=-.2)); lip(p, .004, .002); f.add(p)
    # ---- legs: black to the thigh, boots with a gold edge
    boots(f, 1.30, 'boot+0.04', .010, trim=.010, b='trim', wb='gold', toe=.6, heel=.03, k=6, keep=.36)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; cuff(f, 'leg' + S, .69, .735, .017, 'body', 'trim', 'cloth', 'gold', fold=0, rows=3, trim=.005)
        for t in (.22, .52): cuff(f, 'shin' + S, t, t + .035, .016, 'body', None, 'leather', stitch=0, rows=3)
        cuff(f, 'shin' + S, -.06, .14, .020, 'boot+0.14', 'trim', 'leather', 'gold', half=62, turn=78, cut0=lambda a: -.05 * np.cos(a * 1.45), cut1=lambda a: .06 * np.cos(a * 1.45), trim=.008, stitch=0)
    # ---- hair: drawn up smooth into a knot with a fold of it falling by either ear
    ln = dict(hi=-.15, side=.05, nape=.5); haircap(f, 'hair', .010, **ln); S = scalp(f); kn = np.array([0, S.top + .012, S.c[2] - .062])
    def up(p, r, t): return norm(kn + [0, -.012, 0] - p) + np.array([0, .35 * (1 - t), 0])
    R = roots(f, 3, 34, seed=2, u0=.0, u1=.42, **ln); comb(f, R, up, np.linalg.norm(R - kn, axis=1) * 1.18, .021, 9, lambda t: .010 + .007 * np.sin(t * 3.1), 0, seed=5, jit=.02, vary=.05)
    bun(f, kn + [0, .030, -.006], .058, seed=4); tor(f, kn + [0, -.008, 0], .036, .009, ['head'], up=(0, 1, -.35))
    for k in (1, -1):
        h = kn + [0, .034, -.004]; d = norm(np.array([k * .86, .46, .10])); cord(f, [h - d * .115, h + d * .150], .0052, 'head', n=6); e = h + d * .155; ball(f, e, .014, 'head', 'lip', 'silk'); sheetq(f, [e + [-.004, -.01, 0], e + [.012, -.01, 0], e + [.020, -.085, .008], e + [-.012, -.085, .008]], ['head'], 'body', 'trim', trim=.004, n=(4, 3))
        F = np.array([S.V[S.t.query([k * q, S.line(np.arctan2(q, .09), **ln) - .004, S.c[2] + .1])[1]] for q in (.052, .062, .070)]); comb(f, F, lambda p, r, t: np.array([k * (.9 - 2.1 * t), -.4 - 1.6 * t, .55 - 1.0 * t]), [.15, .19, .22], .0085, 11, lambda t: .010 + .012 * np.sin(t * 3), .5, seed=8 + k, jit=.02)
        F = np.array([S.V[S.t.query([k * q, S.line(np.arctan2(q, .11), **ln), S.front])[1]] for q in (.006, .018, .030, .042)]); comb(f, F, lambda p, r, t: np.array([k * (1.2 - .3 * t), .25 - 1.6 * t, .55 - .7 * t]), [.055, .066, .076, .086], .0095, 9, lambda t: .010 + .010 * np.sin(t * 3), .3, seed=18 + k, jit=.02)
    # ---- the mask, at the right side of her head
    m0 = np.array([-S.half * .97, S.e[1] + .10, S.c[2] + .035]); O = norm(np.array([-.93, .28, .22])); U = norm(np.array([.26, .95, 0]) - O * (np.array([.26, .95, 0]) @ O)); T = np.cross(U, O); th = np.linspace(-1, 1, 15); G = []
    for v in th: G.append([m0 + O * (.040 * np.sqrt(max(0, 1 - .80 * v * v - .72 * u * u)) + .006 * np.exp(-((u / .16) ** 2 + ((v - .05) / .3) ** 2))) - U * v * .082 + T * u * .060 * np.sqrt(max(.05, 1 - (.62 * v + .10) ** 2 * 1.3)) for u in np.linspace(-1, 1, 13)])
    def mask(z): u, v = z.v * 2 - 1, z.u * 2 - 1; e = np.hypot((np.abs(u) - .40) / .26, (v + .10 - .25 * (np.abs(u) - .4)) / .075); z.L *= 1 - .95 * PT.sm(1.1, .8, e); z.L *= .82 + .2 * PT.sm(.3, -.5, v); br = PT.line(v, -.42 - .3 * (np.abs(u) - .2), .035) * PT.sm(.12, .2, np.abs(u)) * PT.sm(.62, .5, np.abs(u)); lp = PT.sm(1.0, .8, np.hypot(u / .22, (v - .50) / .07)); tr = PT.sm(1, .8, np.hypot((np.abs(u) - .62) / .12, (v - .22) / .14)); z.G = np.clip(br + lp + tr, 0, 1)
    p = sheet(np.array(G), f.w('head', n=15 * 13), a='mask', b='lip', wa='eye', wb='eye', paint='plain', extra=mask, res=2.4); orient(p, m0 - O * .05); f.add(lining(p, .004, dark=-.3), p); cord(f, [m0 + T * .055 + U * .02, S.c + [-.02, .085, .095], S.c + [.085, .06, .02], S.c + [.02, .03, -.10], m0 - T * .055 + U * .02], .0035, 'head', a='lip', wa='silk', steps=30, n=5)
    return f
