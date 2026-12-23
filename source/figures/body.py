"""The human body the heroes are made on: MakeHuman's base mesh and shape targets (CC0, github.com/makehumancommunity/makehuman),
shaped for each hero, set in one pose with its hands closed or at ease, and tied to the bones the game moves (05c_models.js mkRig).
Lengths come out in the game's metres; y up, z forward, +x its left."""
import json, os, re
import numpy as np

MH = os.environ.get('MH_DATA', '/home/user/makehumancommunity/makehuman/makehuman/data')
BONES = ['hips', 'spine', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'legL', 'shinL', 'legR', 'shinR']
BI = {b: i for i, b in enumerate(BONES)}


class Base:
    def __init__(self):
        V, UV, F, FT, G, g = [], [], [], [], [], 'body'
        groups = {}
        for ln in open(MH + '/3dobjs/base.obj'):
            if ln.startswith('v '): V.append([float(x) for x in ln.split()[1:4]])
            elif ln.startswith('vt '): UV.append([float(x) for x in ln.split()[1:3]])
            elif ln.startswith('g '): g = ln.split()[1]
            elif ln.startswith('f '):
                q = [p.split('/') for p in ln.split()[1:]]
                idx = [int(p[0]) - 1 for p in q]
                groups.setdefault(g, []).append(idx)
        self.V = np.array(V); self.groups = {k: np.array(v) for k, v in groups.items() if len({len(x) for x in v}) == 1}
        sk = json.load(open(MH + '/rigs/default.mhskel')); wt = json.load(open(MH + '/rigs/default_weights.mhw'))['weights']
        self.bones, self.joints = sk['bones'], sk['joints']
        self.bn = list(self.bones); self.bidx = {b: i for i, b in enumerate(self.bn)}
        W = np.zeros((len(V), len(self.bn)), np.float32)
        for b, l in wt.items():
            if b in self.bidx and l: a = np.array(l); W[a[:, 0].astype(int), self.bidx[b]] = a[:, 1]
        # the helpers (eyes, lashes) are tied to what they sit on
        for grp in self.groups:
            if grp.startswith('helper-') and ('eye' in grp or 'teeth' in grp or 'tongue' in grp):
                vi = np.unique(self.groups[grp]); W[vi] = 0; W[vi, self.bidx['head']] = 1
        s = W.sum(1, keepdims=True); self.W = W / np.maximum(s, 1e-9); self.has = s[:, 0] > 0
        self._t = {}

    def target(self, name):
        if name not in self._t:
            I, D = [], []
            for ln in open(f'{MH}/targets/{name}.target'):
                if ln[0] == '#' or not ln.strip(): continue
                a = ln.split(); I.append(int(a[0])); D.append([float(x) for x in a[1:4]])
            self._t[name] = (np.array(I, int), np.array(D).reshape(-1, 3))
        return self._t[name]


BASE = None


def base():
    global BASE
    if BASE is None: BASE = Base()
    return BASE


def split(x, names=('min', 'average', 'max')):
    return [(names[0], 1 - 2 * x), (names[1], 2 * x)] if x < .5 else [(names[1], 2 - 2 * x), (names[2], 2 * x - 1)]


def rot(axis, a):
    axis = np.asarray(axis, float); axis = axis / np.linalg.norm(axis); x, y, z = axis; c, s = np.cos(a), np.sin(a); t = 1 - c
    return np.array([[t * x * x + c, t * x * y - s * z, t * x * z + s * y], [t * x * y + s * z, t * y * y + c, t * y * z - s * x], [t * x * z - s * y, t * y * z + s * x, t * z * z + c]])


def rot_between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = np.cross(a, b); n = np.linalg.norm(c)
    return np.eye(3) if n < 1e-8 else rot(c, np.arctan2(n, a @ b))


