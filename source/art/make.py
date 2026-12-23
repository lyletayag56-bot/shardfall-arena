"""make.py <pictures> <out>: the painter's pictures made into what the ground and the woods wear.
grass, dirt: only the brushwork, evened out (half grey changes nothing), the colours are the map's; pave: slabs with how far each spot is
stone (alpha); slabs: which stone each spot belongs to; plate: a turret's gold; rune: carved stones; sky, seal: the hall of the heroes; rock: a wall's face; leaf, blossom, pine, blades: sprites cut out of their plain ground."""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
A, O = sys.argv[1:3]; only = sys.argv[3:]
where = lambda n: next((p for p in (f'{A}/{n}.webp', f'{A}/{n}.png') if os.path.exists(p)), None)
rd = lambda n: np.asarray(Image.open(where(n)).convert('RGB'), float) / 255
def out(n, a, size, q=80, **k): im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); im = im.resize((size, size) if np.isscalar(size) else size, Image.LANCZOS); im.save(f'{O}/{n}.webp', quality=q, method=6, exact=True, **k); print(n, im.size, im.mode, os.path.getsize(f'{O}/{n}.webp') // 1024, 'K')
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
blur = lambda a, s: np.stack([nd.gaussian_filter(a[..., i], s, mode='wrap') for i in range(a.shape[2])], 2)


def even(n, src, size, s=34, k=1.0, chroma=.5):       # the brushwork alone
    a = rd(src); d = a / np.maximum(blur(a, s), .02); l = d.mean(2, keepdims=True); d = l + (d - l) * chroma; out(n, .5 + (d - 1) * .5 * k, size)


def cut(a, bg, lo, hi):       # how far each spot is from the plain ground it was painted on, and its own colour under that
    d = np.abs(a - np.array(bg)).max(2); al = ss(lo, hi, d); return al


def bleed(a, al, t=.6):       # the colour carried out past the edge, so that no rim of ground shows
    ix = nd.distance_transform_edt(al < t, return_distances=False, return_indices=True); return a[ix[0], ix[1]]


def sprite(n, src, size, bg, lo=.05, hi=.22, crop=True, turn=None, keep=None):
    a = rd(src); al = cut(a, bg, lo, hi); lab, k = nd.label(al > .3); 
    if k > 1 and keep != 'all': sz = nd.sum(al > .3, lab, range(1, k + 1)); big = np.isin(lab, 1 + np.nonzero(sz > sz.max() * .02)[0]); al = al * nd.binary_dilation(big, iterations=2)
    c = bleed(a, al)
    if crop: ys, xs = np.nonzero(al > .3); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max(); m = 6; h = max(y1 - y0, x1 - x0) / 2 + m; cy, cx = (y0 + y1) / 2, (x0 + x1) / 2; pad = 400; f = lambda q, v: np.pad(q, ((pad, pad), (pad, pad)) + (((0, 0),) if q.ndim == 3 else ()), mode='edge' if v is None else 'constant'); c, al = f(c, None), f(al, 0); s = slice(int(cy - h + pad), int(cy + h + pad)), slice(int(cx - h + pad), int(cx + h + pad)); c, al = c[s], al[s]
    r = np.concatenate([c, al[..., None]], 2)
    if turn is not None: r = np.rot90(r, turn)
    out(n, r, size, 82); return r
do = lambda n: not only or n in only
if __name__ == '__main__':
    if do('grass'): even('grass', 'g1', 512, 30, 1.25, .5)
    if do('dirt'): even('dirt', 'd1', 512, 40, 1.0, .6)
    if do('pave'):       # the slabs, and how surely each spot is one: grey is stone, green and brown are not; the grass that hangs over their edges stays with them
        a = rd('pave1'); r, g, b = a[..., 0], a[..., 1], a[..., 2]; grey = b - np.minimum(r, g) * .86 + .03; m = ss(-.01, .055, nd.gaussian_filter(grey, 1.2, mode='wrap')); m = nd.grey_closing(m, 9, mode='wrap'); lab, k = nd.label(m > .5); sz = nd.sum(m > .5, lab, range(1, k + 1)); m = m * nd.binary_dilation(np.isin(lab, 1 + np.nonzero(sz > 900)[0]), iterations=3)
        soft = np.clip(nd.gaussian_filter(nd.grey_dilation(m, 11, mode='wrap'), 4, mode='wrap') * 1.1, 0, 1); l = blur(a, 90); c = a * (np.array([.545, .60, .575]) / a[m > .8].mean(0)) ** .8; out('pave', np.concatenate([c, soft[..., None]], 2), 1024, 78)
        # slabs: for each spot, how far off the middle of the slab it belongs to is (red, green: half is nothing), and a number of that slab's own (blue): so that a slab is there whole, or not at all
        n = a.shape[0]; T = np.tile(m > .5, (3, 3)); T = nd.binary_opening(T, iterations=5); lab, k = nd.label(T); ix = nd.distance_transform_edt(lab == 0, return_distances=False, return_indices=True); near = lab[ix[0], ix[1]]; cm = np.array(nd.center_of_mass(T, lab, range(1, k + 1))); mid = slice(n, 2 * n); L = near[mid, mid]; yy, xx = np.mgrid[n:2 * n, n:2 * n]; dy, dx = cm[L - 1, 0] - yy, cm[L - 1, 1] - xx; rid = np.random.default_rng(3).random(k + 1); own = (np.round(cm[:, 0] % n) * 7919 + np.round(cm[:, 1] % n) * 104729).astype(np.int64); u, inv = np.unique(own, return_inverse=True); q = np.stack([.5 + dx / n, .5 + dy / n, rid[inv.ravel()[L - 1]]], 2); st = n // 256; q = q[st // 2::st, st // 2::st][:256, :256]
        Image.fromarray((np.clip(q, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{O}/slabs.webp', lossless=True, method=6); print('slabs', q.shape, len(np.unique(L)), 'stones', os.path.getsize(f'{O}/slabs.webp') // 1024, 'K')
    if do('plate'):      # a turret's gold plating: scales with a sun on each between two rails; the plain ground behind them turned to dark bronze
        a = rd('plate1'); w = ss(.62, .86, a.min(2)); w = nd.gaussian_filter(nd.grey_dilation(w, 3), .8); h = np.linspace(0, 1, a.shape[0])[:, None, None]; b = np.array([.27, .16, .06]) * (1.15 - .75 * h); c = a * (1 - w[..., None]) + b * w[..., None]; out('plate', c[:, 6:766], (512, 170), 84)
    if do('rune'):       # two carved stones, side by side, cut out of their plain magenta: a round one of many slabs, and one slab
        q = []
        for n in ('rune1', 'rune2'):
            a = rd(n); mg = (np.minimum(a[..., 0], a[..., 2]) - a[..., 1]) / np.maximum(a.max(2), .08); al = 1 - ss(.09, .22, mg); lab, k = nd.label(al > .5); sz = nd.sum(al > .5, lab, range(1, k + 1)); al = al * nd.binary_dilation(lab == 1 + int(np.argmax(sz)), iterations=2); al = nd.gaussian_filter(al, .7); c = bleed(a, al, .9); ys, xs = np.nonzero(al > .3); cy, cx, h = (ys.min() + ys.max()) / 2, (xs.min() + xs.max()) / 2, max(ys.max() - ys.min(), xs.max() - xs.min()) / 2 + 6; r = np.concatenate([c, al[..., None]], 2); p = 200; r = np.pad(r, ((p, p), (p, p), (0, 0)), mode='edge'); r[..., 3] *= np.pad(np.ones(al.shape), p); r = r[int(cy - h + p):int(cy + h + p), int(cx - h + p):int(cx + h + p)]; q.append(np.asarray(Image.fromarray((np.clip(r, 0, 1) * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS), float) / 255)
        out('rune', np.concatenate(q, 1), (1024, 512), 82)
    if do('blades'):       # one tuft painted, a thick one made of many: the far ones darker, each leaning its own way
        a = rd('blades1'); al = ss(.035, .16, a.max(2)); c = bleed(a, al, .75); S = 768; T = np.zeros((S, S, 4)); rg = np.random.default_rng(4); from PIL import Image as I
        src = I.fromarray((np.concatenate([c, al[..., None]], 2) * 255).astype(np.uint8), 'RGBA').crop((160, 40, 600, 716)); L = []
        for i in range(17): L.append((rg.uniform(-.40, .40), rg.uniform(.62, 1.0), rg.uniform(-16, 16), i / 16))
        for x, k, r, d in L:
            k2 = k * (1 - .30 * abs(x)); w, h = int(440 * k2 * .92), int(700 * k2); im = src.resize((w, h), I.LANCZOS); pad = I.new('RGBA', (w * 2, h * 2)); pad.paste(im, (w // 2, 0)); pad = pad.rotate(-r - x * 34, center=(w, h - 6), resample=I.BICUBIC); q = np.asarray(pad, float) / 255; cx, cy = int(S / 2 + x * S * .62), S - 6; X0, Y0 = cx - w, cy - h
            for yy0, yy1, xx0, xx1 in [(max(0, Y0), min(S, Y0 + 2 * h), max(0, X0), min(S, X0 + 2 * w))]:
                p = q[yy0 - Y0:yy1 - Y0, xx0 - X0:xx1 - X0]; t = T[yy0:yy1, xx0:xx1]; A_ = p[..., 3:]; v = .62 + .46 * d; col = p[..., :3] * v; o = A_ + t[..., 3:] * (1 - A_); t[..., :3] = np.where(o > 1e-4, (col * A_ + t[..., :3] * t[..., 3:] * (1 - A_)) / np.maximum(o, 1e-4), 0); t[..., 3:] = o
        g = T[..., :3]; lum = g.mean(2, keepdims=True); tgt = np.array([.86, 1.0, .74]); g = lum * (1 - .75) + g * .75; g = g * np.array([.92, .98, .86]); al = T[..., 3]; r = np.concatenate([bleed(g, al, .5), al[..., None]], 2)[int(S * .13):int(S * .885)]; out('blades', r, 512, 84)       # (its stalks are cut off: they are in the ground)
    if do('blossom') and where('blossom1'):
        a = rd('blossom1'); al = ss(.06, .20, a.max(2)); c = bleed(a, al, .8); l = c.mean(2, keepdims=True); c = np.clip((c - .5) * 1.12 + .5, 0, 1) * np.array([.86, .69, .90]); ys, xs = np.nonzero(al > .3); s = slice(ys.min() - 4, ys.max() + 5), slice(xs.min() - 4, xs.max() + 5); out('blossom', np.concatenate([c[s], al[s][..., None]], 2), 512, 82)
    if do('leaf') and where('leaf1'):
        a = rd('leaf1'); al = ss(.05, .17, a.max(2)); c = bleed(a, al, .8); ys, xs = np.nonzero(al > .3); s = slice(max(0, ys.min() - 4), ys.max() + 5), slice(max(0, xs.min() - 4), xs.max() + 5); out('leaf', np.concatenate([c[s], al[s][..., None]], 2), 512, 82)
    if do('pine') and where('fir1'):       # a bough: from its root (left) to its tip (right)
        a = rd('fir1')[66:745, 130:642]; al = ss(.05, .20, 1 - a.min(2)); hole = nd.binary_fill_holes(al > .5); al = np.maximum(al, hole & (a.min(2) < .97)); c = bleed(a, al, .85); c = c * .92 + .02; out('pine', np.rot90(np.concatenate([c, al[..., None]], 2), 1), 512, 82)
    if do('rock') and where('rock1'):       # the wall's face, its lightness brought to one middle
        a = rd('rock1'); l = blur(a, 70); a = a * (a.mean((0, 1)) / l) ** .8; a = a / a.mean((0, 1)) * np.array([.50, .52, .49]); out('rock', a, 512, 80)
    if do('sky'): Image.open(where('sky1')).convert('RGB').save(f'{O}/sky.webp', quality=84, method=6)       # the night over the hall of the heroes
    if do('seal'):       # the disc its hero stands on, cut out of its plain ground and laid so that it fills the square
        p = rd('floor1'); ys, xs = np.nonzero(p.min(-1) < .93); cx, cy = (xs.min() + xs.max()) / 2, (ys.min() + ys.max()) / 2; R = min(xs.max() - xs.min(), ys.max() - ys.min()) / 2 - 3; Z = 768; q = (np.arange(Z) + .5) / Z * 2 - 1; X, Y = np.meshgrid(q, q); c = np.stack([nd.map_coordinates(p[..., i], [cy + Y * R, cx + X * R], order=1, mode='nearest') for i in range(3)], -1); rr = np.hypot(X, Y)
        Image.fromarray((np.dstack([np.clip(c * np.clip(1.06 - .25 * rr ** 3, 0, 1)[..., None], 0, 1), np.clip((1 - rr) * Z / 4, 0, 1)]) * 255).astype('uint8')).save(f'{O}/seal.webp', quality=86, method=6)
