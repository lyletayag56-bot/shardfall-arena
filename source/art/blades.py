"""blades.py <folder>: the tall grass as the painter is given it: two clumps of broad blades (blades2.png, blades3.png) on plain grey, and what the painter is to be told
(blades.jsonl, for ask.py). What comes back is cut out by make.py (blades)."""
import json, os, sys
import numpy as np
from PIL import Image, ImageDraw
S, K = 768, 3
SAY = 'Repaint this clump of tall grass as finished hand-painted textures for a mobile MOBA game. Keep exactly the same blades, their outline, positions and sizes. Every blade is a long broad soft leaf painted with smooth brush strokes: deep dark green at the foot melting into fresh leaf green toward the tip, a soft lighter edge along one side, a faint middle rib, gentle painted shade where one blade lies behind another. No black outlines. Crisp clean edges, soft light, same plain grey background.'
hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
BACK, MID, FRONT = ([hx(c) for c in q] for q in (('#0e2c17', '#16371f', '#1f4526', '#2b5631', '#38683b'), ('#123319', '#1d4524', '#2f5d31', '#457a43', '#5b924f'), ('#163c1e', '#28562b', '#40753d', '#5d9450', '#7fb463')))


def mix(stops, t): x = np.clip(t, 0, 1) * (len(stops) - 1); i = min(len(stops) - 2, int(x)); return stops[i] * (1 - (x - i)) + stops[i + 1] * (x - i)


def blade(d, x, h, w, lean, bend, ramp, n=40):
    """one blade, from its foot at x: h long, w wide, setting out at `lean` and bent over by `bend` toward its tip; one side of it in the light"""
    T = np.linspace(0, 1, n + 1); a = lean + bend * (T ** 2.4 - .18 * np.sin(T * np.pi)); X, Y = x + np.cumsum(np.sin(a)) * h / n, S * 1.03 - np.cumsum(np.cos(a)) * h / n; W = w * (.70 + .62 * np.sqrt(T + .02) * (1 - T) ** .7 * 1.25) * (1 - T ** 2.6) ** .85 / 2; nx, ny = np.cos(a), np.sin(a)
    L, R, C = (np.stack([X + nx * W * k, Y + ny * W * k], 1) * K for k in (-1, 1, -.12)); lit_left = bend < 0; d.line([tuple(p) for p in np.concatenate([L, R[::-1]])] + [tuple(L[0])], fill=tuple((mix(ramp, .05) * .72).astype(int)) + (255,), width=int(2.2 * K), joint='curve')
    for i in range(n):
        c = mix(ramp, T[i]); two = [np.clip(q, 0, 255).astype(int) for q in (c * 1.13 + 4, c * .84)]
        for (A, B), q in zip(((L, C), (C, R)), two if lit_left else two[::-1]): d.polygon([tuple(A[i]), tuple(B[i]), tuple(B[i + 1]), tuple(A[i + 1])], fill=tuple(q) + (255,))


def clump(seed):
    rg = np.random.default_rng(seed); im = Image.new('RGBA', (S * K, S * K), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for n, h0, h1, ramp, w, sp in ((15, .76, .93, BACK, 27, .30), (15, .58, .84, MID, 29, .30), (12, .36, .68, FRONT, 30, .40)):       # (three ranks, the far ones tall and dark)
        for i in rg.permutation(n): u = (i + .5 + (rg.random() - .5) * .7) / n; e = 1 - abs(u * 2 - 1) ** 3 * .30; blade(d, S * (.5 + (u - .5) * .74), S * (h0 + (h1 - h0) * rg.random()) * e, w * (.85 + .35 * rg.random()), (u - .5) * sp + (rg.random() - .5) * .14, np.sign(rg.random() - .5 + (u - .5) * .8) * (.35 + 1.0 * rg.random()), ramp)
    a = np.asarray(im.resize((S, S), Image.LANCZOS), float); al = a[..., 3:] / 255; return Image.fromarray((a[..., :3] * al + np.array([150, 150, 152.]) * (1 - al)).astype(np.uint8))


if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); J = []
    for n, seed in (('blades2', 5), ('blades3', 23)): clump(seed).save(f'{out}/{n}.png'); J.append(dict(p='4', force=1, out=f'o/{n}.png', w=S, h=S, seed=7, refs=[f'g/{n}.png'], prompt=SAY))
    open(f'{out}/blades.jsonl', 'w').write(''.join(json.dumps(j) + '\n' for j in J))