class Body:
    """sex 'f'/'m'; age 0 young .. 1 old; muscle, weight, height, ideal: 0..1; race: (african, asian, caucasian); cup, firm: 0..1;
    t: {target: amount} more shaping; head, hand, foot: how much bigger than life; tall: how high he stands in the game;
    grip: how far each hand is closed (L, R), 1 a fist; arm: how far the arms stand off the body in the pose the clothes are cut in"""
    def __init__(self, sex='m', age=0.0, muscle=.6, weight=.45, height=.6, ideal=.8, race=(0, 0, 1), cup=.4, firm=.7, t=None, head=1.16, hand=1.14, foot=1.06,
                 tall=2.02, grip=(.25, 1), arm=38, leg=4, neck=1.0, shoulders=1.0, waist=1.0, hips=1.0, legs=1.0, chest=1.0, slim=None):
        B = base(); V = B.V.copy(); g = 'female' if sex == 'f' else 'male'; self.sex = sex
        def add(name, k):
            if abs(k) < 1e-4: return
            i, d = B.target(name); V[i] += d * k
        ages = [('young', 1 - age), ('old', age)]
        for a, ka in ages:
            for r, kr in zip(('african', 'asian', 'caucasian'), race): add(f'macrodetails/{r}-{g}-{a}', kr * ka)
            for m, km in split(muscle):
                for w, kw in split(weight):
                    k = ka * km * kw; u = f'{g}-{a}-{m}muscle-{w}weight'
                    if k <= 0: continue
                    add('macrodetails/universal-' + u, k)
                    add(f'macrodetails/height/{u}-' + ('maxheight' if height > .5 else 'minheight'), k * abs(height - .5) * 2)
                    add(f'macrodetails/proportions/{u}-' + ('idealproportions' if ideal > .5 else 'uncommonproportions'), k * abs(ideal - .5) * 2)
                    if sex == 'f':
                        for c, kc in split(cup):
                            for f, kf in split(firm):
                                if c == 'average' and f == 'average': continue
                                add(f'breast/{u}-{c}cup-{f}firmness', k * kc * kf)
        for n, k in (t or {}).items():
            if n.startswith('*'): add(n[1:].replace('?', 'l'), k); add(n[1:].replace('?', 'r'), k)
            else: add(n, k)
        self.B = B; self.V = V; W = B.W; idx = B.bidx
        jp = lambda j: self.V[B.joints[j]].mean(0)
        heads = {b: jp(B.bones[b]['head']) for b in B.bn}; tails = {b: jp(B.bones[b]['tail']) for b in B.bn}
        # ---- the pose: arms down to `arm` degrees off the body and straight, forearms turned so the palms face in, fingers closed
        G = {}
        order = [];
        def walk(b):
            if b in order: return
            p = B.bones[b]['parent']
            if p: walk(p)
            order.append(b)
        for b in B.bn: walk(b)
        L = {}       # each bone's own turn, given in the world as it stands before the pose
        for s, k in (('L', 1), ('R', -1)):
            sh, el, wr = heads['upperarm01.' + s], heads['lowerarm01.' + s], heads['wrist.' + s]
            d1 = np.array([k * np.sin(np.radians(arm)), -np.cos(np.radians(arm)), 0.0]); R1 = rot_between(el - sh, d1)
            L['upperarm01.' + s] = R1
            f0 = wr - el; f1 = R1.T @ d1       # (straight at the elbow)
            L['lowerarm01.' + s] = rot_between(f0, f1)
            # the hand: its knuckles in line with z, forefinger ahead
            Q = R1 @ L['lowerarm01.' + s]; kn = Q @ (heads['finger2-1.' + s] - heads['finger5-1.' + s]); kn = kn - (kn @ d1) * d1; kn /= np.linalg.norm(kn)
            want = np.array([0, 0, 1.0]); an = np.arctan2(np.cross(kn, want) @ d1, kn @ want)
            ax = Q.T @ d1
            L['lowerarm02.' + s] = rot(ax, an * .5); L['wrist.' + s] = rot(ax, an * .5)
            hd = Q @ (heads['finger3-1.' + s] - wr); T_ = rot(d1, an); hd = T_ @ hd
            L['wrist.' + s] = L['wrist.' + s] @ (T_ @ Q).T @ rot_between(hd, d1) @ (T_ @ Q)
            c = grip[0 if s == 'L' else 1]
            # fingers close about the line of the knuckles, toward the palm
            acr = heads['finger2-1.' + s] - heads['finger5-1.' + s]; acr /= np.linalg.norm(acr)
            for f, (a, b2, c2) in {2: (66, 92, 48), 3: (72, 95, 50), 4: (76, 95, 50), 5: (80, 92, 48)}.items():
                ease = {2: .10, 3: .16, 4: .22, 5: .28}[f]
                for n, deg in ((1, a), (2, b2), (3, c2)):
                    L[f'finger{f}-{n}.{s}'] = rot(acr, k * np.radians(deg * max(c, 0) + 40 * ease * (1 - c)))
            fd = heads['finger3-1.' + s] - wr; fd /= np.linalg.norm(fd); pn = np.cross(acr, fd) * k       # (out of the palm)
            th = heads['finger1-2.' + s] - heads['finger1-1.' + s]
            L['finger1-1.' + s] = rot(fd, -k * np.radians(18 * c)) @ rot(acr, k * np.radians(14 * c))
            L['finger1-2.' + s] = rot(np.cross(th, pn), -np.radians(16 * c)); L['finger1-3.' + s] = rot(np.cross(th, pn), -np.radians(38 * c))
            # legs a little apart
            hp, kn2, an2 = heads['upperleg01.' + s], heads['lowerleg01.' + s], heads['foot.' + s]
            dl = np.array([k * np.sin(np.radians(leg)), -np.cos(np.radians(leg)), 0.0]); R2 = rot_between(kn2 - hp, dl); L['upperleg01.' + s] = R2
            L['lowerleg01.' + s] = rot_between(an2 - kn2, R2.T @ np.array([k * np.sin(np.radians(leg * .3)), -1, -.03]))
            Q2 = R2 @ L['lowerleg01.' + s]; L['foot.' + s] = Q2.T @ rot([0, 1, 0], k * np.radians(6))
        for b in order:
            p = B.bones[b]['parent']; Rl = L.get(b, np.eye(3)); h = heads[b]
            loc = np.eye(4); loc[:3, :3] = Rl; loc[:3, 3] = h - Rl @ h
            G[b] = G[p] @ loc if p else loc
        M = np.stack([G[b] for b in B.bn]); T = np.einsum('vb,bij->vij', W, M); T[~B.has] = np.eye(4)
        self.V = np.einsum('vij,vj->vi', T[:, :3, :3], V) + T[:, :3, 3]
        J = {b: (G[b] @ np.append(heads[b], 1))[:3] for b in B.bn}
        # ---- proportions: larger head, hands and feet than life, broader or narrower where the hero is
        def grow(bones, k, at):
            if abs(k - 1) < 1e-4: return
            w = W[:, [idx[b] for b in bones]].sum(1)[:, None]; self.V += w * (k - 1) * (self.V - at)
            for b in bones: J[b] = at + (J[b] - at) * k
        sub = lambda r: [b for b in B.bn if self._under(b, r)]
        nk = J['neck02'].copy()
        grow(sub('neck03'), head, J['neck03'] * [0, 1, 1])
        for s in 'LR': grow(sub('wrist.' + s), hand, J['wrist.' + s].copy()); grow(sub('foot.' + s), foot, J['foot.' + s].copy())
        W_ = lambda bs: W[:, [idx[b] for b in bs]].sum(1)
        tor = W_([b for b in B.bn if re.match(r'(spine0|clavicle|shoulder01|breast|neck0|root|pelvis)', b)])
        y0, y1 = J['spine05'][1], J['neck01'][1]; yy = np.clip((self.V[:, 1] - y0) / (y1 - y0), -.4, 1.2)
        bump = lambda c, r: np.exp(-((yy - c) / r) ** 2)
        kx = 1 + (waist - 1) * bump(.22, .22) + (hips - 1) * bump(-.25, .25) + (chest - 1) * bump(.72, .25)
        self.V[:, 0] *= 1 + (kx - 1) * tor; self.V[:, 2] = self.V[:, 2] * (1 + (kx - 1) * tor * .8)
        if abs(shoulders - 1) > 1e-3:       # the arms and what carries them, moved out or in as one
            for s, k in (('L', 1), ('R', -1)):
                dx = k * abs(J['upperarm01.' + s][0]) * (shoulders - 1); al = sub('upperarm01.' + s)
                self.V[:, 0] += dx * (W_(al) + W_(['shoulder01.' + s]) * .8 + W_(['clavicle.' + s]) * .4)
                for b in al: J[b] = J[b] + [dx, 0, 0]
        if abs(legs - 1) > 1e-3:
            hy = J['upperleg01.L'][1]; lo = np.minimum(self.V[:, 1] - hy, 0); w = 1 - W_(sub('upperarm01.L')) - W_(sub('upperarm01.R')); self.V[:, 1] += lo * (legs - 1) * w
            for b in B.bn:
                if J[b][1] < hy and ('leg' in b or 'foot' in b or 'toe' in b): J[b] = J[b] + [0, (J[b][1] - hy) * (legs - 1), 0]
        # ---- to the game's size, feet on the ground
        bv = np.unique(B.groups['body']); lo, hi = self.V[bv, 1].min(), self.V[bv, 1].max(); sc = tall / (hi - lo); self.sc = sc
        off = np.array([0, lo, (J['upperleg01.L'][2] + J['upperleg01.R'][2]) / 2]); self.V = (self.V - off) * sc; J = {b: (p - off) * sc for b, p in J.items()}
        self.J = J; self.tall = tall
        # ---- the game's bones
        P = {}
        P['hips'] = np.array([0, (J['upperleg01.L'][1] + J['upperleg01.R'][1]) / 2, 0]); P['spine'] = P['hips'] + [0, .05, 0]; P['head'] = np.array([0, J['head'][1], J['head'][2]])
        for s in 'LR':
            P['arm' + s] = J['upperarm01.' + s]; P['fore' + s] = J['lowerarm01.' + s]; w = J['wrist.' + s]; m = (J['finger2-1.' + s] + J['finger5-1.' + s] + J['finger3-1.' + s]) / 3
            P['hand' + s] = w + (m - w) * .92; P['leg' + s] = J['upperleg01.' + s]; P['shin' + s] = J['lowerleg01.' + s]; P['foot' + s] = J['foot.' + s]
        self.P = P
        gm = self._map(); self.W = np.zeros((len(self.V), len(BONES)), np.float32)
        for b, l in gm.items():
            for t_, k in l: self.W[:, BI[t_]] += W[:, idx[b]] * k
        self.W[~B.has, BI['hips']] = 1; self.W /= self.W.sum(1, keepdims=True)
        ka, kl = slim or ((.88, .92) if sex == 'f' else (.94, .95))       # limbs drawn finer than life
        for s_ in 'LR':
            for a_, b_, k_ in (('arm', 'fore', ka), ('fore', 'hand', ka), ('leg', 'shin', kl), ('shin', 'foot', kl)):
                w = self.W[:, BI[a_ + s_]][:, None]; o = self.P[a_ + s_]; d_ = self.P[b_ + s_] - o; t_ = np.clip((self.V - o) @ d_ / (d_ @ d_), 0, 1)[:, None]; self.V = self.V + w * (k_ - 1) * (self.V - (o + t_ * d_))
        self.R = self._bind(); self.arm_deg = arm

    def _under(self, b, r):
        while b:
            if b == r: return True
            b = self.B.bones[b]['parent']
        return False

    def _map(self):
        m = {}
        for b in self.B.bn:
            s = b[-1] if b.endswith(('.L', '.R')) else ''
            if self._under(b, 'neck03'): m[b] = [('head', 1)]
            elif b == 'neck02': m[b] = [('head', .55), ('spine', .45)]
            elif b == 'neck01': m[b] = [('head', .15), ('spine', .85)]
            elif s and self._under(b, 'wrist.' + s): m[b] = [('hand' + s, 1)]
            elif s and self._under(b, 'lowerarm01.' + s): m[b] = [('fore' + s, 1)]
            elif s and self._under(b, 'upperarm01.' + s): m[b] = [('arm' + s, 1)]
            elif b.startswith('shoulder01'): m[b] = [('arm' + s, .35), ('spine', .65)]
            elif s and self._under(b, 'lowerleg01.' + s): m[b] = [('shin' + s, 1)]
            elif s and self._under(b, 'upperleg01.' + s): m[b] = [('leg' + s, 1)]
            elif b.startswith(('root', 'pelvis')): m[b] = [('hips', 1)]
            elif b == 'spine05': m[b] = [('hips', .7), ('spine', .3)]
            elif b == 'spine04': m[b] = [('hips', .25), ('spine', .75)]
            else: m[b] = [('spine', 1)]
        return m

    def _bind(self):       # how each of the game's bones is turned in this pose (at rest in the game every limb hangs straight down)
        P = self.P; R = {b: np.eye(3) for b in BONES}; dn = np.array([0, -1.0, 0])
        for s in 'LR':
            for a, b in (('arm', 'fore'), ('fore', 'hand'), ('leg', 'shin'), ('shin', 'foot')): R[a + s] = rot_between(dn, P[b + s] - P[a + s])
            R['hand' + s] = R['fore' + s]
        return R

    def rig(self):       # what the game needs to hang its bones where these are
        P = self.P; d = lambda a, b: float(np.linalg.norm(P[a] - P[b]))
        return dict(hip=float(P['hips'][1]), head=[float(P['head'][1] - P['spine'][1]), float(P['head'][2])], arm=[float(abs(P['armL'][0])), float(P['armL'][1] - P['spine'][1]), float(P['armL'][2])], ua=d('armL', 'foreL'), fa=d('foreL', 'handL'),
                    leg=[float(abs(P['legL'][0])), float(P['legL'][1] - P['hips'][1]), float(P['legL'][2])], th=d('legL', 'shinL'), sh=d('shinL', 'footL'), top=self.tall)
