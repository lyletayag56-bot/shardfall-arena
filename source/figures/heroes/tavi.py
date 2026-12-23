"""Tavi, the Dune Strider: a white turban with a jewel, a teal scarf and vest, a red sash, wide breeches, bandaged shins, a sand cloak on one shoulder."""
from kit import *

SAY = 'an agile young desert blade dancer: big wrapped white turban with a golden jewel and a feather, dark brown skin, confident handsome semi-realistic face with amber eyes, thick teal scarf, open teal vest with golden embroidery over a bare muscular chest, wide red sash with gold fringe, dark baggy trousers, white bandages wrapped round forearms and shins, golden armbands, one golden shoulder plate, a sand-coloured half cloak on the left shoulder, pointed leather boots'
BACK = 'an agile young desert blade dancer: big wrapped white turban, thick teal scarf round the neck, one long plain sand-coloured cloak with a golden border that covers his whole back from the shoulders down to the knees in one piece with soft hanging folds, white bandages round forearms and shins, golden plate on the right shoulder, brown leather boots'


def make():
    f = person('tavi', 'm', 'lean', 2.02, (1, 1), muscle=.66); anime.head(f, jaw=.98, eye=1.0); s, P, J, ny, hy, x, g = marks(f); V = s.V
    show(f, arms=(-.5, 1.4), chest=.0, belly=True); anime.eyes(f, '#c9862c', tilt=.10, open_=.92); anime.brows(f, 'hair', tilt=.3, thick=1.3); anime.mouth(f, .042, smile=.8, side=.3)
    cut(f, AND(torso(f, .05, .93, .10), np.where(V[:, 2] > 0, x - .070 - .03 * np.sin(s.up * 3), 1.0)), .012, 7, 'body', 'trim', 'cloth', 'gold', trim=.016, motif=('leaf', .024, .036, 2.4), fold=.004)
    cut(f, legs(f, -1, 1.16, 0, .04), lambda k: .014 + .066 * bump(.66, .42, k.leg) * (k.wl > .3) + .012 * (k.leg > .1), 16, 'pants', None, 'cloth', fold=.012, ff=11, gather=1.6, keep=.5)
    # ---- the scarf wound thick about his neck, its end down his back
    nz = J['neck01'][2]
    for i, (y, R, r) in enumerate([(-.050, .122, .042), (-.012, .104, .038), (.024, .090, .032)]):
        A = np.linspace(0, 2 * np.pi, 34) + np.pi; pth = np.stack([np.sin(A) * R * 1.06, ny + y + .012 * np.sin(A * 2 + i) - .035 * np.cos(A) * (1 - i * .3), nz + .008 + np.cos(A) * R * .98], 1); rr = r * (1 + .13 * np.sin(A * 3 + i * 2)); p = tube(pth, rr, 12, f.w(('spine', .85), ('head', .15), n=34), cap=False, flat=.86, a='body+0.08', wa='cloth', paint='cloth', fold=.007, ff=20, stretch=.6, seed=i + 2); f.add(p if (normals(p.V, p.F) * (p.V - pth[(p.at['u'] * 33).round().astype(int)])).sum() > 0 else p.flip())
    f.chain('tails', [-.06, ny - .02, nz - .13], .62, 'spine'); u = np.linspace(0, 1, 12); G = np.array([[[-.06 + (v - .5) * (.14 + .05 * t) + .02 * np.sin(t * 5), ny - .02 - .62 * t, nz - .140 - .012 * np.sin(v * 9 + t * 3) - .03 * t] for v in np.linspace(0, 1, 9)] for t in u]); p = sheet(G, chainw(f, 'tails', G.reshape(-1, 3)), a='body+0.08', b='trim', wa='cloth', wb='gold', paint='cloth', trim=.012, motif=('wave', .016, .03, 2.0)); orient(p, [0, ny - .3, 0]); hem_dist(p, None); p.at['fl'] = np.repeat(u, 9) * .7; f.add(lining(p)); lip(p, .006, .002); f.add(p)
    # ---- arms: gold above, bandage below; plate on the right shoulder, half a cloak on the left
    pauldron(f, -1, 1.12, 2, 'trim', 'trim+0.3', 'gold', 'gold', .016, trimw=.010, point=.03)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; cuff(f, 'arm' + S, .56, .68, .010, 'trim', 'trim+0.3', 'gold', 'gold', trim=.006)
        for i in range(6): t = .10 + i * .135; cuff(f, 'fore' + S, t, t + .15, .010 + .003 * (i % 2), 'wrap' if i % 2 else 'wrap-0.08', None, 'cloth', rows=3, cut0=lambda A: .03 * np.sin(A), cut1=lambda A: .03 * np.sin(A))
        glove(f, sd, 'wrap-0.1', 1.88, .005, 'cloth')
    cape(f, 'cape', 'trim', ny - .03, .52, 1.25, 'cape-0.3', .14, .050, .030, 5, trim=.018, hem=lambda A: .22 * sstep(np.pi + .1, np.pi + 1.2, A))
    # ---- the sash
    band(f, hy + .085, .135, .024, 'sash', 'silk', 'trim', 'gold', trim=.008, fold=.008, ff=22); cord(f, [[.12, hy + .10, g(hy + .1, .9) * .75], [.0, hy + .070, g(hy + .07, 0) + .036], [-.12, hy + .085, g(hy + .1, .9) * .75]], .010, 'hips'); gem(f, [0, hy + .078, g(hy + .07, 0) + .036], .024, 'hips', a='glow')
    tabard(f, 'tabF', 1, .075, .44, 'sash', 'trim', .03, hem='rag', trim=.014); 
    # ---- shins and pointed boots
    boots(f, .42, 'leather', .012, trim=.008, b='trim', wb='gold', toe=1.0, heel=.02, k=8)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'
        for i in range(6): t = .16 + i * .10; cuff(f, 'shin' + S, t, t + .115, .010 + .003 * (i % 2), 'wrap' if i % 2 else 'wrap-0.08', None, 'cloth', rows=3, cut0=lambda A: .02 * np.sin(A), cut1=lambda A: .02 * np.sin(A))
    # ---- the turban
    haircap(f, 'hair', .006); S = scalp(f); fringe(f, 'hair', .06, 9, .018, wide=.8); c = S.c + [0, .010, 0]
    for i in range(9):
        v = i / 8; y = S.e[1] + S.u * 3.0 + .150 * v; r = np.interp(v, [0, .35, .75, 1], [1.10, 1.36, 1.10, .45]); A = np.linspace(0, 2 * np.pi, 34) + np.pi; tl = .024 * (1 if i % 2 else -1); pth = np.stack([np.sin(A) * S.half * r, y + tl * np.sin(A + i) - .010 * np.cos(A) * (1 - v), S.c[2] + np.cos(A) * (S.front - S.c[2] + .010) * r], 1); p = tube(pth, .034, 10, f.w('head', n=34), cap=False, flat=.85, a='wrap' if i % 2 else 'wrap-0.07', wa='cloth', paint='cloth', fold=.006, ff=24); f.add(p if (normals(p.V, p.F) * (p.V - pth[(p.at['u'] * 33).round().astype(int)])).sum() > 0 else p.flip())
    ball(f, [0, S.e[1] + S.u * 3.0 + .165, S.c[2]], .062, 'head', 'wrap', 'cloth', 14, sy=.7, paint='cloth'); gem(f, [0, S.e[1] + S.u * 3.0 + .055, S.front + .062], .028, 'head', (0, .15, 1), 'glow', tall=1.4)
    for i, (dx, l) in enumerate(((.0, .20), (.022, .16), (-.020, .15))): P0 = np.array([dx, S.e[1] + S.u * 3.0 + .09, S.front + .050]); f.add(lock(f, curve([P0, P0 + [dx * 1.5, l * .6, -.02], P0 + [dx * 3, l, -.09]], 9), .036, .14, 'body+0.2' if i else 'trim', None, up=[1, 0, 0], W=f.w('head', n=9), seed=i))
    return f
