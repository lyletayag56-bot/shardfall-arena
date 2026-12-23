"""A hero put together: its body, the pieces on it, their unfolding into one texture, their shade, and the file the game reads."""
import io, json, struct, sys, zlib, os
import numpy as np
from PIL import Image
import bpy
import body as B_, mesh as M, paint as PT, anime
from mesh import Piece, Skin, tube, sheet, curve, clip, hem_dist, lip, lining, shade, norm, normals, smooth, tris
from body import Body, BONES, BI, rot, rot_between
NB = 40


class Figure:
    def __init__(self, key, size=1024, musc=.5, **body):
        self.key, self.size, self.musc = key, size, musc; self.body = Body(**body); self.sex = self.body.sex; self.skin = Skin(self.body, NB); self.pieces = []; self.bones = list(BONES); self.extra = []; self.P = self.body.P; self.J = self.body.J
        self._face()

    # ---- bones besides the game's own: a cloak's or a tail of hair's, each three hinges one below another
    def chain(self, name, at, length, parent):
        """three hinges hanging from `at`: name, name1, name2 (the game swings them)"""
        for i in range(3): self.bones.append(name + (str(i) if i else '')); self.extra.append((name + (str(i) if i else ''), parent if i == 0 else name + (str(i - 1) if i > 1 else ''), [float(v) for v in (np.asarray(at) - self.P[parent] if i == 0 else [0, -length / 3, 0])]))
        self.P[name] = np.asarray(at, float); self.P[name + '1'] = self.P[name] + [0, -length / 3, 0]; self.P[name + '2'] = self.P[name] + [0, -2 * length / 3, 0]; self.body.R.update({name + x: np.eye(3) for x in ('', '1', '2')}); return name

    def bi(self, b): return self.bones.index(b)

    def w(self, *a, n=1):
        """weights: w('hips'), w(('hips', .6), ('legL', .4)); n: as many rows of them"""
        r = np.zeros(NB, np.float32)
        for x in a: b, k = x if isinstance(x, tuple) else (x, 1); r[self.bi(b)] += k
        return np.tile(r / r.sum(), (n, 1))

    def wmix(self, A, B, t): t = np.asarray(t, float)[:, None]; return A * (1 - t) + B * t

    def near(self, V, k=6):
        """tied as the body under it is"""
        from scipy.spatial import cKDTree
        u = self.skin.used; d, i = cKDTree(self.skin.V[u]).query(V, k); w = 1 / (d + 1e-4); return ((self.skin.W[u][i] * w[..., None]).sum(1) / w.sum(1)[:, None]).astype(np.float32)

    def add(self, *p):
        for q in p: self.pieces.append(q)
        return p[0]

    def _face(self):
        b = self.body; G = b.B.groups; V = b.V; f = {}
        L = np.unique(G['helper-l-eye']); c = V[L].mean(0); r = np.linalg.norm(V[L] - c, axis=1).mean(); f['eye'] = c; f['er'] = r; f['ew'] = r * 1.06
        f['eyeR'] = V[np.unique(G['helper-r-eye'])].mean(0); f['mouth'] = b.J.get('oris05', c); d = np.zeros(len(V)); i, t = b.B.target('mouth/mouth-upperlip-volume-incr'); d[i] += np.linalg.norm(t, axis=1); i, t = b.B.target('mouth/mouth-lowerlip-volume-incr'); d[i] += np.linalg.norm(t, axis=1); d /= d.max(); self.lipmask = d
        m = d > .3; ml = V[m]; f['mouth'] = np.array([0, np.median(ml[:, 1]), ml[:, 2].max()]); f['mw'] = np.abs(ml[:, 0]).max()
        front = (np.abs(V[:, 0]) < .004 * b.sc / .118 * 1) & (V[:, 1] < c[1]) & (V[:, 1] > f['mouth'][1]) & (self.skin.wh > .5); u = np.nonzero(front)[0]; f['nose'] = V[u[np.argmax(V[u, 2])]] if len(u) else c - [0, .04, -.03]; self.face = f

    # ---- the body itself where it shows, its eyes
    def flesh(self, field=None, a='skin', blush='#ff8f86', **opt):
        """the skin that shows: field > 0 (what clothes hide need not be there). The head is painted as a face"""
        s = self.skin; hd = s.wh > .5; p = Piece(s.V, s.F, s.W, a, a, 'skin', 'skin', 'skin'); p.N = s.N.copy(); p.at['ear'] = self.head.ear
        f = np.ones(len(s.V)) if field is None else np.asarray(field, float)
        H = clip(p, np.where(s.wh > .9, np.minimum(f, 1), -1.0)); rest = clip(p, np.minimum(f, np.where(s.wh > .9, -1.0, 1)))
        nf = np.cross(H.V[H.F[:, 1]] - H.V[H.F[:, 0]], H.V[H.F[:, 2]] - H.V[H.F[:, 0]]); er = H.at['ear'][H.F].max(1) > .05; H.F = H.F[er | ((nf * H.N[H.F].mean(1)).sum(1) > 0)]; H.compact()       # (what was inside the mouth and the nose is not wanted)
        for l in M.border(H.F):       # the holes for eyes and mouth are closed: they are drawn on
            c = H.V[l].mean(0)
            if c[2] > self.head.z0 + .10 * self.head.H and self.head.y0 + .04 * self.head.H < c[1] < self.head.y0 + .62 * self.head.H and len(l) > 3: n = len(H.V); H.V = np.concatenate([H.V, [c]]); H.W = np.concatenate([H.W, H.W[l[:1]]]); H.at = {k: np.concatenate([v, [v[l].mean()]]) for k, v in H.at.items()}; H.N = np.concatenate([H.N, [norm(H.N[l].mean(0))]]); H.F = np.concatenate([H.F, np.stack([np.roll(l, -1), l, np.full(len(l), n)], 1)])
        nf = np.cross(H.V[H.F[:, 1]] - H.V[H.F[:, 0]], H.V[H.F[:, 2]] - H.V[H.F[:, 0]]); bad = ((nf * H.N[H.F].mean(1)).sum(1) < 0) & (H.at['ear'][H.F].max(1) < .05); H.F[bad] = H.F[bad][:, ::-1]
        H = M.thin(H, opt.pop('keep', .34)); rest = M.thin(rest, .30); H.paint = 'face'; H.b = blush; H.opt = dict(opt)
        # the front of the face is laid flat in one piece, so that no seam of the sheet runs down it: as far round from straight before it as nothing folds over
        e = self.face['eye']; c = np.array([0, e[1] - .012, e[2] - .085]); d = H.V - c; l = np.linalg.norm(d, axis=1); ph = np.arccos(np.clip(d[:, 2] / l, -1, 1)); k = ph / np.maximum(np.hypot(d[:, 0], d[:, 1]), 1e-9); H.at['fu'], H.at['fv'] = d[:, 0] * k * .1, d[:, 1] * k * .1; u = np.stack([H.at['fu'], H.at['fv']], 1)[H.F]; turn = (u[:, 1, 0] - u[:, 0, 0]) * (u[:, 2, 1] - u[:, 0, 1]) - (u[:, 1, 1] - u[:, 0, 1]) * (u[:, 2, 0] - u[:, 0, 0]); fr = (ph[H.F].max(1) < np.radians(74)) & (turn > 1e-9) & (H.at['ear'][H.F].max(1) < .05)
        if fr.sum() > 60: A = H.copy(); A.F = H.F[fr]; A.N = H.nrm().copy(); H.N = A.N.copy(); H.F = H.F[~fr]; A.compact(); H.compact(); A.opt = dict(opt, flat=1); self.add(A)
        self.add(H)
        if len(rest.F): self.add(rest)
        return rest

    def eyes(self, iris='eye', white='#d2ccc6', scale=1.0, lash='#17100f', **opt):
        b = self.body; W = self.w('head')
        for g, k in (('helper-l-eye', 1), ('helper-r-eye', -1)):
            Q = b.B.groups[g]; V = b.V; F = tris(Q); u = np.unique(F); c = V[u].mean(0); r = np.linalg.norm(V[u] - c, axis=1).mean(); P = c + (V - c) * scale; p = Piece(P, F, np.tile(W, (len(V), 1)), white, iris, 'eye', 'eye', 'eye', c=c, r=r * scale, **dict(dict(gaze=np.array([-.035 * k, -.02, 1])), **opt)).compact(); p.N = norm(p.V - c); self.add(p)
        if lash:
            for g in ('helper-l-eyelashes-2', 'helper-r-eyelashes-2', 'helper-l-eyelashes-1', 'helper-r-eyelashes-1'):
                Q = b.B.groups.get(g)
                if Q is None or (self.sex == 'm' and g.endswith('1')): continue
                F = tris(Q); p = Piece(b.V, F, np.tile(W, (len(b.V), 1)), lash, None, 'plain', None, 'plain').compact(); bd = np.concatenate(M.border(p.F)); 
                p.N = None; q = p.copy().flip(); self.add(p, q)

    # ---- out
    def shadeof(self, V, N, F, rays=96, far=.55, plain=False, of=None):
        """how much of the sky each corner sees past the rest of the hero (more of it counted from above)"""
        from embreex import rtcore_scene as rs, mesh_construction as mc
        sc = rs.EmbreeScene(); mc.TriangleMesh(sc, (V if of is None else of)[F].astype(np.float32)); i = np.arange(rays) + .5; ph = np.arccos(1 - i / rays * .97); th = np.pi * (1 + 5 ** .5) * i; D = np.stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)], 1)
        a = np.cross(N, np.where(np.abs(N[:, 1:2]) < .9, [[0, 1, 0]], [[1, 0, 0]])); a /= np.maximum(np.linalg.norm(a, axis=1), 1e-9)[:, None]; b = np.cross(N, a); hit = np.zeros(len(V)); tot = np.zeros(len(V)); O = (V + N * .004).astype(np.float32)
        for d in D:
            W = d[0] * a + d[1] * b + d[2] * N; w = np.full(len(V), 1.0) if plain else np.maximum(d[2] * (.65 + .5 * W[:, 1]), .02); t = sc.run(O, W.astype(np.float32), query='DISTANCE'); hit += np.where(t < far, w if plain else w * (1 - .75 * np.minimum(t, far) / far), 0); tot += w
        return 1 - hit / tot

    def unfold(self, lod=None):
        """its pieces as one skin, what cannot be seen left out, laid flat in one sheet; kept in self.D"""
        import xatlas
        V, N, F, W, pid, at = [], [], [], [], [], {}; n = 0; keys = set().union(*[p.at for p in self.pieces])
        for i, p in enumerate(self.pieces):
            p.compact(); V.append(p.V); N.append(p.nrm()); F.append(p.F + n); W.append(p.W); pid.append(np.full(len(p.F), i)); n += len(p.V)
            for k in keys: at.setdefault(k, []).append(p.at.get(k, np.zeros(len(p.V))))
        V, N, F, W, pid = np.concatenate(V), np.concatenate(N), np.concatenate(F), np.concatenate(W), np.concatenate(pid); N = np.where(np.isfinite(N).all(1, keepdims=True) & (np.linalg.norm(N, axis=1, keepdims=True) > .3), N, [[0, 0, 1.0]]); at = {k: np.concatenate(v) for k, v in at.items()}; vp = np.zeros(len(V), int); vp[F.ravel()] = np.repeat(pid, 3)
        # what no eye can see (skin under cloth, cloth under plate) is left out
        c = V[F].mean(1); nf = norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])); vis = self.shadeof(c, nf, F, 64, 1.2, True, V); vv = self.shadeof(V, N, F, 64, 1.2, True); hid = (vis < .015) & (vv[F].max(1) < .03); F, pid = F[~hid], pid[~hid]; vp = np.zeros(len(V), int); vp[F.ravel()] = np.repeat(pid, 3)
        if os.environ.get('SAY'): print('  hidden', hid.sum(), [(i, p.a, p.paint, int((pid == i).sum())) for i, p in enumerate(self.pieces)])
        big = np.array([p.opt.get('res', 2.7 if p.paint in ('face', 'eye') else .55 if p.paint == 'hair' else .7 if 'inside' in p.opt or p.paint == 'plain' else 1.0) for p in self.pieces])
        at_ = xatlas.Atlas(); co = xatlas.ChartOptions(); co.max_iterations = 2; co.use_input_mesh_uvs = True; po = xatlas.PackOptions(); po.resolution = self.size; po.padding = 5; po.bilinear = True; po.bruteForce = False
        offs = []
        for i, p in enumerate(self.pieces):
            fi = F[pid == i]
            if not len(fi): offs.append(None); continue
            u, inv = np.unique(fi, return_inverse=True); at_.add_mesh((V[u] * big[i]).astype(np.float32), inv.reshape(-1, 3).astype(np.uint32), N[u].astype(np.float32), *([np.stack([at['fu'][u], at['fv'][u]], 1).astype(np.float32) * big[i]] if p.opt.get('flat') else [])); offs.append(u)
        at_.generate(co, po); VM, FF, UV, PI = [], [], [], []; n = 0
        k_ = 0
        for i in range(len(self.pieces)):
            if offs[i] is None: continue
            vm, f2, uv = at_[k_]; k_ += 1; VM.append(offs[i][vm]); FF.append(f2.astype(int) + n); UV.append(uv); PI.append(np.full(len(f2), i)); n += len(vm)
        VM, FF, UV, PI = np.concatenate(VM), np.concatenate(FF), np.concatenate(UV), np.concatenate(PI)
        print('  sheet %d%% full, %d x %d' % (at_.utilization * 100, at_.width, at_.height)); 
        if at_.atlas_count > 1: print('  ! atlas spilled', at_.atlas_count)
        ao = self.shadeof(V, N, F)[VM]; cv = np.zeros(len(V))
        A = M.adj(len(V), F); co_ = A.tocoo(); d = V[co_.col] - V[co_.row]; l = np.linalg.norm(d, axis=1); q = np.einsum('ij,ij->i', d, N[co_.row]) / np.maximum(l, 1e-9); np.add.at(cv, co_.row, q); cv /= np.maximum(np.asarray(A.sum(1)).ravel(), 1); cv = cv[VM]
        V2, N2, W2 = V[VM], N[VM], W[VM]; at2 = {k: v[VM] for k, v in at.items()}; S = PT.paint(self, V2, N2, FF, UV, at2, PI, ao, cv, self.size)
        # colours: for each piece its two, and what they are made of
        ci = {}
        def slot(c, w): k = (c, w); ci.setdefault(k, len(ci)); return ci[k]
        sa = np.array([slot(p.a, p.wa) for p in self.pieces]); sb = np.array([slot(p.b, p.wb) for p in self.pieces]); vp2 = np.zeros(len(V2), int); vp2[FF.ravel()] = np.repeat(PI, 3)
        if len(ci) > 51: print('  ! too many colours:', len(ci))
        # order the triangles so that neighbours come together, and the corners as they are first met
        o = np.argsort(PI, kind='stable'); FF = FF[o]; seen, inv = np.unique(FF.ravel(), return_index=True); order = seen[np.argsort(inv)]; back = np.zeros(len(V2), int); back[order] = np.arange(len(order)); FF = back[FF]; V2, N2, W2, UV, vp2 = V2[order], N2[order], W2[order], UV[order], vp2[order]; fl = at2['fl'][order]; vc = np.stack([at2[k] for k in ('vr', 'vg', 'vb')], 1)[order] if 'vr' in at2 else None
        import meshoptimizer as mo       # the same corners in far fewer triangles, for when it is seen from the battlefield's height
        PI = PI[o]; G = dict(V=V2, N=N2, F=FF, UV=UV, PI=PI, VC=vc); gd = np.array([bool(p.opt.get('guide')) for p in self.pieces])
        if gd.any(): q = ~gd[PI]; FF, PI = FF[q], PI[q]; u, inv = np.unique(FF, return_inverse=True); FF = inv.reshape(-1, 3); V2, N2, W2, UV, vp2, fl = V2[u], N2[u], W2[u], UV[u], vp2[u], fl[u]; vc = None if vc is None else vc[u]
        out = np.zeros(len(FF) * 3, np.uint32); n1 = mo.simplify(out, FF.ravel().astype(np.uint32), V2.astype(np.float32), target_index_count=min(int(lod or 6600), len(FF)) * 3, target_error=.02); F1 = out[:n1].astype(int).reshape(-1, 3); out = np.zeros(len(F1) * 3, np.uint32); n2 = mo.simplify(out, F1.ravel().astype(np.uint32), V2.astype(np.float32), target_index_count=min(int(len(F1) * .42), len(F1)) * 3, target_error=.09); F2 = out[:n2].astype(int).reshape(-1, 3)
        self.D = dict(dye=getattr(self, 'dye', 0), V=V2, N=N2, W=W2, F=FF, UV=UV, PI=PI, G=G, vp=vp2, fl=fl, F1=F1, F2=F2, sa=sa, sb=sb, slots=list(ci), S=S, paints=[p.paint for p in self.pieces], arm=np.array([bool(p.opt.get('arm')) for p in self.pieces]), own=np.array([bool(p.opt.get('own')) for p in self.pieces]), eyes=(self.face['eye'], self.face['eyeR'], self.face['ew']), VC=vc); return self.D

    def write(self, path, lod=None, quality=82):
        D = getattr(self, 'D', None) or self.unfold(lod); V2, N2, W2, FF, UV, vp2, fl, F1, sa, sb, ci, S = (D[k] for k in ('V', 'N', 'W', 'F', 'UV', 'vp', 'fl', 'F1', 'sa', 'sb', 'slots', 'S'))
        lo, hi = V2.min(0), V2.max(0); q = (np.round((V2 - lo) / (hi - lo) * 8191) * 8).astype(np.uint16) >> 3; nn = (np.round(N2 * 31) * 4).astype(np.int8); uv = np.round(np.clip(UV, 0, 1) * 4095).astype(np.uint16); wi = np.argsort(-W2, axis=1)[:, :4]; ww = np.take_along_axis(W2, wi, 1); ww /= ww.sum(1, keepdims=True); wq = np.round(ww * 15).astype(int) * 17; wq[:, 0] += 255 - wq.sum(1)
        dl = lambda a: np.diff(a.astype(np.int64), axis=0, prepend=0)       # differences pack smaller
        pack = lambda a, t: b''.join((dl(a[:, i]) & (0xffff if t == np.uint16 else 0xff)).astype(t).tobytes() if t != np.uint16 else self._split(dl(a[:, i]) & 0xffff) for i in range(a.shape[1]))
        fi = FF.ravel(); body_ = [pack(q, np.uint16), pack(nn.astype(np.int64) & 0xff, np.uint8), pack(uv, np.uint16), pack(wi, np.uint8), pack(wq, np.uint8), pack(np.stack([sa[vp2], sb[vp2], np.round(np.clip(fl, 0, 1) * 255).astype(int)], 1), np.uint8), self._split((dl(fi) & 0xffff)), self._split((dl(F1.ravel()) & 0xffff)), self._split((dl(D['F2'].ravel()) & 0xffff))]
        # the paint as it is seen, and the plan of it: which of its colours each spot is in (five to a step), and where it is alight
        import art as A; from view import srgb
        T = D.get('T')
        if T is None: raise RuntimeError(self.key + ' has not been painted (art.project)')
        yy, xx, *_ = A.spots(D); slot = D['slot']; sz = self.size; pl = np.zeros((sz, sz, 3), np.uint8); mk = np.zeros((sz, sz), bool); mk[yy, xx] = True; pl[yy, xx, 0] = slot * 5; pl[yy, xx, 1] = np.round(np.clip(S[3][yy, xx], 0, 1) * 15).astype(int) * 17
        from scipy import ndimage as nd; ix = nd.distance_transform_edt(~mk, return_distances=False, return_indices=True); pl = pl[ix[0], ix[1]]; hexs = lambda c: '#%02x%02x%02x' % tuple(int(round(v * 255)) for v in srgb(c))
        bio = io.BytesIO(); Image.fromarray((srgb(T) * 255 + .5).astype(np.uint8)).save(bio, 'WEBP', quality=quality, method=6); bp = io.BytesIO(); Image.fromarray(pl).save(bp, 'PNG', optimize=True); z = zlib.compress(b''.join(body_), 9)[2:-4]
        bind = {}
        for b in self.bones: R = self.body.R.get(b, np.eye(3)); bind[b] = [round(float(x), 5) for x in np.concatenate([R.T.ravel() / getattr(self, 'scale', {}).get(b, 1), self.P[b]])]
        rig = self.body.rig(); head = dict(v=2, key=self.key, n=len(V2), f=len(FF), f1=len(F1), f2=len(D['F2']), lo=[float(x) for x in lo], hi=[float(x) for x in hi], bones=self.bones, bind=[bind[b] for b in self.bones], extra=self.extra, rig={k: (round(v, 5) if np.isscalar(v) else [round(x, 5) for x in v]) for k, v in rig.items()}, slots=[[c, w] for (c, w) in ci], tex=self.size, geo=len(z), img=bio.tell(), plan=bp.tell(), pal={str(k): hexs(v) for k, v in D['pal'].items()})
        if getattr(self, 'looks', None): head['looks'] = self.looks
        if getattr(self, 'tree', None): head['tree'] = [t[0] for t in self.tree]
        h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(path, 'wb').write(b'SFIG' + struct.pack('<I', len(h)) + h + z + bio.getvalue() + bp.getvalue())
        assert len(V2) < 65535, len(V2); print(f'{self.key}: {len(V2)} corners, {len(FF)} triangles ({len(F1)} far off, {len(D['F2'])} at the least), {len(z) // 1024}K shape + {bio.tell() // 1024}K paint + {bp.tell() // 1024}K plan'); self.S = S; return S

    @staticmethod
    def _split(a): a = np.asarray(a).astype(np.uint16); return (a & 255).astype(np.uint8).tobytes() + (a >> 8).astype(np.uint8).tobytes()
