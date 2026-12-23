"""Vex, the Dusk Stalker: a lean shape in a deep hood, his face a shadow with two lights in it, layered black leather edged in violet, a torn cloak."""
from kit import *

SAY = 'a sinister hooded assassin: deep dark purple hood with violet embroidered edge, his face a black shadow mask with two glowing violet eyes, layered black leather armour with violet glowing seams, a violet crystal on the chest, pointed dark steel shoulder guards, crossed belts with throwing knives, black bracers with blades, slim dark trousers with straps, tall black boots with steel points, tattered dark purple cloak'
BACK = 'a sinister hooded assassin: deep dark purple hood and a long tattered dark purple cloak in torn strips with violet edges, pointed dark steel shoulder guards, black leather bracers, tall black boots'


def make():
    f = person('vex', 'm', 'lean', 2.04, (1, 1), muscle=.56); anime.head(f, jaw=.96); s, P, J, ny, hy, x, g = marks(f); DK, ST = 'body-0.55', '#4a4860'
    f.flesh(np.where(s.wh > .2, 1.0, -1), a='#1a1626', blush='#1a1626'); anime.eyes(f, 'trim', white='trim', tilt=.35, open_=.62, lash=0, low=0, ink='#15121d', glow=1.0, crease=False)
    cut(f, torso(f, -.1, .98, .3), .010, 8, 'body', 'trim', 'leather', 'cloth', trim=.008, stitch=0); cut(f, sleeves(f, -.1, 1.95), .008, 7, DK, None, 'cloth', fold=.005); cut(f, legs(f, -1, 1.2, 0, .06), .008, 7, DK, None, 'cloth', fold=.004)
    cut(f, AND(torso(f, .30, .90, .0), np.where(s.V[:, 2] > 0, .150 - x + .10 * (s.up - .3), 1)), .022, 10, 'body-0.25', 'trim', 'leather', 'cloth', trim=.010, stitch=0, motif=('rays', .012, .05, 1.0)); cut(f, AND(torso(f, .02, .42, .0), np.where(s.V[:, 2] > 0, x - .03, 1)), .018, 9, 'body-0.35', 'trim', 'leather', 'cloth', trim=.008, stitch=0)
    gem(f, [0, ny - .20, .155], .032, 'spine', (0, .1, 1), 'trim', ST, tall=1.7)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; R = f.body.R['arm' + S]; pauldron(f, sd, 1.10, 3, ST, 'trim', 'metal', 'cloth', .018, trimw=.009, point=.045, step=.050)
        for u, z, l in ((.10, .0, .17), (.085, -.05, .12)): c = P['arm' + S] + R @ np.array([sd * u, .035, z]); cord(f, [c, c + (R @ np.array([sd * .8, .55, z * 6])) * l * .6, c + (R @ np.array([sd * .55, .95, z * 6])) * l], .020, 'arm' + S, ST, 'metal', 6, 8, flat=.5, taper=lambda t: 1 - t * .96)
        bracer(f, sd, 'body-0.35', 'trim', .06, .96, .014, .016, .07, wa='leather', wb='cloth'); glove(f, sd, '#15121d', 1.82, .006)
        for t in (.25, .5, .75): cuff(f, 'fore' + S, t, t + .05, .022, ST, None, 'metal', rows=3)
        q = limb(f, 'fore' + S); c0, c1 = q.at(.75, 0, .020), q.at(-.18, 0, .070); cord(f, [c0, q.at(.3, 0, .034), c1], .018, 'fore' + S, ST, 'metal', 6, 10, flat=.25, up=f.body.R['fore' + S][:, 2], taper=lambda t: .5 + .6 * np.sin(t * 2.2) if t < .8 else (1 - t) * 4.6)
    # ---- belts and knives
    for k, y, t in ((1, .085, .02), (-1, .055, -.045)): band(f, hy + y, .040, .028, 'leather-0.35', 'leather', ST, 'metal', tilt=t, trim=.004)
    strap(f, [[.12, ny - .05, .04], [.07, ny - .17, .13], [-.03, ny - .32, .14], [-.12, hy + .10, .10]], .040, .034, 'leather-0.35', ST, 'leather', 'metal', trim=.004)
    for i in range(4): t = .22 + i * .17; a, b = np.array([.115 - .20 * t, ny - .07 - .33 * t, .140 + .02 * np.sin(t * 3)]), np.array([.7, -.7, 0]); cord(f, [a, a - norm(b) * [1, -1, 1] * .0 + np.array([-.035, -.075, .012])], .013, 'spine', ST, 'metal', 5, 6, flat=.35, taper=lambda t: 1 - t * .9)
    skirt(f, hy + .06, lambda A: hy - .30 - .10 * np.cos(A * 2 + np.pi), .35, 2 * np.pi - .35, .06, .022, .008, 6, 9, 60, 'body-0.2', 'trim', 'leather', 'cloth', line=DK, trim=.008, cutf=lambda A, d: .43 - np.abs(((A / (2 * np.pi) * 8) % 1) - .5), stitch=0, legw=.7)
    boots(f, 1.30, 'body-0.45', .012, sole='#15121d', trim=.008, b='trim', wb='cloth', toe=.95, heel=.02, k=7)
    for sd in (1, -1):
        S = 'L' if sd > 0 else 'R'; greave(f, sd, ST, 'trim', .10, .92, .018, 72, .09, .007, wb='cloth')
        for t in (.45, .60): cuff(f, 'leg' + S, t, t + .05, .016, 'leather-0.35', None, 'leather', rows=3)
    # ---- the hood, the cloak in strips
    hood(f, 'cape', 'trim', .052, 58, .060, .075, '#0e0b14', trim=.011, wb='cloth')
    cape(f, 'cape', 'trim', ny - .06, .14, 1.50, '#120f1a', .17, .055, .030, 6, trim=.007, wb='cloth', hem=lambda A: .16 * np.abs(np.sin(A * 4.5)) + .10 * np.abs(np.sin(A * 2.2 + 1)))
    return f
