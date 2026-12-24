/* ============================================================
   3D effects: particles, flashes, rings, beams, decals, spikes,
   lightning, afterimages, per-skill effects, projectiles,
   area telegraphs and floating text
   ============================================================ */
const FX = { list: [], texts: [], q: [], add: null, alpha: null, group: null, shake: 0, pv: [], av: [], tick: 0, dt: 0 };
const FG = {};
const _rgb = new Map();
function rgbOf(hex) { let v = _rgb.get(hex); if (!v) { const c = new THREE.Color(hex); v = [c.r, c.g, c.b]; _rgb.set(hex, v); } return v; }

class PSys {
  constructor(n, additive) {
    this.n = n; this.live = 0; this.add = !!additive;
    this.pos = new Float32Array(n * 3); this.col = new Float32Array(n * 4); this.size = new Float32Array(n);
    this.vel = new Float32Array(n * 3); this.life = new Float32Array(n); this.max = new Float32Array(n);
    this.s0 = new Float32Array(n); this.s1 = new Float32Array(n); this.grav = new Float32Array(n); this.drag = new Float32Array(n); this.a0 = new Float32Array(n); this.kind = new Float32Array(n * 2);
    const g = this.geo = new THREE.BufferGeometry(), dyn = a => { a.setUsage(THREE.DynamicDrawUsage); return a; };
    g.setAttribute('position', dyn(new THREE.BufferAttribute(this.pos, 3))); g.setAttribute('aCol', dyn(new THREE.BufferAttribute(this.col, 4))); g.setAttribute('aSize', dyn(new THREE.BufferAttribute(this.size, 1))); g.setAttribute('aKind', dyn(new THREE.BufferAttribute(this.kind, 2)));
    this.mat = new THREE.ShaderMaterial({
      uniforms: { uScale: { value: 600 }, tP: { value: additive ? GX.tex.flame : GX.tex.puff } }, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, premultipliedAlpha: !!additive,
      vertexShader: 'attribute float aSize; attribute vec2 aKind; attribute vec4 aCol; varying vec4 vC; varying vec3 vK; uniform float uScale; void main(){ vC = aCol; float a = aKind.y; vK = vec3(aKind.x, cos(a), sin(a)); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = aSize * uScale / -mv.z * (aKind.x > 0.5 ? 1.35 : 1.0); gl_Position = projectionMatrix * mv; }',
      // light: a small thing is a spark drawn out to four points, a large one a lick of painted flame. dust: a small one is a chip of something, a large one a painted puff
      fragmentShader: 'varying vec4 vC; varying vec3 vK; uniform sampler2D tP; void main(){ vec2 p = gl_PointCoord - 0.5, q = vec2(p.x * vK.y - p.y * vK.z, p.x * vK.z + p.y * vK.y) * 2.0; ' + (additive
        ? 'float L; if (vK.x > 0.5) L = texture2D(tP, vec2(q.x, -q.y) * 0.5 + 0.5).a; else { vec2 b = abs(q); float s = pow(b.x, 0.62) + pow(b.y, 0.62); L = clamp((1.0 - s) * 1.7, 0.0, 1.0) + 0.35 * pow(max(0.0, 1.0 - length(q)), 2.0); } L = min(L, 1.0); vec3 c = vC.rgb, d = c * c * 0.9; d.g *= 1.0 - 0.38 * smoothstep(0.05, 0.6, c.r - c.b); vec3 k = mix(d, c, smoothstep(0.08, 0.45, L)); k = mix(k, mix(c, vec3(1.0), 0.78), smoothstep(0.62, 0.95, L)); float o = min(1.0, L * 1.3) * smoothstep(0.0, 0.35, L + vC.a * 1.2 - 0.5) * min(1.0, vC.a * 1.3); gl_FragColor = vec4(k * o, o * ' + FX_COVER.toFixed(2) + '); }'
        : 'if (vK.x > 0.5) { vec4 t = texture2D(tP, vec2(q.x, -q.y) * 0.5 + 0.5); float o = t.a * vC.a * smoothstep(0.0, 0.35, t.a + vC.a - 0.45); if (o < 0.01) discard; gl_FragColor = vec4(vC.rgb * (0.50 + 0.85 * t.r), o); } else { vec2 b = abs(q); float s = max(b.x * 0.9 + b.y * 0.45, b.y * 1.15); if (s > 0.72) discard; gl_FragColor = vec4(vC.rgb * (q.y < -0.05 ? 1.25 : 0.72), vC.a); } }')
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false; this.pts.renderOrder = 5; g.setDrawRange(0, 0);
  }
  emit(x, y, z, vx, vy, vz, life, s0, s1, hex, a, grav, drag, kd) {       // kd: 1: painted (a lick of flame, a puff), 0: a spark, a chip; else by its size
    if (this.live >= this.n || (PACE.ec && Math.random() > FX_BITS[PACE.ec])) return;
    const i = this.live++, c = rgbOf(hex); this.kind[i * 2] = kd == null ? (Math.max(s0, s1) >= (this.add ? 0.3 : 0.24) ? 1 : 0) : kd; this.kind[i * 2 + 1] = this.kind[i * 2] ? (Math.random() - 0.5) * (this.add ? 1.1 : 6) : Math.random() * 1.5;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z; this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this.col[i * 4] = c[0]; this.col[i * 4 + 1] = c[1]; this.col[i * 4 + 2] = c[2]; this.col[i * 4 + 3] = a;
    this.life[i] = 0; this.max[i] = life; this.s0[i] = s0; this.s1[i] = s1; this.grav[i] = grav || 0; this.drag[i] = drag || 0; this.a0[i] = a; this.size[i] = s0;
  }
  update(dt) {
    const P = this.pos, Vl = this.vel, C = this.col;
    for (let i = 0; i < this.live; i++) {
      this.life[i] += dt;
      if (this.life[i] >= this.max[i]) {
        const j = --this.live;
        if (i !== j) { for (let q = 0; q < 3; q++) { P[i * 3 + q] = P[j * 3 + q]; Vl[i * 3 + q] = Vl[j * 3 + q]; } for (let q = 0; q < 4; q++) C[i * 4 + q] = C[j * 4 + q];
          this.life[i] = this.life[j]; this.max[i] = this.max[j]; this.s0[i] = this.s0[j]; this.s1[i] = this.s1[j]; this.grav[i] = this.grav[j]; this.drag[i] = this.drag[j]; this.a0[i] = this.a0[j]; this.kind[i * 2] = this.kind[j * 2]; this.kind[i * 2 + 1] = this.kind[j * 2 + 1]; }
        i--; continue;
      }
      const k = this.life[i] / this.max[i], dr = 1 - this.drag[i] * dt;
      Vl[i * 3] *= dr; Vl[i * 3 + 2] *= dr; Vl[i * 3 + 1] = Vl[i * 3 + 1] * dr - this.grav[i] * dt;
      P[i * 3] += Vl[i * 3] * dt; P[i * 3 + 1] += Vl[i * 3 + 1] * dt; P[i * 3 + 2] += Vl[i * 3 + 2] * dt;
      if (P[i * 3 + 1] < 0.03 && this.grav[i] > 0) { P[i * 3 + 1] = 0.03; Vl[i * 3 + 1] *= -0.35; Vl[i * 3] *= 0.6; Vl[i * 3 + 2] *= 0.6; }
      this.size[i] = this.s0[i] + (this.s1[i] - this.s0[i]) * k; C[i * 4 + 3] = this.a0[i] * (k < 0.7 ? 1 : (1 - k) / 0.3);
    }
    const g = this.geo; g.setDrawRange(0, this.live);
    g.attributes.position.needsUpdate = true; g.attributes.aCol.needsUpdate = true; g.attributes.aSize.needsUpdate = true; g.attributes.aKind.needsUpdate = true;
  }
}
const FX_BITS = [1, 0.75, 0.5, 0.33];       // the share of the sparks and chips that is drawn (PACE.ec)
function crossStrip() {      // unit strip along X made of two crossed quads; u runs along the length so a texture can tile
  const g = new THREE.BufferGeometry(), p = [], uv = [];
  for (const [ay, az] of [[0, 1], [1, 0]]) for (const [u, k] of [[0, -1], [1, -1], [1, 1], [0, 1]]) { p.push(u - 0.5, k * 0.5 * ay, k * 0.5 * az); uv.push(u, (k + 1) / 2); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]); return g;
}
/* Version 69: the shapes most effects are made of are no longer flat bands of one brightness. Drawn as light, a band that is dark
   at its inner edge and bright only along its rim reads as a wave going out, with a crisp front and a soft wake, and it puts far
   less light over whatever stands inside it. gradRing: a ring of several loops, each [radius, brightness], lying flat (or upright
   in XY: up). arcGeo: a band of a circle lying flat, from angle a0 through span, dark at its inner edge, running out to a point
   at both ends (mode 1: a swung blade's wake), or of one width and only fading at its ends (mode 2: its bright rim). */
function gradRing(L, N, up) {
  const pos = [], col = [], idx = [], n = L.length;
  for (let i = 0; i <= N; i++) { const a = i / N * TAU, c = Math.cos(a), sn = Math.sin(a); for (const [r, v] of L) { if (up) pos.push(c * r, sn * r, 0); else pos.push(c * r, 0, sn * r); col.push(v, v, v); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < n - 1; j++) { const a = i * n + j, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
function arcGeo(ri, ro, a0, span, N, mode) {
  const pos = [], col = [], idx = [], uv = [];
  for (let i = 0; i <= N; i++) { const u = i / N, a = a0 + span * u, c = Math.cos(a), sn = Math.sin(a), e = Math.pow(Math.sin(Math.PI * u), 0.55), rm = ri, v = mode === 1 ? 0 : e; uv.push(u, 0, u, 1);
    pos.push(c * rm, 0, sn * rm, c * ro, 0, sn * ro); col.push(v, v, v, e, e, e); if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
function fxInit() {
  FX.group = new THREE.Group(); GX.scene.add(FX.group);
  FX.add = new PSys(2200, true); FX.alpha = new PSys(600, false); GX.scene.add(FX.add.pts); GX.scene.add(FX.alpha.pts);
  FG.ring = new THREE.RingGeometry(0.88, 1, 48).rotateX(-HP2);
  FG.ringG = gradRing([[0.56, 0], [0.86, 0.16], [0.955, 0.6], [0.975, 1], [1, 1]], 56); FG.ringTG = gradRing([[0.9, 0], [0.968, 0.4], [0.98, 1], [1, 1]], 64); FG.ringVG = gradRing([[0.5, 0], [0.84, 0.22], [0.94, 1], [1, 1]], 32, true);
  FG.ringP = new THREE.RingGeometry(0.55, 1, 28).rotateX(-HP2); FG.ringTP = new THREE.RingGeometry(0.74, 1, 32).rotateX(-HP2); FG.ringVP = new THREE.RingGeometry(0.5, 1, 24); FG.quad = new THREE.PlaneGeometry(1, 1); fxPics();
  FG.ringThin = new THREE.RingGeometry(0.965, 1, 64).rotateX(-HP2);
  FG.ringV = new THREE.RingGeometry(0.78, 1, 28);
  FG.disc = new THREE.CircleGeometry(1, 40).rotateX(-HP2);
  FG.plane = new THREE.PlaneGeometry(1, 1).rotateX(-HP2);
  FG.cyl = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true).translate(0, 0.5, 0);
  FG.beam = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).rotateX(HP2);
  FG.sphere = new THREE.SphereGeometry(1, 20, 12);
  FG.dome = new THREE.SphereGeometry(1, 24, 10, 0, TAU, 0, HP2);
  { const g = FG.oct = new THREE.SphereGeometry(1, 14, 10), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), q = 1.4, k = Math.pow(Math.pow(Math.abs(x), q) + Math.pow(Math.abs(y), q) + Math.pow(Math.abs(z), q), -1 / q); P.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); }       // a spark: a ball drawn out to points along its three lines
  FG.gem = gemGeo(1, 3); FG.gemUp = [0, 1, 2].map(i => gemGeo(1, i * 3 + 2).scale(1, 0.62, 1).translate(0, 0.38, 0));       // (gemUp: grown out of the ground, a unit high)
  FG.stone = stoneGeo(5, 12, 8, 1); FG.stone.deleteAttribute('color');
  FG.chak = new THREE.TorusGeometry(1, 0.13, 8, 40).rotateX(HP2); FG.tooth = new THREE.ConeGeometry(0.17, 0.5, 10).rotateZ(-HP2).translate(1.22, 0, 0);
  FG.spike = spikeGeo(1, 1, 10).translate(0, 0.5, 0);
  FG.shaft = new THREE.CylinderGeometry(0.02, 0.02, 0.8, 8).rotateZ(HP2);
  FG.leaf = leafGeo(1, 0.4, 0.1).rotateZ(-HP2).rotateX(HP2).translate(-0.5, 0, 0);       // a leaf of iron lying flat, its length along X: what Orin throws
  FG.tip = new THREE.ConeGeometry(0.06, 0.2, 10).rotateZ(-HP2).translate(0.48, 0, 0);
  FG.hook = new THREE.TorusGeometry(0.2, 0.045, 8, 20, 4.2).rotateX(HP2);
  FG.trap = new THREE.TorusGeometry(0.34, 0.05, 8, 28).rotateX(HP2);
  FG.jaw = new THREE.TorusGeometry(0.36, 0.055, 8, 18, Math.PI);
  GX.mat.trap = brushFx('#98a0aa', FX_IRON); fxShards();
  FG.plume = plumeGeo(); FG.wingArm = wingArmGeo();
}
/* ---------- Bloodrage: wings of light ----------
   Kaela's ultimate puts a pair of wings on her back for as long as the rage lasts: an arched arm of light with ten long feathers of
   it hanging from each. They are drawn, not worn: no feather is solid, and they are there only while the buff is.
   WING_F: each feather as [where on the arm it grows (x out, y up), the way it points when the wing is spread (0 = straight out,
   -PI/2 = straight down), how long, how wide]; WING_ARM: the arm, root to tip. */
const WING_F = [[0.10, 0.14, -1.50, 0.54, 0.34], [0.19, 0.27, -1.29, 0.68, 0.37], [0.27, 0.39, -1.08, 0.80, 0.39], [0.33, 0.50, -0.84, 0.90, 0.40], [0.38, 0.60, -0.56, 1.00, 0.41],
  [0.42, 0.68, -0.26, 1.09, 0.41], [0.45, 0.74, 0.06, 1.16, 0.40], [0.47, 0.79, 0.38, 1.18, 0.38], [0.49, 0.83, 0.72, 1.12, 0.36], [0.50, 0.86, 1.06, 0.98, 0.33]];
const WING_ARM = [[0, 0, 0.09], [0.28, 0.40, 0.085], [0.50, 0.86, 0.06], [0.56, 1.02, 0.012]], WING_SC = 0.95;
function plumeGeo() {       // one feather: a unit long, hanging from the origin down -Y, a unit across at its widest; two crossed leaves, so it has some body from any side; darker towards the tip
  const n = 9, pos = [], uv = [], col = [], idx = [];
  for (let leaf = 0; leaf < 2; leaf++) { const b = pos.length / 3, k = leaf ? 0.5 : 1;
    for (let j = 0; j <= n; j++) { const t = j / n, w = j === n ? 0 : 0.5 * k * (0.12 + 0.88 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.82)), 0.6)), c = 1 - 0.4 * t;
      if (leaf) pos.push(0, -t, -w, 0, -t, w); else pos.push(-w, -t, 0, w, -t, 0); uv.push(t, 0, t, 1); col.push(c, c, c, c, c, c);
      if (j < n) idx.push(b + j * 2, b + j * 2 + 1, b + j * 2 + 2, b + j * 2 + 1, b + j * 2 + 3, b + j * 2 + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
}
function wingArmGeo() {       // the arm the feathers hang from: a ribbon along WING_ARM, soft across
  const P = WING_ARM, pos = [], uv = [], idx = [];
  for (let i = 0; i < P.length; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w = P[i][2];
    pos.push(P[i][0] + nx * w, P[i][1] + ny * w, 0, P[i][0] - nx * w, P[i][1] - ny * w, 0); uv.push(i / (P.length - 1), 0, i / (P.length - 1), 1); if (i < P.length - 1) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
/* The pair, ready to hang on a hero's spine: W.g is what to add, W.sides the two wings (the right one is the left one mirrored).
   Nothing in it is part of the hero's own look: every piece is marked so that afterimages leave it out and the tall-grass fade
   leaves it alone (its own opacity does that: see wingsPose). */
function wingsMake(c) {
  const W = { g: new THREE.Group(), sides: [], mats: [], c: null }, hi = lite(c, 0.62);
  for (let j = 0; j < 3; j++) { const m = new THREE.MeshBasicMaterial({ color: lin(shade(c, -0.14)), map: GX.tex.plume, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); W.mats.push(m); }
  W.arm = fxMat(hi, 0, { map: GX.tex.band }); W.glow = new THREE.SpriteMaterial({ map: GX.tex.glow, color: lin(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, toneMapped: false });
  W.core = fxMat(hi, 0, { map: GX.tex.plume });
  const own = m => { m.userData.dz = 1; m.userData.own = 1; m.renderOrder = 5; m.frustumCulled = false; return m; };
  for (const k of [1, -1]) {
    const side = new THREE.Group(), yp = new THREE.Group(), fl = new THREE.Group(), fs = []; side.position.set(k * 0.07, 0.4, -0.18); side.scale.x = k; side.add(yp); yp.add(fl); W.g.add(side);
    fl.add(own(new THREE.Mesh(FG.wingArm, W.arm)));
    WING_F.forEach((f, i) => { const m = own(new THREE.Mesh(FG.plume, W.mats[i % 3])), q = own(new THREE.Mesh(FG.plume, W.core)); m.position.set(f[0], f[1], (i % 2 ? 0.012 : -0.012)); q.position.set(0, 0, 0.004); q.scale.set(0.4, 0.7, 0.4); m.add(q); fl.add(m); fs.push(m); });
    const gs = own(new THREE.Sprite(W.glow)); gs.position.set(0.72, 0.72, -0.05); gs.scale.set(2.6, 2.6, 1); fl.add(gs);
    W.sides.push({ k, side, yp, fl, fs });
  }
  W.c = c; return W;
}
function wingsDrop(W) { for (const m of W.mats) m.dispose(); W.arm.dispose(); W.glow.dispose(); W.core.dispose(); if (W.g.parent) W.g.parent.remove(W.g); }
/* How they stand this frame. open: 0 folded away (and unseen) .. 1 spread (a little past 1 as they snap open); o.run 0..1 how hard
   she is moving, o.beat 0..1 a downstroke (as a blow lands), o.dash streaming back, o.dim what is left of them to see (tall grass,
   the last second guttering). o.face: which way she faces on the map (the sim's angle). The camera always looks from the south, so
   the wings are set a little differently for each facing to keep them readable from up there: swept well back when she is seen from
   the side (flat on they would be edge-on to the camera), leaning back when she faces it, and upright when she has her back to it. */
function wingsPose(W, open, t, o) {
  const e = Math.max(0, open), e1 = Math.min(1, e), fold = 1 - e1, run = o.run || 0, beat = o.beat || 0, dim = o.dim == null ? 1 : o.dim;
  const fs = o.face == null ? 1 : Math.sin(o.face), fc = o.face == null ? 0 : Math.abs(Math.cos(o.face)), lean = 0.12 + 0.23 * fs, yaw = 0.3 + 0.15 * fs + 0.6 * Math.pow(fc, 1.5);
  for (const sd of W.sides) {
    const ph = sd.k > 0 ? 0 : 0.3, flap = Math.sin(t * (2.3 + run * 3.4) + ph) * (0.055 + 0.075 * run) - beat * 0.4;
    sd.yp.rotation.set(-(lean + 0.25 * fold + (o.dash ? 0.4 : 0) + run * 0.1), yaw + 0.6 * fold + (o.dash ? 0.4 : 0) + run * 0.1 + beat * 0.1, 0);
    sd.fl.rotation.z = -1.7 * fold + (0.02 + flap) * e1; sd.fl.scale.setScalar(WING_SC * (0.28 + 0.72 * e));
    for (let i = 0; i < sd.fs.length; i++) { const f = WING_F[i], m = sd.fs[i], u = i / (sd.fs.length - 1), a = lerp(1.3 - u * 0.35, f[2], e) + Math.sin(t * 3.1 + i * 0.9 + sd.k) * 0.035 + flap * 0.3 * u - (o.dash ? 0.3 * (1 - u) : 0);
      m.rotation.z = a + HP2; m.scale.set(f[4], f[3] * (1 + 0.05 * Math.sin(t * 6.3 + i * 1.7 + sd.k)), f[4]); }
  }
  for (let j = 0; j < 3; j++) W.mats[j].opacity = Math.min(1, e1 * 1.25) * dim * (0.86 + 0.1 * Math.sin(t * 5.2 + j * 2.1));
  W.arm.opacity = e1 * dim * 0.9; W.core.opacity = e1 * dim * (0.5 + 0.15 * Math.sin(t * 7.1)) + beat * 0.3 * dim; W.glow.opacity = e1 * dim * (0.3 + 0.06 * Math.sin(t * 4.3)) + beat * 0.2 * dim;
}
function fxClear() {
  for (const e of FX.list) { if (e.back) { e.back(); continue; } fxDrop(e.m); if (e.mat) e.mat.dispose(); if (e.mat2) e.mat2.dispose(); } FX.list.length = 0; FX.texts.length = 0; FX.q.length = 0;
  for (const v of FX.pv) projDrop(v); FX.pv.length = 0; for (const v of FX.av) { v.dead = true; fxDrop(v.m); } FX.av.length = 0;
  FX.add.live = 0; FX.alpha.live = 0; FX.shake = 0;
}
/* materials and geometries are disposed with their effect unless marked shared (own = 0) */
function fxDrop(m) { FX.group.remove(m); m.traverse(x => { if (x.material && x.userData.own !== 0) x.material.dispose(); if (x.userData.ownGeo) x.geometry.dispose(); if (x.isSkinnedMesh && x.skeleton) x.skeleton.dispose(); if (x.isInstancedMesh) x.dispose(); }); }
function shared(m) { m.userData.own = 0; return m; }
const FX_MAX = [130, 80, 52, 32];       // how many separate bodies the effects may be made of at a time (PACE.ec)
function fxAdd(m, dur, upd) { let n = 0; m.traverse(x => { if (x.isMesh || x.isSprite) n++; }); const my = V.me && FX.who === V.me.key, most = FX_MAX[PACE.ec] + (my ? 14 : 0); FX.n = 0; for (const q of FX.list) if (q.t < q.dur) FX.n += q.n;
  while (FX.n > 0 && FX.n + n > most) { let w = null, wk = -9; for (const q of FX.list) if (q.t < q.dur) { const k = q.t / q.dur - (q.my ? 1 : 0); if (k > wk) { wk = k; w = q; } } if (!w) break; w.t = w.dur; FX.n -= w.n; }       // (too many at once: those nearest their end go before their time, the player's own last)
  FX.group.add(m); const e = { m, t: 0, dur, upd, n, my }; FX.list.push(e); upd(0, e); return e; }
function later(t, fn) { const who = FX.who, hue = FX.hue; FX.q.push({ t, fn: who || hue ? () => { FX.who = who; FX.hue = hue; try { fn(); } finally { FX.who = FX.hue = null; } } : fn }); }
/* The painted pictures of the effects (art/fx.webp, fx.json: art/fx.py): each goes into the place of the plain drawing of its kind, so that whatever is drawn with that is painted
   from then on. SEAL: the circle each hero's great skills are drawn in: no two of a kind alike. */
const SEAL = { kaela: 's_fire', bram: 's_shield', thorn: 's_nature', rook: 's_earth', vex: 's_shadow', tavi: 's_holy', kiri: 's_shadow', lyra: 's_ice', zephyr: 's_wind', orin: 's_nature', mira: 's_hunt', sera: 's_holy', miel: 's_honey', hesta: 's_drum', sorrel: 's_gun', halvar: 's_fire', odile: 's_petal', senka: 's_moth', zephyrus: 's_wind', caelen: 's_glass', sari: 's_clock', hana: 's_paper', vance: 's_gun', golgoth: 's_nature', zarek: 's_storm', nerith: 's_sea', sable: 's_hawk', ravel: 's_string' };
const FX_IS = { swirl: 'vortex', crack: 'cracks', streak: 'dash', frost: 's_ice', comb: 's_honey', rune: 's_holy' };       // (what there was, and what is painted in its place)
function fxPics() {
  Promise.all([artGet('fx.json', r => r.json()), artGet('fx.webp').then(b => artPic(b, 0))]).then(([at, im]) => {
    const cut = n => { const q = at[n]; if (!q) return null; const c = document.createElement('canvas'); c.width = q[2]; c.height = q[3]; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, q[0], q[1], q[2], q[3], 0, 0, q[2], q[3]); const d = g.getImageData(0, 0, q[2], q[3]), p = d.data; for (let i = 0; i < p.length; i += 4) { p[i + 3] = p[i]; p[i] = p[i + 1] = p[i + 2] = 255; } g.putImageData(d, 0, 0); return c; };
    const lay = (k, n) => { const c = cut(n); if (!c) return; if (n === 'puff') { const A = cut('puffA').getContext('2d').getImageData(0, 0, c.width, c.height).data, g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) { p[i] = p[i + 1] = p[i + 2] = p[i + 3]; p[i + 3] = A[i + 3]; } g.putImageData(d, 0, 0); }       // (a puff has its shade in its colour and its shape beside it)
      let t = GX.tex[k]; if (!t || k === 'splash') t = GX.tex[k] = new THREE.CanvasTexture(c); t.image = c; t.needsUpdate = true; };
    for (const n of ['wave', 'waveT', 'burst', 'swipe', 'flame', 'rise', 'puff', 'splash', ...new Set(Object.values(SEAL))]) lay(n, n); for (const k in FX_IS) lay(k, FX_IS[k]); GX.tex.rise.wrapS = GX.tex.rise.wrapT = THREE.RepeatWrapping; GX.tex.rise.needsUpdate = true; FX.pics = true;
  }).catch(e => console.warn('fx pictures', e));
}
/* A skill whose colour is next to white is drawn in the light its skin gives off, or failing that in one of its hero's own: white light over a bright map says nothing. */
const FX_ACC = { bram: '#ffc94a', thorn: '#5fe07a', rook: '#ff9a3c', tavi: '#ffcf5a', lyra: '#57c8ff', zephyr: '#3fe0c8', orin: '#8fe04a', mira: '#ffc24a', sera: '#ffd24a', miel: '#ffb52e', hesta: '#ffb24a', sorrel: '#5fd0ff', odile: '#ff7fc4', senka: '#9f7bff', zephyrus: '#4fd8e8', caelen: '#7f9cff', sari: '#ffd23f', hana: '#ff5a4a', vex: '#a45cff', kiri: '#b45cff', zarek: '#4fc3ff', nerith: '#58d8f0', sable: '#ffc23a', ravel: '#35e07a' }, _rich = new Map();
function richOf(h, c) {
  if (!h || !c) return c; const k = h.key + h.skin + c; let v = _rich.get(k); if (v) return v; const ch = q => { const a = new THREE.Color(q); return Math.max(a.r, a.g, a.b) - Math.min(a.r, a.g, a.b); }; v = c;
  if (ch(c) < 0.42) { const L = h.look || {}, g = (h.key === 'caelen' ? null : [L.glow, L.trim].find(q => typeof q === 'string' && ch(q) > 0.42)) || FX_ACC[h.key] || c, a = new THREE.Color(c), b = new THREE.Color(g); v = '#' + a.lerp(b, 0.72 * (1 - ch(c) / 0.42) + 0.18).getHexString(); }
  _rich.set(k, v); return v;
}
const sealTex = who => GX.tex[SEAL[who]] || GX.tex.rune;
function fxUpdate(dt) {
  FX.dt = dt;
  for (let i = FX.q.length - 1; i >= 0; i--) { const q = FX.q[i]; q.t -= dt; if (q.t <= 0) { FX.q.splice(i, 1); q.fn(); } }
  for (let i = FX.list.length - 1; i >= 0; i--) {
    const e = FX.list[i]; e.t += dt; const k = e.t / e.dur;
    if (k >= 1) { if (e.back) e.back(); else fxDrop(e.m); if (e.mat) e.mat.dispose(); if (e.mat2) e.mat2.dispose(); FX.list[i] = FX.list[FX.list.length - 1]; FX.list.pop(); } else e.upd(k, e);
  }
  FX.add.update(dt); FX.alpha.update(dt);
}
const easeOut = k => 1 - (1 - k) * (1 - k);
const lite = (c, f) => shade(c, f == null ? 0.5 : f);

/* ---------- building blocks ---------- */
const VC = { vertexColors: true }, FLASH_OP = 0.64;
function flat(geo, hex, op, x, y, z, o) { const m = new THREE.Mesh(geo, fxMat(hex, op, o)); m.position.set(x, y, z); m.renderOrder = 3; return m; }
const hueOf = hex => hex === '#ffffff' && FX.hue ? lite(FX.hue, 0.42) : hex;       // (what used to be a white line over a skill's own colour is that colour, only lighter)
function ring3(x, z, r0, r1, dur, hex, op, thin, y) {
  const m = flat(thin ? FG.ringTP : FG.ringP, hueOf(hex), op, x, y || 0.07, z, { map: thin ? GX.tex.waveT : GX.tex.wave }), sp = (Math.random() < 0.5 ? 1 : -1) * 1.6; m.rotation.y = Math.random() * TAU;       // (a wave of torn light, turning a little as it goes out)
  fxAdd(m, dur, k => { const r = (r0 + (r1 - r0) * easeOut(k)) * 1.08; m.scale.set(r, 1, r); m.rotation.y += sp * FX.dt; m.material.opacity = op * (1 - k) * (1 - 0.35 * k); });
}
function vring3(x, y, z, ang, r0, r1, dur, hex, op) {      // upright ring facing along `ang` (gusts, muzzle rings)
  const m = flat(FG.ringVP, hueOf(hex), op, x, y, z, { map: GX.tex.wave }); m.rotation.set(0, HP2 - ang, 0); m.renderOrder = 4;
  fxAdd(m, dur, k => { const r = r0 + (r1 - r0) * easeOut(k); m.scale.set(r, r, 1); m.material.opacity = op * (1 - k); });
}
function disc3(x, z, r0, r1, dur, hex, op, tex) {
  const m = flat(FG.disc, hex, op, x, 0.06, z, tex ? { map: GX.tex.disc } : null);
  fxAdd(m, dur, k => { const r = r0 + (r1 - r0) * easeOut(k); m.scale.set(r, 1, r); m.material.opacity = op * (1 - k); });
}
/* textured mark on the ground. o: r0 (start radius), gk (share of life spent growing), spin (rad/s), fin/fout (fade shares), nb (normal blend), rot, y */
function decal3(tex, x, z, r, dur, hex, op, o) {
  o = o || {};
  const m = flat(FG.plane, hex, 0, x, o.y || 0.058, z, o.nb ? { map: tex, blending: THREE.NormalBlending } : { map: tex === GX.tex.rune && FX.who ? sealTex(FX.who) : tex });
  m.rotation.y = o.rot == null ? Math.random() * TAU : o.rot; if (o.nb) m.renderOrder = 2;
  const r0 = o.r0 == null ? r : o.r0, gk = o.gk || 0.35, fin = o.fin == null ? 0.12 : o.fin, fout = o.fout == null ? 0.4 : o.fout, spin = o.spin || 0;
  fxAdd(m, dur, k => { const q = (r0 + (r - r0) * easeOut(Math.min(1, k / gk))) * 2; m.scale.set(q, 1, q); m.rotation.y += spin * FX.dt; m.material.opacity = op * Math.min(1, k / fin) * Math.min(1, (1 - k) / fout); });
}
function scorch3(x, z, r, dur) { decal3(GX.tex.blob, x, z, r, dur, '#000000', 0.75, { nb: 1, fin: 0.03, fout: 0.5, rot: 0 }); }
function flash3(x, y, z, size, dur, hex) {
  const s = new THREE.Sprite(painted(new THREE.SpriteMaterial({ map: GX.tex.burst, color: lin(hueOf(hex)), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false, rotation: Math.random() * TAU })));
  s.position.set(x, y, z); s.renderOrder = 4;
  fxAdd(s, Math.max(dur, 0.2), k => { const q = size * (0.55 + 0.55 * easeOut(k)); s.scale.set(q, q, 1); s.material.opacity = FLASH_OP * 1.35 * (1 - k); });       // (FLASH_OP: at its brightest a flash is two thirds of what it was, and it is gone sooner: it marks the blow and does not hide who struck it)
}
function glint3(x, y, z, size, dur, hex) {      // four-point sparkle
  const s = new THREE.Sprite(painted(new THREE.SpriteMaterial({ map: GX.tex.star, color: lin(hueOf(hex)), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, toneMapped: false })));
  s.position.set(x, y, z); s.renderOrder = 6;
  fxAdd(s, dur, k => { const q = size * 0.72 * Math.sin(Math.min(1, k * 1.25) * Math.PI) + 0.001; s.scale.set(q, q, 1); s.material.rotation = k * 1.6; s.material.opacity = 1 - k * k; });
}
function cut3(x, y, z, len, rot, hex, dur, w) {      // a quick blade stroke that always faces the camera
  const s = new THREE.Sprite(painted(new THREE.SpriteMaterial({ map: GX.tex.cut, color: lin(hueOf(hex)), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, toneMapped: false, rotation: rot })));
  s.position.set(x, y, z); s.renderOrder = 6; const w0 = (w || len * 0.15) * 1.5;
  fxAdd(s, dur, k => { const g = easeOut(Math.min(1, k / 0.25)); s.scale.set(len * (0.25 + 0.75 * g), w0 * (1 - k * 0.7), 1); s.material.opacity = k < 0.25 ? 1 : 1 - (k - 0.25) / 0.75; });
}
function xcut(x, y, z, len, hex, dur) { for (const r of [0.75, -0.75]) { cut3(x, y, z, len, r, hex, dur); cut3(x, y, z, len * 0.8, r, '#ffffff', dur * 0.8, len * 0.05); } }
function pillar3(x, z, r, h, dur, hex, op) {
  const m = flat(FG.cyl, hueOf(hex), op, x, 0.02, z, { map: GX.tex.rise }); m.rotation.y = Math.random() * TAU; const sp = Math.random() < 0.5 ? 3 : -3; op = Math.min(1, op * 1.5);
  fxAdd(m, dur, k => { m.rotation.y += sp * FX.dt; const q = r * (1 - 0.35 * k); m.scale.set(q, h * (0.5 + 0.5 * easeOut(k)), q); m.material.opacity = op * (1 - k * k); });
}
/* A ribbon from one place to another, broad side to the eye, with a picture along it (dash: thin where it sets out, white at its head; band: even). */
function ribbonGeo(ax, ay, az, bx, by, bz, w0, w1) {
  const C = GX.cam.position, tx = bx - ax, ty = by - ay, tz = bz - az, ex = C.x - (ax + bx) / 2, ey = C.y - (ay + by) / 2, ez = C.z - (az + bz) / 2; let sx = ty * ez - tz * ey, sy = tz * ex - tx * ez, sz = tx * ey - ty * ex; const l = Math.hypot(sx, sy, sz) || 1; sx /= l; sy /= l; sz /= l;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-sx * w0, -sy * w0, -sz * w0, sx * w0, sy * w0, sz * w0, tx - sx * w1, ty - sy * w1, tz - sz * w1, tx + sx * w1, ty + sy * w1, tz + sz * w1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 0, 1, 1], 2)); g.setIndex([0, 1, 2, 1, 3, 2]); return g;
}
function ray3(ax, ay, az, bx, by, bz, w, hex, tex) { const m = new THREE.Mesh(ribbonGeo(ax, ay, az, bx, by, bz, w, w), fxMat(hueOf(hex), 1, { map: tex || GX.tex.dash || GX.tex.streak })); m.position.set(ax, ay, az); m.userData.ownGeo = 1; m.renderOrder = 4; return m; }
function beam3(x1, y1, z1, x2, y2, z2, w, dur, hex, op) {
  const g = new THREE.Group(), a = ray3(x1, y1, z1, x2, y2, z2, w * 2.3, hex, GX.tex.streak), b = ray3(x1, y1, z1, x2, y2, z2, w * 1.0, lite(hex, 0.5), GX.tex.band); g.add(a); g.add(b); g.renderOrder = 4;
  fxAdd(g, dur, k => { a.material.opacity = 1 - k * k; b.material.opacity = (1 - k) * 0.95; });
}
function bolt3(x1, y1, z1, x2, y2, z2, hex, w, dur, jag, segs) {      // jagged lightning between two points
  const n = Math.round((segs || 6) * 1.6), j = (jag == null ? 0.12 : jag) * Math.hypot(x2 - x1, y2 - y1, z2 - z1) * 0.8, P = [], W = [], idx = [], uv = [], pos = []; const C = GX.cam.position;       // (one ribbon, broad side to the eye, with a shorter one forked off it here and there)
  const run = (pts, w0, w1) => { const b = pos.length / 3; pts.forEach((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], r = pts[Math.max(0, i - 1)], tx = q[0] - r[0], ty = q[1] - r[1], tz = q[2] - r[2], ex = C.x - p[0], ey = C.y - p[1], ez = C.z - p[2]; let sx = ty * ez - tz * ey, sy = tz * ex - tx * ez, sz = tx * ey - ty * ex; const l = Math.hypot(sx, sy, sz) || 1, wd = (w0 + (w1 - w0) * i / (pts.length - 1)) / l; sx *= wd; sy *= wd; sz *= wd; pos.push(p[0] - sx, p[1] - sy, p[2] - sz, p[0] + sx, p[1] + sy, p[2] + sz); uv.push(0.5, 0, 0.5, 1); if (i) { const o = b + i * 2; idx.push(o - 2, o - 1, o, o - 1, o + 1, o); } }); };
  for (let i = 0; i <= n; i++) { const t = i / n, e = i && i < n ? 1 : 0; P.push([lerp(x1, x2, t) + (Math.random() - .5) * j * e, Math.max(0.05, lerp(y1, y2, t) + (Math.random() - .5) * j * e), lerp(z1, z2, t) + (Math.random() - .5) * j * e]); }
  const ww = Math.max(w * 3.4, 0.07); run(P, ww, ww * 0.6);
  for (let i = 2; i < n - 1; i++) if (Math.random() < 0.28) { const p = P[i], F = [p]; let q = p; for (let k = 0; k < 3; k++) { q = [q[0] + (P[i + 1][0] - p[0]) * 0.7 + (Math.random() - .5) * j * 1.3, Math.max(0.05, q[1] + (P[i + 1][1] - p[1]) * 0.7 + (Math.random() - .5) * j * 1.3), q[2] + (P[i + 1][2] - p[2]) * 0.7 + (Math.random() - .5) * j * 1.3]; F.push(q); } run(F, ww * 0.6, ww * 0.1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3((x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2), Math.hypot(x2 - x1, y2 - y1, z2 - z1));
  const m = new THREE.Mesh(g, fxMat(hueOf(hex), 1, { map: GX.tex.band })); m.userData.ownGeo = 1; m.renderOrder = 4; fxAdd(m, dur, k => { m.material.opacity = (k < 0.3 ? 1 : (1 - k) / 0.7) * (Math.random() < 0.85 ? 1 : 0.4); });
}
function streak3(x1, z1, x2, z2, w, dur, hex, y, op) {      // flat streak along a line, brightest at the far end
  const len = Math.hypot(x2 - x1, z2 - z1); if (len < 0.02) return;
  const m = flat(FG.plane, hex, op || 0.8, (x1 + x2) / 2, y || 0.5, (z1 + z2) / 2, { map: GX.tex.streak });
  m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); w *= 1.7; m.scale.set(len, 1, w); m.material.color.copy(lin(hueOf(hex)));
  fxAdd(m, dur, k => { m.material.opacity = Math.min(1, (op || 0.8) * 1.25) * (1 - k); m.scale.z = w * (1 - 0.35 * k); });
}
function trail3(x1, z1, x2, z2, w, dur, hex, y, op) {      // one soft-edged segment of a movement trail
  const len = Math.hypot(x2 - x1, z2 - z1); if (len < 0.02) return;
  const m = flat(FG.plane, hex, op, (x1 + x2) / 2, y, (z1 + z2) / 2, { map: GX.tex.band }); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); m.scale.set(len * 1.08, 1, w);
  fxAdd(m, dur, k => { m.material.opacity = op * (1 - k); m.scale.z = w * (1 - 0.6 * k); });
}
/* o: true or { thin } = narrow arc, { flat } = single layer, { op } */
function slash3(x, z, ang, half, r, dur, hex, y, o) {
  const thin = o === true || !!(o && o.thin), op = (o && o.op) || 0.36, one = o && o.flat, eo = (o && o.edge) || 0.9;
  const a = new THREE.Mesh(arcGeo(r * (thin ? 0.62 : 0.34), r * 1.04, ang - half, half * 2, 20, 1), fxMat(hueOf(hex), 1, { map: GX.tex.swipe })); a.userData.ownGeo = 1; a.position.set(x, y || 0.8, z); a.renderOrder = 4;       // (the painted stroke bent round the blade's way: its sharp edge outward, its strands trailing in)
  if (Math.random() < 0.5) { const U = a.geometry.attributes.uv; for (let i = 0; i < U.count; i++) U.setX(i, 1 - U.getX(i)); }
  const o0 = Math.min(1, one ? op * 1.6 : 0.5 + eo * 0.5); fxAdd(a, dur * 1.15, k => { const q = one ? 1 : 0.72 + 0.28 * easeOut(Math.min(1, k * 1.6)); a.scale.set(q, 1, q); a.material.opacity = o0 * (1 - k * k); });
}
/* The arc of a swung blade, drawn as it is swung: a bright head runs from one end of the arc to the other and its tail fades behind
   it. Flat arcs lie level, `half` to either side of `ang`; dir +1 runs with the rising angle (her left to her right), -1 against it.
   o.up stands the arc on end along `ang`, from o.a0 below level through o.span, leaning o.lean to the side: a rising cut.
   o: y, r0 (inner radius as a share), op, swing (share of the life the head takes to cross), edge (the white rim) */
function sweep3(x, z, ang, half, r, dir, dur, hex, o) {
  o = o || {};
  const N = 24, r0 = o.r0 || 0.5, a0 = o.up ? (o.a0 == null ? -0.4 : o.a0) : -half, span = o.up ? (o.span || 2.4) : half * 2, op = o.op == null ? 0.6 : o.op, sw = o.swing || 0.5, ed = o.edge == null ? 0.8 : o.edge;
  const mk = (ri, ro) => { const pos = new Float32Array((N + 1) * 6), idx = [], uv = new Float32Array((N + 1) * 4);
    for (let i = 0; i <= N; i++) { uv[i * 4] = uv[i * 4 + 2] = dir > 0 ? i / N : 1 - i / N; uv[i * 4 + 3] = 1; const a = a0 + span * i / N, c = Math.cos(a), s = Math.sin(a), k = i * 6; pos[k] = c * ri * r; pos[k + 2] = s * ri * r; pos[k + 3] = c * ro * r; pos[k + 5] = s * ro * r; if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array((N + 1) * 6), 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
    const m = new THREE.Mesh(geo, fxMat(hueOf(hex), 1, { vertexColors: true, map: GX.tex.swipe })); m.userData.ownGeo = 1; m.renderOrder = 4; m.frustumCulled = false; return m; };
  const g = new THREE.Group(), body = mk(r0 * 0.75, 1.05); g.add(body);
  g.position.set(x, o.y == null ? 0.9 : o.y, z); g.rotation.y = -ang;
  if (o.up) { const t = new THREE.Group(); t.rotation.x = -HP2 + (o.lean || 0); g.remove(body); t.add(body); g.add(t); }
  const bc = body.geometry.attributes.color, kop = Math.min(1.6, op * 1.9 + ed * 0.2);
  fxAdd(g, dur, k => {
    const head = Math.min(1.08, k / sw * 1.08), fade = k < sw ? 1 : 1 - (k - sw) / (1 - sw), grow = 0.9 + 0.1 * easeOut(Math.min(1, k / sw));
    for (let i = 0; i <= N; i++) { const u = dir > 0 ? i / N : 1 - i / N, d = head - u, v = Math.min(1, (d < 0 ? Math.max(0, 1 + d * 22) : Math.exp(-d * 2.4)) * kop); bc.setXYZ(i * 2, v, v, v); bc.setXYZ(i * 2 + 1, v, v, v); }
    body.material.opacity = fade; bc.needsUpdate = true; g.scale.setScalar(grow);
  });
}
/* something thrown into the air: the ground kicks up under it and a gust follows it up */
function launchFx(x, z, c, big) {
  const k = big ? 1.5 : 1; ring3(x, z, 0.2, 1.0 * k, 0.32, '#ffffff', 0.45, true, 0.08); ring3(x, z, 0.15, 0.75 * k, 0.4, c, 0.7);
  pillar3(x, z, 0.5 * k, 2.6, 0.42, c, 0.5); smoke(x, 0.1, z, 5, '#d8cfb4', 0.42 * k, 0.55, 0.45 * k); debris(x, 0.1, z, 5, '#8a8272', 2.2, 0.14, 0.6);
  for (let i = 0; i < 10; i++) { const a = Math.random() * TAU, d = Math.random() * 0.45 * k; FX.add.emit(x + Math.cos(a) * d, 0.2 + Math.random() * 0.5, z + Math.sin(a) * d, Math.cos(a) * 0.4, 3.6 + Math.random() * 2.6, Math.sin(a) * 0.4, 0.4 + Math.random() * 0.2, 0.13, 0.02, i % 3 ? c : '#ffffff', 0.95, 2.5, 0.4); }
}
function dome3(x, z, r, dur, hex, op, o) {      // honeycomb shield dome
  const m = new THREE.Mesh(FG.dome, fxMat(hex, op, { map: GX.tex.hex })); m.position.set(x, 0, z); m.renderOrder = 4; const sy = (o && o.sy) || 1;
  fxAdd(m, dur, k => { const q = r * (0.4 + 0.6 * easeOut(Math.min(1, k * 3))); m.scale.set(q, q * sy, q); m.rotation.y += FX.dt * 0.7; m.material.opacity = op * Math.min(1, (1 - k) / 0.6); });
}
/* cones that jab out of the ground and sink back. o: w, fill, lean, glow */
function crystalFx(hex, op) {       // the stuff of a crystal that an effect grows and lets fade: the painted crystal, once it is here (fxShards)
  if (!FG.shards) return gemMat({ color: lin(hex), emissive: lin(hex), transparent: true, opacity: op || 0.92 });
  const c = lin(hex), m = Math.max(c.r, c.g, c.b, 0.05); c.multiplyScalar(0.92 / m); const M = shardMat(KEEP[0].tex, c); M.transparent = true; M.opacity = op || 0.92; return M;
}
/* What an effect raises out of the ground or throws, in the same brushwork as the rest: wood, stone, iron. */
const FX_WOOD = 'vec4(0.6, 0.0, 0.0, 0.0)', FX_STONE = 'vec4(0.9, 0.0, 1.0, 0.0)', FX_IRON = 'vec4(0.3, 1.0, 0.0, 0.0)';
function brushFx(hex, as) { const m = new THREE.MeshToonMaterial({ color: lin(hex) }); m.onBeforeCompile = celWear(false, as); m.customProgramCacheKey = () => 'brush' + as; return m; }
function fxShards() {       // the painted crystal (keep0's c3) in place of the cut ones: one a unit out from its middle either way, three that stand on the ground, a unit high
  const P = typeof KEEP !== 'undefined' && KEEP[0]; if (!P || !FG.gem || FG.shards) return; const g0 = P.geo.c3, b = (g0.boundingBox || (g0.computeBoundingBox(), g0.boundingBox)), w = 1 / Math.max(b.max.x, b.max.z), h = 1 / b.max.y;
  const mk = (ry, up, k) => { const g = g0.clone(), a = g.attributes.position.array.slice(), n = new Float32Array(g.attributes.normal.count * 3), N = g.attributes.normal; for (let i = 0; i < N.count; i++) { n[i * 3] = N.getX(i); n[i * 3 + 1] = N.getY(i); n[i * 3 + 2] = N.getZ(i); } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.scale(w * k, h * (up ? 0.62 : 1), w * k); g.rotateY(ry); if (up) g.translate(0, 0.38, 0); g.computeBoundingSphere(); return g; };
  FG.gem = mk(0, false, 1); FG.gemUp = [mk(0.4, true, 1), mk(2.5, true, 0.86), mk(4.4, true, 1.12)]; FG.shards = 1;
}
function spikes3(x, z, r, n, hex, h, dur, o) {
  o = o || {};
  const g = new THREE.Group(), mat = o.glow ? crystalFx(hex) : brushFx(shade(hex, 0.15), o.wood ? FX_WOOD : FX_STONE), lean = o.lean == null ? 0.4 : o.lean;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + (Math.random() - .5) * 0.35, d = r * (o.fill ? Math.sqrt(Math.random()) : 0.8 + Math.random() * 0.25), m = shared(new THREE.Mesh(o.glow ? FG.gemUp[i % 3] : FG.spike, mat));
    m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); m.rotation.set(Math.sin(a) * lean + (Math.random() - .5) * 0.3, 0, -Math.cos(a) * lean + (Math.random() - .5) * 0.3);
    m.userData.h = h * (0.6 + Math.random() * 0.7); m.userData.w = (o.w || 0.16) * (0.7 + Math.random() * 0.6); m.castShadow = !o.glow; g.add(m);
  }
  g.position.set(x, 0, z);
  const e = fxAdd(g, dur, k => { const up = k < 0.1 ? easeOut(k / 0.1) : k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1; for (const m of g.children) m.scale.set(m.userData.w, Math.max(0.001, m.userData.h * up), m.userData.w); });
  e.mat = mat;
}
/* An afterimage: a hero as he stands at this moment, in one colour, fading. Nothing of him is copied: the shape is his own, and only where his bones are is
   written down, into one of a few shells kept for it (GHOST), which come back when it has faded. A dash leaves one every few hundredths of a second, so
   it must cost next to nothing; and there are never more of them at once than the level of quality allows, nor more than four of one hero.
   (hidden: of one who is not being drawn just now; mirror: as a glass before it would show it) */
const GHOST = { free: [], skin: new Map(), rig: [], live: 0 }, _gm = [];
const ghostMax = () => V.q === 0 ? 6 : V.q === 1 ? 10 : 16;
function ghostSkin(src) {       // a shell for a shape on bones: a skeleton of as many, which is told where they are and never asks (nor is what it is bound by worked out anew: updateMatrixWorld)
  const n = src.skeleton.bones.length, F = GHOST.skin.get(n); let m = F && F.pop();
  if (!m) { const k = new THREE.Skeleton(src.skeleton.bones.slice(), src.skeleton.boneInverses); k.update = () => {}; m = new THREE.SkinnedMesh(src.geometry, null); m.skeleton = k; m.updateMatrixWorld = THREE.Object3D.prototype.updateMatrixWorld; m.matrixAutoUpdate = false; m.frustumCulled = false; m.userData.gn = n; }
  const K = m.skeleton; src.skeleton.update(); K.boneMatrices.set(src.skeleton.boneMatrices.subarray(0, n * 16)); if (K.boneTexture) K.boneTexture.needsUpdate = true;
  m.geometry = src.geometry; m.bindMatrix.copy(src.bindMatrix); m.bindMatrixInverse.copy(src.matrixWorld).invert(); return m;
}
function ghostBack(E) {
  for (const m of E.sk) { E.g.remove(m); let F = GHOST.skin.get(m.userData.gn); if (!F) GHOST.skin.set(m.userData.gn, F = []); F.push(m); } for (const m of E.rg) { E.g.remove(m); GHOST.rig.push(m); }
  E.sk.length = E.rg.length = 0; if (E.v) E.v.ghosts--; E.v = null; FX.group.remove(E.g); GHOST.free.push(E); GHOST.live--;
}
function ghost3(v, hex, dur, op, px, pz, hidden, mirror) {
  if (!v || !v.o || (!v.root.visible && !hidden) || FX.list.length > 140 || GHOST.live >= ghostMax() || (v.ghosts | 0) >= 4) return;
  const bare = !!(v.b && v.b.lant), L = _gm; L.length = 0;       // (of Halvar, the body alone: what is alight on him is not part of the shape)
  (function walk(x) { if (!x.visible || x.isSprite || x.userData.dz || x.userData.iceShell) return; if (x.isMesh && !x.userData.line && !x.material.map && !x.material.isShaderMaterial && !(bare && !x.userData.cm)) L.push(x); for (const c of x.children) walk(c); })(v.o);       // (glows and textured planes are not part of the silhouette)
  v.o.updateWorldMatrix(true, true); let E = GHOST.free.pop();
  if (!E) { const mk = sk => { const m = fxMat(hex, 1, { side: THREE.FrontSide }); m.skinning = sk; return m; }; E = { g: new THREE.Group(), ms: mk(true), mr: mk(false), sk: [], rg: [], v: null }; E.g.matrixAutoUpdate = false; }
  // from where he is to where the image is to be
  const D = _gD || (_gD = new THREE.Matrix4()), P = v.root.position;
  if (mirror) { const W = _gW || (_gW = new THREE.Matrix4()); _P3.set(px == null ? P.x : px, P.y, px == null ? P.z : pz); _E3.set(v.o.rotation.x, v.o.rotation.y + Math.PI, v.o.rotation.z); _Q4.setFromEuler(_E3); _S3v.copy(v.o.scale); _S3v.x *= -1; D.compose(_P3, _Q4, _S3v).multiply(W.copy(v.o.matrixWorld).invert()); }
  else D.makeTranslation(px == null ? 0 : px - P.x, 0, px == null ? 0 : pz - P.z);
  for (const x of L) { let m; if (x.isSkinnedMesh) { m = ghostSkin(x); m.material = E.ms; E.sk.push(m); } else { m = GHOST.rig.pop(); if (!m) { m = new THREE.Mesh(x.geometry, null); m.matrixAutoUpdate = false; m.frustumCulled = false; } m.geometry = x.geometry; m.material = E.mr; E.rg.push(m); } m.matrix.multiplyMatrices(D, x.matrixWorld); m.renderOrder = x.renderOrder; m.matrixWorldNeedsUpdate = true; E.g.add(m); }
  E.ms.color.copy(lin(hex)); E.mr.color.copy(E.ms.color); E.v = v; v.ghosts = (v.ghosts | 0) + 1; GHOST.live++;
  const o0 = op || 0.5, e = fxAdd(E.g, dur, k => { E.ms.opacity = E.mr.opacity = o0 * (1 - k); }); e.back = () => ghostBack(E);
}
let _gD = null, _gW = null;
/* The path of a blade through the air, drawn as it is swung. For `swing` seconds the blade of v (what its right hand holds, from y0
   to y1 along it) is followed a frame at a time, and the strip between the places it has been fades out behind it over `fade`.
   A quick cut crosses most of a half circle in three or four frames: the places between two frames are filled in, the blade's
   heading turned evenly from the one to the other, so that the strip is an arc and not a few flat panes. */
const _bt = new THREE.Vector3();
function bladeTrail(v, hex, swing, fade, o) {
  if (!v || !v.b || !v.b.wpnR || !v.root.visible || FX.list.length > 150) return;
  const N = 72, SUB = 5, y0 = (o && o.y0) || 0.95, y1 = (o && o.y1) || 1.34, op = (o && o.op) || 0.42, W = v.b.wpnR, c = lin(hex), age = new Float32Array(N), pos = new Float32Array(N * 6), col = new Float32Array(N * 6), idx = [];
  for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  m.frustumCulled = false; m.renderOrder = 4; m.userData.ownGeo = 1; let n = 0, has = false, px = 0, py = 0, pz = 0, qx = 0, qy = 0, qz = 0;       // (p, q: where the blade's lower point was a frame ago, and its heading)
  const put = (bx, by, bz, dx, dy, dz, len, a) => { if (n === N) { pos.copyWithin(0, 6); age.copyWithin(0, 1); n--; } const i = n * 6; pos[i] = bx; pos[i + 1] = by; pos[i + 2] = bz; pos[i + 3] = bx + dx * len; pos[i + 4] = by + dy * len; pos[i + 5] = bz + dz * len; age[n++] = a; };
  fxAdd(m, swing + fade, (k, e) => {
    const dt = FX.dt || 0.016; for (let i = 0; i < n; i++) age[i] += dt;
    if (e.t <= swing && v.root.visible) {       // one more place the blade has been
      W.updateWorldMatrix(true, false); W.localToWorld(_bt.set(0, y0, 0)); const bx = _bt.x, by = _bt.y, bz = _bt.z; W.localToWorld(_bt.set(0, y1, 0));
      let dx = _bt.x - bx, dy = _bt.y - by, dz = _bt.z - bz; const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= len; dy /= len; dz /= len;
      if (has) for (let j = 1; j < SUB; j++) { const f = j / SUB, ix = qx + (dx - qx) * f, iy = qy + (dy - qy) * f, iz = qz + (dz - qz) * f, il = Math.sqrt(ix * ix + iy * iy + iz * iz) || 1; put(px + (bx - px) * f, py + (by - py) * f, pz + (bz - pz) * f, ix / il, iy / il, iz / il, len, dt * (1 - f)); }
      put(bx, by, bz, dx, dy, dz, len, 0); has = true; px = bx; py = by; pz = bz; qx = dx; qy = dy; qz = dz;
    }
    for (let i = 0; i < N; i++) {
      const j = i < n ? i : n - 1; if (j < 0) break; if (i >= n) for (let q = 0; q < 6; q++) pos[i * 6 + q] = pos[j * 6 + q];
      const a = Math.max(0, 1 - age[j] / fade), a2 = a * a * op;       // brightest at the point, and where the blade has only just been; nothing at all toward the hands
      col[i * 6] = col[i * 6 + 1] = col[i * 6 + 2] = 0; col[i * 6 + 3] = c.r * a2; col[i * 6 + 4] = c.g * a2; col[i * 6 + 5] = c.b * a2;
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
  });
}
function chainStrip(hex, add) { const m = new THREE.Mesh(crossStrip(), fxMat(hex, 1, { map: GX.tex.chain, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.userData.ownGeo = 1; m.renderOrder = 4; return m; }
function chainSet(m, ax, az, bx, bz, y, th) {
  const len = Math.hypot(bx - ax, bz - az) || 0.001, uv = m.geometry.attributes.uv, rep = Math.max(1, len / (th * 4));
  m.position.set((ax + bx) / 2, y, (az + bz) / 2); m.rotation.y = -Math.atan2(bz - az, bx - ax); m.scale.set(len, th, th);
  uv.setX(1, rep); uv.setX(2, rep); uv.setX(5, rep); uv.setX(6, rep); uv.needsUpdate = true;
}
function chainFx(ax, az, bx0, bz0, bx1, bz1, dur, hex, y) { const m = chainStrip(hex, true); fxAdd(m, dur, k => { const q = easeOut(k); chainSet(m, ax, az, lerp(bx0, bx1, q), lerp(bz0, bz1, q), y, 0.17); m.material.opacity = Math.min(1, (1 - k) / 0.3); }); }
function sparks(x, y, z, n, hex, speed, size, life, up, grav) {
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = speed * (0.35 + Math.random() * 0.65), e = (Math.random() - 0.3) * (up == null ? 1 : up); FX.add.emit(x, y, z, Math.cos(a) * v, e * speed, Math.sin(a) * v, life * (0.6 + Math.random() * 0.6), size, size * 0.2, hex, 1, grav == null ? 4 : grav, 1.5); }
}
function debris(x, y, z, n, hex, speed, size, life) {
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.7); FX.alpha.emit(x, y + Math.random() * 0.3, z, Math.cos(a) * v, speed * (0.6 + Math.random()), Math.sin(a) * v, life * (0.7 + Math.random() * 0.5), size * (0.6 + Math.random() * 0.8), size * 0.5, hex, 1, 14, 0.4); }
}
function smoke(x, y, z, n, hex, size, life, spread) {
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, d = Math.random() * (spread || 0.4); FX.alpha.emit(x + Math.cos(a) * d, y + Math.random() * 0.3, z + Math.sin(a) * d, Math.cos(a) * 0.4, 0.6 + Math.random() * 0.9, Math.sin(a) * 0.4, life * (0.7 + Math.random() * 0.6), size * 0.6, size * 1.8, hex, 0.5, -0.2, 0.8); }
}
function rise3(x, z, r, n, hex, speed, life, size) {      // motes drifting up inside a circle
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * r; FX.add.emit(x + Math.cos(a) * d, 0.05 + Math.random() * 0.25, z + Math.sin(a) * d, 0, speed * (0.6 + Math.random() * 0.8), 0, life * (0.6 + Math.random() * 0.7), size || 0.14, 0.03, hex, 0.9, -0.2, 0); }
}
function conv3(x, y, z, r, n, hex, life, size) {      // motes flying inward to a point
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, e = (Math.random() - .3) * 1.2, d = r * (0.6 + Math.random() * 0.5), cx = Math.cos(a) * Math.cos(e) * d, cy = Math.sin(e) * d, cz = Math.sin(a) * Math.cos(e) * d, t = life * (0.7 + Math.random() * 0.4); FX.add.emit(x + cx, Math.max(0.05, y + cy), z + cz, -cx / t, -cy / t, -cz / t, t, size || 0.14, 0.04, hex, 0.9, 0, 0); }
}
function grit(x, y, z, n, hex, speed) {      // sand kicked up: flung out low and fast, down again at once
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = speed * (0.35 + Math.random() * 0.65); FX.add.emit(x, y + (Math.random() - .5) * 0.3, z, Math.cos(a) * v, 0.8 + Math.random() * 1.8, Math.sin(a) * v, 0.35 + Math.random() * 0.35, 0.09, 0.03, i % 3 ? '#ecd9a6' : hex, 0.9, 5.5, 2.2); }
}
/* a bladed ring lying flat: white steel, a coloured edge, three teeth */
function leafBlade(c, k) {       // a thrown leaf of iron, spinning flat: the blade, its edge alight, and the blur of its turning. Returns [what to add, what spins]
  const tilt = new THREE.Group(), g = new THREE.Group(), a = shared(new THREE.Mesh(FG.leaf, glowMat('#f4fbf6'))), b = new THREE.Mesh(FG.leaf, fxMat(c, 0.7)), d = new THREE.Mesh(FG.plane, fxMat(c, 0.38, { map: GX.tex.swirl }));
  a.scale.set(0.66 * k, 0.55 * k, 0.66 * k); b.scale.set(0.84 * k, 0.22 * k, 0.9 * k); d.scale.set(1.05 * k, 1, 1.05 * k); g.add(a); g.add(b); g.add(d); tilt.rotation.x = 0.32; tilt.add(g);
  return [tilt, g];
}
function chakram(c, size) {
  const g = new THREE.Group(), a = shared(new THREE.Mesh(FG.chak, glowMat('#ffffff'))), b = new THREE.Mesh(FG.chak, fxMat(c, 0.7));
  a.scale.set(size, size * 0.45, size); b.scale.set(size * 1.24, size * 0.3, size * 1.24); g.add(a); g.add(b);
  for (let i = 0; i < 3; i++) { const t = shared(new THREE.Mesh(FG.tooth, glowMat('#ffffff'))); t.scale.setScalar(size); t.rotation.y = i * TAU / 3; g.add(t); }
  return g;
}
/* an eclipse hanging in the air: a dark disc in a ring of fire that always faces the camera. o: gk (share of life spent opening),
   spin (turns of the corona, rad/s), fout, shrink (closes instead of opening) */
function eclipse3(x, y, z, size, dur, hex, o) {
  o = o || {};
  const g = new THREE.Group(), cor = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.corona, color: lin(hex), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })), moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.moon, color: 0x000000, depthWrite: false, transparent: true, toneMapped: false }));
  let back = null; if (o.dark) { back = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.blob, color: 0x000000, depthWrite: false, transparent: true, toneMapped: false })); back.renderOrder = 4; g.add(back); }       // a patch of night behind it, so its fire shows against a bright sky
  g.add(cor); g.add(moon); g.position.set(x, y, z); cor.renderOrder = 5; moon.renderOrder = 6;
  const gk = o.gk || 0.18, fo = o.fout || 0.3, sp = o.spin == null ? 0.6 : o.spin;
  fxAdd(g, dur, k => { const q = size * (o.shrink ? 1 - k * 0.75 : easeOut(Math.min(1, k / gk))) + 0.001; cor.scale.set(q, q, 1); moon.scale.set(q * 0.5, q * 0.5, 1); cor.material.rotation = sp * k * dur; const a = Math.min(1, (1 - k) / fo); cor.material.opacity = a; moon.material.opacity = a; if (back) { back.scale.set(q * 1.5, q * 1.5, 1); back.material.opacity = a * 0.8; } });
}
/* the same lying on the ground: a black disc of radius r with a burning rim. It opens from a point, or with shrink closes to one */
function eclipseDecal(x, z, r, dur, hex, o) {
  o = o || {}; const gk = o.gk || 0.22, fout = o.fout || 0.35, a = o.shrink ? 1 : 0.2, b = o.shrink ? 0.06 : 1;
  decal3(GX.tex.moon, x, z, r * 1.32 * b, dur, '#000000', 0.92, { nb: 1, rot: 0, fin: 0.06, fout, r0: r * 1.32 * a, gk, y: 0.062 });
  decal3(GX.tex.corona, x, z, r * 2.56 * b, dur, hex, 0.95, { rot: 0, spin: o.spin == null ? 1.2 : o.spin, fin: 0.06, fout, r0: r * 2.56 * a, gk, y: 0.066 });
}
function sunburst3(x, z, r, n, hex, dur, w, y) {      // straight rays from a point, lying just over the ground, brightest at their tips
  const a0 = Math.random() * TAU;
  for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU + (Math.random() - .5) * 0.2, k = 0.55 + Math.random() * 0.45; streak3(x + Math.cos(a) * r * 0.12, z + Math.sin(a) * r * 0.12, x + Math.cos(a) * r * k, z + Math.sin(a) * r * k, w || 0.22, dur * (0.7 + Math.random() * 0.5), hex, y || 0.12, 0.85); }
}
function shards3(x, y, z, n, hex, speed, dur) {      // splinters of something broken: flung out, tumbling, falling
  const mat = crystalFx(hueOf(hex), 1), g = new THREE.InstancedMesh(FG.gem, mat, n), P = []; g.frustumCulled = false; shared(g);
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = speed * (0.4 + Math.random() * 0.6), q = 0.08 + Math.random() * 0.11; P.push([Math.cos(a) * v, 1.5 + Math.random() * 3.2, Math.sin(a) * v, (Math.random() - .5) * 14, (Math.random() - .5) * 14, q, Math.random() * 6, Math.random() * 6, Math.random() * 6]); }
  g.position.set(x, y, z); g.renderOrder = 4;
  const e = fxAdd(g, dur, k => { const t = k * dur, f = Math.min(1, (1 - k) / 0.35); P.forEach((p, i) => { _P3.set(p[0] * t, Math.max(0.03 - y, p[1] * t - 6.5 * t * t), p[2] * t); _Q4.setFromEuler(_E3.set(p[6] + p[3] * t, p[7], p[8] + p[4] * t)); _S3v.set(p[5] * 0.42 * f, p[5] * 1.9 * f, p[5] * 0.7 * f); g.setMatrixAt(i, _M4.compose(_P3, _Q4, _S3v)); }); g.instanceMatrix.needsUpdate = true; });
  e.mat = mat;
}
function skyblade3(x, z, h, dur, hex, fall, done) {      // a blade of light as tall as a tower: it drops out of the sky and stands for a moment
  const g = new THREE.Group(), core = new THREE.Mesh(FG.oct, fxMat('#ffffff', 1)), edge = new THREE.Mesh(FG.oct, fxMat(hex, 0.7));
  core.scale.set(0.16, h * 0.5, 0.05); edge.scale.set(0.42, h * 0.56, 0.1); g.add(core); g.add(edge); g.renderOrder = 5; g.rotation.y = Math.random() * 3; let hit = false;
  fxAdd(g, dur, k => { const t = k * dur, f = Math.min(1, t / fall); g.position.set(x, lerp(11, h * 0.5 - 0.3, f * f), z); const a = t < fall ? 1 : Math.max(0, 1 - (t - fall) / (dur - fall)); core.material.opacity = a; edge.material.opacity = 0.7 * a; g.scale.x = g.scale.z = 0.6 + 0.4 * a; if (!hit && f >= 1) { hit = true; if (done) done(); } });
}
/* a mark that hangs over a unit until its owner's follow-up is spent or runs out */
function markFx(tid, h, c, dur) {
  const g = new THREE.Group(), ring = new THREE.Mesh(FG.ring, fxMat(c, 0.9)), top = new THREE.Mesh(FG.oct, fxMat('#ffffff', 0.95)), gl = shared(halo(c, 0.9, 0.9));
  ring.position.y = 0.07; g.add(ring); top.scale.set(0.11, 0.3, 0.11); g.add(top); g.add(gl); g.renderOrder = 4;
  fxAdd(g, dur, k => {
    const v = V.views.get(tid), r = h && h.re && h.re[0], on = !!(v && v.u && !v.u.dead && v.root.visible && r && r.tgt && r.tgt.id === tid && r.until > G.t);
    g.visible = on; if (!on) return;
    const u = v.u, t = V.t, rr = (u.r * S3 + 0.22) * (1 + Math.sin(t * 9) * 0.06), yy = v.top + 0.5 + Math.sin(t * 5) * 0.08;
    g.position.set(u.x * S3, 0, u.y * S3); ring.scale.set(rr, 1, rr); ring.rotation.y = t * 3; top.position.y = yy; top.rotation.y = t * 4; gl.position.y = yy; ring.material.opacity = 0.9 * Math.min(1, (1 - k) / 0.15);
  });
}
function shake(a) { FX.shake = Math.max(FX.shake, a); }
/* ---- Tavi's Starfall skin ---- */
const STAR2 = '#ff9ae6';
function stars3(x, y, z, n, hex, speed, life) {       // a spray of star dust: out, up a little, then drifting
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.7); FX.add.emit(x, y + (Math.random() - .5) * 0.4, z, Math.cos(a) * v, 0.4 + Math.random() * 1.6, Math.sin(a) * v, (life || 0.6) * (0.6 + Math.random() * 0.7), 0.17, 0.02, i % 4 === 0 ? '#ffffff' : i % 4 === 1 ? STAR2 : hex, 1, 0.9, 1.8); }
}
function twinkle(x, y, z, r, n, hex) { for (let i = 0; i < n; i++) later(i * 0.04, () => { const a = Math.random() * TAU, d = Math.random() * r; glint3(x + Math.cos(a) * d, y + (Math.random() - .3) * r * 0.8, z + Math.sin(a) * d, 0.5 + Math.random() * 0.7, 0.3, i % 2 ? hex : '#ffffff'); }); }
function starmap3(x, z, r, dur, hex, spin, o) { decal3(GX.tex.starmap, x, z, r, dur, hex, 0.95, Object.assign({ spin: spin == null ? 2 : spin, r0: r * 0.45, gk: 0.3 }, o)); }
function skyline3(x, z, hex, w, dur, dx, dz) {       // a line of light from high in the sky down to a spot on the ground
  const g = new THREE.Group(), a = new THREE.Mesh(FG.beam, fxMat('#ffffff', 1)), b = new THREE.Mesh(FG.beam, fxMat(hex, 0.7)), sx = x + (dx == null ? 3.4 : dx), sy = 10, sz = z + (dz == null ? -2.4 : dz), len = Math.hypot(sx - x, sy, sz - z);
  a.scale.set(w * 0.35, w * 0.35, len); b.scale.set(w, w, len); g.add(a); g.add(b); g.position.set((sx + x) / 2, sy / 2, (sz + z) / 2); g.lookAt(x, 0, z); g.renderOrder = 5;
  fxAdd(g, dur, k => { const f = 1 - k; a.material.opacity = f; b.material.opacity = 0.7 * f * f; const q = 0.4 + 0.6 * f; a.scale.x = a.scale.y = w * 0.35 * q; b.scale.x = b.scale.y = w * (1 + k * 1.5); });
}
/* ---- Halvar's Starherd skin (fx 'S'): where the others have thunder, this one has starlight ---- */
const STAR_S = '#9fb4ff';       // the night's blue beside its gold
function dustS(x, y, z, n, hex, speed, life) {       // star dust in the skin's own three colours
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.7); FX.add.emit(x, y + (Math.random() - .5) * 0.4, z, Math.cos(a) * v, 0.4 + Math.random() * 1.6, Math.sin(a) * v, (life || 0.6) * (0.6 + Math.random() * 0.7), 0.17, 0.02, i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? STAR_S : hex, 1, 0.9, 1.8); }
}
function ghostTrail(v, hex, x0, z0, x1, z1, n) { if (!v) return; for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; ghost3(v, i % 2 ? STAR2 : hex, 0.28 + k * 0.3, 0.22 + k * 0.3, lerp(x0, x1, k), lerp(z0, z1, k)); } }
function impactC(x, z, c, r, big) {       // where a star comes down
  skyline3(x, z, c, big ? 0.5 : 0.28, big ? 0.42 : 0.3); flash3(x, 0.8, z, r * 2.6, 0.3, '#ffffff'); flash3(x, 0.8, z, r * 3.4, 0.4, c); ring3(x, z, 0.2, r * 1.15, 0.4, c, 1); ring3(x, z, 0.2, r * 0.8, 0.3, '#ffffff', 0.8); later(0.08, () => ring3(x, z, 0.3, r * 1.5, 0.5, STAR2, 0.6, true));
  sunburst3(x, z, r * 1.5, big ? 18 : 10, c, 0.42, 0.16, 0.12); sunburst3(x, z, r * 0.9, big ? 10 : 6, '#ffffff', 0.3, 0.09, 0.14); starmap3(x, z, r * 1.1, big ? 0.9 : 0.6, c, 5); pillar3(x, z, r * 0.3, big ? 6 : 3.5, 0.45, c, 0.65);
  stars3(x, 0.6, z, big ? 34 : 14, c, big ? 5.5 : 3.6, 0.8); twinkle(x, 1.2, z, r, big ? 8 : 4, c); if (big) { decal3(GX.tex.crack, x, z, r * 1.2, 1.6, c, 0.8, { r0: r * 0.7, gk: 0.1, fout: 0.6 }); scorch3(x, z, r * 0.8, 1.8); }
  shake(big ? 0.36 : 0.16);
}
function starProp(c) {       // a star hanging in the air: a four-point spark inside two tilted orbits
  const g = new THREE.Group(), mk = (hex, sx, sy, sz, op) => { const m = new THREE.Mesh(FG.oct, op ? fxMat(hex, op) : glowMat(hex)); if (!op) shared(m); m.scale.set(sx, sy, sz); g.add(m); return m; };
  mk('#ffffff', 0.05, 0.3, 0.05); mk('#ffffff', 0.3, 0.05, 0.05); mk(c, 0.09, 0.42, 0.09, 0.6); mk(c, 0.42, 0.09, 0.09, 0.6);
  for (const k of [0.5, -0.7]) { const r = new THREE.Mesh(FG.ringThin, fxMat(k > 0 ? c : STAR2, 0.8)); r.scale.set(0.34, 1, 0.34); r.rotation.x = HP2 + k; r.rotation.z = k * 0.6; g.add(r); }
  return g;
}
/* ---- the Eclipse Weaver (Kiri): kc, the colour of either form ---- */
function kc(h, f) { const L = h && h.look; return f ? (L && L.tiger) || '#e052ff' : (L && L.heron) || '#b48cff'; }
function bflies3(x, y, z, n, c, sp, dur, up) {       // butterflies of light: flung out from a point, beating their wings, rising a little and fading
  const g = new THREE.Group(), geo = FG.bwing || (FG.bwing = new THREE.PlaneGeometry(1, 0.8).translate(0.5, 0, 0)), B = []; g.position.set(x, y, z); g.renderOrder = 5; dur = dur || 1.4;
  for (let i = 0; i < n; i++) { const b = new THREE.Group(), mat = fxMat(i % 3 === 2 ? '#ffffff' : c, 0.9), m1 = new THREE.Mesh(geo, mat), m2 = new THREE.Mesh(geo, mat), a = Math.random() * TAU, v = (sp || 1.5) * (0.35 + Math.random() * 0.65);
    m2.scale.x = -1; b.add(m1); b.add(m2); g.add(b); B.push({ b, m1, m2, mat, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (up || 0.9) * (0.4 + Math.random()), ph: Math.random() * 9, sz: 0.15 + Math.random() * 0.1, ry: a }); }
  fxAdd(g, dur, k => { const t = k * dur, fade = k > 0.55 ? (1 - k) / 0.45 : Math.min(1, k * 10), dr = 1 - 0.55 * k;
    for (const q of B) { const f = 0.2 + 1.1 * Math.abs(Math.sin(t * 16 + q.ph)); q.b.position.set(q.vx * t * dr + Math.sin(t * 4 + q.ph) * 0.1, q.vy * t * dr + Math.sin(t * 6 + q.ph) * 0.08, q.vz * t * dr); q.b.rotation.set(-0.9, q.ry, 0); q.m1.rotation.y = f; q.m2.rotation.y = -f; q.b.scale.setScalar(q.sz); q.mat.opacity = 0.95 * fade; } });
}
function papers(x, y, z, n, speed) {       // paper slips: thrown up, drifting down slowly
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = speed * (0.3 + Math.random() * 0.7); FX.add.emit(x, y + Math.random() * 0.3, z, Math.cos(a) * v, 1.2 + Math.random() * 1.6, Math.sin(a) * v, 0.8 + Math.random() * 0.6, 0.13, 0.06, i % 4 ? '#fbfaf5' : '#ffd0c8', 0.95, 1.6, 2.6); }
}
function claws3(x, y, z, ang, len, hex, dur) {       // three parallel strokes
  const rot = Math.atan2(Math.sin(ang), Math.cos(ang)) * 0 + 0.6;
  for (let i = -1; i <= 1; i++) { const ox = -Math.sin(ang) * i * 0.3, oz = Math.cos(ang) * i * 0.3; cut3(x + ox, y + i * 0.18, z + oz, len * (1 - Math.abs(i) * 0.15), rot, hex, dur); cut3(x + ox, y + i * 0.18, z + oz, len * 0.7, rot, '#ffffff', dur * 0.75, len * 0.03); }
}
function stoneCopy() { const a = plainStone('#9da1a9', 0.95), m = a.clone(); m.onBeforeCompile = a.onBeforeCompile; m.customProgramCacheKey = a.customProgramCacheKey; m.skinning = true; return m; }
function stoneFx(tid, dur) {       // Petrify: whoever is held stands as a statue of himself, grey and still, in the pose he was caught in; when the hold is over the stone cracks off him
  const v = V.views.get(tid); if (!v || !v.o || !v.u || FX.list.length > 160) return;
  const o = v.o, u = v.u, g = figClone(o), H = new THREE.Group(), kill = [], R = u.r * S3 * 0.8 + 0.25;
  const mat = stoneCopy(), fm = new Map(), stoneOf = m => { if (!m.userData.U) return mat; let q = fm.get(m); if (!q) { q = figStone(m); q.emissive = mat.emissive; fm.set(m, q); } return q; };       // (a painted figure keeps its folds and its face)
  g.traverse(x => { if (x.isSprite || x.userData.dz || x.userData.iceShell || (x.isMesh && (x.material.map || x.material.blending === THREE.AdditiveBlending))) kill.push(x); else if (x.userData.line) { x.castShadow = false; } else if (x.isMesh) { x.material = stoneOf(x.material); x.castShadow = true; x.renderOrder = 0; x.userData.own = 0; x.userData.ownGeo = 0; } });       // (glows and textured planes are no part of a statue)
  for (const k of kill) k.parent.remove(k);
  o.updateWorldMatrix(true, false); o.matrixWorld.decompose(g.position, g.quaternion, g.scale); g.visible = true; const y0 = g.position.y; H.add(g);
  for (let i = 0; i < 6; i++) { const m = shared(new THREE.Mesh(FG.stone, mat)), a = i / 6 * TAU + 0.4, q = 0.13 + (i % 3) * 0.05; m.position.set(Math.cos(a) * R * 0.85, q * 0.5, Math.sin(a) * R * 0.85); m.scale.set(q * 1.3, q, q * 1.1); m.rotation.set(i * 1.3, i * 0.7, i * 2.1); m.castShadow = true; m.userData.rub = 1; H.add(m); }       // rubble at his feet
  let done = false, lx = g.position.x, lz = g.position.z;
  const brk = () => { if (done) return; done = true; H.visible = false; if (v.o === o) o.visible = true; if (!v.root.visible) return;
    shards3(lx, 0.9, lz, 16, '#c3c8d0', 3.6, 0.7); debris(lx, 0.5, lz, 16, '#8d9099', 3.6, 0.22, 0.65); smoke(lx, 0.5, lz, 7, '#a3a7af', 0.55, 0.7, 0.5); ring3(lx, lz, 0.2, R * 1.6, 0.3, '#d5dae2', 0.6, true); flash3(lx, 1, lz, 1.6, 0.16, '#e8ecf2'); };
  smoke(lx, 0.3, lz, 6, '#a3a7af', 0.5, 0.6, R * 0.6); ring3(lx, lz, R * 2.4, R * 0.7, 0.2, '#d5dae2', 0.85, true); flash3(lx, 1, lz, 1.8, 0.18, '#e8ecf2');
  decal3(GX.tex.crack, lx, lz, R * 1.7, dur + 0.7, '#1f160e', 0.75, { nb: 1, fin: 0.06, fout: 0.4, r0: R * 0.9, gk: 0.12 });
  const e = fxAdd(H, dur + 0.05, k => {
    if (done) return; if (V.views.get(tid) !== v || u.dead || v.o !== o) { brk(); return; }
    o.visible = false; H.visible = v.root.visible; const t = k * (dur + 0.05), left = dur - t, jit = left < 0.2 ? 0.045 * (1 - left / 0.2) : 0;
    lx = o.matrixWorld.elements[12]; lz = o.matrixWorld.elements[14]; g.position.set(lx + (Math.random() - .5) * jit, y0, lz + (Math.random() - .5) * jit);
    for (const m of H.children) if (m.userData.rub) { m.position.x += lx - (m.userData.x || lx); m.position.z += lz - (m.userData.z || lz); m.userData.x = lx; m.userData.z = lz; }
    mat.emissive.setScalar(t < 0.28 ? 0.5 * (1 - t / 0.28) : left < 0.2 ? 0.12 * (1 - left / 0.2) : 0);       // caught: a pale flash that sets grey; about to break: a faint glow in the cracks
  });
  e.mat = mat; for (const q of fm.values()) e.mat2 = q; later(dur, brk);
}
function latchFx(tid, c, dur) {       // a ward clinging to its catch: shards of its light circling closer and faster until it bursts
  const g = new THREE.Group(), ring = new THREE.Mesh(FG.ringThin, fxMat(c, 0.9)), bits = []; ring.position.y = 0.08; g.add(ring);
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(FG.oct, fxMat(i % 2 ? '#ffffff' : c, 0.95)); m.scale.set(0.07, 0.2, 0.07); g.add(m); bits.push(m); }
  fxAdd(g, dur, k => { const v = V.views.get(tid); g.visible = !!(v && v.u && !v.u.dead && v.root.visible); if (!g.visible) return; const u = v.u, t = V.t, r = (u.r * S3 + 1.1) * (1 - k * 0.75) + 0.25; g.position.set(u.x * S3, 0, u.y * S3); ring.scale.set(r, 1, r); ring.material.opacity = 0.5 + 0.5 * Math.sin(t * (10 + k * 30));
    bits.forEach((m, i) => { const a = t * (4 + k * 14) + i * HP2; m.position.set(Math.cos(a) * r, 0.9 + Math.sin(t * 6 + i) * 0.25, Math.sin(a) * r); m.rotation.set(0, -a, 0.35); }); });
}
function kmSync(v, u, n, t) {       // the marks over a marked unit's head: one or two small flames
  let g = v.kmG;
  if (!g) { if (!n) return; g = v.kmG = new THREE.Group(); for (const k of [-1, 1]) { const m = new THREE.Mesh(FG.oct, fxMat(u.km.c, 0.95)); m.scale.set(0.09, 0.2, 0.09); m.position.x = k * 0.16; g.add(m); } const h = halo(u.km.c, 0.7, 0.8); g.add(h); v.root.add(g); }
  g.visible = n > 0; if (!n) return;
  g.position.y = (v.top || 1.3) + 0.42 + Math.sin(t * 5) * 0.05; g.rotation.y = t * 3; g.children[1].visible = n > 1; g.children[0].position.x = n > 1 ? -0.16 : 0;
}
function sgSync(v, u, n, t) {       // Miel's stings in a unit: as many bees circling it as it has stings (a bright body in a small glow, to be seen on any ground)
  let g = v.sgG;
  if (!g) { if (!n) return; g = v.sgG = new THREE.Group(); for (let i = 0; i < STING_MAX; i++) { const b = new THREE.Group(), m = new THREE.Mesh(FG.oct, glowMat('#ffb21e')), tail = new THREE.Mesh(FG.oct, glowMat('#3a2408')); m.scale.set(0.12, 0.12, 0.18); tail.scale.set(0.1, 0.1, 0.12); tail.position.z = -0.14; b.add(m); b.add(tail); b.add(halo('#ffc23a', 0.85, 0.8)); g.add(b); } v.root.add(g); }
  g.visible = n > 0; if (!n) return;
  const r = (u.r || 30) * S3 + 0.42, y0 = (v.top || 1.3) * 0.7;
  for (let i = 0; i < g.children.length; i++) { const m = g.children[i]; m.visible = i < n; if (i >= n) continue; const a = t * 5.5 + i * (TAU / n); m.position.set(Math.cos(a) * r, y0 + Math.sin(t * 9 + i * 1.7) * 0.16, Math.sin(a) * r); m.rotation.y = -a; }
}
function text3(x, y, z, txt, c, big, dur) { if (FX.texts.length < 40) FX.texts.push({ x, y, z, t: 0, dur: dur || 0.85, txt, c, big: !!big, ox: (Math.random() - 0.5) * 30 }); }
function nearCam(sx, sy, pad) { const f = Math.max(1, V.dist / 16.3); return Math.abs(sx - V.cam.x) < 1080 * f + pad && sy - V.cam.y > -1180 * f - pad && sy - V.cam.y < 760 * f + pad; }

/* ---------- compound effects ---------- */
function quakeFx(x, z, r, c, pw) {      // heavy ground impact: cracks that linger, shock rings, rubble and dust
  pw = pw || 1; const rot = Math.random() * TAU;
  decal3(GX.tex.crack, x, z, r * 1.05, 2.6, '#1f160e', 0.85, { nb: 1, fin: 0.03, fout: 0.45, r0: r * 0.5, gk: 0.06, rot });
  decal3(GX.tex.crack, x, z, r * 1.03, 0.9, c, 0.95, { fin: 0.03, fout: 0.8, r0: r * 0.5, gk: 0.12, rot });
  disc3(x, z, r, r, 0.5, c, 0.2, true); ring3(x, z, r * 0.25, r * 1.03, 0.45, c, 0.9); ring3(x, z, r * 0.15, r * 0.82, 0.6, '#ffffff', 0.45, true);
  flash3(x, 0.4, z, r * 1.3, 0.22, c); debris(x, 0.1, z, Math.round(11 * pw), '#7a7468', r * 1.7 + 1, 0.2, 0.75); smoke(x, 0.1, z, Math.round(12 * pw), '#cfc6b0', Math.min(0.8, r * 0.28), 0.7, r * 0.75); sparks(x, 0.3, z, 12, c, r * 2.6, 0.16, 0.55, 1.2);
  motif3(FX.who, x, 0.2, z, Math.round(9 * pw), c, r * 1.6, 2.6); FX.shake = Math.max(FX.shake, 0.13 * pw);
}
function frostBurst(x, z, r, c) {      // a crown of ice that erupts and melts
  const g = new THREE.Group(), mat = crystalFx(lite(c || '#8fe6ff', 0.25)), n = 15;
  for (let i = 0; i < n; i++) { const inner = i >= 10, a = i / (inner ? 5 : 10) * TAU + Math.random() * 0.4, d = r * (inner ? 0.3 + Math.random() * 0.2 : 0.62 + Math.random() * 0.3), m = shared(new THREE.Mesh(FG.gemUp[i % 3], mat)); m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); m.rotation.set(Math.sin(a) * 0.3, a, -Math.cos(a) * 0.3); m.userData.h = (inner ? 1.0 : 0.55) + Math.random() * 0.6; g.add(m); }
  g.position.set(x, 0, z);
  const e = fxAdd(g, 1.3, k => { const up = k < 0.1 ? k / 0.1 : 1, f = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1; mat.opacity = 0.85 * f; for (const m of g.children) m.scale.set(0.15, m.userData.h * up, 0.15); });
  e.mat = mat;
}
function iceFall(x, z, hex) {      // a star of ice: a crystal dropped out of the sky, which shatters where it lands (Lyra's Starfall)
  const g = new THREE.Group(), core = shared(new THREE.Mesh(FG.oct, glowMat('#ffffff'))), shell = new THREE.Mesh(FG.oct, fxMat(lite(hex, 0.3), 0.75)), tl = new THREE.Mesh(FG.beam, fxMat(hex, 0.6));
  core.scale.set(0.06, 0.06, 0.3); shell.scale.set(0.13, 0.13, 0.46); g.add(core); g.add(shell); g.add(shared(halo(hex, 1.0, 0.85))); tl.scale.set(0.045, 0.045, 1.9); tl.position.z = -0.95; g.add(tl);
  const sx = x + 0.9, sy = 5.6, sz = z - 0.5; g.position.set(sx, sy, sz); g.lookAt(x, 0.1, z);
  fxAdd(g, 0.3, k => { g.position.set(lerp(sx, x, k), lerp(sy, 0.15, k), lerp(sz, z, k)); });
  later(0.3, () => { ring3(x, z, 0.08, 0.7, 0.3, hex, 0.9); flash3(x, 0.3, z, 1.3, 0.18, hex); sparks(x, 0.2, z, 4, '#ffffff', 2.2, 0.12, 0.4, 1.6);
    if (Math.random() < 0.55) shards3(x, 0.25, z, 3, lite(hex, 0.45), 2.0, 0.45); else FX.alpha.emit(x, 0.2, z, 0, 0.5, 0, 0.6, 0.25, 0.6, '#eef9ff', 0.5, -0.1, 1); });
}
/* Frozen: whoever Lyra roots is caught in ice. A skin of ice is laid over every part of them, a little proud of it, so that it moves
   with them (they can still strike and cast from inside it); they take the pale blue of the frost; ice crystals grow up round their
   legs on a ring of frost. It holds for as long as the root does, and breaks when it ends. A second root on someone already frozen
   only freshens it (one skin of ice at a time). */
const ICE_TINT = new THREE.Color();
function iceCoat(tid, c, dur) {
  const v = V.views.get(tid); if (!v || !v.o || !v.u || FX.list.length > 160) return;
  const u = v.u, x0 = u.x * S3, z0 = u.y * S3;
  if (v.iceC) { flash3(x0, 1.0, z0, 1.6, 0.18, c); shards3(x0, 1.0, z0, 5, lite(c, 0.5), 2.4, 0.4); return; }
  v.iceC = 1;
  const coat = new THREE.MeshToonMaterial({ color: lin(lite(c, 0.35)), emissive: lin(shade(c, -0.6)), transparent: true, opacity: 0, depthWrite: false }); coat.skinning = true;       // (ice is seen at its edges, and through its middle whoever is in it)
  coat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += objectNormal * 0.035;'); sh.fragmentShader = celInto(sh.fragmentShader).replace('#include <tonemapping_fragment>', 'float ie = 1.0 - max(dot(normalize(normal), normalize(vViewPosition)), 0.0); gl_FragColor.a *= 0.16 + 1.1 * pow(ie, 1.6); gl_FragColor.rgb += vec3(0.55, 0.65, 0.7) * smoothstep(0.72, 0.98, ie);\n#include <tonemapping_fragment>'); }; coat.customProgramCacheKey = () => 'icecoat';
  const parts = [], shells = []; if (v.kind === 'hero') v.o.traverse(x => { if (x.isMesh && x.userData.cm) parts.push(x); });
  for (const m of parts) { const q = m.isSkinnedMesh ? new THREE.SkinnedMesh(m.geometry, coat) : new THREE.Mesh(m.geometry, coat); q.renderOrder = 3; q.userData.iceShell = 1; m.add(q); if (m.isSkinnedMesh) { q.frustumCulled = false; q.bind(m.skeleton, m.bindMatrix); } shells.push(q); }
  const tint = v.kind === 'hero' && v.mat && v.mat.color, c0 = tint ? v.mat.color.clone() : null; ICE_TINT.copy(lin('#a9dcff'));
  const g = new THREE.Group(), cr = crystalFx(lite(c, 0.15)), gl = fxMat('#ffffff', 0.7), fl = new THREE.Mesh(FG.plane, fxMat(lite(c, 0.25), 0.7, { map: GX.tex.frost })), P = [], R = u.r * S3 * 0.55 + 0.2, N = 8;
  fl.position.y = 0.06; fl.scale.set(R * 3.6, 1, R * 3.6); g.add(fl);
  for (let i = 0; i < N; i++) { const m = shared(new THREE.Mesh(FG.gem, cr)), h = shared(new THREE.Mesh(FG.gem, gl)), a = i / N * TAU + Math.random() * 0.4, d = R * (0.55 + Math.random() * 0.45), ht = 0.3 + Math.random() * 0.35;
    m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d); m.rotation.set(Math.sin(a) * 0.35, a, -Math.cos(a) * 0.35); h.position.copy(m.position); h.rotation.copy(m.rotation); g.add(m); g.add(h); P.push({ m, h, ht, w: 0.09 + Math.random() * 0.06 }); }
  g.renderOrder = 4; let done = false, lx = x0, lz = z0; const life = dur + 4;
  const brk = (shatter) => { if (done) return; done = true; g.visible = false; for (const q of shells) if (q.parent) q.parent.remove(q); if (c0 && V.views.get(tid) === v) v.mat.color.copy(c0); v.iceC = 0;
    if (shatter) { shards3(lx, 1.0, lz, 16, lite(c, 0.45), 3.8, 0.65); shards3(lx, 0.4, lz, 8, '#ffffff', 2.6, 0.5); sparks(lx, 0.9, lz, 14, '#ffffff', 3.2, 0.13, 0.45, 1.2); ring3(lx, lz, 0.3, 1.6, 0.3, c, 0.75, true, 0.1); smoke(lx, 0.4, lz, 6, '#eaf8ff', 0.55, 0.6, 0.5); flash3(lx, 1, lz, 1.6, 0.16, '#eaf8ff'); if (UI.state === 'play') snd('ice', 0.35); } };
  flash3(x0, 1.0, z0, 2.0, 0.2, '#eaf8ff'); smoke(x0, 0.3, z0, 5, '#eaf8ff', 0.5, 0.6, 0.5); sparks(x0, 1.0, z0, 10, '#ffffff', 2.4, 0.12, 0.5, 1.4);
  const e = fxAdd(g, life, k => {
    if (done) return; const T = k * life;
    if (V.views.get(tid) !== v || u.dead) { brk(false); return; }
    if (k > 0.98 || (T > 0.2 && !(u.rootT > 0))) { brk(v.root.visible); return; }
    g.visible = v.root.visible; lx = u.x * S3; lz = u.y * S3; g.position.set(lx, 0, lz);
    const grip = easeOut(Math.min(1, T / 0.25)), left = u.rootT || 0, crack = left < 0.25 ? 1 - left / 0.25 : 0;
    coat.opacity = 0.80 * grip; coat.emissiveIntensity = 1 + 1.5 * crack * (0.5 + 0.5 * Math.sin(V.t * 40));
    if (c0) v.mat.color.copy(c0).lerp(ICE_TINT, 0.42 * grip);
    for (const p of P) { const hh = Math.max(0.001, p.ht * grip * 0.5); p.m.scale.set(p.w, hh, p.w); p.m.position.y = hh * 0.7; p.h.scale.set(p.w * 0.4, hh * 0.9, p.w * 0.4); p.h.position.y = hh * 0.7; }
    if (crack > 0) g.position.x += (Math.random() - .5) * 0.04 * crack;
    if (Math.random() < FX.dt * 10) FX.add.emit(lx + (Math.random() - .5) * 0.8, 0.2 + Math.random() * 1.6, lz + (Math.random() - .5) * 0.8, 0, 0.4, 0, 0.6, 0.09, 0.02, Math.random() < 0.5 ? '#ffffff' : c, 0.9, 0, 0);
  });
  e.mat = cr; e.mat2 = gl; later(life - 0.05, () => { coat.dispose(); });
}
function starFall(x, z, hex) {      // one falling star and its splash
  const g = new THREE.Group(), core = shared(new THREE.Mesh(FG.oct, glowMat('#ffffff'))), tl = new THREE.Mesh(FG.beam, fxMat(hex, 0.7));
  core.scale.set(0.11, 0.11, 0.28); g.add(core); g.add(shared(halo(hex, 1.1, 0.9))); tl.scale.set(0.05, 0.05, 1.7); tl.position.z = -0.85; g.add(tl);
  const sx = x + 1.1, sy = 5.4, sz = z - 0.6; g.position.set(sx, sy, sz); g.lookAt(x, 0.1, z);
  fxAdd(g, 0.3, k => { g.position.set(lerp(sx, x, k), lerp(sy, 0.1, k), lerp(sz, z, k)); });
  later(0.3, () => { ring3(x, z, 0.08, 0.62, 0.3, hex, 0.9); flash3(x, 0.3, z, 1.5, 0.2, hex); sparks(x, 0.2, z, 5, hex, 2.4, 0.13, 0.4, 1.6); });
}
function tossFx(x0, z0, x1, z1, dur) {      // the trap tumbling through the air
  const m = shared(new THREE.Mesh(FG.trap, GX.mat.trap)); m.renderOrder = 3;
  fxAdd(m, dur, k => { m.position.set(lerp(x0, x1, k), 0.95 * (1 - k) + 0.06 + Math.sin(k * Math.PI) * 1.5, lerp(z0, z1, k)); m.rotation.x = k * 9; m.rotation.z = k * 5; });
}
function snapFx(x, z, hex, dur) {      // jaws that snap shut and hold
  const g = new THREE.Group(), J = [];
  for (const k of [-1, 1]) { const j = shared(new THREE.Mesh(FG.jaw, GX.mat.trap)); j.castShadow = true; g.add(j); J.push([j, k]); }
  const gl = new THREE.Mesh(FG.ring, fxMat(hex, 0.9)); gl.scale.set(0.44, 1, 0.44); gl.position.y = 0.03; g.add(gl);
  g.position.set(x, 0.05, z);
  fxAdd(g, dur, k => { const c = easeOut(Math.min(1, k / 0.05)), f = k > 0.85 ? (1 - k) / 0.15 : 1; for (const [j, s] of J) j.rotation.x = s * (1.45 - 1.3 * c); g.scale.setScalar(1.35 * (0.3 + 0.7 * f)); gl.material.opacity = 0.9 * f; });
}
function bindFx(x, z, hex, dur) {      // rings of light that tighten around a rooted target
  const g = new THREE.Group(), mat = fxMat(hex, 0.9);
  for (let i = 0; i < 3; i++) { const m = shared(new THREE.Mesh(FG.ring, mat)); m.position.y = 0.45 + i * 0.5; m.rotation.set((i - 1) * 0.35, i * 2, (i % 2 ? 1 : -1) * 0.3); g.add(m); }
  g.position.set(x, 0, z); g.renderOrder = 4;
  const e = fxAdd(g, dur, k => { const q = 0.6 * (k < 0.12 ? 2.2 - 10 * k : 1); g.children.forEach((m, i) => { m.scale.set(q, 1, q); m.rotation.y += FX.dt * (i % 2 ? 4 : -4); }); mat.opacity = 0.9 * Math.min(1, (1 - k) / 0.2); });
  e.mat = mat;
}

/* a hunter's mark over a marked enemy: a small reticle turning above the head, gone the moment the mark is spent or overwritten */
function huntMark(tid, hid, c, dur, until) {
  const g = new THREE.Group(), ring = new THREE.Mesh(FG.ring, fxMat(c, 0.95)), dot = new THREE.Mesh(FG.oct, fxMat('#ffffff', 0.95)), gl = shared(halo(c, 0.8, 0.7));
  ring.scale.set(0.2, 1, 0.2); g.add(ring); dot.scale.set(0.045, 0.045, 0.045); g.add(dot); g.add(gl);
  for (let i = 0; i < 4; i++) { const m = shared(new THREE.Mesh(FG.plane, ring.material)); m.scale.set(0.15, 1, 0.035); m.position.set(Math.cos(i * HP2) * 0.3, 0, Math.sin(i * HP2) * 0.3); m.rotation.y = -i * HP2; g.add(m); }
  g.renderOrder = 4;
  fxAdd(g, dur, k => {
    const v = V.views.get(tid), u = v && v.u, on = !!(u && !u.dead && v.root.visible && u.om && u.om.by === hid && Math.abs(u.om.until - until) < 1e-6 && u.om.until > G.t);
    g.visible = on; if (!on) return;
    const t = V.t, s = k < 0.06 ? 2.4 - k / 0.06 * 1.4 : 1 + Math.sin(t * 7) * 0.06;
    g.position.set(u.x * S3, (v.top || 1.6) + 0.5 + Math.sin(t * 4) * 0.04, u.y * S3); g.rotation.y = t * 2.2; g.scale.setScalar(s); ring.material.opacity = 0.95 * Math.min(1, (1 - k) / 0.12);
  });
}
/* Death Mark on its hero: a ring turning over the head with three blades on it, one going dark with each fast attack spent, and a ring
   drawn tight round the feet. It lasts as long as the flurry does. */
function deathMark(tid, hid, c, dur) {
  const g = new THREE.Group(), top = new THREE.Group(), ring = new THREE.Mesh(FG.ring, fxMat(c, 0.9)), gl = shared(halo(c, 1.0, 0.55)), gr = new THREE.Mesh(FG.ring, fxMat(c, 0.75)), pips = [];
  ring.scale.set(0.36, 1, 0.36); top.add(ring); top.add(gl);
  for (let i = 0; i < FLURRY_N; i++) { const a = i / FLURRY_N * TAU, m = new THREE.Mesh(FG.oct, fxMat('#ffffff', 0.95)); m.scale.set(0.055, 0.15, 0.055); m.position.set(Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36); top.add(m); pips.push(m); }
  gr.renderOrder = 3; g.add(top); g.add(gr); g.renderOrder = 4;
  fxAdd(g, dur + 0.3, k => {
    const v = V.views.get(tid), u = v && v.u, hv = V.views.get(hid), f = hv && hv.u && hv.u.flurry, on = !!(u && !u.dead && v.root.visible && f && f.n > 0 && f.tgt && f.tgt.id === tid);
    g.visible = on; if (!on) return;
    const t = V.t, s = k < 0.05 ? 2.6 - k / 0.05 * 1.6 : 1 + Math.sin(t * 9) * 0.05;
    g.position.set(u.x * S3, 0, u.y * S3); top.position.y = (v.top || 1.6) + 0.55 + Math.sin(t * 4) * 0.04; top.rotation.y = -t * 3.2; top.scale.setScalar(s);
    gr.position.y = 0.07; const q = 0.62 + Math.sin(t * 9) * 0.04; gr.scale.set(q, 1, q); gr.material.opacity = 0.55 + 0.25 * Math.sin(t * 9);
    for (let i = 0; i < pips.length; i++) pips[i].material.opacity = i < f.n ? 0.95 : 0.1;
  });
}
/* the pod of a Bramble Snare clinging to its catch: roots claw up round the feet (held: only if the root took), vines tighten, and
   the pod overhead beats faster and faster until it bursts */
function brambleLatch(tid, c, dur, held) {
  const g = new THREE.Group(), vine = fxMat('#7ad04a', 0.85), wood = brushFx('#5d7034', FX_WOOD), R = [], T = [];
  for (let i = 0; i < 3; i++) { const m = shared(new THREE.Mesh(FG.ring, vine)); m.position.y = 0.35 + i * 0.5; m.rotation.set((i - 1) * 0.4, i * 2, (i % 2 ? 1 : -1) * 0.35); g.add(m); R.push(m); }
  if (held) for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.3, m = shared(new THREE.Mesh(FG.spike, wood)); m.position.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5); m.rotation.set(-Math.sin(a) * 0.55, 0, Math.cos(a) * 0.55); m.userData.h = 0.55 + (i % 3) * 0.16; m.castShadow = true; g.add(m); T.push(m); }
  const pod = new THREE.Mesh(FG.sphere, fxMat(c, 0.9)), core = shared(new THREE.Mesh(FG.sphere, glowMat('#39451f'))), gl = shared(halo(c, 1.3, 0.8)); g.add(pod); g.add(core); g.add(gl); g.renderOrder = 4;
  const e = fxAdd(g, dur, k => {
    const v = V.views.get(tid), u = v && v.u; g.visible = !!(u && !u.dead && v.root.visible); if (!g.visible) return;
    const t = k * dur, y = (v.top || 1.6) + 0.35, beat = 0.5 + 0.5 * Math.sin(t * (9 + k * 34)), q = (u.r * S3 + 0.55) * (1 - 0.45 * easeOut(Math.min(1, k * 2.2)));
    g.position.set(u.x * S3, 0, u.y * S3);
    R.forEach((m, i) => { m.scale.set(q, 1, q); m.rotation.y += FX.dt * (i % 2 ? 5 : -5); }); vine.opacity = 0.85 * Math.min(1, k / 0.08);
    for (const m of T) m.scale.set(0.07, Math.max(0.001, m.userData.h * easeOut(Math.min(1, k / 0.18))), 0.07);
    const ps = 0.13 + 0.05 * beat + 0.08 * k; pod.position.y = core.position.y = gl.position.y = y; pod.scale.setScalar(ps * 1.25); core.scale.setScalar(ps * 0.8); pod.material.opacity = 0.35 + 0.55 * beat; gl.scale.setScalar(0.9 + 1.2 * beat * (0.4 + k));
  });
  e.mat = wood; e.mat2 = vine;
}
function brambleBurst(x, z, r, c) {       // thorns out of the ground all round, leaves and splinters in the air
  spikes3(x, z, r * 0.78, 16, '#4d5f2c', 1.25, 1.1, { wood: 1, w: 0.12, lean: 0.95 }); spikes3(x, z, r * 0.45, 9, '#6f8a3a', 0.95, 0.95, { wood: 1, w: 0.1, lean: 0.75 }); spikes3(x, z, r * 0.16, 4, '#8fae4a', 0.7, 0.8, { w: 0.09, lean: 0.3 });
  ring3(x, z, r * 0.2, r * 1.04, 0.4, c, 1); ring3(x, z, r * 0.15, r * 0.75, 0.3, '#ffffff', 0.6, true); disc3(x, z, r * 0.3, r, 0.35, c, 0.22, true); flash3(x, 0.8, z, r * 1.9, 0.28, c);
  decal3(GX.tex.crack, x, z, r * 0.95, 1.5, '#1f2a12', 0.8, { nb: 1, fin: 0.03, fout: 0.5, r0: r * 0.4, gk: 0.08 }); sunburst3(x, z, r * 1.05, 12, c, 0.34, 0.12, 0.14);
  for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, v = 2 + Math.random() * 3.6; FX.alpha.emit(x, 0.5 + Math.random() * 0.6, z, Math.cos(a) * v, 1.6 + Math.random() * 2.6, Math.sin(a) * v, 0.6 + Math.random() * 0.5, 0.13, 0.05, i % 3 ? '#6f9a3a' : '#c9d86a', 0.95, 7, 1.2); }
  sparks(x, 0.7, z, 14, c, 4.4, 0.15, 0.5, 1.1); shake(0.18);
}
function plateBreak(x, y, z, soft) {       // a gold band comes off a turret: pieces flung out, coins of light, a ring where it sat
  shards3(x, y, z, soft ? 7 : 12, '#ffd766', soft ? 2.2 : 4.2, 0.9); debris(x, y, z, soft ? 4 : 8, '#dc9f28', soft ? 1.6 : 3, 0.2, 0.9);
  sparks(x, y, z, soft ? 8 : 16, '#fff3c8', soft ? 2 : 4.5, 0.15, 0.6, 1.2, 6); ring3(x, z, 0.5, soft ? 1.0 : 1.4, 0.35, '#ffd766', 0.9, true, y); flash3(x, y, z, soft ? 1.6 : 2.6, 0.2, '#ffe9a3');
  if (soft) smoke(x, y, z, 3, '#d8c9a0', 0.5, 0.7, 0.4); else { glint3(x, y + 0.2, z + 0.6, 1.5, 0.5, '#ffffff'); shake(0.08); }
}
function totemFx(e, x, z, c) {       // the totem wakes: light runs up its bearer, a ring runs out, and whatever was holding him breaks off in splinters
  ring3(x, z, 0.3, 2.7, 0.5, c, 1); ring3(x, z, 0.2, 1.8, 0.36, '#ffffff', 0.7, true); decal3(GX.tex.rune, x, z, 2.0, 0.9, c, 0.9, { spin: -3, r0: 0.6 });
  pillar3(x, z, 0.85, 4.4, 0.6, c, 0.55); flash3(x, 1.1, z, 3.6, 0.3, c); glint3(x, 2.4, z, 1.9, 0.45, '#ffffff'); sunburst3(x, z, 2.2, 8, c, 0.4, 0.14, 0.1);
  if (e.n) { shards3(x, 1.0, z, 6 + e.n * 4, '#a0ebff', 4.2, 0.7); ring3(x, z, 0.9, 0.3, 0.25, '#a0ebff', 0.8, true, 0.9); }
  shake(0.14); if (V.me && e.id === V.me.id) text3(x, 3.5, z, 'UNSHAKEN', c, true, 1.1);
}

/* ---------- one function per skill effect; c is the caster's skin colour for that skill ---------- */
/* Vance's fire. The game's lights add to what is behind them, so on pale ground they come out white; what burns of his has a body
   too, which does not. vnSmoke: the smoke his boiler makes (his skin's). vnFire: n gouts of fire about a point. fireBeam: a bar of it
   from one point to another (grow: the seconds its far end takes to get there; then it thins away over dur). charLine: the ground
   burnt black along a line. fireBurst: something of his goes off (a shell, a Cinder Zone): a ball of fire, a ring along the ground,
   burning bits thrown out, smoke, and a scorch. coalsTex, charTex: a bed of coals and the black round it, for what he leaves burning. */
function vnSmoke(h) { const L = h && h.look; return (L && L.smoke) || '#8a8580'; }
function vnFire(x, y, z, n, c, spread, up, size, life) {
  const deep = shade(c, -0.22);
  for (let i = 0; i < n; i++) { const q = Math.random() * TAU, d = Math.random() * spread; FX.add.emit(x + Math.cos(q) * d, y + 0.1 + Math.random() * 0.25, z + Math.sin(q) * d, Math.cos(q) * d * 1.3, up * (0.5 + Math.random() * 0.9), Math.sin(q) * d * 1.3, life * (0.8 + Math.random() * 0.6), size * (1.1 + Math.random() * 0.7), size * 0.35, i % 3 === 2 ? deep : c, 0.95, -0.3, 1.4, 1); }
  if (n > 5) FX.alpha.emit(x, y + 0.5, z, 0, up * 0.5, 0, life * 1.5, size * 0.9, size * 2.4, '#2c2422', 0.34, -0.2, 1, 1);
}
function fireBeam(x0, y0, z0, x1, y1, z1, w, dur, c, grow) {
  const len = Math.hypot(x1 - x0, y1 - y0, z1 - z0); if (len < 0.05) return;
  const g = new THREE.Group(), a = ray3(0, 0, 0, x1 - x0, y1 - y0, z1 - z0, w * 2.9, c, GX.tex.streak), b = ray3(0, 0, 0, x1 - x0, y1 - y0, z1 - z0, w * 0.8, lite(c, 0.3), GX.tex.band); g.add(a); g.add(b); g.position.set(x0, y0, z0); g.renderOrder = 4;
  const T = grow || 0, D = T + dur;
  fxAdd(g, D, k => { const tt = k * D, f = tt < T ? 1 : 1 - (tt - T) / dur; g.scale.setScalar(T > 0 ? Math.max(0.05, Math.min(1, tt / T)) : 1); a.material.opacity = Math.min(1, f * 1.4); b.material.opacity = f; });
}
function charLine(x0, z0, x1, z1, w, dur, op) {
  const len = Math.hypot(x1 - x0, z1 - z0); if (len < 0.05) return; op = op || 0.6;
  const m = flat(FG.plane, '#000000', op, (x0 + x1) / 2, 0.0565, (z0 + z1) / 2, { map: GX.tex.band, blending: THREE.NormalBlending }); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.scale.set(len, 1, w); m.renderOrder = 2;
  fxAdd(m, dur, k => { m.material.opacity = op * Math.min(1, (1 - k) / 0.5); });
}
function fireBurst(x, z, r, c, h, pw) {
  const hot = lite(c, 0.55); pw = pw || 1;
  flash3(x, 0.6, z, r * 2.0, 0.24, c); flash3(x, 0.6, z, r * 1.0, 0.14, hot); ring3(x, z, r * 0.2, r * 1.03, 0.4, c, 0.9); ring3(x, z, r * 0.1, r * 0.8, 0.5, hot, 0.3, true); disc3(x, z, r * 0.4, r, 0.45, c, 0.3, true);
  vnFire(x, 0.25, z, Math.round(10 * pw), c, r * 0.6, 2.2 + pw, r * 0.6 + 0.4, 0.5); later(0.1, () => vnFire(x, 0.6, z, Math.round(5 * pw), shade(c, -0.25), r * 0.4, 2.6 + pw, r * 0.5 + 0.35, 0.55));
  pillar3(x, z, r * 0.5, 1.6 + pw, 0.4, c, 0.5); sparks(x, 0.4, z, Math.round(14 * pw), c, r * 2.6 + 1, 0.16, 0.55, 1.6); sparks(x, 0.4, z, Math.round(6 * pw), hot, r * 1.6 + 1, 0.12, 0.4, 2.2);
  debris(x, 0.1, z, Math.round(7 * pw), '#5a5048', r * 1.6 + 1, 0.16, 0.7); later(0.16, () => smoke(x, 0.5, z, Math.round(7 * pw), '#3d3632', Math.min(0.9, r * 0.3 + 0.3), 1.0, r * 0.5)); scorch3(x, z, r * 0.95, 3);
}
function coalsTex() {
  return canvasTex(128, 128, g => { let s = 11; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 110; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * 56, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = 2.5 + rnd() * 9 * (1 - d / 80), q = g.createRadialGradient(x, y, 0, x, y, r);
      q.addColorStop(0, 'rgba(255,255,255,' + (0.6 + rnd() * 0.4).toFixed(2) + ')'); q.addColorStop(0.5, 'rgba(255,255,255,0.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } });
}
function charTex() {
  return canvasTex(128, 128, g => { let s = 5; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, q = g.createRadialGradient(64, 64, 0, 64, 64, 60);
    q.addColorStop(0, 'rgba(0,0,0,0.9)'); q.addColorStop(0.6, 'rgba(0,0,0,0.8)'); q.addColorStop(0.86, 'rgba(0,0,0,0.42)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 26; i++) { const a = rnd() * TAU, d = 44 + rnd() * 14, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, r = 4 + rnd() * 7, w = g.createRadialGradient(x, y, 0, x, y, r); w.addColorStop(0, 'rgba(0,0,0,0.6)'); w.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = w; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } });       // (a ragged edge to it)
}
/* Golgoth's rot. gRootClump: a knot of his roots up out of the ground and back into it, with a light in one of them (along the way
   Overgrowth goes: the shot's look, 'roots', puts one down every so far). gBind: roots up out of the ground round whoever Overgrowth
   holds, bent over them and wound about by two bands of his light, for as long as it holds. gCloud: a cloud of spores about the head of
   someone caught in a Spore Burst, who cannot see out of it. gRot: the rot of a Mycelial Onslaught in someone: a sick light at their
   feet, and it smoulders on them and drips off them, for as long as it eats at them. (Halos are shared: only their size is changed.) */
function gRootClump(x, z, bark, c, k) {
  k = k || 1; spikes3(x, z, 0.3 * k, 3, bark, 0.95 * k, 0.9, { wood: 1, w: 0.12 * k, lean: 0.5 }); spikes3(x, z, 0.1 * k, 1, c, 0.6 * k, 0.75, { glow: true, w: 0.05 * k, lean: 0.2 });
  debris(x, 0.05, z, 3, bark, 1.6, 0.11, 0.5); if (Math.random() < 0.5) FX.alpha.emit(x, 0.15, z, 0, 0.6, 0, 0.7, 0.25, 0.6, '#6b5a44', 0.35, -0.1, 1);
}
function gBind(tid, bark, c, dur) {
  const g = new THREE.Group(), wood = brushFx(shade(bark, 0.12), FX_WOOD), vine = fxMat(c, 0.85), P = [], R = [];
  for (let i = 0; i < 6; i++) {       // (each root: a pivot at its foot, leaning in toward the one held; the thick of it; and a second pivot at the top of that, bending the thin of it further in)
    const a = i / 6 * TAU + 0.3, p = new THREE.Group(), lo = shared(new THREE.Mesh(FG.spike, wood)), q = new THREE.Group(), hi = shared(new THREE.Mesh(FG.spike, wood));
    p.rotation.set(0, -a, 0.22 + (i % 2) * 0.1); q.rotation.z = 0.75 + (i % 3) * 0.15; p.add(lo); p.add(q); q.add(hi); lo.castShadow = hi.castShadow = true; g.add(p);
    P.push({ a, p, lo, q, hi, h: 0.75 + (i % 3) * 0.18, d: 0.5 + (i % 2) * 0.12 });
  }
  for (let i = 0; i < 2; i++) { const m = shared(new THREE.Mesh(FG.ring, vine)); m.position.y = 0.55 + i * 0.45; m.rotation.set((i ? 1 : -1) * 0.25, i * 2, (i ? -1 : 1) * 0.2); g.add(m); R.push(m); }
  g.renderOrder = 4;
  const e = fxAdd(g, dur, k => {
    const v = V.views.get(tid), u = v && v.u; g.visible = !!(u && !u.dead && v.root.visible); if (!g.visible) return;
    const t = k * dur, s = easeOut(Math.min(1, t / 0.16)) * Math.min(1, (dur - t) / 0.22), rr = u.r * S3;
    g.position.set(u.x * S3, 0, u.y * S3);
    for (const b of P) { const d = rr + b.d * (1.15 - 0.15 * s); b.p.position.set(Math.cos(b.a) * d, 0, Math.sin(b.a) * d); b.lo.scale.set(0.1, Math.max(0.001, b.h * s), 0.1); b.q.position.y = b.h * s * 0.72; b.hi.scale.set(0.06, Math.max(0.001, 0.5 * s), 0.06); }
    R.forEach((m, i) => { const q = (rr + 0.42) * (1.5 - 0.5 * easeOut(Math.min(1, t / 0.3))); m.scale.set(q, 1, q); m.rotation.y += FX.dt * (i ? 3 : -3); m.visible = s > 0.5; }); vine.opacity = 0.85 * Math.min(1, (dur - t) / 0.22);
  });
  e.mat = wood; e.mat2 = vine;
}
function gCloud(tid, sp, dur) {
  const g = new THREE.Group(), gl = shared(halo(sp, 1.6, 0.35)); g.add(gl);
  fxAdd(g, dur, k => {
    const v = V.views.get(tid), u = v && v.u, on = !!(u && !u.dead && v.root.visible); g.visible = on; if (!on) return;
    const x = v.root.position.x, y = v.root.position.y + (v.top || 1.7) - 0.35, z = v.root.position.z, f = Math.min(1, (1 - k) * dur / 0.3), rnd = Math.random;
    gl.position.set(x, y, z); gl.scale.setScalar(1.6 * f);
    if (rnd() < FX.dt * 26) { const a = rnd() * TAU, d = 0.25 + rnd() * 0.35; FX.alpha.emit(x + Math.cos(a) * d, y + (rnd() - .5) * 0.4, z + Math.sin(a) * d, -Math.sin(a) * 0.7, 0.05, Math.cos(a) * 0.7, 0.7, 0.34, 0.66, rnd() < 0.5 ? '#2f3f22' : '#4f6a34', 0.62 * f, -0.05, 1.5); }       // the cloud, going round their head
    if (rnd() < FX.dt * 14) { const a = rnd() * TAU, d = rnd() * 0.5; FX.add.emit(x + Math.cos(a) * d, y + (rnd() - .5) * 0.5, z + Math.sin(a) * d, -Math.sin(a) * 0.9, 0.1, Math.cos(a) * 0.9, 0.5, 0.09, 0.03, sp, 0.9 * f, 0, 1); }       // and the spores in it
  });
}
function gRot(tid, c, sp, dur) {
  const g = new THREE.Group(), ring = new THREE.Mesh(FG.ringThin, fxMat(c, 0.7)), pool = new THREE.Mesh(FG.plane, fxMat(c, 0.3, { map: GX.tex.glow }));
  ring.position.y = 0.065; pool.position.y = 0.06; g.add(pool); g.add(ring); g.renderOrder = 3;
  fxAdd(g, dur, k => {
    const v = V.views.get(tid), u = v && v.u, on = !!(u && !u.dead && v.root.visible); g.visible = on; if (!on) return;
    const t = k * dur, x = u.x * S3, z = u.y * S3, f = Math.min(1, t / 0.15) * Math.min(1, (dur - t) / 0.4), rr = u.r * S3 + 0.3, b = 0.5 + 0.5 * Math.sin(t * 9), top = (v.top || 1.7) * 0.8, y0 = v.root.position.y, rnd = Math.random;
    g.position.set(x, 0, z); ring.scale.set(rr * (1 + 0.06 * b), 1, rr * (1 + 0.06 * b)); ring.material.opacity = (0.45 + 0.3 * b) * f; pool.scale.set(rr * 2.6, 1, rr * 2.6); pool.material.opacity = (0.2 + 0.1 * b) * f;
    if (rnd() < FX.dt * 22) { const a = rnd() * TAU, d = rnd() * rr * 0.8; FX.add.emit(x + Math.cos(a) * d, y0 + 0.2 + rnd() * top, z + Math.sin(a) * d, 0, 0.7 + rnd() * 0.8, 0, 0.6, 0.12, 0.03, rnd() < 0.35 ? sp : c, 0.9 * f, -0.2, 0.5); }       // it smoulders on them
    if (rnd() < FX.dt * 10) { const a = rnd() * TAU, d = rnd() * rr * 0.6; FX.alpha.emit(x + Math.cos(a) * d, y0 + 0.4 + rnd() * top * 0.8, z + Math.sin(a) * d, 0, -0.2, 0, 0.5, 0.1, 0.05, '#3b2a12', 0.75 * f, 6, 0.5); }       // and drips off them
  });
}
/* ---------- Zarek, the Fulgurite Conduit: lightning, cyan and gold by turns; brass; glass ----------
   zkC: a colour of his look (bolt, bolt2, brass, brass2, crys, core), whatever skin he wears. zkZig: a line of lightning of n
   jagged pieces (a white thread down each), and zkLay lays it out afresh between two points; it is laid out again every few
   hundredths of a second, so that it crawls (the pieces are turned by quaternion, so it may sit in a group that has been moved). */
const zkC = (h, k, d) => hvL(h, k, d), _zkZ = new THREE.Vector3(0, 0, 1), _zkD = new THREE.Vector3();
function zkLam(hex) { const k = 'zkl' + hex; return GX.mat[k] || (GX.mat[k] = brushFx(hex, FX_IRON)); }
function zkTor() { return FG.ztor || (FG.ztor = new THREE.TorusGeometry(1, 0.2, 5, 14).rotateX(HP2)); }
function zkZig(g, n, hex, op) {
  const mat = fxMat(hex, op == null ? 0.9 : op), core = fxMat('#ffffff', 1), S = [];
  for (let i = 0; i < n; i++) { const a = new THREE.Mesh(FG.beam, mat), b = new THREE.Mesh(FG.beam, core); a.renderOrder = 4; b.renderOrder = 5; g.add(a); g.add(b); S.push(a, b); }
  return { S, mat, core };
}
function zkLay(Z, ax, ay, az, bx, by, bz, w, jag) {
  const S = Z.S, n = S.length / 2, j = (jag == null ? 0.14 : jag) * Math.hypot(bx - ax, by - ay, bz - az); let px = ax, py = ay, pz = az;
  for (let i = 1; i <= n; i++) {
    const t = i / n, last = i === n, qx = last ? bx : lerp(ax, bx, t) + (Math.random() - .5) * j, qy = last ? by : Math.max(0.04, lerp(ay, by, t) + (Math.random() - .5) * j), qz = last ? bz : lerp(az, bz, t) + (Math.random() - .5) * j, d = Math.hypot(qx - px, qy - py, qz - pz) || 0.001;
    _zkD.set((qx - px) / d, (qy - py) / d, (qz - pz) / d);
    for (let k = 0; k < 2; k++) { const m = S[(i - 1) * 2 + k], ws = k ? w * 0.38 : w; m.position.set((px + qx) / 2, (py + qy) / 2, (pz + qz) / 2); m.quaternion.setFromUnitVectors(_zkZ, _zkD); m.scale.set(ws, ws, d); }
    px = qx; py = qy; pz = qz;
  }
}
/* the brass of him, as things in the world: o.add(geometry, material, sx, sy, sz, y) */
function zkBits(g) { return (geo, mat, sx, sy, sz, y) => { const m = shared(new THREE.Mesh(geo, mat)); m.scale.set(sx, sy, sz); m.position.y = y; m.castShadow = true; g.add(m); return m; }; }
/* the open coil of copper wound round a Grounding Rod: a helix six turns high, 0.36 tall and 0.075 out from the shaft (made once) */
function zkHelix() {
  if (FG.zhx) return FG.zhx; const C = new THREE.Curve(); C.getPoint = (t, o) => (o || new THREE.Vector3()).set(Math.cos(t * TAU * 6) * 0.075, t * 0.36, Math.sin(t * TAU * 6) * 0.075);
  return (FG.zhx = new THREE.TubeGeometry(C, 144, 0.012, 5, false));
}
/* a Grounding Rod (Voltage Tether, and the four of a Cataclysm), as he draws it: a long slim shaft of brass, a spike at its foot driven
   into the ground, two dark bands on it; at its upper third an open coil of copper wound round it with his light alive inside; a collar
   above and below the coil, a neck, a round brass knob at the top with a little finial, and a light at the knob */
function zkRod(L, c) {
  const g = new THREE.Group(), br = zkLam(L.brass || '#b07838'), bd = zkLam(L.brass2 || '#6a4320'), cu = zkLam(shade(L.brass || '#b07838', 0.18)), add = zkBits(g), T = zkTor();
  add(FG.sphere, bd, 0.1, 0.035, 0.1, 0.01); add(FG.spike, bd, 0.05, 0.12, 0.05, -0.02);
  add(FG.cyl, br, 0.026, 1.12, 0.026, 0); add(FG.cyl, bd, 0.034, 0.03, 0.034, 0.2); add(FG.cyl, bd, 0.034, 0.03, 0.034, 0.5);
  add(FG.cyl, br, 0.05, 0.035, 0.05, 0.66); add(T, br, 0.05, 0.05, 0.05, 0.665); add(FG.cyl, br, 0.05, 0.035, 0.05, 1.06); add(T, br, 0.05, 0.05, 0.05, 1.095);
  const crys = new THREE.Mesh(FG.cyl, fxMat(c, 0.6)); crys.scale.set(0.042, 0.36, 0.042); crys.position.y = 0.7; crys.renderOrder = 4; g.add(crys);
  const hx = shared(new THREE.Mesh(zkHelix(), cu)); hx.position.y = 0.7; hx.castShadow = true; g.add(hx);
  add(FG.cyl, bd, 0.02, 0.1, 0.02, 1.1); add(T, bd, 0.045, 0.045, 0.045, 1.17);
  const top = add(FG.sphere, br, 0.072, 0.072, 0.072, 1.25); add(FG.spike, br, 0.02, 0.1, 0.02, 1.31);
  const gl = shared(halo(c, 1.0, 0.8)); gl.position.y = 1.26; g.add(gl);
  return { g, top, gl, crys, h: 1.26 };
}
/* a Fulgurite Spire (Grounding Spire), as he draws it: stood on its pommel in the ground; a short shaft of dark brass, banded; a grip of
   brass rings with his light between them; a flared collar with four claws; and the great part of it the blade, a long spearhead of
   pale lightning-glass with a golden core */
function zkSpire(L, c) {
  const g = new THREE.Group(), br = zkLam(L.brass || '#b07838'), bd = zkLam(L.brass2 || '#6a4320'), T = zkTor(), add = zkBits(g), cr = L.crys || '#c4f6ff';
  add(FG.sphere, br, 0.065, 0.065, 0.065, 0.04); add(FG.cyl, bd, 0.034, 0.34, 0.034, 0.04); add(FG.cyl, br, 0.04, 0.025, 0.04, 0.14); add(FG.cyl, br, 0.04, 0.025, 0.04, 0.27);
  add(FG.cyl, glowMat(c), 0.046, 0.2, 0.046, 0.37); for (let i = 0; i < 3; i++) add(T, br, 0.06, 0.06, 0.06, 0.39 + i * 0.08);
  add(FG.cyl, br, 0.062, 0.05, 0.062, 0.58); add(T, bd, 0.085, 0.085, 0.085, 0.635);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4, m = add(FG.spike, br, 0.022, 0.16, 0.022, 0.63); m.position.set(Math.cos(a) * 0.07, 0.63, Math.sin(a) * 0.07); m.rotation.set(Math.sin(a) * -0.3, 0, Math.cos(a) * 0.3); }
  const crys = new THREE.Mesh(FG.oct, fxMat(cr, 0.6)), core = shared(new THREE.Mesh(FG.oct, glowMat(L.core || '#ffd25a'))), edge = shared(new THREE.Mesh(FG.oct, glowMat('#ffffff')));
  crys.scale.set(0.16, 0.44, 0.16); crys.position.y = 1.1; core.scale.set(0.055, 0.34, 0.055); core.position.y = 1.06; edge.scale.set(0.014, 0.42, 0.17); edge.position.y = 1.1; crys.renderOrder = 4; g.add(core); g.add(edge); g.add(crys);
  const gl = shared(halo(c, 1.5, 0.75)); gl.position.y = 1.1; g.add(gl);
  return { g, crys, gl, h: 1.45 };
}
/* Ionic Charge on somebody: two motes of his light going round them at the chest and a ring at their feet, lightning crawling over
   them now and then (more while they are in his circuit), for as long as the charge is on them */
function zkIon(tid, c, c2, by) {
  const v0 = V.views.get(tid); if (!v0 || v0.zkIon || FX.list.length > 170) return; v0.zkIon = 1;
  const g = new THREE.Group(), m1 = shared(new THREE.Mesh(FG.oct, glowMat(c))), m2 = shared(new THREE.Mesh(FG.oct, glowMat(c2))), gl = shared(halo(c, 0.8, 0.55)), ring = new THREE.Mesh(FG.ringThin, fxMat(c, 0.5));
  const ring2 = new THREE.Mesh(FG.ring, fxMat(c2, 0.6)); ring2.position.y = 0.066; m1.scale.set(0.06, 0.11, 0.06); m2.scale.set(0.06, 0.11, 0.06); ring.position.y = 0.07; g.add(m1); g.add(m2); g.add(gl); g.add(ring); g.add(ring2); g.renderOrder = 4; let T = 0;
  fxAdd(g, 900, (k, E) => {
    const v = V.views.get(tid), u = v && v.u; T += FX.dt;
    if (v !== v0 || !u || u.dead || !(u.ion && u.ion.by === by && u.ion.until > G.t)) { v0.zkIon = 0; g.visible = false; E.t = E.dur; return; }
    g.visible = v.root.visible; if (!g.visible) return;
    const p = v.root.position, top = v.top || 1.7, rr = u.r * S3 * 0.8 + 0.28, f = Math.min(1, T / 0.15) * Math.min(1, (u.ion.until - G.t) / 0.4), live = u.ion.live > G.t, q = T * 6, y = top * 0.6;
    g.position.copy(p); m1.position.set(Math.cos(q) * rr, y + Math.sin(T * 3) * 0.1, Math.sin(q) * rr); m2.position.set(-Math.cos(q) * rr, y - Math.sin(T * 3) * 0.1, -Math.sin(q) * rr); gl.position.y = y; gl.scale.setScalar(0.8 * f);
    m1.visible = m2.visible = f > 0.25; ring.scale.set(rr, 1, rr); ring.material.opacity = (live ? 0.85 : 0.5) * f; { const q2 = rr * (0.92 + 0.06 * Math.sin(T * 8)); ring2.scale.set(q2, 1, q2); ring2.material.opacity = (live ? 0.75 : 0.35) * f; ring2.rotation.y = T * 2; }
    if (Math.random() < FX.dt * (live ? 8 : 2.5) && FX.list.length < 170) { const a1 = Math.random() * TAU, a2 = a1 + 1 + Math.random() * 2; bolt3(p.x + Math.cos(a1) * rr, p.y + 0.3 + Math.random() * top * 0.7, p.z + Math.sin(a1) * rr, p.x + Math.cos(a2) * rr, p.y + 0.3 + Math.random() * top * 0.7, p.z + Math.sin(a2) * rr, Math.random() < 0.5 ? c : c2, 0.022, 0.12, 0.35, 3); }
  });
}
/* One link of the Ionic Circuit: lightning between two units, cyan with gold twisted about it, laid out afresh many times a second
   between where they are now. A link that is there already is only kept on (it is sent again every half second while it holds). */
function zkLink(ia, ib, c, c2, dur, amp) {
  const key = ia < ib ? ia + ':' + ib : ib + ':' + ia, M = FX.zkl || (FX.zkl = new Map()), old = M.get(key);
  if (old && Math.abs(V.t - old.seen) < 0.25) { old.until = V.t + dur; old.amp = amp; return; }
  if (FX.list.length > 170) return;
  const g = new THREE.Group(), Z1 = zkZig(g, 7, c, 0.9), Z2 = zkZig(g, 7, c2, 0.8), Z3 = zkZig(g, 5, c2, 0.7), H1 = shared(halo(c, 1.2, 0.7)), H2 = shared(halo(c2, 1.0, 0.7)), s = { until: V.t + dur, amp, seen: V.t }; g.add(H1); g.add(H2); M.set(key, s); let acc = 9, T = 0;
  fxAdd(g, 900, (k, E) => {
    s.seen = V.t; T += FX.dt; const va = V.views.get(ia), vb = V.views.get(ib), ua = va && va.u, ub = vb && vb.u;
    if (!ua || !ub || ua.dead || ub.dead || V.t > s.until) { if (M.get(key) === s) M.delete(key); g.visible = false; E.t = E.dur; return; }
    g.visible = va.root.visible && vb.root.visible; if (!g.visible) return;
    acc += FX.dt; if (acc < 0.045) return; acc = 0;
    const pa = va.root.position, pb = vb.root.position, ya = pa.y + (va.top || 1.7) * 0.55, yb = pb.y + (vb.top || 1.7) * 0.55, w = s.amp ? 0.12 : 0.085, f = Math.min(1, T / 0.08);
    zkLay(Z1, pa.x, ya, pa.z, pb.x, yb, pb.z, w, 0.15); zkLay(Z2, pa.x, ya, pa.z, pb.x, yb, pb.z, w * 0.75, 0.26); zkLay(Z3, pa.x, ya, pa.z, pb.x, yb, pb.z, w * 0.5, 0.34);
    Z1.mat.opacity = (0.75 + 0.25 * Math.random()) * f; Z2.mat.opacity = (0.6 + 0.4 * Math.random()) * f; Z3.mat.opacity = (0.4 + 0.4 * Math.random()) * f; Z1.core.opacity = Z2.core.opacity = Z3.core.opacity = (s.amp ? 1 : 0.85) * f;
    H1.position.set(pa.x, ya, pa.z); H2.position.set(pb.x, yb, pb.z); H1.scale.setScalar((1.0 + 0.4 * Math.random()) * f); H2.scale.setScalar((1.0 + 0.4 * Math.random()) * f);
    if (Math.random() < 0.25) { const q = Math.random() < 0.5 ? pa : pb; FX.add.emit(q.x, (q === pa ? ya : yb), q.z, (Math.random() - .5) * 2, Math.random() * 1.5, (Math.random() - .5) * 2, 0.25, 0.08, 0.02, Math.random() < 0.5 ? '#ffffff' : c2, 0.95, 2, 1); }
  });
}
/* lightning crawling over somebody held by it (rooted by a tether, stunned by a Cataclysm), for as long as they are held */
function zkCrackle(tid, c, c2, dur, big) {
  const g = new THREE.Group(), gl = shared(halo(c, big ? 2.0 : 1.4, 0.6)); g.add(gl);
  fxAdd(g, dur, k => {
    const v = V.views.get(tid), u = v && v.u, on = !!(u && !u.dead && v.root.visible); g.visible = on; if (!on) return;
    const p = v.root.position, top = v.top || 1.7, rr = u.r * S3 * 0.75 + 0.15, f = Math.min(1, (1 - k) * dur / 0.25); gl.position.set(p.x, p.y + top * 0.5, p.z); gl.scale.setScalar((big ? 2 : 1.4) * f * (0.8 + 0.2 * Math.random()));
    if (Math.random() < FX.dt * (big ? 18 : 10) && FX.list.length < 170) { const a1 = Math.random() * TAU, a2 = a1 + 0.8 + Math.random() * 2.5; bolt3(p.x + Math.cos(a1) * rr, p.y + 0.1 + Math.random() * top * 0.9, p.z + Math.sin(a1) * rr, p.x + Math.cos(a2) * rr, p.y + 0.1 + Math.random() * top * 0.9, p.z + Math.sin(a2) * rr, Math.random() < 0.5 ? c : c2, big ? 0.036 : 0.028, 0.1, 0.4, 3); }
  });
}
/* What each hero's skills are made of, besides their own shapes: thrown up where they are cast and where they land (motif3), so that whose skill it was can be told
   from what it leaves in the air. */
const MOTIF = { kaela: 'fire', bram: 'light', thorn: 'leaf', rook: 'stone', vex: 'dark', tavi: 'sand', kiri: 'dark', lyra: 'ice', zephyr: 'wind', orin: 'leaf', mira: 'sand', sera: 'light', miel: 'honey', hesta: 'sound', sorrel: 'gun', halvar: 'fire', odile: 'petal', senka: 'dark', zephyrus: 'wind', caelen: 'glass', sari: 'sand', hana: 'paper', vance: 'gun', golgoth: 'leaf', zarek: 'bolt', nerith: 'water', sable: 'feather', ravel: 'thread' };
function motif3(who, x, y, z, n, c, out, up) {       // n: how many pieces; out, up: how fast they fly, to the sides and up
  const K = MOTIF[who]; if (!K || FX.list.length > 120) return; n = Math.max(1, Math.round(n * (V.q === 0 ? 0.6 : 1))); const hot = lite(c, 0.45), deep = shade(c, -0.3), R = () => Math.random() - .5;
  const fly = (S, k, hex, s0, s1, life, a, grav, drag, kd) => { for (let i = 0; i < k; i++) { const q = Math.random() * TAU, v = out * (0.35 + Math.random() * 0.75); S.emit(x + Math.cos(q) * 0.2, y + R() * 0.3, z + Math.sin(q) * 0.2, Math.cos(q) * v, up * (0.4 + Math.random() * 0.9), Math.sin(q) * v, life * (0.7 + Math.random() * 0.6), s0 * (0.7 + Math.random() * 0.6), s1, typeof hex === 'string' ? hex : hex[i % hex.length], a, grav, drag, kd); } };
  switch (K) {
    case 'fire': fly(FX.add, n, [c, hot, deep], 0.5, 0.12, 0.5, 0.95, -1.2, 2.2, 1); fly(FX.add, n, hot, 0.12, 0.03, 0.7, 1, 2, 1, 0); break;
    case 'light': fly(FX.add, n, [c, '#fff2c4', hot], 0.2, 0.04, 0.8, 1, -0.6, 2, 0); glint3(x + R() * 0.8, y + 0.7, z + R() * 0.8, 1.0, 0.4, hot); break;
    case 'leaf': petals3(x, y, z, n, 0.8, '#5f9a3c', '#9ccf52', out, up > 2); fly(FX.add, n >> 1, c, 0.16, 0.03, 0.6, 1, 0.5, 2, 0); break;
    case 'stone': fly(FX.alpha, n, ['#8d8474', '#6f675a', '#a79c88'], 0.2, 0.12, 0.7, 1, 13, 0.4, 0); fly(FX.alpha, n >> 1, '#b9ab90', 0.4, 0.95, 0.6, 0.55, -0.2, 2, 1); fly(FX.add, n >> 1, c, 0.12, 0.02, 0.5, 1, 6, 1, 0); break;
    case 'dark': fly(FX.alpha, n >> 1, ['#1b1028', '#2a1740'], 0.45, 1.0, 0.65, 0.72, -0.6, 2, 1); fly(FX.add, n, [c, deep], 0.42, 0.1, 0.5, 0.9, -1.4, 2.4, 1); break;
    case 'ice': shards3(x, y, z, Math.min(9, n), hot, out * 1.1, 0.5); fly(FX.add, n, ['#e8fbff', c], 0.15, 0.03, 0.7, 1, 1.5, 2, 0); fly(FX.alpha, n >> 1, '#cfeefa', 0.35, 0.9, 0.7, 0.4, -0.1, 2, 1); break;
    case 'wind': fly(FX.alpha, n >> 1, '#e4f4ee', 0.4, 1.1, 0.5, 0.42, -0.4, 2.5, 1); fly(FX.add, n, [c, hot], 0.15, 0.03, 0.5, 1, 0, 2, 0); sweep3(x, z, Math.random() * TAU, 1.5, 0.9 + out * 0.12, Math.random() < 0.5 ? 1 : -1, 0.34, hot, { y: y + 0.1, op: 0.6 }); break;
    case 'sand': fly(FX.alpha, n >> 1, '#d9bd84', 0.4, 1.0, 0.6, 0.5, -0.1, 2.4, 1); fly(FX.add, n, [c, '#ffe6a0'], 0.13, 0.03, 0.7, 1, 2.5, 1.4, 0); break;
    case 'honey': fly(FX.add, n, ['#ffc23a', '#ffe08a', c], 0.2, 0.07, 0.8, 1, 6, 1, 0); fly(FX.alpha, n >> 1, '#e8a527', 0.17, 0.1, 0.8, 0.95, 9, 0.6, 0); break;
    case 'water': decal3(GX.tex.splash, x, z, 0.5 + out * 0.2, 0.55, c, 0.9, { r0: 0.3, gk: 0.7, fin: 0.05, fout: 0.6 }); fly(FX.add, n * 2, ['#e6fdff', c, hot], 0.15, 0.05, 0.65, 1, 9, 0.6, 0); break;
    case 'petal': petals3(x, y, z, n, 0.9, '#ffd0e4', '#ff8fc0', out, up > 2); fly(FX.add, n >> 1, c, 0.14, 0.03, 0.6, 1, 0.5, 2, 0); break;
    case 'thread': fly(FX.add, n, [c, hot, '#e9ffd0'], 0.16, 0.03, 0.75, 1, -0.4, 1.8, 0); for (let i = 0; i < Math.min(3, n >> 1); i++) { const q = Math.random() * TAU, d = out * 0.3; bolt3(x, y, z, x + Math.cos(q) * d, y + 0.5 + Math.random() * 0.7, z + Math.sin(q) * d, c, 0.025, 0.28, 0.12, 5); } break;       // Ravel: loose ends of it
    case 'feather': petals3(x, y, z, n, 0.9, '#ffd76a', '#b98328', out, up > 2); fly(FX.add, n, ['#fff0b8', c], 0.14, 0.03, 0.55, 1, 3, 1.4, 0); break;
    case 'paper': petals3(x, y, z, n, 0.9, '#fff6e4', '#e2402f', out, up > 2); fly(FX.add, n >> 1, c, 0.15, 0.03, 0.5, 1, 1, 2, 0); break;
    case 'bolt': for (let i = 0; i < Math.min(4, 1 + (n >> 2)); i++) { const q = Math.random() * TAU, d = 0.5 + out * 0.16; bolt3(x, y, z, x + Math.cos(q) * d, Math.max(0.05, y + R() * d), z + Math.sin(q) * d, i % 2 ? hot : c, 0.03, 0.18, 0.35, 4); } fly(FX.add, n, [c, '#ffffff'], 0.14, 0.02, 0.4, 1, 3, 1, 0); break;
    case 'glass': shards3(x, y, z, Math.min(8, n), GLASS_D[(Math.random() * 5) | 0], out * 1.2, 0.55); fly(FX.add, n, GLASS_D, 0.15, 0.03, 0.7, 1, 2, 1.6, 0); break;
    case 'sound': for (let i = 0; i < 2; i++) later(i * 0.07, () => ring3(x, z, 0.3, 0.8 + out * 0.18, 0.32, c, 0.8, true, y * 0.6)); fly(FX.alpha, n >> 1, '#d8c09a', 0.35, 0.8, 0.5, 0.45, 0, 2.4, 1); fly(FX.add, n >> 1, hot, 0.13, 0.03, 0.5, 1, 3, 1, 0); break;
    case 'gun': fly(FX.alpha, n >> 1, ['#4a4440', '#6d655e'], 0.35, 0.95, 0.7, 0.55, -0.4, 2, 1); fly(FX.add, n >> 1, c, 0.42, 0.1, 0.3, 1, -0.5, 2, 1); fly(FX.add, n, ['#ffd98a', c], 0.12, 0.03, 0.5, 1, 6, 1, 0); break;
  }
}
const SKFX = {
  /* battle spells */
  spF(e, x, z, c) { const x0 = e.x0 * S3, z0 = e.y0 * S3; flash3(x0, 1, z0, 2.2, 0.3, c); smoke(x0, 0.3, z0, 5, '#fff3c8', 0.5, 0.5, 0.3); ring3(x0, z0, 0.9, 0.15, 0.3, c, 0.8, true);
    streak3(x0, z0, x, z, 0.7, 0.35, c, 0.9, 0.7); flash3(x, 1, z, 3, 0.35, c); ring3(x, z, 0.2, 1.3, 0.4, c, 0.9); sparks(x, 0.8, z, 12, c, 3, 0.15, 0.5, 1.2);
    for (let i = 0; i < 3; i++) glint3(x + (Math.random() - .5) * 1.2, 0.6 + Math.random() * 1.4, z + (Math.random() - .5) * 1.2, 0.9, 0.4 + i * 0.1, '#ffffff'); },
  spS(e, x, z, c) { for (let i = 0; i < 3; i++) later(i * 0.08, () => ring3(x, z, 0.3, 1.1 + i * 0.35, 0.4, c, 0.8, true, 0.08 + i * 0.4)); decal3(GX.tex.swirl, x, z, 1.5, 0.6, c, 0.7, { spin: -8, r0: 0.5 }); rise3(x, z, 0.6, 10, c, 2.2, 0.6); },
  spI(e, x, z, c) { flash3(x, 1.2, z, 3.2, 0.3, c); for (let i = 0; i < 3; i++) later(i * 0.07, () => ring3(x, z, 1.3 - i * 0.3, 0.25, 0.32, i === 1 ? '#ffffff' : c, 0.85, true, 0.1 + i * 0.5)); pillar3(x, z, 0.7, 3.4, 0.6, c, 0.5); rise3(x, z, 0.6, 16, c, 2.8, 0.7, 0.14); glint3(x, 2.5, z, 1.5, 0.4, '#ffffff'); },       // Inspire: gathered in, and up
  spP(e, x, z, c) {       // Petrify: the ground about the caster turns to stone and breaks: a grey wave out to its edge, cracks, and a ring of rock thrown up where it ends
    const r = (e.r || PETRIFY_R) * S3, rot = Math.random() * TAU;
    decal3(GX.tex.crack, x, z, r * 1.02, 2.2, '#1f160e', 0.8, { nb: 1, fin: 0.04, fout: 0.45, r0: r * 0.35, gk: 0.1, rot }); decal3(GX.tex.crack, x, z, r, 0.7, '#e8ecf2', 0.9, { fin: 0.03, fout: 0.75, r0: r * 0.35, gk: 0.16, rot });
    disc3(x, z, r * 0.3, r, 0.4, '#9aa0aa', 0.28, true); ring3(x, z, r * 0.15, r, 0.32, c, 1); ring3(x, z, r * 0.1, r * 0.85, 0.45, '#ffffff', 0.5, true); later(0.1, () => ring3(x, z, r * 0.5, r * 1.08, 0.4, '#8d9199', 0.6, true));
    flash3(x, 1, z, 3.6, 0.22, '#e8ecf2'); pillar3(x, z, 0.5, 2.6, 0.3, '#cfd4dc', 0.5);
    later(0.12, () => { spikes3(x, z, r * 0.92, 16, '#8d9199', 0.85, 0.95, { lean: 0.5, w: 0.2 }); spikes3(x, z, r * 0.55, 7, '#a3a7af', 0.45, 0.7, { fill: true, w: 0.14 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + rot; smoke(x + Math.cos(a) * r * 0.9, 0.2, z + Math.sin(a) * r * 0.9, 2, '#a3a7af', 0.5, 0.7, 0.3); } });
    debris(x, 0.2, z, 18, '#8d9099', 5, 0.2, 0.6); grit(x, 0.3, z, 14, '#b9bfc9', 5); shake(0.24); if (UI.state === 'play') snd('crash', 0.6);
  },
  spPh(e, x, z, c) { stoneFx(e.tid, e.t || PETRIFY_STUN); text3(x, 2.6, z, 'PETRIFIED', '#d5dae2', false, 0.9); },
  spA(e, x, z, c) { dome3(x, z, 1.25, 0.7, c, 0.7, { sy: 1.25 }); ring3(x, z, 0.3, 1.5, 0.45, c, 0.9); decal3(GX.tex.rune, x, z, 1.3, 0.7, c, 0.7, { spin: 2 }); glint3(x, 2.3, z, 1.4, 0.45, '#ffffff'); },
  spE(e, x, z, c) { beam3(x + 0.3, 8, z - 0.5, x, 0.1, z, 0.34, 0.4, c, 0.9); decal3(GX.tex.mark, x, z, 1.5, 0.8, c, 0.9, { spin: 3, r0: 2.4 }); xcut(x, 1.0, z, 3.4, c, 0.32); flash3(x, 0.9, z, 3.6, 0.3, c);
    ring3(x, z, 0.2, 1.6, 0.4, c, 0.9); sparks(x, 0.7, z, 16, c, 4.5, 0.17, 0.5, 1.2); scorch3(x, z, 0.9, 1.6); FX.shake = Math.max(FX.shake, 0.16); },
  spR(e, x, z, c) { bolt3(x + 0.8, 8.5, z - 0.6, x, 0.05, z, c, 0.11, 0.3, 0.1, 8); later(0.06, () => bolt3(x - 0.5, 8, z - 0.3, x, 0.05, z, c, 0.06, 0.22, 0.12, 7)); decal3(GX.tex.rune, x, z, 1.5, 0.7, c, 0.85, { spin: -3, r0: 0.6 });
    flash3(x, 0.8, z, 3.6, 0.3, c); ring3(x, z, 0.2, 1.5, 0.4, c, 0.9); sparks(x, 0.5, z, 16, c, 4, 0.16, 0.55, 1.3); scorch3(x, z, 1.0, 1.6); FX.shake = Math.max(FX.shake, 0.14); },
  /* Bram */
  bram0(e, x, z, c) { ring3(x, z, 0.3, 1.2, 0.35, c, 0.8, true); smoke(x, 0.1, z, 5, '#d8cfb4', 0.55, 0.5, 0.3); glint3(x + Math.cos(e.ang) * 0.5, 1.2, z + Math.sin(e.ang) * 0.5, 1.5, 0.35, '#ffffff'); },
  bram0h(e, x, z, c) { flash3(x, 1, z, 2.8, 0.25, c); slash3(x - Math.cos(e.ang) * 0.6, z - Math.sin(e.ang) * 0.6, e.ang, 1.0, 1.9, 0.3, c, 0.9); ring3(x, z, 0.2, 1.3, 0.35, '#ffffff', 0.8, true); glint3(x, 1.5, z, 2.2, 0.4, '#ffffff');
    sparks(x, 0.9, z, 14, c, 4.5, 0.16, 0.4, 1); debris(x, 0.2, z, 5, '#8a7f6c', 2, 0.14, 0.5); FX.shake = Math.max(FX.shake, 0.12); },
  bram0u(e, x, z, c) {       // Heave: the shield brought up from the ground, and the ground in front of him with it
    const a = e.ang, r = e.r * S3, ca = Math.cos(a), sa = Math.sin(a), mx = x + ca * r * 0.55, mz = z + sa * r * 0.55;
    slash3(x, z, a, HEAVE_A, r, 0.42, c, 0.08, { op: 0.42, flat: 1 }); later(0.04, () => slash3(x, z, a, HEAVE_A, r * 1.03, 0.3, '#ffffff', 0.1, { thin: 1, op: 0.3, edge: 0.75 })); vring3(x + ca * 0.5, 1.2, z + sa * 0.5, a, 0.3, 1.5, 0.3, c, 0.8);
    flash3(mx, 0.9, mz, 3.6, 0.25, c); pillar3(mx, mz, 0.9, 3.2, 0.5, c, 0.4); smoke(mx, 0.1, mz, 8, '#d8cfb4', 0.9, 0.6, 0.5); FX.shake = Math.max(FX.shake, 0.12);
    decal3(GX.tex.crack, mx, mz, r * 0.6, 1.3, '#2e2014', 0.55, { nb: 1, rot: -a, gk: 0.12, fin: 0.05, fout: 0.5 });       // the ground it broke: dark, so that it shows on pale stone too, where light alone would not
    for (let i = 0; i < 16; i++) { const q = a + (Math.random() - .5) * 2 * HEAVE_A, d = r * (0.25 + Math.random() * 0.7), px = x + Math.cos(q) * d, pz = z + Math.sin(q) * d;
      if (i % 2) FX.add.emit(px, 0.1, pz, 0, 4 + Math.random() * 3.5, 0, 0.45, 0.13, 0.03, Math.random() < 0.4 ? '#ffffff' : c, 0.9, 6, 0);
      else FX.alpha.emit(px, 0.1, pz, Math.cos(q) * 1.2, 4.5 + Math.random() * 3, Math.sin(q) * 1.2, 0.7, 0.17, 0.09, i % 4 ? '#7a5c3a' : '#a58a5e', 0.95, 13, 0); } },       // (and clods of it, thrown up)
  bram1(e, x, z, c) { const r = e.r * S3; dome3(x, z, r * 0.62, 0.8, c, 0.6); decal3(GX.tex.rune, x, z, r, 0.9, c, 0.75, { spin: 1.2, r0: r * 0.3 }); ring3(x, z, r * 0.25, r, 0.5, c, 0.9); ring3(x, z, r * 0.2, r * 0.85, 0.65, '#ffffff', 0.5, true);
    rise3(x, z, r * 0.8, 16, lite(c), 1.6, 0.8); sparks(x, 0.4, z, 10, c, r * 2.2, 0.15, 0.5, 1); },
  bram2a(e, x, z, c) { const r = e.r * S3, x0 = e.x0 * S3, z0 = e.y0 * S3; ring3(x0, z0, 0.3, 1.5, 0.4, c, 0.8); smoke(x0, 0.1, z0, 7, '#cfc6b0', 0.7, 0.6, 0.5); debris(x0, 0.1, z0, 6, '#7a7468', 2.2, 0.16, 0.5);
    ring3(x, z, r * 1.25, r * 0.2, 0.45, c, 0.9, true); decal3(GX.tex.disc, x, z, r, 0.5, c, 0.5, { fin: 0.5, fout: 0.1, rot: 0 }); },
  bram2(e, x, z, c) { const r = e.r * S3; quakeFx(x, z, r, c, 1.3); spikes3(x, z, r * 0.72, 11, '#8d806c', 1.0, 1.3, { w: 0.2 }); spikes3(x, z, r * 0.4, 6, '#a39680', 0.7, 1.1, { w: 0.16 }); pillar3(x, z, r * 0.5, 2.6, 0.5, c, 0.45); },
  /* Thorn */
  thorn0h(e, x, z, c) { const x2 = e.x2 * S3, z2 = e.y2 * S3; flash3(x, 1, z, 2.2, 0.22, c); ring3(x, z, 0.2, 1.0, 0.3, c, 0.9); sparks(x, 0.9, z, 12, '#ffffff', 4, 0.14, 0.4, 1); chainFx(x2, z2, x, z, x2 + (x - x2) * 0.2, z2 + (z - z2) * 0.2, 0.3, lite(c, 0.6), 0.95); },
  thorn1(e, x, z, c) { const r = e.r * S3; quakeFx(x, z, r, c, 0.9); spikes3(x, z, r * 0.62, 9, '#6f7d5e', 0.8, 1.1, { w: 0.18 }); rise3(x, z, r * 0.5, 8, lite(c), 1.4, 0.7); },
  thorn2(e, x, z, c) { const r = e.r * S3, P = e.pts || []; decal3(GX.tex.swirl, x, z, r * 0.35, 0.55, c, 0.9, { r0: r, gk: 1, spin: 11, fin: 0.1, fout: 0.3 }); for (let i = 0; i < 3; i++) ring3(x, z, r * (1 - i * 0.2), 0.2, 0.42 + i * 0.1, c, 0.9, i > 0);
    for (let i = 0; i < 20; i++) { const a = Math.random() * TAU; FX.add.emit(x + Math.cos(a) * r, 0.3 + Math.random() * 0.9, z + Math.sin(a) * r, -Math.cos(a) * r * 2.6, 0.4, -Math.sin(a) * r * 2.6, 0.38, 0.2, 0.05, c, 1, 0, 0); }
    for (let i = 0; i < P.length; i += 2) { const px = P[i] * S3, pz = P[i + 1] * S3, d = Math.hypot(px - x, pz - z) || 1; chainFx(x, z, px, pz, x + (px - x) / d * 1.3, z + (pz - z) / d * 1.3, 0.34, lite(c, 0.6), 0.95); }
    later(0.3, () => quakeFx(x, z, 1.7, c, 0.8)); FX.shake = Math.max(FX.shake, 0.12); },
  /* Kaela */
  /* Triple Cadence, in fire. kaela0: the step in, or for the third the leap (st: which); kaela0c: the cut itself where she stops, or
     the blow on the ground where she lands; kaela0h: on each enemy it lands on. kArc: fire left along an arc of the blade (dir: the
     way it swings, for the order it catches in). Everything is in the colour of her skin for the skill, a white heat at its heart. */
  kaela0(e, x, z, c) { const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), d = (e.d || 0) * S3, last = e.st === 3, hot = lite(c, 0.6);
    if (last) {       // the leap: fire bursts from where she left the ground, and the blade comes down through the air ablaze
      ring3(x, z, 0.25, 1.05, 0.3, c, 0.75, true); vnFire(x, 0.1, z, 8, c, 0.45, 2.4, 0.55, 0.45); smoke(x, 0.08, z, 3, '#3d3632', 0.35, 0.45, 0.3);
      const lx = x + ca * d, lz = z + sa * d, t = e.t || 0.34;
      later(Math.max(0, t - 0.16), () => { sweep3(lx + ca * 0.15, lz + sa * 0.15, a, 0, 1.95, -1, 0.32, c, { up: 1, y: 0.25, a0: -0.05, span: 2.2, lean: 0.22, swing: 0.5, r0: 0.5, op: 0.9 }); sweep3(lx + ca * 0.15, lz + sa * 0.15, a, 0, 1.5, -1, 0.26, hot, { up: 1, y: 0.25, a0: 0, span: 2.0, lean: 0.22, swing: 0.5, r0: 0.82, op: 0.5, edge: 0.5 }); });
      return; }
    fireBeam(x - ca * 0.2, 0.25, z - sa * 0.2, x + ca * d, 0.25, z + sa * d, 0.22, 0.26, c, 0.1); ring3(x, z, 0.25, 0.75, 0.25, c, 0.7, true);       // a streak of fire along the step
    for (let i = 0; i < 4; i++) later(i * 0.03, () => vnFire(x + ca * d * i / 3, 0.1, z + sa * d * i / 3, 2, c, 0.15, 1.6, 0.4, 0.35)); },
  kaela0c(e, x, z, c) { const r = e.r * S3, a = e.ang, ca = Math.cos(a), sa = Math.sin(a), hot = lite(c, 0.6);
    const kArc = (dir, y, n, rk, up) => { for (let i = 0; i < n; i++) { const u = i / (n - 1), q = a + dir * (u * 2 - 1) * e.a, rr = r * (rk + Math.random() * (1 - rk)); later(u * 0.1, () => vnFire(x + Math.cos(q) * rr, y, z + Math.sin(q) * rr, 2, c, 0.12, up, 0.42, 0.42)); } };
    if (e.st === 3) {       // the blow on the ground: it cracks and burns under the blade, and a wave of fire runs out ahead of her through the whole arc
      const ix = x + ca * 0.85, iz = z + sa * 0.85;
      decal3(GX.tex.crack, ix, iz, 1.5, 2.4, '#1f160e', 0.85, { nb: 1, fin: 0.03, fout: 0.45, r0: 0.6, gk: 0.06 }); decal3(GX.tex.crack, ix, iz, 1.45, 1.1, c, 0.95, { fin: 0.03, fout: 0.8, r0: 0.6, gk: 0.1 }); scorch3(ix, iz, 1.1, 2.5);
      slash3(x, z, a, e.a, r, 0.55, c, 0.075, { op: 0.55, flat: 1 }); later(0.04, () => slash3(x, z, a, e.a, r * 1.04, 0.34, hot, 0.09, { thin: 1, op: 0.45, edge: 0.75 }));
      flash3(ix, 0.35, iz, 2.8, 0.22, c); flash3(ix, 0.35, iz, 1.4, 0.14, hot); ring3(ix, iz, 0.3, 1.6, 0.38, hot, 0.55, true, 0.08); debris(ix, 0.1, iz, 7, '#5a5048', 3.2, 0.17, 0.7); smoke(ix, 0.3, iz, 6, '#3d3632', 0.55, 0.8, 0.8);
      for (let w = 0; w < 3; w++) later(0.03 + w * 0.06, () => { const rr = r * (0.35 + w * 0.3); for (let i = 0; i < 7; i++) { const q = a + (i / 6 * 2 - 1) * e.a; vnFire(x + Math.cos(q) * rr, 0.05, z + Math.sin(q) * rr, 2, c, 0.15, 2.4 - w * 0.4, 0.55 - w * 0.08, 0.5); } });
      sparks(ix, 0.4, iz, 14, c, 4, 0.15, 0.6, 1.6); FX.shake = Math.max(FX.shake, 0.13); return; }
    const dir = e.st === 2 ? 1 : -1;       // forehand: from her right hand across to the left; backhand: back again
    sweep3(x, z, a, e.a, r, dir, 0.36, c, { y: e.st === 2 ? 1.0 : 0.85, op: 0.75 }); sweep3(x, z, a, e.a, r * 0.92, dir, 0.26, hot, { y: e.st === 2 ? 1.0 : 0.85, op: 0.4, edge: 0.5 }); slash3(x, z, a, e.a, r, 0.5, c, 0.075, { op: 0.25, flat: 1 });
    kArc(dir, e.st === 2 ? 0.75 : 0.6, 7, 0.75, 1.2);
    for (let i = 0; i < 8; i++) { const u = i / 7, q = a + dir * (u * 2 - 1) * e.a; later(u * 0.1, () => FX.add.emit(x + Math.cos(q) * r * 0.95, 0.6 + Math.random() * 0.5, z + Math.sin(q) * r * 0.95, Math.cos(q) * 2.6 - Math.sin(q) * dir * 1.6, 0.9, Math.sin(q) * 2.6 + Math.cos(q) * dir * 1.6, 0.35, 0.12, 0.02, i % 3 ? c : hot, 1, 1.2, 1)); } },
  kaela0h(e, x, z, c) { const up = e.st === 3, hot = lite(c, 0.6);
    cut3(x, 1.0, z, up ? 2.6 : 1.9, up ? 1.4 : e.st === 2 ? -0.45 : 0.45, c, 0.26); cut3(x, 1.0, z, up ? 2.0 : 1.5, up ? 1.4 : e.st === 2 ? -0.45 : 0.45, hot, 0.18, 0.07);
    flash3(x, 1, z, up ? 2.0 : 1.3, 0.16, c); vnFire(x, 0.6, z, up ? 6 : 4, c, 0.25, 2.0, 0.45, 0.4); sparks(x, 1, z, up ? 9 : 6, c, 3.2, 0.13, 0.4, 1.4); },
  /* Lunging Strike: embers left in the air along the dash, catching up behind her as she goes and drifting up as they fade; on each
     enemy she passes through, a cross of fire and a gout of it. Her shield, raised as she goes, is drawn with every other (05e_view). */
  kaela1(e, x, z, c) { const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), d = 400 * S3, hot = lite(c, 0.6);
    ring3(x, z, 0.25, 0.9, 0.25, c, 0.6, true);
    for (let i = 0; i <= 12; i++) later(i * 0.026, () => { const u = i / 12; for (let j = 0; j < 4; j++) (j < 2 ? FX.alpha : FX.add).emit(x + ca * d * u + (Math.random() - .5) * 0.4, 0.3 + Math.random() * 0.8, z + sa * d * u + (Math.random() - .5) * 0.4, -ca * 0.3 + (Math.random() - .5) * 0.3, 0.4 + Math.random() * 0.7, -sa * 0.3 + (Math.random() - .5) * 0.3, 0.6 + Math.random() * 0.5, j < 2 ? 0.1 + Math.random() * 0.06 : 0.15 + Math.random() * 0.06, 0.02, j < 2 ? (j ? c : shade(c, -0.15)) : Math.random() < 0.4 ? hot : c, 0.95, -0.15, 0.8); }); },       // (half of them solid specks, which show on pale ground; half glowing)
  kaela1h(e, x, z, c) { const hot = lite(c, 0.6); xcut(x, 1.0, z, 2.3, c, 0.3); flash3(x, 1, z, 1.7, 0.2, c); vnFire(x, 0.5, z, 6, c, 0.3, 2.2, 0.5, 0.45); sparks(x, 1, z, 9, hot, 3.5, 0.14, 0.4, 1.4); },
  /* Bloodrage: she erupts. A burst of fire about her the width of the blow, a column of it straight up, a ring of flame running out
     along the ground, and the ground left scorched. (Her wings of fire open out of this: rageWings.) */
  kaela2(e, x, z, c, h) { const r = e.r * S3, hot = lite(c, 0.6), f2 = h ? skinColor(h.key, h.skin, 1) : lite(c, 0.4);       // (f2: the brighter fire of her other skill, for the body of the flames)
    fireBurst(x, z, r * 0.55, f2, null, 1.6); quakeFx(x, z, r, c, 0.9); pillar3(x, z, 0.9, 4.2, 0.65, c, 0.7); pillar3(x, z, 0.45, 4.6, 0.45, hot, 0.5);
    vnFire(x, 0.4, z, 10, f2, 0.5, 4.2, 0.8, 0.6); vnFire(x, 0.6, z, 6, c, 0.4, 3.6, 0.7, 0.55); sparks(x, 0.8, z, 16, f2, 4.5, 0.15, 0.7, 1.4); rise3(x, z, r * 0.7, 26, c, 2.8, 0.9, 0.16); glint3(x, 2.4, z, 2.4, 0.5, hot);
    for (let w = 0; w < 2; w++) later(0.06 + w * 0.12, () => { const rr = r * (0.55 + w * 0.42); for (let i = 0; i < 14; i++) { const q = i / 14 * TAU + w * 0.2; vnFire(x + Math.cos(q) * rr, 0.05, z + Math.sin(q) * rr, 2, i % 3 ? f2 : c, 0.12, 2.6 - w * 0.6, 0.55, 0.5); } });
    later(0.12, () => ring3(x, z, 0.3, r * 1.15, 0.5, hot, 0.65, true, 0.9)); FX.shake = Math.max(FX.shake, 0.14); },
  /* Rook */
  rook0(e, x, z, c) { const r = e.r * S3; quakeFx(x, z, r, c, 1); spikes3(x, z, r * 0.7, 8, '#8d806c', 0.75, 1.0, { fill: 1, w: 0.17 }); },
  rook1(e, x, z, c) { const a = e.ang; for (let i = 0; i < 3; i++) later(i * 0.08, () => { ring3(x, z, 0.3, 1.3 + i * 0.5, 0.42, c, 0.85, true, 0.3 + i * 0.55); slash3(x + Math.cos(a) * 0.35 * i, z + Math.sin(a) * 0.35 * i, a, 0.75, 1.1 + i * 0.5, 0.36, '#ffffff', 1.25, { thin: 1 }); });
    pillar3(x, z, 0.7, 2.6, 0.5, c, 0.5); flash3(x, 1.5, z, 2.6, 0.3, c); sparks(x, 1.4, z, 12, c, 3, 0.15, 0.5, 1); FX.shake = Math.max(FX.shake, 0.08); },
  rook2(e, x, z, c) { const r = e.r * S3; ring3(x, z, 0.4, r, 0.4, c, 0.9); decal3(GX.tex.swirl, x, z, r, 0.5, c, 0.6, { spin: -12, r0: r * 0.4 }); smoke(x, 0.1, z, 8, '#d8cfb4', 0.7, 0.6, r * 0.6); },
  /* Vex */
  vex0h(e, x, z, c) { xcut(x, 1.0, z, 2.0, c, 0.26); flash3(x, 1, z, 1.5, 0.2, c); sparks(x, 1, z, 8, c, 3.2, 0.14, 0.35, 1); },
  vex1(e, x, z, c, h) { const x0 = e.x0 * S3, z0 = e.y0 * S3, r = e.r * S3, v = h && V.views.get(h.id), dk = shade(c, -0.6);
    smoke(x0, 0.3, z0, 8, dk, 0.6, 0.6, 0.35); ring3(x0, z0, 0.9, 0.15, 0.3, c, 0.7, true); ghost3(v, c, 0.5, 0.6, x0, z0); streak3(x0, z0, x, z, 0.8, 0.4, c, 0.5, 0.7); streak3(x0, z0, x, z, 0.2, 0.3, '#ffffff', 0.9, 0.6);
    slash3(x, z, 0, Math.PI, r, 0.3, c, 0.8, { op: 0.3, edge: 0.55 }); later(0.06, () => slash3(x, z, 0, Math.PI, r * 0.8, 0.28, c, 1.15, { thin: 1, op: 0.3, edge: 0.4 })); for (let i = 0; i < 3; i++) later(i * 0.05, () => cut3(x + (Math.random() - .5) * r, 0.9, z + (Math.random() - .5) * r, r * 1.6, Math.random() * Math.PI, c, 0.25));
    ring3(x, z, 0.3, r * 1.05, 0.38, c, 0.85, true); sparks(x, 0.8, z, 12, c, r * 2.6, 0.15, 0.4, 1); smoke(x, 0.2, z, 5, dk, 0.5, 0.5, 0.4); },
  vex2(e, x, z, c, h) { const x0 = e.x0 * S3, z0 = e.y0 * S3, x1 = e.x1 * S3, z1 = e.y1 * S3, v = h && V.views.get(h.id), dk = shade(c, -0.6);
    smoke(x0, 0.3, z0, 8, dk, 0.6, 0.6, 0.35); ghost3(v, c, 0.55, 0.6, x0, z0); streak3(x0, z0, x1, z1, 0.9, 0.45, c, 0.5, 0.75); streak3(x0, z0, x1, z1, 0.22, 0.35, '#ffffff', 0.9, 0.6);
    decal3(GX.tex.mark, x, z, 1.5, 0.9, c, 0.95, { spin: 4, r0: 2.6, gk: 0.3 }); beam3(x, 7, z, x, 0.1, z, 0.2, 0.35, c, 0.9); xcut(x, 1.0, z, 3.6, c, 0.34); flash3(x, 0.9, z, 3.8, 0.3, c);
    ring3(x, z, 0.2, 1.6, 0.4, c, 0.9); sparks(x, 0.8, z, 18, c, 4.5, 0.17, 0.5, 1.2); scorch3(x, z, 0.9, 1.6); FX.shake = Math.max(FX.shake, 0.2); },
  /* Vex, Eclipse Herald: none of the above. Every blow opens a small eclipse, the blink is swallowed by a black sun and thrown out of
     another, and the mark brings night down on its target before a blade falls out of the sky. */
  vex0hE(e, x, z, c) { eclipse3(x, 1.05, z, 2.3, 0.42, c, { spin: 3 }); sunburst3(x, z, 1.7, 9, c, 0.3, 0.16, 0.9); ring3(x, z, 0.15, 1.2, 0.3, '#ffffff', 0.8, true, 0.95); shards3(x, 1.0, z, 7, c, 2.6, 0.6); FX.shake = Math.max(FX.shake, 0.06); },
  vex1E(e, x, z, c, h) {
    const x0 = e.x0 * S3, z0 = e.y0 * S3, r = e.r * S3, v = h && V.views.get(h.id), a = Math.atan2(z - z0, x - x0);
    eclipseDecal(x0, z0, 0.95, 0.6, c, { shrink: 1, gk: 1, spin: -6, fout: 0.2 }); beam3(x0, 0.1, z0, x0, 5.5, z0, 0.1, 0.4, c, 0.9); conv3(x0, 0.9, z0, 1.6, 14, c, 0.3, 0.15);       // where it stood, the ground swallows it
    for (let i = 0; i < 4; i++) { const q = (i + 0.5) / 4; later(i * 0.03, () => ghost3(v, c, 0.5, 0.42 - i * 0.07, lerp(x0, x, q), lerp(z0, z, q))); }       // the way across: a row of afterimages on a seam of light
    bolt3(x0, 0.9, z0, x, 0.9, z, c, 0.07, 0.34, 0.07, 7); streak3(x0, z0, x, z, 0.3, 0.4, '#ffffff', 0.12, 0.7);
    eclipseDecal(x, z, r * 0.55, 0.75, c, { spin: 3 }); sunburst3(x, z, r * 1.15, 12, c, 0.38, 0.2); later(0.07, () => sunburst3(x, z, r * 0.8, 6, '#ffffff', 0.26, 0.07, 0.16));       // where it lands, a black sun opens underfoot and throws light all round
    for (let i = 0; i < 2; i++) later(i * 0.08, () => slash3(x, z, a + i * Math.PI, 1.25, r * (1 - i * 0.14), 0.34, i ? '#ffffff' : c, 0.9 + i * 0.3, { thin: 1, op: 0.42, edge: 0.7 }));
    ring3(x, z, 0.3, r * 1.08, 0.42, c, 0.9); shards3(x, 0.6, z, 12, c, r * 1.9, 0.7); decal3(GX.tex.shatter, x, z, r * 1.05, 1.5, c, 0.8, { fin: 0.03, fout: 0.6, r0: r * 0.4, gk: 0.08 }); flash3(x, 0.8, z, r * 1.0, 0.22, c); FX.shake = Math.max(FX.shake, 0.14);
  },
  vex2E(e, x, z, cu, h) {
    const x0 = e.x0 * S3, z0 = e.y0 * S3, x1 = e.x1 * S3, z1 = e.y1 * S3, v = h && V.views.get(h.id), a0 = Math.atan2(z1 - z, x1 - x), c = h ? skinColor(h.key, h.skin, 0) : cu, c1 = h ? skinColor(h.key, h.skin, 1) : cu;       // fire, not the pale colour of its button
    eclipseDecal(x0, z0, 0.95, 0.55, c, { shrink: 1, gk: 1, spin: -6, fout: 0.2 }); conv3(x0, 0.9, z0, 1.6, 12, c, 0.3, 0.15); bolt3(x0, 0.9, z0, x1, 0.9, z1, c, 0.07, 0.3, 0.08, 7);
    decal3(GX.tex.blob, x, z, 3.4, 1.5, '#000000', 0.7, { nb: 1, rot: 0, fin: 0.1, fout: 0.4, r0: 1.2, gk: 0.25 });       // night falls on the target: its shadow on the ground, the eclipse overhead
    eclipse3(x, 4.7, z, 4.6, 1.35, c1, { gk: 0.2, spin: 1.4, fout: 0.25, dark: 1 }); decal3(GX.tex.rune, x, z, 2.0, 1.3, c, 0.8, { spin: -4, r0: 0.6 });
    for (let i = 0; i < 4; i++) later(0.08 + i * 0.1, () => {       // four of it cut through the target from four sides, one after another
      const a = a0 + 0.8 + i * 1.75, px = x + Math.cos(a) * 1.9, pz = z + Math.sin(a) * 1.9, qx = x - Math.cos(a) * 1.9, qz = z - Math.sin(a) * 1.9;
      ghost3(v, i % 2 ? c1 : c, 0.42, 0.4, px, pz); ghost3(v, c1, 0.5, 0.22, qx, qz); streak3(px, pz, qx, qz, 0.5, 0.3, c, 0.9, 0.85); streak3(px, pz, qx, qz, 0.13, 0.24, '#ffffff', 1.0, 0.8);
      cut3(x, 1.0, z, 4.2, i * 0.8 - 1.2, i % 2 ? '#ffffff' : c, 0.28); sparks(x, 1, z, 6, c, 4, 0.15, 0.35, 1); FX.shake = Math.max(FX.shake, 0.1);
    });
    later(0.5, () => skyblade3(x, z, 5.2, 0.75, c, 0.14, () => {       // and then the blade comes down out of the eclipse
      quakeFx(x, z, 2.1, c, 1.3); eclipseDecal(x, z, 1.25, 1.1, c, { spin: 5 }); sunburst3(x, z, 3.6, 16, c, 0.5, 0.24); sunburst3(x, z, 2.2, 8, '#ffffff', 0.34, 0.08, 0.16); shards3(x, 0.8, z, 18, c, 4.5, 0.9);
      pillar3(x, z, 1.0, 6, 0.7, c, 0.55); decal3(GX.tex.shatter, x, z, 2.6, 2.4, c, 0.9, { fin: 0.02, fout: 0.6, r0: 1.0, gk: 0.06 }); FX.shake = Math.max(FX.shake, 0.34);
    }));
  },
  hitE(e, x, z, c) { const ax = e.ax * S3, az = e.ay * S3, a = Math.atan2(z - az, x - ax), d = Math.hypot(x - ax, z - az);       // its basic attacks
    slash3(ax, az, a, 1.05, Math.min(2.4, d + 0.5), 0.2, c, 0.95, { thin: 1, op: 0.5 }); slash3(ax, az, a + 0.25, 0.8, Math.min(2.0, d + 0.25), 0.26, '#ffffff', 1.2, { thin: 1, op: 0.28, edge: 0.6 });
    eclipse3(x, 1.0, z, e.big ? 1.6 : 1.0, 0.24, c, { spin: 5, gk: 0.3 }); sunburst3(x, z, e.big ? 1.3 : 0.8, e.big ? 7 : 4, c, 0.22, 0.1, 0.95); sparks(x, 0.95, z, e.big ? 9 : 4, c, 3.2, 0.13, 0.3, 1); if (e.big) { shards3(x, 1, z, 6, c, 2.4, 0.5); cut3(x, 1.0, z, 2.4, a, '#ffffff', 0.22); } },
  castE(e, x, z, c) { if (UI.state === 'play') snd('eclipse', e.ult ? 1 : 0.6); eclipse3(x, 3.0, z, e.ult ? 3.6 : 2.0, e.ult ? 0.7 : 0.45, c, { spin: 2.5 }); sunburst3(x, z, e.ult ? 2.6 : 1.3, e.ult ? 14 : 7, c, 0.36, 0.16); if (e.ult) { ring3(x, z, 2.4, 0.3, 0.45, c, 0.9, true); conv3(x, 1.2, z, 2.4, 22, c, 0.4, 0.16); decal3(GX.tex.shatter, x, z, 1.9, 1.0, c, 0.7, { r0: 0.6, gk: 0.1 }); } },
  deathE(e, x, z, c) { eclipseDecal(x, z, 1.5, 1.4, c, { shrink: 1, gk: 1, spin: -7, fout: 0.15 }); conv3(x, 1.0, z, 2.6, 30, c, 0.7, 0.17); eclipse3(x, 1.2, z, 3.2, 0.9, c, { shrink: 1, spin: -5, fout: 0.2 });       // it falls into its own eclipse, which then bursts
    later(0.75, () => { flash3(x, 1, z, 4.5, 0.4, c); ring3(x, z, 0.2, 2.4, 0.5, c, 1); sunburst3(x, z, 3, 14, c, 0.5, 0.2); shards3(x, 1, z, 16, c, 3.6, 0.9); }); },
  /* Tavi */
  kiri0(e, x, z, c, h) { const x0 = e.x0 * S3, z0 = e.y0 * S3; streak3(x0, z0, x, z, 0.22, 0.3, c, 1.0, 0.7); eclipse3(x, 0.7, z, 1.3, 0.45, c, { spin: 4 }); ring3(x, z, 1.5, 0.3, 0.4, c, 0.9, true); ring3(x, z, 0.2, 1.5, 0.5, '#ffffff', 0.4, true); decal3(GX.tex.rune, x, z, 1.1, 0.7, c, 0.7, { spin: 3, r0: 0.3 }); bflies3(x, 0.6, z, 4, c, 1.2, 1.3); glint3(x, 0.9, z, 1.2, 0.35, '#ffffff'); },       // Eclipse Sigil set: a small dark sun where it lands, a rune turning out from it, a few butterflies
  kiri0l(e, x, z, c) { flash3(x, 1, z, 2.2, 0.22, c); ring3(x, z, 0.3, 1.6, 0.3, c, 0.9); eclipse3(x, 1.1, z, 1.2, 0.35, c, { spin: 6 }); bflies3(x, 1, z, 6, c, 1.8, 1.2); sparks(x, 1, z, 8, c, 3, 0.14, 0.4, 1); latchFx(e.tid, c, e.dur || 1); if (UI.state === 'play') snd('chain', 0.5); },
  kiri0x(e, x, z, c) { const r = (e.r || 210) * S3; eclipse3(x, 1.1, z, r * 1.5, 0.6, c, { spin: 6, dark: 1 }); eclipseDecal(x, z, r * 0.5, 0.9, c, { spin: 3 }); flash3(x, 1, z, r * 1.6, 0.25, c); ring3(x, z, 0.3, r * 1.1, 0.42, c, 1); ring3(x, z, 0.2, r * 0.7, 0.3, '#ffffff', 0.7); sunburst3(x, z, r * 1.1, 12, c, 0.4, 0.14, 0.12); shards3(x, 1, z, 12, c, 3.4, 0.7); bflies3(x, 0.8, z, 8, c, 2.2, 1.4); sparks(x, 0.9, z, 16, c, 4.5, 0.16, 0.5, 1); shake(0.25); },       // and its burst: a black sun opening over them
  kiri1(e, x, z, c) { const a = e.ang, mx = x + Math.cos(a) * 0.8, mz = z + Math.sin(a) * 0.8; conv3(mx, 1.1, mz, 1.2, 12, c, 0.22, 0.12); eclipse3(mx, 1.15, mz, 1.6, 0.35, c, { spin: 8 }); vring3(mx, 1.1, mz, a, 0.15, 1.0, 0.3, c, 0.9); vring3(x + Math.cos(a) * 1.6, 1.1, z + Math.sin(a) * 1.6, a, 0.1, 0.6, 0.36, '#ffffff', 0.7); streak3(x, z, x + Math.cos(a) * 4, z + Math.sin(a) * 4, 0.3, 0.3, c, 1.0, 0.6); bflies3(mx, 1.1, mz, 3, c, 1.0, 1.0); },
  kiri1w(e, x, z, c) { flash3(x, 0.8, z, 2, 0.25, c); eclipse3(x, 0.9, z, 1.4, 0.4, c, { spin: 9 }); ring3(x, z, 1.2, 0.2, 0.3, c, 0.9, true); bflies3(x, 0.7, z, 5, c, 2, 1.2); sparks(x, 0.9, z, 8, '#ffffff', 3, 0.13, 0.4, 1); glint3(x, 1.2, z, 1.6, 0.3, '#ffffff'); },
  kiri1h(e, x, z, c) { const k = e.k || 0, s = 1 + k * 1.4; eclipse3(x, 1.1, z, 1.3 * s, 0.4 + k * 0.25, c, { spin: 7, dark: k > 0.4 }); flash3(x, 1, z, 1.8 * s, 0.24 + k * 0.1, c); ring3(x, z, 0.2, 0.9 * s, 0.34, c, 0.95); xcut(x, 1.05, z, 1.8 * s, c, 0.28); sparks(x, 1, z, Math.round(8 + k * 18), c, 3 + k * 3, 0.15, 0.45, 1); glint3(x, 1.6, z, 1.2 * s, 0.35, '#ffffff'); shards3(x, 1, z, Math.round(4 + k * 10), c, 2 + k * 2, 0.6);
    if (k > 0.4) { pillar3(x, z, 0.4 * s, 3 + k * 2, 0.4, c, 0.6); eclipseDecal(x, z, 0.5 * s, 1.0, c); sunburst3(x, z, 1.2 * s, 10, '#ffffff', 0.35, 0.1, 0.12); shake(0.15 + k * 0.25); } text3(x, 2.3, z, 'STUN ' + (e.dur || 0.5).toFixed(1) + 's', c, k > 0.5, 1.0); },
  kiri0j(e, x, z, c, h) { const C = kc(h, 1), x1 = e.x1 * S3, z1 = e.y1 * S3, v = h && V.views.get(h.id); ghost3(v, C, 0.4, 0.55); ring3(x, z, 0.3, 1.2, 0.3, C, 0.9); streak3(x, z, x1, z1, 0.8, 0.4, C, 0.5, 0.7); streak3(x, z, x1, z1, 0.2, 0.3, '#ffffff', 0.9, 0.5); smoke(x, 0.4, z, 5, '#2a1838', 0.6, 0.6, 0.4); sparks(x, 0.4, z, 8, C, 3, 0.14, 0.4, 1); },       // Pounce: away in a wisp of shadow,
  kiri0t(e, x, z, c, h) { const C = kc(h, 1), r = (e.r || 180) * S3, a0 = Math.random() * TAU; ring3(x, z, 0.3, r * 1.05, 0.36, C, 1); ring3(x, z, 0.2, r * 0.6, 0.26, '#ffffff', 0.7); decal3(GX.tex.crack, x, z, r * 1.1, 0.9, C, 0.75, { r0: r * 0.4 }); eclipseDecal(x, z, r * 0.3, 0.6, C, { spin: -4 }); for (let i = 0; i < 3; i++) slash3(x, z, a0 + i * 2.1, 0.9, r * 0.95, 0.3, C, 0.9, { thin: 1 }); flash3(x, 0.8, z, r * 2, 0.24, C); sparks(x, 0.5, z, 16, C, 4.5, 0.16, 0.5, 1); smoke(x, 0.2, z, 8, '#2a1838', 0.9, 0.7, r * 0.7); shake(0.2); },       // and down among them: the ground cracked, three sweeps of the blades
  kiri1t(e, x, z, c, h) { const C = kc(h, 1), a = e.ang, v = h && V.views.get(h.id), x1 = x + Math.cos(a) * 4.8, z1 = z + Math.sin(a) * 4.8; ghost3(v, C, 0.42, 0.55); later(0.1, () => { const w = h && V.views.get(h.id); if (w) ghost3(w, C, 0.36, 0.4); }); streak3(x, z, x1, z1, 1.0, 0.4, C, 0.6, 0.7); streak3(x, z, x1, z1, 0.25, 0.3, '#ffffff', 0.95, 0.55); for (const k of [-1, 1]) streak3(x - Math.sin(a) * k * 0.35, z + Math.cos(a) * k * 0.35, x1 - Math.sin(a) * k * 0.35, z1 + Math.cos(a) * k * 0.35, 0.1, 0.34, C, 0.9, 0.7); slash3(x, z, a, 1.2, 1.3, 0.28, C, 1.0, { thin: 1 }); smoke(x, 0.4, z, 5, '#2a1838', 0.6, 0.6, 0.4); },       // Rake: a rush between the two blades,
  kiri1c(e, x, z, c, h) { const C = kc(h, 1); xcut(x, 1.0, z, 2.2, C, 0.28); slash3(x - Math.cos(e.ang) * 1.1, z - Math.sin(e.ang) * 1.1, e.ang, 0.7, 1.6, 0.24, C, 1.0, { thin: 1 }); flash3(x, 1, z, 1.8, 0.2, C); sparks(x, 1, z, 9, C, 3.6, 0.14, 0.4, 1); },       // a cross of them through each one met
  kiri2(e, x, z, c, h) { const C = kc(h, e.f), O = kc(h, e.f ? 0 : 1), v = h && V.views.get(h.id); ghost3(v, O, 0.5, 0.6); flash3(x, 1.5, z, 3.2, 0.3, C); flash3(x, 1.5, z, 1.6, 0.2, '#ffffff'); ring3(x, z, 0.3, 1.9, 0.42, C, 1); ring3(x, z, 1.8, 0.2, 0.3, O, 0.6, true); pillar3(x, z, 0.55, 3.4, 0.4, C, 0.55);       // the turn: into the Abyss in a black sun and a column of shadow; back into the light in a flight of butterflies
    if (e.f) { eclipse3(x, 1.5, z, 3.4, 0.7, C, { spin: -6, dark: 1, shrink: 1 }); eclipseDecal(x, z, 0.9, 1.0, C, { spin: -9 }); decal3(GX.tex.crack, x, z, 1.6, 1.0, C, 0.7, { r0: 0.5 }); smoke(x, 0.5, z, 12, '#1d1028', 1.1, 1.0, 0.8); rise3(x, z, 0.8, 14, C, 2.6, 0.6, 0.15); shards3(x, 1.2, z, 10, C, 3, 0.7); sparks(x, 0.6, z, 18, C, 4.2, 0.17, 0.6, 2.4); shake(0.18); }
    else { bflies3(x, 1.2, z, 14, C, 2.4, 1.8, 1.4); conv3(x, 1.4, z, 2, 14, C, 0.35, 0.13); decal3(GX.tex.rune, x, z, 1.6, 1.0, C, 0.7, { spin: 4, r0: 0.4 }); eclipse3(x, 2.2, z, 1.8, 0.6, C, { spin: 3 }); glint3(x, 2.4, z, 2, 0.45, '#ffffff'); } },
  markx(e, x, z, c, h) { const C = kc(h, 1); flash3(x, 1.5, z, 1.6, 0.2, C); ring3(x, z, 0.2, 0.9, 0.26, C, 0.9); sparks(x, 1.4, z, 8, C, 3.4, 0.13, 0.4, 1.2); glint3(x, 1.8, z, 1.1, 0.26, '#ffffff'); },
  mark(e, x, z, c) { glint3(x, 2.0, z, 0.9, 0.3, c); },
  tavi0C(e, x, z, c) { const a = e.ang, mx = x + Math.cos(a) * 0.7, mz = z + Math.sin(a) * 0.7; flash3(mx, 1.2, mz, 2.2, 0.2, c); vring3(mx, 1.15, mz, a, 0.1, 0.8, 0.28, c, 0.9); vring3(x + Math.cos(a) * 1.5, 1.15, z + Math.sin(a) * 1.5, a, 0.1, 0.5, 0.34, STAR2, 0.7); glint3(mx, 1.3, mz, 1.6, 0.3, '#ffffff'); stars3(mx, 1.1, mz, 8, c, 2.2, 0.5); starmap3(x, z, 0.9, 0.4, c, 6); },
  tavi0hC(e, x, z, c, h) { skyline3(x, z, c, 0.22, 0.3); flash3(x, 1, z, 2.4, 0.26, c); ring3(x, z, 0.2, 1.3, 0.32, c, 0.95); ring3(x, z, 1.2, 0.3, 0.3, STAR2, 0.6, true); starmap3(x, z, 1.1, 0.7, c, -4); stars3(x, 1, z, 14, c, 3.4, 0.6); twinkle(x, 1.4, z, 0.9, 5, c); markFx(e.tid, h, c, e.dur || 4); },
  tavi0bC(e, x, z, c, h) { const x0 = e.x0 * S3, z0 = e.y0 * S3, x1 = e.x1 * S3, z1 = e.y1 * S3, v = h && V.views.get(h.id);       // gone in a fold of stars, a line of light, and there
    ghost3(v, c, 0.5, 0.6, x0, z0); conv3(x0, 1.0, z0, 1.6, 16, c, 0.25, 0.14); starmap3(x0, z0, 1.0, 0.5, c, -8, { r0: 1.3 }); ring3(x0, z0, 1.1, 0.1, 0.26, c, 0.8, true); ghostTrail(v, c, x0, z0, x1, z1, 4);
    streak3(x0, z0, x1, z1, 0.9, 0.42, c, 0.6, 0.75); streak3(x0, z0, x1, z1, 0.4, 0.36, STAR2, 0.8, 0.55); streak3(x0, z0, x1, z1, 0.14, 0.3, '#ffffff', 1.0, 0.7); bolt3(x0, 1.1, z0, x1, 1.1, z1, '#ffffff', 0.05, 0.2, 0.18, 7);
    impactC(x, z, c, 1.25, false); xcut(x, 1.0, z, 3.2, c, 0.32); xcut(x, 1.0, z, 2.2, STAR2, 0.26); },
  tavi1C(e, x, z, c) { const a = e.ang; slash3(x, z, a, 0.46, 2.8, 0.32, c, 0.9, { thin: 1, op: 0.45 }); slash3(x, z, a, 0.46, 1.9, 0.38, STAR2, 1.0, { thin: 1, op: 0.3, edge: 0.5 }); starmap3(x, z, 1.2, 0.5, c, 7);
    for (let i = -2; i <= 2; i++) { const q = a + i * 0.17, cx = Math.cos(q), cz = Math.sin(q); glint3(x + cx * 1.0, 1.15, z + cz * 1.0, 1.1, 0.3, '#ffffff'); streak3(x + cx * 0.4, z + cz * 0.4, x + cx * 3.4, z + cz * 3.4, 0.1, 0.3, i % 2 ? STAR2 : c, 0.95, 0.6); } stars3(x + Math.cos(a) * 0.7, 1.1, z + Math.sin(a) * 0.7, 14, c, 3, 0.6); },
  tavi1rC(e, x, z, c) { ring3(x, z, 3.0, 0.3, 0.42, c, 0.9, true); ring3(x, z, 2.0, 0.2, 0.34, STAR2, 0.7, true); ring3(x, z, 1.2, 0.15, 0.26, '#ffffff', 0.6, true); starmap3(x, z, 1.8, 0.6, c, -9, { r0: 2.6 }); conv3(x, 1.0, z, 2.6, 22, c, 0.35, 0.15); glint3(x, 1.5, z, 2.2, 0.4, '#ffffff'); later(0.3, () => { flash3(x, 1.1, z, 2.6, 0.24, c); stars3(x, 1.1, z, 16, c, 3.2, 0.5); }); },
  tavi2C(e, x, z, c, h) { const x1 = e.x1 * S3, z1 = e.y1 * S3, v = h && V.views.get(h.id);       // he leaves as a comet
    ghost3(v, c, 0.55, 0.65); ring3(x, z, 0.3, 1.9, 0.42, c, 0.95); ring3(x, z, 0.2, 1.2, 0.3, '#ffffff', 0.7); starmap3(x, z, 1.6, 0.7, c, 9); pillar3(x, z, 0.26, 4.5, 0.36, c, 0.32); stars3(x, 0.7, z, 22, c, 4, 0.7); twinkle(x, 1.4, z, 1.2, 5, c);
    streak3(x, z, x1, z1, 1.3, 0.5, c, 0.5, 0.7); streak3(x, z, x1, z1, 0.6, 0.42, STAR2, 0.7, 0.55); streak3(x, z, x1, z1, 0.2, 0.34, '#ffffff', 0.95, 0.75); ghostTrail(v, c, x, z, x1, z1, 5); if (!e.again) glint3(x, 2.6, z, 2.6, 0.5, '#ffffff'); },
  tavi2lC(e, x, z, c) { impactC(x, z, c, (e.r || 190) * S3, true); slash3(x, z, 0, Math.PI, (e.r || 190) * S3, 0.34, c, 0.7, { op: 0.3, edge: 0.6 }); for (let i = 0; i < 3; i++) later(0.06 + i * 0.07, () => { const a = Math.random() * TAU, d = 0.8 + Math.random() * 1.2; starFall(x + Math.cos(a) * d, z + Math.sin(a) * d, i % 2 ? STAR2 : c); }); },
  taviPC(e, x, z, c, h) { cut3(x, 1.0, z, 3.8, 0.5, c, 0.32); cut3(x, 1.0, z, 3.8, -0.5, STAR2, 0.32); cut3(x, 1.0, z, 2.8, 0.5, '#ffffff', 0.24, 0.14); cut3(x, 1.0, z, 2.8, -0.5, '#ffffff', 0.24, 0.14); impactC(x, z, c, 1.2, false); for (let i = 0; i < 3; i++) later(0.05 * i, () => starFall(x + (Math.random() - .5) * 1.4, z + (Math.random() - .5) * 1.4, i % 2 ? STAR2 : c)); if (h) rise3(h.x * S3, h.y * S3, 0.5, 10, '#7dff9a', 1.8, 0.7); },
  hitC(e, x, z, c) { const ax = (e.ax || 0) * S3, az = (e.ay || 0) * S3, a = Math.atan2(z - az, x - ax); cut3(x, 1.0, z, e.big ? 2.8 : 2.0, (Math.random() < 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.5), c, 0.24); cut3(x, 1.0, z, 1.4, 0.2, '#ffffff', 0.18, 0.08); flash3(x, 1, z, e.big ? 1.9 : 1.2, 0.18, c); glint3(x + Math.cos(a) * 0.2, 1.3, z + Math.sin(a) * 0.2, e.big ? 1.6 : 1.0, 0.26, '#ffffff'); stars3(x, 1, z, e.big ? 12 : 6, c, 2.6, 0.45); if (e.big) ring3(x, z, 0.2, 1.0, 0.3, STAR2, 0.8); },
  castC(e, x, z, c) { starmap3(x, z, e.ult ? 2.6 : 1.3, e.ult ? 0.9 : 0.5, c, e.ult ? 6 : 4); ring3(x, z, 0.3, e.ult ? 2.4 : 1.2, 0.36, c, 0.8, true); if (e.ult) { skyline3(x, z, c, 0.3, 0.5, 0, 0.01); twinkle(x, 2.2, z, 1.6, 8, c); stars3(x, 1, z, 16, c, 3, 0.8); } },
  deathC(e, x, z, c) { starmap3(x, z, 1.8, 1.4, c, -6, { r0: 2.4, gk: 0.9, fout: 0.2 }); conv3(x, 1.0, z, 2.4, 26, c, 0.5, 0.16); later(0.45, () => { flash3(x, 1.2, z, 3.4, 0.4, '#ffffff'); pillar3(x, z, 0.5, 9, 0.9, c, 0.7); skyline3(x, z, c, 0.34, 0.8, 0, 0.01); rise3(x, z, 0.9, 40, c, 5, 1.1, 0.18); rise3(x, z, 0.6, 18, STAR2, 6.5, 0.9, 0.15); ring3(x, z, 0.3, 2.6, 0.6, c, 0.9); sunburst3(x, z, 2.2, 14, c, 0.5, 0.14, 0.12); twinkle(x, 2.4, z, 1.6, 10, c); shake(0.2); }); },
  tavi0(e, x, z, c) { const a = e.ang, mx = x + Math.cos(a) * 0.7, mz = z + Math.sin(a) * 0.7; flash3(mx, 1.2, mz, 1.5, 0.18, c); vring3(mx, 1.15, mz, a, 0.1, 0.55, 0.26, c, 0.9); grit(mx, 1.1, mz, 5, c, 1.6); },
  tavi0h(e, x, z, c, h) { flash3(x, 1, z, 1.8, 0.22, c); ring3(x, z, 0.2, 1.0, 0.3, c, 0.9); sparks(x, 1, z, 8, c, 3, 0.14, 0.4, 1); glint3(x, 1.5, z, 1.4, 0.3, '#ffffff'); markFx(e.tid, h, c, e.dur || 3.5); },
  tavi0b(e, x, z, c, h) { const x0 = e.x0 * S3, z0 = e.y0 * S3, x1 = e.x1 * S3, z1 = e.y1 * S3, v = h && V.views.get(h.id);
    ghost3(v, c, 0.45, 0.55, x0, z0); grit(x0, 1.0, z0, 12, c, 2.2); ring3(x0, z0, 0.8, 0.15, 0.28, c, 0.7, true); streak3(x0, z0, x1, z1, 0.6, 0.38, c, 0.6, 0.75); streak3(x0, z0, x1, z1, 0.16, 0.28, '#ffffff', 0.95, 0.6);
    xcut(x, 1.0, z, 2.6, c, 0.3); flash3(x, 1, z, 2.4, 0.24, c); ring3(x, z, 0.2, 1.2, 0.34, c, 0.9); sparks(x, 0.9, z, 12, c, 3.6, 0.15, 0.4, 1); grit(x, 1.2, z, 8, '#ffffff', 2.4); },
  tavi1(e, x, z, c) { const a = e.ang; slash3(x, z, a, 0.44, 2.6, 0.3, c, 0.9, { thin: 1, op: 0.4 }); slash3(x, z, a, 0.44, 1.6, 0.36, '#ffffff', 1.0, { thin: 1, op: 0.25, edge: 0.5 });
    for (let i = -2; i <= 2; i++) { const q = a + i * 0.17; glint3(x + Math.cos(q) * 1.0, 1.15, z + Math.sin(q) * 1.0, 0.9, 0.28, '#ffffff'); } grit(x + Math.cos(a) * 0.6, 1.1, z + Math.sin(a) * 0.6, 8, c, 2.6); },
  tavi1r(e, x, z, c) { ring3(x, z, 2.2, 0.3, 0.4, c, 0.85, true); ring3(x, z, 1.4, 0.2, 0.3, '#ffffff', 0.5, true); glint3(x, 1.4, z, 1.6, 0.35, '#ffffff'); conv3(x, 1.0, z, 1.8, 10, c, 0.35, 0.14); },
  tavi2(e, x, z, c, h) { const x1 = e.x1 * S3, z1 = e.y1 * S3, v = h && V.views.get(h.id); ghost3(v, c, 0.5, 0.6); ring3(x, z, 0.3, 1.5, 0.4, c, 0.9); decal3(GX.tex.swirl, x, z, 1.3, 0.5, c, 0.7, { spin: 9, r0: 0.4 }); grit(x, 0.8, z, 16, c, 3.2); grit(x, 1.2, z, 8, '#ffffff', 2.4);
    streak3(x, z, x1, z1, 0.9, 0.42, c, 0.5, 0.7); streak3(x, z, x1, z1, 0.25, 0.32, '#ffffff', 0.9, 0.55); if (!e.again) glint3(x, 2.4, z, 2, 0.45, '#ffffff'); },
  tavi2l(e, x, z, c) { const r = e.r * S3; slash3(x, z, 0, Math.PI, r, 0.32, c, 0.7, { op: 0.32, edge: 0.6 }); later(0.05, () => slash3(x, z, 0, Math.PI, r * 0.7, 0.3, '#ffffff', 1.1, { thin: 1, op: 0.3, edge: 0.5 })); ring3(x, z, 0.3, r * 1.05, 0.4, c, 0.9); decal3(GX.tex.swirl, x, z, r, 0.55, c, 0.6, { spin: -10, r0: r * 0.3 });
    grit(x, 0.6, z, 22, c, 4.2); grit(x, 0.9, z, 10, '#ffffff', 3); sparks(x, 0.5, z, 10, c, r * 2.4, 0.15, 0.45, 1); smoke(x, 0.1, z, 5, '#d8cfb4', 0.5, 0.5, 0.5); FX.shake = Math.max(FX.shake, 0.1); },
  taviP(e, x, z, c, h) { cut3(x, 1.0, z, 3.2, 0.5, c, 0.3); cut3(x, 1.0, z, 2.6, 0.5, '#ffffff', 0.24, 0.14); flash3(x, 1, z, 2.6, 0.24, c); ring3(x, z, 0.2, 1.3, 0.36, c, 0.9); glint3(x, 1.6, z, 2.0, 0.4, '#ffffff'); grit(x, 1.1, z, 14, c, 3.4); if (h) rise3(h.x * S3, h.y * S3, 0.5, 10, '#7dff9a', 1.8, 0.7); },
  /* the built-in heal */
  mend(e, x, z, c) { ring3(x, z, 0.3, 1.5, 0.5, c, 0.9); ring3(x, z, 0.2, 1.15, 0.6, MEND.c2, 0.8, true); decal3(GX.tex.rune, x, z, 1.25, 0.9, c, 0.75, { spin: 2, r0: 0.4 }); pillar3(x, z, 0.6, 3.0, 0.8, c, 0.4); rise3(x, z, 0.7, 22, c, 2.0, 1.0, 0.15); rise3(x, z, 0.5, 12, MEND.c2, 1.7, 1.0, 0.13);       /* green for health, blue for the mana that comes with it */ for (let i = 0; i < 3; i++) later(i * 0.1, () => glint3(x + (Math.random() - .5) * 0.9, 0.9 + Math.random() * 1.4, z + (Math.random() - .5) * 0.9, 1.0, 0.45, '#ffffff')); },
  /* Lyra */
  lyra0c(e, x, z, c) { const mx = x + Math.cos(e.ang) * 0.7, mz = z + Math.sin(e.ang) * 0.7; flash3(mx, 1.5, mz, 1.6, 0.2, c); vring3(mx, 1.3, mz, e.ang, 0.15, 0.7, 0.3, c, 0.9); glint3(mx, 1.6, mz, 1.3, 0.3, '#ffffff');
    shards3(mx, 1.4, mz, 4, lite(c, 0.5), 2.2, 0.35); smoke(mx, 1.3, mz, 3, '#eaf8ff', 0.3, 0.5, 0.3); },       // (a breath of frost off her staff)
  lyra0(e, x, z, c) { const r = e.r * S3; decal3(GX.tex.frost, x, z, r * 1.05, 1.3, lite(c, 0.3), 0.85, { fin: 0.04, fout: 0.6, r0: r * 0.5, gk: 0.1 }); ring3(x, z, r * 0.3, r * 1.05, 0.4, c, 0.9); flash3(x, 0.8, z, r * 1.2, 0.24, c);       // Arc Bolt bursts: the ground frosted, ice standing up out of it, splinters flung out
    spikes3(x, z, r * 0.55, 8, lite(c, 0.45), 0.9, 0.8, { glow: 1, lean: 0.55, w: 0.13 }); shards3(x, 0.9, z, 10, lite(c, 0.5), r * 2.6, 0.6); smoke(x, 0.2, z, 6, '#eaf8ff', r * 0.45, 0.7, r * 0.5);
    sparks(x, 0.6, z, 12, '#ffffff', r * 2.6, 0.14, 0.5, 0.9); glint3(x, 1.0, z, 2.2, 0.35, '#ffffff'); },
  lyra1(e, x, z, c) { const r = e.r * S3; frostBurst(x, z, r, c); spikes3(x, z, r * 0.95, 16, lite(c, 0.4), 1.3, 1.4, { glow: 1, lean: 0.25, w: 0.17 });       // Frost Ring: a crown of ice inside, a ring of spikes at its edge decal3(GX.tex.frost, x, z, r, 1.7, lite(c, 0.3), 0.9, { fin: 0.04, fout: 0.5, r0: r * 0.6, gk: 0.08 }); ring3(x, z, r * 0.3, r * 1.03, 0.45, c, 0.9); ring3(x, z, r * 0.2, r * 0.8, 0.6, '#ffffff', 0.5, true);
    flash3(x, 0.5, z, r * 1.4, 0.25, c); smoke(x, 0.1, z, 9, '#e8f8ff', r * 0.5, 0.9, r * 0.7); sparks(x, 0.4, z, 14, '#ffffff', r * 2.4, 0.14, 0.6, 1.4); FX.shake = Math.max(FX.shake, 0.12); },
  lyra1r(e, x, z, c) { iceCoat(e.tid, c, e.dur || 1.2); },       // Frost Ring has rooted a hero: frozen where they stand
  lyra2c(e, x, z, c) { pillar3(x, z, 0.45, 5, 0.6, lite(c, 0.3), 0.5); flash3(x, 2.2, z, 2.4, 0.35, c); glint3(x, 2.6, z, 2.2, 0.5, '#ffffff'); shards3(x, 2.4, z, 6, lite(c, 0.5), 2.6, 0.5); rise3(x, z, 0.8, 14, '#eaf8ff', 1.6, 0.9, 0.12); },
  /* Zephyr */
  zephyr0(e, x, z, c) { const a = e.ang, mx = x + Math.cos(a) * 0.8, mz = z + Math.sin(a) * 0.8; for (let i = 0; i < 3; i++) later(i * 0.04, () => vring3(mx + Math.cos(a) * i * 0.5, 1.15, mz + Math.sin(a) * i * 0.5, a, 0.15, 0.6 + i * 0.25, 0.3, c, 0.85)); flash3(mx, 1.2, mz, 1.8, 0.2, c); ring3(x, z, 0.3, 1.0, 0.3, c, 0.6, true); },
  zephyr1(e, x, z, c) { const r = e.r * S3; ring3(x, z, r * 1.2, r * 0.3, 0.35, c, 0.8, true); flash3(x, 1, z, r * 1.2, 0.25, c); smoke(x, 0.1, z, 6, '#dff6ff', 0.6, 0.6, r * 0.6); },
  zephyr2c(e, x, z, c) { decal3(GX.tex.rune, x, z, 1.5, 0.7, c, 0.85, { spin: -6, r0: 0.5 }); ring3(x, z, 1.8, 0.3, 0.55, c, 0.8, true); },
  /* Orin */
  orin0(e, x, z, c) { ring3(x, z, 1.9, 0.5, 0.32, c, 0.9, true); ring3(x, z, 0.3, 1.5, 0.4, c, 0.8); decal3(GX.tex.swirl, x, z, 1.5, 0.6, c, 0.8, { spin: 9, r0: 0.5 }); for (let i = 0; i < 3; i++) later(i * 0.07, () => ring3(x, z, 0.78, 0.6, 0.3, '#ffffff', 0.7, true, 0.3 + i * 0.6)); rise3(x, z, 0.7, 14, c, 2.6, 0.6, 0.13); dome3(x, z, 1.05, 0.45, c, 0.5, { sy: 1.25 }); glint3(x, 2.0, z, 1.4, 0.35, '#ffffff'); },
  orin1(e, x, z, c) { const a = e.ang, mx = x + Math.cos(a) * 0.7, mz = z + Math.sin(a) * 0.7; flash3(mx, 1.2, mz, 1.8, 0.18, c); for (let i = 0; i < 3; i++) later(i * 0.05, () => vring3(mx + Math.cos(a) * i * 0.6, 1.15, mz + Math.sin(a) * i * 0.6, a, 0.1, 0.55 + i * 0.3, 0.28, c, 0.9)); streak3(x, z, x + Math.cos(a) * 3.4, z + Math.sin(a) * 3.4, 0.4, 0.3, '#ffffff', 1.1, 0.5); smoke(x, 0.1, z, 3, '#d8cfb4', 0.4, 0.4, 0.3); },
  orin2(e, x, z, c) { const a = e.ang, mx = x + Math.cos(a) * 0.7, mz = z + Math.sin(a) * 0.7; slash3(x, z, a, 0.3, 2.2, 0.36, c, 0.08, { op: 0.5, flat: 1 }); for (let i = 0; i < 3; i++) later(i * 0.04, () => vring3(mx + Math.cos(a) * i * 0.5, 1.15, mz + Math.sin(a) * i * 0.5, a, 0.2, 0.8 + i * 0.4, 0.3, i % 2 ? '#8fd04a' : c, 0.85)); flash3(mx, 1.2, mz, 2.4, 0.22, c); glint3(mx, 1.3, mz, 1.8, 0.35, '#ffffff'); rise3(x, z, 0.6, 8, '#8fd04a', 1.8, 0.5, 0.12); },
  orin2h(e, x, z, c) { brambleLatch(e.tid, c, Math.max(0.3, e.dur || 0.9), !!e.held); flash3(x, 1, z, 2.2, 0.22, c); ring3(x, z, 1.5, 0.4, 0.26, '#8fd04a', 0.9, true); sparks(x, 0.9, z, 10, '#a8d86a', 3.2, 0.13, 0.4, 1); },
  orin2x(e, x, z, c) { brambleBurst(x, z, (e.r || 250) * S3, c); },
  orin1m(e, x, z, c, h) { huntMark(e.tid, e.id, c, e.dur || 4, e.until); glint3(x, 2.0, z, 1.0, 0.3, c); },
  orin1x(e, x, z, c) { flash3(x, 1.3, z, 1.9, 0.2, c); ring3(x, z, 0.2, 1.1, 0.28, c, 0.95, false, 0.9); glint3(x, 1.9, z, 1.5, 0.3, '#ffffff'); sparks(x, 1.3, z, 9, c, 3.6, 0.13, 0.4, 1.1); },
  mira0(e, x, z, c) { const a = e.ang, mx = x + Math.cos(a) * 0.7, mz = z + Math.sin(a) * 0.7; slash3(x, z, a, 0.24, 1.8, 0.3, c, 0.08, { op: 0.5, flat: 1 }); vring3(mx, 1.15, mz, a, 0.12, 0.6, 0.26, c, 0.9); flash3(mx, 1.2, mz, 1.6, 0.18, c); },
  mira1c(e, x, z) { tossFx(e.x0 * S3, e.y0 * S3, x, z, 0.28); },
  mira1(e, x, z, c) { const r = e.r * S3; snapFx(x, z, c, 1.3); ring3(x, z, r * 0.3, r, 0.4, c, 0.9); decal3(GX.tex.mark, x, z, r, 0.8, c, 0.8, { spin: 2, r0: r * 0.5 }); smoke(x, 0.1, z, 7, '#cfc6b0', 0.6, 0.6, r * 0.5); debris(x, 0.1, z, 6, '#7a7468', 2.4, 0.15, 0.5); sparks(x, 0.4, z, 12, c, 3.4, 0.15, 0.5, 1.2); FX.shake = Math.max(FX.shake, 0.08); },
  mira2(e, x, z, c) { decal3(GX.tex.mark, x, z, 1.7, 1.0, c, 0.9, { spin: 2.5, r0: 0.5 }); ring3(x, z, 0.3, 1.8, 0.5, c, 0.9); pillar3(x, z, 0.6, 3.6, 0.7, c, 0.45); rise3(x, z, 0.8, 14, lite(c), 2, 0.9); for (let i = 0; i < 3; i++) later(i * 0.1, () => glint3(x + (i - 1) * 0.5, 2.6 + (i % 2) * 0.3, z, 1.3, 0.45, '#ffffff')); },
  /* Sera */
  sera0(e, x, z, c) { const r = e.r * S3; decal3(GX.tex.rune, x, z, r, 1.0, c, 0.85, { spin: 1.6, r0: r * 0.4 }); pillar3(x, z, r * 0.7, 3.2, 0.9, c, 0.3); ring3(x, z, r * 0.3, r, 0.5, c, 0.9); rise3(x, z, r * 0.9, 30, lite(c), 1.9, 1.0, 0.15);
    for (let i = 0; i < 3; i++) later(i * 0.12, () => glint3(x + (Math.random() - .5) * r, 0.8 + Math.random() * 1.6, z + (Math.random() - .5) * r, 1.1, 0.45, '#ffffff')); },
  sera1(e, x, z, c) { const a = e.ang, mx = x + Math.cos(a) * 0.7, mz = z + Math.sin(a) * 0.7; flash3(mx, 1.4, mz, 1.6, 0.2, c); vring3(mx, 1.2, mz, a, 0.12, 0.6, 0.28, c, 0.9); },
  sera1h(e, x, z, c) { bindFx(x, z, c, Math.max(0.4, e.dur || 1.2)); flash3(x, 1, z, 2.2, 0.25, c); sparks(x, 1, z, 10, c, 3, 0.14, 0.45, 1); },
  sera2(e, x, z, c) { const r = e.r * S3, P = e.pts || []; decal3(GX.tex.rune, x, z, r, 1.5, c, 0.8, { spin: 0.8, r0: r * 0.2, gk: 0.3 }); ring3(x, z, r * 0.2, r, 0.6, c, 0.9); ring3(x, z, r * 0.15, r * 0.9, 0.8, '#ffffff', 0.5, true); pillar3(x, z, 1.1, 5, 1.0, c, 0.5); flash3(x, 1.6, z, 5, 0.4, c);
    cut3(x - 1.0, 2.1, z, 3.4, 0.55, '#ffffff', 0.7, 0.9); cut3(x + 1.0, 2.1, z, 3.4, -0.55, '#ffffff', 0.7, 0.9);      // a pair of wings of light
    rise3(x, z, r * 0.9, 46, lite(c), 2.2, 1.2, 0.16);
    for (let i = 0; i < P.length; i += 2) { const px = P[i] * S3, pz = P[i + 1] * S3; pillar3(px, pz, 0.6, 3.6, 0.9, c, 0.5); ring3(px, pz, 0.2, 1.1, 0.5, c, 0.9); glint3(px, 2.5, pz, 1.5, 0.5, '#ffffff'); } },
  /* Miel */
  miel0(e, x, z, c) { const a = e.ang, mx = x + Math.cos(a) * 0.75, mz = z + Math.sin(a) * 0.75; flash3(mx, 1.5, mz, 1.5, 0.2, c); vring3(mx, 1.2, mz, a, 0.14, 0.7, 0.3, c, 0.9);       // the swarm leaving the skep
    for (let i = 0; i < 14; i++) { const q = a + (Math.random() - .5) * 0.9, sp = 3 + Math.random() * 5; FX.add.emit(mx, 1.0 + Math.random() * 0.6, mz, Math.cos(q) * sp, (Math.random() - .3) * 1.4, Math.sin(q) * sp, 0.35 + Math.random() * 0.2, 0.11, 0.02, Math.random() < 0.35 ? '#ffffff' : c, 1, 0, 1.5); } },
  miel0a(e, x, z, c) { ring3(x, z, 0.15, 0.85, 0.4, c, 0.8); rise3(x, z, 0.45, 12, lite(c), 1.7, 0.8, 0.12); glint3(x, 1.7, z, 1.0, 0.4, '#ffffff'); },       // honey left on a friend
  miel1(e, x, z, c) { const r = e.r * S3; dome3(x, z, r, 0.8, c, 0.38, { sy: 0.4 }); ring3(x, z, r * 0.25, r, 0.45, c, 0.9); decal3(GX.tex.comb, x, z, r, 0.7, c, 0.8, { r0: r * 0.5 }); rise3(x, z, r * 0.85, 22, lite(c), 1.6, 0.9, 0.13);       // the comb coming up out of the ground
    for (let i = 0; i < 3; i++) later(i * 0.1, () => glint3(x + (Math.random() - .5) * r, 0.5 + Math.random() * 0.8, z + (Math.random() - .5) * r, 1.0, 0.4, '#ffffff')); },
  miel2h(e, x, z, c) { flash3(x, 1.0, z, 1.8, 0.2, c); sparks(x, 1.0, z, 8, c, 3, 0.1, 0.3, 1); ring3(x, z, 0.9, 0.2, 0.28, c, 0.8, true, 0.6); },       // stung as the hive burst out
  miel2(e, x, z, c) { const r = e.r * S3; flash3(x, 1.4, z, 4.5, 0.35, c); ring3(x, z, 0.3, r, 0.55, c, 0.9); ring3(x, z, 0.2, r * 0.8, 0.8, '#ffffff', 0.45, true); pillar3(x, z, 0.9, 4.2, 0.8, c, 0.4); decal3(e.q ? GX.tex.comb : GX.tex.swirl, x, z, r, 1.1, c, 0.6, { spin: -3, r0: r * 0.3 });       // the whole hive out at once
    if (e.q) { later(0.12, () => ring3(x, z, r * 0.3, r * 1.05, 0.5, '#ffffff', 0.5, true, 0.5)); glint3(x, 3.0, z, 2.2, 0.6, '#fff4c8'); FX.shake = Math.max(FX.shake, 0.08); }
    for (let i = 0; i < 40; i++) { const q = Math.random() * TAU, sp = 3 + Math.random() * 5; FX.add.emit(x, 0.8 + Math.random() * 1.2, z, Math.cos(q) * sp - Math.sin(q) * 2.5, 0.5 + Math.random() * 1.5, Math.sin(q) * sp + Math.cos(q) * 2.5, 0.5 + Math.random() * 0.3, 0.13, 0.02, Math.random() < 0.3 ? '#ffffff' : c, 1, 0, 1.2); }
    FX.shake = Math.max(FX.shake, 0.1); },
  /* Hesta */
  lyra2r(e, x, z, c) {       // a Starfall has taken hold of somebody: ice closes round them
    iceCoat(e.tid, c, e.dur || 2); flash3(x, 1.0, z, 2.6, 0.25, c); pillar3(x, z, 0.5, 3.0, 0.45, lite(c, 0.3), 0.4); ring3(x, z, 1.9, 0.5, 0.3, c, 0.9, true, 0.1); glint3(x, 2.2, z, 1.5, 0.4, '#ffffff'); smoke(x, 0.2, z, 6, '#eaf8ff', 0.7, 0.8, 0.6);
    if (UI.state === 'play') snd('ice', 0.5); if (V.me && e.tid === V.me.id) text3(x, 3.0, z, 'FROZEN', c, true, 1.1); },
  sorrel0(e, x, z, c) {       // Fade Out: the cape drawn over, and the air closes where she stood
    ring3(x, z, 1.5, 0.3, 0.32, c, 0.7, true, 0.1); ring3(x, z, 1.1, 0.2, 0.42, '#ffffff', 0.4, true, 0.6); smoke(x, 0.2, z, 6, '#cfd8cc', 0.7, 0.6, 0.5);
    for (let i = 0; i < 12; i++) { const a = Math.random() * TAU, r = 0.9 + Math.random() * 0.6; FX.alpha.emit(x + Math.cos(a) * r, 0.2 + Math.random() * 1.4, z + Math.sin(a) * r, -Math.cos(a) * 1.9, 0.3, -Math.sin(a) * 1.9, 0.45, 0.1, 0.04, i % 3 ? '#b9a8c8' : '#dfe6c8', 0.85, 0.3, 1); } },
  sorrel1(e, x, z, c) {       // Blast Charge: thrown low, it bursts in a fan before her
    const a = e.ang, r = e.r * S3, ca = Math.cos(a), sa = Math.sin(a), mx = x + ca * r * 0.5, mz = z + sa * r * 0.5;
    slash3(x, z, a, NADE_A, r, 0.34, c, 0.08, { op: 0.34, flat: 1 }); later(0.03, () => slash3(x, z, a, NADE_A, r * 1.04, 0.26, '#ffffff', 0.1, { thin: 1, op: 0.3, edge: 0.75 }));
    flash3(mx, 0.8, mz, 4.2, 0.26, '#ffe2b0'); flash3(mx, 0.8, mz, 2.4, 0.18, '#ffffff'); ring3(mx, mz, 0.3, r * 0.55, 0.35, c, 0.9); scorch3(mx, mz, r * 0.42, 2.4);
    smoke(mx, 0.3, mz, 10, '#8a8f96', 0.9, 0.9, 0.9); sparks(mx, 0.6, mz, 18, c, 5, 0.18, 0.5, 1.2, 5); debris(mx, 0.3, mz, 10, '#7a5c3a', 3.2, 0.2, 0.7); streak3(x, z, mx, mz, 0.12, 0.14, '#ffe9b0', 0.9, 0.9); FX.shake = Math.max(FX.shake, 0.16); },
  sorrel1h(e, x, z, c) { flash3(x, 1.0, z, 1.6, 0.18, c); sparks(x, 1.0, z, 7, '#ffe2b0', 3.4, 0.13, 0.35, 1); smoke(x, 0.2, z, 3, '#d8cfb4', 0.4, 0.4, 0.3); },
  /* ---- Odile ---- */
  senka0(e, x, z, c) {       // his needles leave his hand: a glint there, and a thin stroke of light the way they go: as wide as the fan they make (e.fan: the angle from one to the next; none in a match of before kit 29, where they go down one line)
    const hx = x + Math.cos(e.ang) * 0.45, hz = z + Math.sin(e.ang) * 0.45, wide = (e.fan || 0) * (e.cnt >= 4 ? 2 : e.cnt >= 2 ? 1 : 0);
    glint3(hx, 1.05, hz, 0.7 + 0.12 * (e.cnt || 1), 0.16, '#ffffff'); flash3(hx, 1.05, hz, 0.7 + wide, 0.1, c); slash3(x, z, e.ang, 0.2 + wide, 1.15 + wide * 0.9, 0.14 + wide * 0.12, c, 1.05, { thin: 1, op: 0.5, edge: 0.6 });
  },
  senka1(e, x, z, c) {       // she leaves the ground: dust where she stood, and a thread of silk paid out the way she goes
    ring3(x, z, 0.2, 0.9, 0.3, c, 0.5, true); smoke(x, 0.1, z, 4, '#d8cfb4', 0.3, 0.5, 0.3); beam3(x, 0.9, z, e.x1 * S3, 0.9, e.y1 * S3, 0.022, (e.dur || 0.4) + 0.35, c, 0.5);
  },
  senka1l(e, x, z, c) { ring3(x, z, 0.25, 0.8, 0.25, c, 0.45, true); smoke(x, 0.1, z, 3, '#d8cfb4', 0.28, 0.45, 0.3); },       // she comes down on nobody
  senka1h(e, x, z, c) {       // she comes down on a hero: the stitch goes in
    const q = heroById(e.tid), tx = q ? q.x * S3 : x, tz = q ? q.y * S3 : z; flash3(tx, 1.0, tz, 1.5, 0.14, '#ffffff'); glint3(tx, 1.1, tz, 1.3, 0.24, c); sparks(tx, 1.0, tz, 8, c, 2.6, 0.1, 0.35, 1); ring3(x, z, 0.3, 1.2, 0.3, c, 0.7, true);
  },
  senka2(e, x, z, c) {       // the lamps go out: a ring of dark closes on her raised hand, a last light is pinched out over it, and its smoke goes up
    ring3(x, z, 3.4, 0.25, 0.5, c, 0.7); ring3(x, z, 2.2, 0.2, 0.42, '#ffffff', 0.35, true); pillar3(x, z, 0.5, 3.2, 0.5, c, 0.25); flash3(x, 2.3, z, 1.6, 0.16, '#fff3c4');
    later(0.42, () => { flash3(x, 2.3, z, 0.5, 0.1, c); smoke(x, 2.3, z, 5, '#3a3350', 0.34, 0.9, 0.25); sparks(x, 2.3, z, 6, '#ffb347', 1.2, 0.07, 0.5, 0.3, 3); });
  },
  /* the Nightbloom (fx 'B'): what is glass in her other looks is blossom here */
  odile0B(e, x, z, c) { const tx = e.tx * S3, tz = e.ty * S3; flash3(x, 1.0, z, 2.2, 0.16, '#ffffff'); petals3(x, 1.0, z, 16, 0.9, BLOOM_P, BLOOM_L, 3.4); ring3(x, z, 0.9, 0.15, 0.22, c, 0.8, true); glint3(x, 1.25, z, 1.5, 0.25, '#ffffff'); trail3(x, z, tx, tz, 0.55, 0.26, c, 0.9, 0.7); trail3(x, z, tx, tz, 0.16, 0.32, '#ffffff', 0.92, 0.8); glassDoor(e.id, x, z, c); },
  odile0hB(e, x, z, c) {       // a cut: a stroke of violet through them, her shape beside them for an instant, and petals off the stroke
    const x0 = e.x0 * S3, z0 = e.y0 * S3, a = e.ang, k = e.again ? 0.62 : 1, ca = Math.cos(a), sa = Math.sin(a), rot = (e.ix % 2 ? 0.75 : -0.75) + (Math.random() - .5) * 0.4, v = V.views.get(e.id);
    if (e.ix > 0) trail3(x0, z0, x, z, 0.3 * k, 0.24, c, 1.0, 0.55);
    cut3(x, 1.05, z, 3.3 * k, rot, c, 0.28, 0.4 * k); cut3(x, 1.05, z, 2.7 * k, rot, '#ffffff', 0.2, 0.15 * k); flash3(x, 1.0, z, 1.8 * k, 0.14, c); petals3(x, 1.05, z, e.again ? 5 : 12, 0.9, BLOOM_P, BLOOM_L, 2.8); blossom3(x, 1.5, z, 0.42 * k, 0.5); glint3(x - ca * 0.8, 1.25, z - sa * 0.8, 1.1 * k, 0.2, '#ffffff');
    if (v) { if (!v.root.visible) { longSnap(v, e.again ? 2 : e.ix % 2); v.face = HP2 - a; v.o.rotation.y = v.face; } ghost3(v, c, 0.34, 0.6, x - ca * 0.95, z - sa * 0.95, true); }
    FX.shake = Math.max(FX.shake, 0.08 * k); },
  odile0xB(e, x, z, c) { ring3(x, z, 0.2, 1.3, 0.26, c, 0.8, true); flash3(x, 1.0, z, 1.7, 0.14, '#ffffff'); petals3(x, 0.9, z, 9, 0.9, BLOOM_P, BLOOM_L, 2.4); glint3(x, 1.3, z, 1.3, 0.22, '#ffffff');
    const v = V.views.get(e.id); if (v && v.lg) { if (e.back) { longSnap(v, 2); lgSet(v.lg.c, LONG.guard); longSolve(v, 1); }
      else { longSnap(v, 1); v.lg.out = 0.36; later(0.02, () => { bladeTrail(v, c, 0.2, 0.24); bladeTrail(v, '#ffffff', 0.2, 0.13, { y0: 1.24, op: 0.5 }); }); } } },
  odile1B(e, x, z, c) { ring3(x, z, 1.8, 0.5, 0.5, c, 0.6, true); later(0.12, () => ring3(x, z, 0.3, 1.3, 0.4, BLOOM_P, 0.45, true)); petals3(x, 0.3, z, 10, 1.3, BLOOM_P, BLOOM_L, 1.6, true); glint3(x, 0.4, z, 1.0, 0.3, '#ffffff'); },       // Anneal: she kneels among petals (the lights that rise while she kneels: bloomExtras)
  odile1xB(e, x, z, c) { flash3(x, 1.2, z, 2.0, 0.18, '#ffffff'); ring3(x, z, 0.3, 1.5, 0.3, c, 0.8); glint3(x, 1.7, z, 1.9, 0.3, '#ffffff'); petals3(x, 0.6, z, 12, 1.0, BLOOM_P, BLOOM_L, 3.0, true);
    const v = V.views.get(e.id); if (v && v.lg) later(0.1, () => { if (v.clip && v.clipX === 4) { bladeTrail(v, c, 0.13, 0.26); bladeTrail(v, '#ffffff', 0.13, 0.14, { y0: 1.24, op: 0.5 }); } }); },
  odile2B(e, x, z, c) {       // Quicksilver: a ring of the orchard's pink bursts from her, green fire runs out along the ground between violet lines, and the air is full of petals
    ring3(x, z, 0.4, 2.7, 0.42, c, 0.9); ring3(x, z, 0.3, 1.8, 0.3, '#ffffff', 0.7, true); flash3(x, 1.2, z, 3.2, 0.24, '#ffffff'); pillar3(x, z, 0.9, 3.2, 0.45, BLOOM_V, 0.4);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.3; streak3(x + Math.cos(a) * 0.5, z + Math.sin(a) * 0.5, x + Math.cos(a) * 2.8, z + Math.sin(a) * 2.8, 0.24, 0.34, i % 2 ? BLOOM_G : BLOOM_V, 0.3, 0.6); }
    petals3(x, 1.2, z, 34, 1.4, BLOOM_P, BLOOM_L, 4.2); for (let i = 0; i < 3; i++) later(i * 0.1, () => blossom3(x + (Math.random() - .5) * 1.6, 1.2 + Math.random() * 1.2, z + (Math.random() - .5) * 1.6, 0.4, 0.6)); FX.shake = Math.max(FX.shake, 0.16);
    const v = V.views.get(e.id); if (v && v.lg) { later(0.2, () => { if (v.root.visible) { v.b.wpnR.updateWorldMatrix(true, false); v.b.wpnR.localToWorld(_bt.set(0, 1.3, 0)); glint3(_bt.x, _bt.y, _bt.z, 1.5, 0.3, '#ffffff'); } }); later(0.5, () => { bladeTrail(v, BLOOM_G, 0.19, 0.28); bladeTrail(v, '#ffffff', 0.19, 0.14, { y0: 1.24, op: 0.5 }); }); } },
  hitB(e, x, z, c) { cut3(x, 1.0, z, e.big ? 2.7 : 1.9, (Math.random() < 0.5 ? 1 : -1) * (0.4 + Math.random() * 0.5), c, 0.24); cut3(x, 1.0, z, 1.3, 0.2, '#ffffff', 0.18, 0.08); flash3(x, 1, z, e.big ? 1.8 : 1.1, 0.16, c); petals3(x, 1.0, z, e.big ? 9 : 4, 0.7, BLOOM_P, BLOOM_L, 2.2); if (e.big) blossom3(x, 1.5, z, 0.36, 0.45); },
  deathB(e, x, z, c) { petals3(x, 1.0, z, 34, 1.6, BLOOM_P, BLOOM_L, 3.0, true); ring3(x, z, 0.3, 2.2, 0.5, c, 0.7, true); later(0.3, () => { flash3(x, 1.2, z, 2.8, 0.34, '#ffffff'); pillar3(x, z, 0.6, 3.4, 0.6, c, 0.35); }); },
  odile0(e, x, z, c) {       // into the glass: she breaks up where she stood, and a line of light runs to the one she goes for
    const tx = e.tx * S3, tz = e.ty * S3; flash3(x, 1.0, z, 2.4, 0.16, '#ffffff'); shards3(x, 1.0, z, 12, c, 4.2, 0.5); ring3(x, z, 0.9, 0.15, 0.22, c, 0.8, true); glint3(x, 1.25, z, 1.7, 0.25, '#ffffff'); trail3(x, z, tx, tz, 0.5, 0.24, c, 0.9, 0.7); trail3(x, z, tx, tz, 0.16, 0.3, '#ffffff', 0.92, 0.8); glassDoor(e.id, x, z, c); },
  odile0b(e, x, z, c) {       // Glasswalk pressed again in the glass: where she went in answers, for her own side (the other is not told which way she will come)
    const h = heroById(e.id); if (!h || !(V.team < 0 || h.team === V.team)) return;
    if (e.on) { ring3(x, z, 1.5, 0.6, 0.22, '#ffffff', 0.9, true); glint3(x, 1.4, z, 1.5, 0.25, '#ffffff'); sparks(x, 0.4, z, 6, c, 1.6, 0.12, 0.4, 2, -1); } else ring3(x, z, 0.6, 1.3, 0.24, c, 0.6, true);
    if (h === G.player) text3(x, 2.5, z, e.on ? 'BACK HERE' : 'TO THEM', e.on ? '#ffffff' : c, false, 0.7); },
  odile0h(e, x, z, c) {       // a cut: a stroke of light through them, a streak from where the last one fell, splinters off it, and for an instant her shape beside them
    const x0 = e.x0 * S3, z0 = e.y0 * S3, a = e.ang, k = e.again ? 0.62 : 1, ca = Math.cos(a), sa = Math.sin(a), rot = (e.ix % 2 ? 0.75 : -0.75) + (Math.random() - .5) * 0.4, v = V.views.get(e.id);
    if (e.ix > 0) trail3(x0, z0, x, z, 0.26 * k, 0.22, c, 1.0, 0.55);
    cut3(x, 1.05, z, 3.2 * k, rot, c, 0.26, 0.36 * k); cut3(x, 1.05, z, 2.7 * k, rot, '#ffffff', 0.2, 0.16 * k);
    flash3(x, 1.0, z, 1.9 * k, 0.14, c); shards3(x, 1.0, z, e.again ? 3 : 7, c, 3.6, 0.4); glint3(x - ca * 0.8, 1.25, z - sa * 0.8, 1.1 * k, 0.2, '#ffffff');
    if (v) { if (!v.root.visible) { longSnap(v, e.again ? 2 : e.ix % 2); v.face = HP2 - a; v.o.rotation.y = v.face; } ghost3(v, c, 0.26, 0.55, x - ca * 0.95, z - sa * 0.95, true); }       // (the shape of her making this cut, turned to them: nobody sees her just now, so she can be set to it)
    FX.shake = Math.max(FX.shake, 0.08 * k); },
  odile0x(e, x, z, c) { ring3(x, z, 0.2, 1.3, 0.26, c, 0.8, true); flash3(x, 1.0, z, 1.8, 0.14, '#ffffff'); shards3(x, 0.9, z, 6, c, 2.6, 0.35); glint3(x, 1.3, z, 1.3, 0.22, '#ffffff');       // out of it again, at the end of a cut across
    const v = V.views.get(e.id); if (v && v.lg) { if (e.back) { longSnap(v, 2); lgSet(v.lg.c, LONG.guard); longSolve(v, 1); }       // (back where she went in: she steps out standing to her guard)
      else { longSnap(v, 1); v.lg.out = 0.36; later(0.02, () => { bladeTrail(v, c, 0.2, 0.22); bladeTrail(v, '#ffffff', 0.2, 0.13, { y0: 1.24, op: 0.5 }); }); } } },
  odile1(e, x, z, c) { ring3(x, z, 1.7, 0.5, 0.5, c, 0.6, true); later(0.12, () => ring3(x, z, 0.3, 1.2, 0.4, '#ffffff', 0.45, true)); glint3(x, 0.4, z, 1.0, 0.3, '#ffffff'); },       // Anneal: down on one knee (what rises round her while she kneels is drawn with her: annealExtras)
  odile1x(e, x, z, c) { flash3(x, 1.2, z, 2.0, 0.18, '#ffffff'); ring3(x, z, 0.3, 1.5, 0.3, c, 0.8); glint3(x, 1.7, z, 1.9, 0.3, '#ffffff'); sparks(x, 1.2, z, 9, c, 3, 0.12, 0.35, 1);       // up, with a keen edge
    const v = V.views.get(e.id); if (v && v.lg) later(0.1, () => { if (v.clip && v.clipX === 4) { bladeTrail(v, c, 0.13, 0.24); bladeTrail(v, '#ffffff', 0.13, 0.14, { y0: 1.24, op: 0.5 }); } }); },       // (pressed to rise: the path of the cut she comes up with)
  odile2(e, x, z, c) {       // Quicksilver: a ring bursts from her and bright lines run out along the ground
    ring3(x, z, 0.4, 2.6, 0.4, c, 0.9); ring3(x, z, 0.3, 1.8, 0.3, '#ffffff', 0.7, true); flash3(x, 1.2, z, 3.4, 0.24, '#ffffff'); pillar3(x, z, 0.9, 3.2, 0.45, c, 0.45);
    for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + 0.3; streak3(x + Math.cos(a) * 0.5, z + Math.sin(a) * 0.5, x + Math.cos(a) * 2.7, z + Math.sin(a) * 2.7, 0.22, 0.32, i % 2 ? '#ffffff' : c, 0.3, 0.6); }
    shards3(x, 1.2, z, 8, '#ffffff', 4, 0.45); FX.shake = Math.max(FX.shake, 0.16);
    const v = V.views.get(e.id); if (v && v.lg) { later(0.2, () => { if (v.root.visible) { v.b.wpnR.updateWorldMatrix(true, false); v.b.wpnR.localToWorld(_bt.set(0, 1.3, 0)); glint3(_bt.x, _bt.y, _bt.z, 1.5, 0.3, '#ffffff'); } }); later(0.5, () => { bladeTrail(v, c, 0.19, 0.26); bladeTrail(v, '#ffffff', 0.19, 0.14, { y0: 1.24, op: 0.5 }); }); } },       // (the light at the point of the blade held upright, and the path of the sweep that ends it)
  /* Caelen */
  caelen0(e, x, z, c) {       // Prism Spike: a spray of glass from his crystal hand
    const a = e.ang, ca = Math.cos(a), sa = Math.sin(a); flash3(x + ca * 0.6, 1.2, z + sa * 0.6, 1.6, 0.16, '#ffffff'); vring3(x + ca * 0.7, 1.2, z + sa * 0.7, a, 0.2, 1.0, 0.24, c, 0.8); glint3(x + ca * 0.5, 1.2, z + sa * 0.5, 1.2, 0.22, '#ffffff');
    for (let i = 0; i < 8; i++) { const q = a + (Math.random() - .5) * 0.5, sp = 9 + Math.random() * 6; FX.add.emit(x + ca * 0.6, 1.0 + Math.random() * 0.4, z + sa * 0.6, Math.cos(q) * sp, 0.4, Math.sin(q) * sp, 0.25, 0.22, 0.04, GLASS_C[i % 5], 0.9, 0, 0.2); } },
  caelen0h(e, x, z, c) {       // it strikes: he is full of spikes, and splinters of it go on past him
    const a = e.ang; flash3(x, 1.0, z, 2.2, 0.2, '#ffffff'); glint3(x, 1.3, z, 1.9, 0.32, '#ffffff'); ring3(x, z, 0.2, 1.3, 0.3, c, 0.8, true); glassBits(x, 1.0, z, V.q < 1 ? 6 : 11, 0.55, { ang: a, fan: 1.2, sp: 4.5 });
    if (V.me && (e.id === V.me.id || e.tid === V.me.id)) text3(x, 2.7, z, 'SPIKED', c, false, 0.8); },
  caelen1(e, x, z, c) {       // Shattering Reflection: the mirrors rise in a row (themselves: the area's look, 'mirrors')
    const x0 = e.x0 * S3, z0 = e.y0 * S3, x1 = e.x1 * S3, z1 = e.y1 * S3; streak3(x0, z0, x1, z1, 0.5, 0.4, c, 0.08, 0.6); streak3(x1, z1, x0, z0, 0.5, 0.4, '#ffffff', 0.08, 0.4);
    for (let i = 0; i < 4; i++) { const u = (i + 0.5) / 4, px = lerp(x0, x1, u), pz = lerp(z0, z1, u); later(i * 0.04, () => { ring3(px, pz, 0.1, 0.5, 0.3, GLASS_C[(i + 1) % 5], 0.7, true); glint3(px, 1.9, pz, 1.1, 0.3, '#ffffff'); sparks(px, 0.3, pz, 3, GLASS_C[(i + 1) % 5], 1.6, 0.14, 0.4, 2.4); }); } },
  caelen1h(e, x, z, c) { if (Math.random() < 0.6) { flash3(x, 1.0, z, 0.9, 0.12, '#ffffff'); sparks(x, 1.0, z, 3, GLASS_C[(Math.random() * 5) | 0], 2.6, 0.13, 0.3, 1); } },       // a beam finds somebody
  caelenMx(e, x, z, c) { const v = V.views.get(e.tid), top = ((v && v.top) || 2.2) - 0.3; glint3(x, top, z, 1.8, 0.32, '#ffffff'); ring3(x, z, 0.2, 1.0, 0.3, c, 0.8, true); glassBits(x, top, z, V.q < 1 ? 4 : 7, 0.45, { fan: 6.3, sp: 2.6, s: 0.7 }); },       // a Mirror Mark, spent: it breaks
  caelen2a(e, x, z, c) {       // Crystal Storm, about to burst: its circle, closing (the ground filling under it: the area's look)
    const R = e.r * S3, t = e.t || 0.55; ring3(x, z, R, R, t, c, 0.5, true); ring3(x, z, R, R * 0.2, t, '#ffffff', 0.6, true); conv3(x, 0.9, z, R * 0.9, V.q < 1 ? 8 : 16, c, t, 0.16); },
  caelen2(e, x, z, c) {       // and it bursts: glass of every colour going round and in, and the ground ringing with it
    const r = e.r * S3;
    flash3(x, 1.2, z, r * 2.4, 0.3, '#ffffff'); ring3(x, z, r * 0.15, r * 1.05, 0.45, c, 0.95); ring3(x, z, r * 1.1, r * 0.15, 0.4, '#ffffff', 0.7, true); later(0.12, () => ring3(x, z, r * 0.2, r * 0.9, 0.4, GLASS_C[0], 0.7, true)); later(0.2, () => ring3(x, z, r * 0.2, r * 0.7, 0.4, GLASS_C[2], 0.7, true)); later(0.3, () => ring3(x, z, r * 0.9, r * 0.2, 0.45, GLASS_C[3], 0.7, true));
    decal3(GX.tex.swirl, x, z, r * 1.05, 1.0, c, 0.8, { spin: 11, r0: r * 0.3, gk: 0.25 }); decal3(GX.tex.swirl, x, z, r * 0.7, 1.0, GLASS_C[3], 0.6, { spin: -8, r0: r * 0.2, gk: 0.3 }); decal3(GX.tex.shatter, x, z, r * 0.9, 1.6, '#ffffff', 0.6, { r0: r * 0.5, gk: 0.1, fout: 0.6 }); pillar3(x, z, r * 0.22, 3.6, 0.45, c, 0.4);
    glassBits(x, 0, z, V.q < 1 ? 16 : V.q < 2 ? 26 : 38, 1.05, { r: r * 1.02, s: 1.25 });
    for (let i = 0; i < 24; i++) { const q = Math.random() * TAU, d0 = r * (0.15 + Math.random() * 0.85), sp = 4 + Math.random() * 5, tt = 0.5 + Math.random() * 0.4; FX.add.emit(x + Math.cos(q) * d0, 0.2 + Math.random() * 1.6, z + Math.sin(q) * d0, -Math.sin(q) * sp - Math.cos(q) * d0 / tt * 0.7, 1 + Math.random() * 2.5, Math.cos(q) * sp - Math.sin(q) * d0 / tt * 0.7, tt, 0.26, 0.05, GLASS_C[i % 5], 0.95, 2, 0.3); }
    for (let i = 0; i < 6; i++) { const q = i / 6 * TAU + Math.random() * 0.5; later(i * 0.05, () => glint3(x + Math.cos(q) * r * 0.6, 0.6 + Math.random() * 1.6, z + Math.sin(q) * r * 0.6, 1.3, 0.3, '#ffffff')); }
    debris(x, 0.3, z, 12, '#8fa0b4', 4.2, 0.2, 0.9); FX.shake = Math.max(FX.shake, 0.38); },
  caelen2s(e, x, z, c) { const tx = e.x1 * S3, tz = e.y1 * S3, gc = GLASS_C[(e.sc | 0) % 5]; flash3(x, 0.6, z, 1.4, 0.2, '#ffffff'); streak3(x, z, tx, tz, 0.18, 0.3, gc, 0.7, 0.8); glassBits(x, 0.5, z, V.q < 1 ? 2 : 4, 0.4, { fan: 6.3, sp: 2.8, s: 0.7 }); },       // a piece of his glass goes up with it
  caelen2m(e, x, z, c) { const x0 = e.x0 * S3, z0 = e.y0 * S3, x1 = e.x1 * S3, z1 = e.y1 * S3; for (let i = 0; i < 4; i++) { const u = (i + 0.5) / 4, px = lerp(x0, x1, u), pz = lerp(z0, z1, u); flash3(px, 1.3, pz, 1.5, 0.22, '#ffffff'); glassBits(px, 1.3, pz, V.q < 1 ? 3 : 6, 0.55, { fan: 6.3, sp: 3.4, s: 0.9 }); } },       // and his mirrors
  /* Hana */
  hana0(e, x, z, c) {       // Crane Dart: the blade swept out, a sheet of light off its edge and paper thrown after the cranes
    const a = e.ang, ca = Math.cos(a), sa = Math.sin(a); flash3(x + ca * 0.7, 1.1, z + sa * 0.7, 1.5, 0.16, PAPER_W); slash3(x, z, a, 0.8, 1.5, 0.26, c, 1.1, { thin: 1 });
    paperBurst(x + ca * 0.8, 1.1, z + sa * 0.8, V.q < 1 ? 4 : 7, 0.5, c, PAPER_G, 5, a, 0.5, 0); },
  hana0b(e, x, z, c) {       // Fold Step: gone from where she stood in a puff of paper, a red stroke along the way, and there
    const x0 = e.x0 * S3, z0 = e.y0 * S3, a = Math.atan2(z - z0, x - x0);
    flash3(x0, 1.0, z0, 1.6, 0.18, PAPER_W); paperBurst(x0, 1.0, z0, V.q < 1 ? 4 : 8, 0.6, c, PAPER_G, 3.2);
    trail3(x0, z0, x, z, 0.7, 0.32, c, 0.9, 0.8); trail3(x0, z0, x, z, 0.22, 0.26, '#ffffff', 0.95, 0.9); streak3(x0, z0, x, z, 0.5, 0.3, PAPER_G, 0.5, 0.5);
    later(0.04, () => { flash3(x, 1.0, z, 2.0, 0.2, PAPER_W); ring3(x, z, 0.2, 1.2, 0.3, c, 0.85, true); slash3(x, z, a, 1.1, 1.5, 0.3, '#ffffff', 1.0, { thin: 1 }); paperBurst(x, 1.0, z, V.q < 1 ? 3 : 6, 0.5, c, PAPER_G, 3.5, a, 1.2, 0); }); },
  hanaP(e, x, z, c) {       // a Paper Mark is laid (the mark itself: hanaMark, from what the unit wears)
    glint3(x, 1.9, z, 1.1, 0.25, PAPER_W); paperBurst(x, 1.5, z, 2, 0.45, c, PAPER_G, 2.2, 0, 0, 1);
    if (V.me && e.tid === V.me.id && e.m === 1) text3(x, 2.9, z, 'MARKED', c, false, 0.8); },
  hanaI(e, x, z, c) {       // the third: the paper on him catches
    flash3(x, 1.1, z, 2.2, 0.22, '#ffb347'); ring3(x, z, 0.2, 1.3, 0.35, '#ff8a3a', 0.9, true); ring3(x, z, 1.0, 0.3, 0.3, c, 0.6, true); paperBurst(x, 1.2, z, V.q < 1 ? 4 : 8, 0.7, c, '#ffb347', 3.4, 0, 0, 1);
    for (let i = 0; i < 12; i++) { const q = Math.random() * TAU; FX.add.emit(x + Math.cos(q) * 0.35, 0.4 + Math.random() * 1.2, z + Math.sin(q) * 0.35, Math.cos(q) * 0.8, 1.5 + Math.random() * 1.5, Math.sin(q) * 0.8, 0.6, 0.16, 0.03, i % 2 ? '#ffb347' : c, 0.9, 0, 0); }
    if (V.me && (e.id === V.me.id || e.tid === V.me.id)) text3(x, 2.9, z, 'ALIGHT', '#ffb347', false, 0.9); },
  hana1(e, x, z, c) {       // Paper Storm: it opens out from her (the storm itself: the area's look, 'pstorm')
    const r = e.r * S3; flash3(x, 1.0, z, r * 1.4, 0.2, PAPER_W); ring3(x, z, 0.3, r, 0.35, c, 0.9); ring3(x, z, 0.3, r * 0.8, 0.45, '#ffffff', 0.5, true); paperBurst(x, 1.0, z, V.q < 1 ? 6 : 12, 0.6, PAPER_R, c, 6); },
  hana1h(e, x, z, c) { if (V.me && (e.id === V.me.id || e.tid === V.me.id)) later(0.3, () => text3(x, 3.2, z, 'BLINDED', c, false, 0.9)); glint3(x, 1.7, z, 1.2, 0.25, '#ffffff'); },       // somebody is caught in it
  hana2a(e, x, z, c) {       // Thousand Fold: she goes up from where she stood, and a line of light runs to the one she goes for
    const x0 = e.x0 * S3, z0 = e.y0 * S3; flash3(x0, 1.0, z0, 1.8, 0.16, PAPER_W); ring3(x0, z0, 0.9, 0.2, 0.22, c, 0.8, true); paperBurst(x0, 0.8, z0, V.q < 1 ? 4 : 8, 0.6, c, PAPER_G, 3.5);
    trail3(x0, z0, x, z, 0.5, 0.3, c, 1.4, 0.7); trail3(x0, z0, x, z, 0.16, 0.26, '#ffffff', 1.4, 0.8); ring3(x, z, 1.4, 0.5, e.t || 0.26, c, 0.7, true); },
  hana2(e, x, z, c) {       // she comes down: two strokes crossed through him, and the air is full of paper
    const r = e.r * S3; flash3(x, 1.1, z, 3.2, 0.24, PAPER_W);
    cut3(x, 1.15, z, 4.6, 0.78, c, 0.34, 0.5); cut3(x, 1.15, z, 4.6, -0.78, c, 0.34, 0.5); cut3(x, 1.15, z, 4.0, 0.78, '#ffffff', 0.26, 0.2); cut3(x, 1.15, z, 4.0, -0.78, '#ffffff', 0.26, 0.2);
    ring3(x, z, 0.3, r, 0.4, c, 0.95); later(0.08, () => ring3(x, z, 0.3, r * 0.9, 0.45, PAPER_G, 0.6, true)); ring3(x, z, 0.2, r * 0.6, 0.3, '#ffffff', 0.7, true);
    paperBurst(x, 1.1, z, V.q < 1 ? 10 : 22, 1.1, c, PAPER_G, 7); later(0.1, () => paperBurst(x, 1.4, z, V.q < 1 ? 6 : 14, 1.2, PAPER_R, PAPER_W, 4.5, 0, 0, 1));
    sparks(x, 1.0, z, 10, PAPER_G, 5, 0.16, 0.5, 1.5); FX.shake = Math.max(FX.shake, 0.3);
    if (V.me && e.tid && (e.id === V.me.id || e.tid === V.me.id)) text3(x, 2.9, z, 'SHREDDED', c, false, 0.9); },
  hana2x(e, x, z, c) {       // and he dies of it
    flash3(x, 1.2, z, 4.2, 0.3, '#ffffff'); pillar3(x, z, 0.5, 4.5, 0.5, c, 0.5); ring3(x, z, 0.2, 2.2, 0.5, '#ffffff', 0.8); glint3(x, 1.6, z, 3, 0.45, '#ffffff'); paperBurst(x, 1.3, z, V.q < 1 ? 8 : 18, 1.3, c, PAPER_G, 6, 0, 0, 1);
    if (V.me && (e.id === V.me.id || e.tid === V.me.id)) text3(x, 3.3, z, 'EXECUTED', '#ffffff', true, 1.1); FX.shake = Math.max(FX.shake, 0.4); },
  /* Sari */
  sari0(e, x, z, c) {       // Chrono-Shards: thrown open from the gauntlet: a ring at her hand, and sand along the fan
    const a = e.ang, ca = Math.cos(a), sa = Math.sin(a); flash3(x + ca * 0.6, 1.2, z + sa * 0.6, 1.4, 0.16, SAND_W); vring3(x + ca * 0.7, 1.2, z + sa * 0.7, a, 0.2, 0.9, 0.24, c, 0.8);
    for (let i = 0; i < 10; i++) { const q = a + (Math.random() - .5) * 0.6, sp = 7 + Math.random() * 6; FX.add.emit(x + ca * 0.6, 1.0 + Math.random() * 0.4, z + sa * 0.6, Math.cos(q) * sp, 0.6, Math.sin(q) * sp, 0.3, 0.2, 0.04, i % 3 ? c : SAND_W, 0.9, 2, 0.2); } },
  sari0h(e, x, z, c) {       // a gear strikes: it breaks into cogs and sand, and a clock's face flares under whoever it struck
    flash3(x, 1.0, z, 1.8, 0.18, SAND_W); ring3(x, z, 0.2, 1.1, 0.3, c, 0.8, true); cogBits(x, 1.0, z, V.q < 1 ? 3 : 5, 0.5, c); sparks(x, 1.0, z, 6, c, 3, 0.14, 0.4, 1.5);
    decal3(GX.tex.clock || (GX.tex.clock = clockTex()), x, z, 0.8, 0.8, c, 0.8, { spin: -1.5, r0: 0.4, gk: 0.2 });
    if (V.me && (e.id === V.me.id || e.tid === V.me.id)) text3(x, 2.7, z, 'SLOWED', c, false, 0.8); },
  sariS(e, x, z, c) {       // Time Anchor: sand falls from her cast and gathers (the remnant itself: the prop's look, 'sand')
    const x0 = e.x0 * S3, z0 = e.y0 * S3; streak3(x0, z0, x, z, 0.3, 0.35, c, 0.1, 0.5); ring3(x, z, 0.95, 0.3, 0.35, c, 0.7, true); sparks(x, 0.2, z, 6, c, 1.6, 0.13, 0.5, 2.2); },
  sariP(e, x, z, c, h) {       // she walks through it: it goes up round her, and she is told what it gave her
    const hx = h ? h.x * S3 : x, hz = h ? h.y * S3 : z; ring3(x, z, 0.2, 1.1, 0.35, c, 0.9, true); pillar3(hx, hz, 0.35, 2.4, 0.4, c, 0.4); glint3(hx, 1.6, hz, 1.4, 0.3, '#ffffff'); cogBits(x, 0.3, z, 3, 0.6, c);
    for (let i = 0; i < 14; i++) { const q = Math.random() * TAU; FX.add.emit(hx + Math.cos(q) * 0.5, 0.1, hz + Math.sin(q) * 0.5, -Math.sin(q) * 2, 2 + Math.random() * 2.5, Math.cos(q) * 2, 0.6, 0.16, 0.03, i % 3 ? c : SAND_W, 0.9, 0, 0); }
    if (V.me && e.id === V.me.id && e.v > 0) text3(hx, 2.9, hz, '+' + e.v + ' MANA', '#8fc7ff', false, 0.9); },
  sari1(e, x, z, c) {       // Recall Rift: the mark is laid (itself: the area's look, 'rift')
    ring3(x, z, 1.5, 0.9, 0.3, c, 0.9, true); ring3(x, z, 0.2, 0.95, 0.35, '#ffffff', 0.6, true); glint3(x, 1.4, z, 1.6, 0.3, '#ffffff'); conv3(x, 1.0, z, 1.4, V.q < 1 ? 6 : 12, c, 0.3, 0.14);
    if (V.me && e.tid === V.me.id) text3(x, 2.9, z, 'MARKED', c, false, 0.9); },
  sari1b(e, x, z, c) {       // and three seconds later: gone from where they were, a streak of light back to the mark, and there again
    const x0 = e.x0 * S3, z0 = e.y0 * S3, far = Math.hypot(x0 - x, z0 - z) > 0.4;
    if (far) { flash3(x0, 1.0, z0, 1.6, 0.2, SAND_W); ring3(x0, z0, 0.9, 0.15, 0.3, c, 0.8, true); cogBits(x0, 1.0, z0, 3, 0.5, c); streak3(x0, z0, x, z, 0.55, 0.4, c, 0.9, 0.9); streak3(x0, z0, x, z, 0.2, 0.3, '#ffffff', 1.0, 0.9); }
    later(far ? 0.06 : 0, () => { flash3(x, 1.0, z, 2.4, 0.25, SAND_W); ring3(x, z, 0.2, 1.4, 0.4, c, 0.9); ring3(x, z, 1.3, 0.3, 0.35, '#ffffff', 0.6, true); pillar3(x, z, 0.45, 3, 0.4, c, 0.45); glint3(x, 1.5, z, 2, 0.35, '#ffffff'); cogBits(x, 1.0, z, V.q < 1 ? 4 : 7, 0.6, c);
      if (e.foe) { debris(x, 0.3, z, 6, '#c9a25a', 3.2, 0.16, 0.7); FX.shake = Math.max(FX.shake, 0.2); } else for (let i = 0; i < 12; i++) { const q = Math.random() * TAU; FX.add.emit(x + Math.cos(q) * 0.45, 0.2, z + Math.sin(q) * 0.45, 0, 1.6 + Math.random() * 1.6, 0, 0.7, 0.15, 0.03, i % 2 ? '#9cf2b0' : SAND_W, 0.9, 0, 0); } });
    if (V.me && (e.id === V.me.id || e.tid === V.me.id)) text3(x, 2.9, z, 'RECALLED', c, false, 0.9); },
  sari1f(e, x, z, c) { ring3(x, z, 0.85, 0.2, 0.3, c, 0.5, true); sparks(x, 0.3, z, 4, c, 1.5, 0.12, 0.4, 2); },       // a mark that came to nothing
  sari2a(e, x, z, c, h) {       // Hourglass Stasis: the hourglass goes over in an arc, end over end, to where its circle closes
    const R = e.r * S3, t = e.t || 0.45, sx = h ? h.x * S3 : x, sz = h ? h.y * S3 : z, o = hourglassObj(c, 1.0);
    fxAdd(o, t, k => { o.position.set(lerp(sx, x, k), 1.5 + Math.sin(k * Math.PI) * 3.0 - 0.7 * k, lerp(sz, z, k)); o.rotation.set(k * 9, 0, 0.4 + k * 5); });
    ring3(x, z, R, R, t, c, 0.5, true); ring3(x, z, R, R * 0.15, t, '#ffffff', 0.5, true); },
  sari2(e, x, z, c) {       // it lands: sand goes out to where the dome stands (the dome, and the hourglass in it: the area's look, 'stasis')
    const r = e.r * S3; flash3(x, 1.0, z, r * 2, 0.28, SAND_W); ring3(x, z, r * 0.1, r * 1.02, 0.4, c, 0.95); ring3(x, z, r * 0.1, r * 0.8, 0.5, '#ffffff', 0.6, true); later(0.1, () => ring3(x, z, r * 0.2, r, 0.45, STASIS_C, 0.7, true));
    pillar3(x, z, r * 0.2, 4, 0.45, c, 0.4); cogBits(x, 0.6, z, V.q < 1 ? 5 : 9, 0.8, c, 5);
    for (let i = 0; i < 20; i++) { const q = Math.random() * TAU, sp = 3 + Math.random() * 5; FX.add.emit(x, 0.3 + Math.random(), z, Math.cos(q) * sp, 1 + Math.random() * 2, Math.sin(q) * sp, 0.6, 0.2, 0.04, i % 3 ? c : SAND_W, 0.9, 2, 0.3); }
    debris(x, 0.3, z, 8, '#c9a25a', 3.6, 0.18, 0.8); FX.shake = Math.max(FX.shake, 0.3); },
  /* Zephyrus */
  zephyrusP(e, x, z, c) {       // the gale of a full Aero-Charge: crescents of wind thrown out in front of him, one after another, and the air that goes with them
    const a = e.ang, r = e.r * S3, h = e.a, ca = Math.cos(a), sa = Math.sin(a);
    slash3(x, z, a, h, r, 0.34, c, 0.1, { op: 0.24, flat: 1 });
    for (let i = 0; i < 3; i++) later(i * 0.05, () => slash3(x, z, a, h * (0.92 - i * 0.1), r * (0.5 + i * 0.25), 0.3, i === 2 ? '#ffffff' : c, 0.5 + i * 0.25, { thin: 1, op: 0.36, edge: 0.75 }));
    for (let i = 0; i < 10; i++) { const q = a + (Math.random() - 0.5) * 2 * h, d0 = 0.5 + Math.random() * 0.8, sp = 7 + Math.random() * 5; FX.add.emit(x + Math.cos(q) * d0, 0.4 + Math.random() * 1.1, z + Math.sin(q) * d0, Math.cos(q) * sp, 0.2, Math.sin(q) * sp, 0.34, 0.2, 0.03, i % 3 ? c : '#ffffff', 0.9, 0, 0.3); }
    vring3(x + ca * 0.7, 1.0, z + sa * 0.7, a, 0.4, 1.5, 0.26, '#ffffff', 0.6); FX.shake = Math.max(FX.shake, 0.1); },
  zephyrus0(e, x, z, c) {       // Skyward Dash: he is away, and the air closes behind him (the quick air it leaves: the area's look, 'skyway')
    const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), d = e.d * S3;
    vring3(x + ca * 0.4, 1.0, z + sa * 0.4, a, 0.3, 1.3, 0.26, c, 0.8); vring3(x + ca * 1.4, 1.0, z + sa * 1.4, a, 0.3, 1.0, 0.3, '#ffffff', 0.55);
    streak3(x, z, x + ca * d, z + sa * d, 0.7, 0.3, c, 0.9, 0.5); smoke(x, 0.15, z, 5, '#d8e6e2', 0.5, 0.45, 0.5); },
  zephyrus0h(e, x, z, c) { cut3(x, 1.05, z, 2.3, 0.5, c, 0.26); cut3(x, 1.05, z, 1.8, 0.5, '#ffffff', 0.2, 0.09); flash3(x, 1, z, 1.5, 0.18, c); sparks(x, 1, z, 7, c, 3.4, 0.14, 0.34, 1); },       // and whoever was in the way is cut
  zephyrus1(e, x, z, c) {       // Gale Burst: the glaive goes round, a blade at either end of it, and the wind with it (the wind it leaves: the area's look, 'gale')
    const r = e.r * S3;
    ring3(x, z, r * 0.25, r, 0.34, c, 0.85); ring3(x, z, r * 0.2, r * 0.8, 0.26, '#ffffff', 0.7, true); decal3(GX.tex.swirl, x, z, r * 1.05, 0.5, c, 0.7, { spin: -13, r0: r * 0.35, gk: 0.3 });
    sweep3(x, z, 0, 2.2, r * 0.74, 1, 0.34, c, { y: 1.0, r0: 0.62, op: 0.5, swing: 0.7 }); sweep3(x, z, Math.PI, 2.2, r * 0.74, 1, 0.34, '#ffffff', { y: 1.06, r0: 0.84, op: 0.4, swing: 0.7 });
    for (let i = 0; i < 16; i++) { const q = Math.random() * TAU, d0 = r * (0.35 + Math.random() * 0.4), sp = 5 + Math.random() * 4; FX.add.emit(x + Math.cos(q) * d0, 0.3 + Math.random() * 1.3, z + Math.sin(q) * d0, -Math.sin(q) * sp + Math.cos(q) * 2.4, 0.5, Math.cos(q) * sp + Math.sin(q) * 2.4, 0.4, 0.2, 0.03, i % 3 ? c : '#ffffff', 0.9, 0, 0.5); }
    FX.shake = Math.max(FX.shake, 0.12); },
  zephyrus2a(e, x, z, c) {       // Cyclone Crash: off the ground, and where he will come down
    const x0 = e.x0 * S3, z0 = e.y0 * S3, R = e.r * S3, t = e.t || 0.6;
    ring3(x0, z0, 0.4, 1.9, 0.32, '#d8e6e2', 0.7); smoke(x0, 0.2, z0, 8, '#d8e6e2', 0.8, 0.5, 0.8); pillar3(x0, z0, 0.6, 3.2, 0.4, c, 0.4);
    ring3(x, z, R, R * 0.3, t, c, 0.7, true); ring3(x, z, R, R, t, c, 0.45, true); decal3(GX.tex.swirl, x, z, R, t + 0.1, c, 0.5, { spin: 9, r0: R * 0.5, gk: 0.9, fout: 0.15 }); },
  zephyrus2(e, x, z, c) {       // and down: the ground rings with it, and the air is drawn in to the middle and goes up (the whirlwind that stands there: the area's look, 'tornado')
    const r = e.r * S3;
    flash3(x, 1.0, z, r * 2.4, 0.3, '#ffffff'); ring3(x, z, r * 0.2, r * 1.05, 0.42, c, 0.95); ring3(x, z, r * 0.1, r * 0.8, 0.3, '#ffffff', 0.8, true); later(0.1, () => ring3(x, z, r * 1.1, r * 0.2, 0.36, c, 0.6, true));
    decal3(GX.tex.crack, x, z, r * 0.8, 1.8, c, 0.7, { r0: r * 0.5, gk: 0.1, fout: 0.6 }); pillar3(x, z, r * 0.45, 5.5, 0.5, c, 0.55);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + Math.random() * 0.5; bolt3(x, 0.6, z, x + Math.cos(a) * r * 0.95, 0.05, z + Math.sin(a) * r * 0.95, i % 2 ? '#ffffff' : c, 0.07, 0.24, 0.17, 7); }
    for (let i = 0; i < 14; i++) { const a = Math.random() * TAU, d0 = r * (0.6 + Math.random() * 0.4), tt = 0.26; FX.add.emit(x + Math.cos(a) * d0, 0.2 + Math.random() * 0.6, z + Math.sin(a) * d0, -Math.cos(a) * d0 / tt, 1.5, -Math.sin(a) * d0 / tt, tt, 0.22, 0.04, i % 3 ? c : '#ffffff', 0.9, 0, 0); }       // (the air, drawn in)
    debris(x, 0.3, z, 14, '#6e7a78', 4.4, 0.22, 0.9); smoke(x, 0.3, z, 10, '#c8d8d6', 1.0, 0.8, 1.2); FX.shake = Math.max(FX.shake, 0.4); },
  zephyrus2z(e, x, z, c) { const ox = (Math.random() - .5) * 1.2, oz = (Math.random() - .5) * 1.2; bolt3(x + ox, 4.6, z + oz, x, 0.5, z, Math.random() < 0.5 ? '#ffffff' : c, 0.06, 0.2, 0.2, 7); flash3(x, 0.8, z, 1.3, 0.16, '#ffffff'); sparks(x, 0.7, z, 4, c, 2.6, 0.12, 0.3, 1); },       // the whirlwind's lightning finds somebody
  halvar0(e, x, z, c) {       // Echoes: the air beside him tears, and there are three of him
    ring3(x, z, 0.3, 2.0, 0.34, c, 0.8, true); flash3(x, 1.0, z, 2.2, 0.18, c);
    for (let i = 0; i < 4; i++) { const a = Math.random() * TAU, r = 0.6 + Math.random() * 0.8; bolt3(x, 1.0, z, x + Math.cos(a) * r, 0.2 + Math.random() * 1.4, z + Math.sin(a) * r, c, 0.05, 0.16, 0.25, 4); } },
  halvar1(e, x, z, c) {       // Stormknuckle: he goes in behind his fist
    const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), d = FIST_D * S3; vring3(x + ca * 0.4, 1.0, z + sa * 0.4, a, 0.25, 0.9, 0.22, c, 0.8); streak3(x, z, x + ca * d, z + sa * d, 0.5, 0.22, c, 0.9, 0.6); },
  halvar1h(e, x, z, c) {       // and it lands: thunder at arm's length
    const a = e.ang, ca = Math.cos(a), sa = Math.sin(a); flash3(x, 1.1, z, 3.4, 0.2, '#ffffff'); flash3(x, 1.1, z, 2.2, 0.26, c); ring3(x, z, 0.3, 1.9, 0.3, c, 0.9); vring3(x, 1.1, z, a, 0.3, 1.5, 0.24, '#ffffff', 0.8);
    for (let i = 0; i < 6; i++) { const q = a + (Math.random() - 0.5) * 1.6, r = 1.0 + Math.random() * 1.3; bolt3(x, 1.1, z, x + Math.cos(q) * r, 0.2 + Math.random() * 1.6, z + Math.sin(q) * r, i % 2 ? '#ffffff' : c, 0.06, 0.2, 0.22, 5); }
    streak3(x, z, x + ca * FIST_PUSH * S3, z + sa * FIST_PUSH * S3, 0.6, 0.25, '#ffffff', 0.6, 0.5); sparks(x, 1.1, z, 14, c, 5, 0.16, 0.4, 1); FX.shake = Math.max(FX.shake, 0.2); },
  halvar2(e, x, z, c) {       // the ram comes out of him: the storm comes down where he stands
    pillar3(x, z, 1.5, 6.5, 0.6, c, 0.7); ring3(x, z, 0.4, 3.4, 0.5, c, 0.9); ring3(x, z, 0.3, 2.2, 0.36, '#ffffff', 0.8, true); flash3(x, 1.4, z, 5.5, 0.3, '#ffffff'); scorch3(x, z, 1.5, 2.5);
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + Math.random() * 0.5, r = 0.5 + Math.random() * 1.6; later(i * 0.03, () => bolt3(x + Math.cos(a) * r * 0.3, 7, z + Math.sin(a) * r * 0.3, x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, i % 2 ? '#ffffff' : c, 0.09, 0.22, 0.14, 8)); }
    smoke(x, 0.3, z, 10, '#cfc8e0', 1.0, 0.8, 1.0); sparks(x, 1.0, z, 22, c, 5.5, 0.18, 0.6, 1.4, 4); FX.shake = Math.max(FX.shake, 0.3); },
  /* ---- the Lantern-Heart (KIT_V 42). His colours: the skin's own gold (c), the embers of the lantern (look.ember) and the dark
     violet of what is shut in it (look.core) ---- */
  hvQ(e, x, z, c, h) {       // Solar Gyre: he goes in behind a turning fist, rings of amber winding round the line of it
    const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), tw = e.tw ? V.views.get(e.tw) : null;
    hvGyre(e.id, x, z, a, c, 0.4, !!tw); vring3(x + ca * 0.3, 1.0, z + sa * 0.3, a, 0.3, 1.1, 0.26, c, 0.8); hvSmoke(x, 0.5, z, 5, c, 0.3, 1.2, 0.5, 0.5); smoke(x, 0.15, z, 4, '#d8cfb4', 0.4, 0.4, 0.4);
    for (let i = 1; i <= 2; i++) later(i * 0.09, () => { const v = V.views.get(e.id); if (v && v.root.visible) vring3(v.root.position.x, 1.0, v.root.position.z, a, 0.25, 0.8 + i * 0.18, 0.26, i % 2 ? lite(c, 0.5) : c, 0.6); });
    if (tw && tw.root.visible) { const ex = tw.root.position.x, ez = tw.root.position.z; ring3(ex, ez, 0.2, 0.9, 0.24, c, 0.7, true); hvSmoke(ex, 0.6, ez, 6, c, 0.3, 1.4, 0.6, 0.5); } },
  hvQt(e, x, z, c, h) {       // Twin Gyre: the echo that stood near goes into the blow as a streak of gold smoke, and the ground breaks under the one struck
    const x0 = e.x0 * S3, z0 = e.y0 * S3, r = e.r * S3, v = V.views.get(e.id);
    streak3(x0, z0, x, z, 0.7, 0.3, c, 0.9, 0.7); streak3(x0, z0, x, z, 0.3, 0.22, '#ffffff', 1.0, 0.7);
    if (v) ghost3(v, c, 0.36, 0.45, lerp(x0, x, 0.5), lerp(z0, z, 0.5));
    quakeFx(x, z, r, c, 0.9); decal3(hvSunTex(), x, z, r * 0.8, 0.9, c, 0.8, { spin: 1.5, r0: r * 0.3, fout: 0.5 }); sunburst3(x, z, r, 10, lite(c, 0.4), 0.4); pillar3(x, z, 0.7, 2.6, 0.35, c, 0.5);
    hvSpark(x, z, e.id, c); if (hvStars(h)) starmap3(x, z, r * 0.9, 0.7, c, 3); },
  hvQh(e, x, z, c, h) {       // and it lands
    const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), big = e.tw, p = GYRE_PUSH * S3 + 0.5;
    flash3(x, 1.1, z, big ? 3.6 : 2.6, 0.2, '#ffffff'); flash3(x, 1.1, z, big ? 2.6 : 1.8, 0.28, c);
    vring3(x, 1.1, z, a, 0.3, big ? 1.9 : 1.4, 0.26, c, 0.9); vring3(x + ca * 0.35, 1.1, z + sa * 0.35, a, 0.2, big ? 1.3 : 0.95, 0.32, '#ffffff', 0.7);
    decal3(GX.tex.swirl, x, z, big ? 1.5 : 1.05, 0.42, c, 0.9, { spin: 10, r0: 0.3 });
    streak3(x, z, x + ca * p, z + sa * p, 0.5, 0.26, lite(c, 0.5), 0.6, 0.5);
    sparks(x, 1.1, z, big ? 18 : 11, c, 5, 0.16, 0.4, 1); sparks(x, 1.1, z, 6, hvL(h, 'ember', '#ff8a2a'), 3.4, 0.13, 0.5, 1.6);
    if (hvStars(h)) twinkle(x, 1.2, z, 1.2, 2, '#ffffff');
    hvShred(e.tid, c, e.t); if (big) hvMark(e.tid, hvSunTex(), c, GYRE_STUN + 0.2, 0.95, 2.4);
    FX.shake = Math.max(FX.shake, big ? 0.22 : 0.13); },
  hvD(e, x, z, c, h) {       // the Searing Star-Disc leaves his hand
    const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), hx = x + ca * 0.6, hz = z + sa * 0.6;
    vring3(hx, 1.1, hz, a, 0.3, 1.3, 0.26, c, 0.9); vring3(x + ca, 1.1, z + sa, a, 0.2, 0.9, 0.32, '#ffffff', 0.7); flash3(hx, 1.1, hz, 2.2, 0.18, c); sparks(hx, 1.1, hz, 9, c, 4, 0.14, 0.35, 1); slash3(x, z, a, 0.9, 1.3, 0.2, c, 1.0, { op: 0.35 }); },
  hvDv(e, x, z, c, h) {       // and bursts: a sun on the ground for a moment (the vortex after it is the zone's to draw: areaView, 'vortex')
    const r = e.r * S3; flash3(x, 1.0, z, r * 2.2, 0.26, '#ffffff'); flash3(x, 1.0, z, r * 1.5, 0.34, c); ring3(x, z, r * 0.15, r * 1.02, 0.36, c, 0.9); ring3(x, z, r * 0.1, r * 0.8, 0.46, '#ffffff', 0.5, true);
    decal3(hvSunTex(), x, z, r * 0.9, 0.7, c, 0.9, { spin: 4, r0: r * 0.2, fout: 0.5 }); sunburst3(x, z, r * 1.05, 12, lite(c, 0.4), 0.42); pillar3(x, z, r * 0.4, 3.0, 0.4, c, 0.5);
    sparks(x, 0.8, z, 18, c, 5, 0.16, 0.5, 1.4); scorch3(x, z, r * 0.7, 2.6); FX.shake = Math.max(FX.shake, 0.16); },
  hvE(e, x, z, c, h) {       // Aether Palm, the breath drawn: the air and the lantern's light come in to his hands, and a skin of light stands on him while he takes it
    const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), t = e.t, hx = x + ca * 0.35, hz = z + sa * 0.35;
    ring3(x, z, 2.1, 0.5, t, c, 0.6, true, 0.08); ring3(x, z, 1.4, 0.4, t * 0.8, '#ffffff', 0.35, true, 0.1); conv3(hx, 1.05, hz, 1.7, 16, c, t, 0.14); later(t * 0.4, () => conv3(hx, 1.05, hz, 1.2, 8, lite(c, 0.5), t * 0.6, 0.12));
    hvGuard(x, z, c, t);
    if (e.still) { const sx = e.sx * S3, sz = e.sy * S3, v = V.views.get(e.id);       // Still Flame: the echo that stood idle is drawn back into him
      streak3(sx, sz, x, z, 0.5, t, c, 0.9, 0.6); hvSmoke(sx, 0.6, sz, 6, c, 0.3, 1.0, 0.6, 0.5);
      if (v) later(t * 0.35, () => ghost3(v, lite(c, 0.3), 0.28, 0.32, lerp(sx, x, 0.5), lerp(sz, z, 0.5)));
      later(t, () => { glint3(x, 1.5, z, 1.4, 0.3, '#ffffff'); ring3(x, z, 0.3, 1.2, 0.3, '#ffffff', 0.7, true); if (h && h === V.me) text3(x, 3.0, z, 'TEMPERED FOCUS', '#ffffff', false, 1.1); }); } },
  hvE2(e, x, z, c, h) {       // the breath let go: a cone of gold from both palms, and the lantern's sight going out from him in a ring
    const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), r = e.r * S3, half = e.a, see = e.see * S3, hot = lite(c, 0.55);
    hvCone(x, z, a, half, r, c, 0.5); flash3(x + ca * 0.5, 1.1, z + sa * 0.5, 2.6, 0.2, '#ffffff');
    for (let i = 0; i < 3; i++) later(i * 0.045, () => { const d = r * (0.28 + i * 0.3); vring3(x + ca * d, 1.05, z + sa * d, a, 0.3, 0.55 + Math.tan(half) * d * 0.9, 0.3, i % 2 ? '#ffffff' : c, 0.75 - i * 0.1); });
    for (let i = 0; i < 5; i++) { const q = a + (i / 4 - 0.5) * 2 * half * 0.92, d = r * (0.85 + Math.random() * 0.15); streak3(x + Math.cos(q) * 0.5, z + Math.sin(q) * 0.5, x + Math.cos(q) * d, z + Math.sin(q) * d, 0.28, 0.3 + Math.random() * 0.12, i % 3 ? c : hot, 0.5 + Math.random() * 0.9, 0.7); }
    for (let i = 0; i < 16; i++) { const q = a + (Math.random() - 0.5) * 2 * half, sp = 6 + Math.random() * 7; FX.add.emit(x + ca * 0.5, 0.7 + Math.random() * 0.8, z + sa * 0.5, Math.cos(q) * sp, 0.6 + Math.random() * 1.5, Math.sin(q) * sp, 0.3 + Math.random() * 0.2, 0.18, 0.03, i % 3 ? c : '#ffffff', 0.9, 0, 1.6); }
    smoke(x + ca * r * 0.55, 0.15, z + sa * r * 0.55, 6, '#d8cfb4', 0.5, 0.5, r * 0.3);
    ring3(x, z, 0.6, see, 0.7, c, 0.55, true, 0.09); ring3(x, z, 0.4, see * 0.985, 0.8, '#ffffff', 0.25, true, 0.1);       // (Lantern Sight)
    if (hvStars(h)) starmap3(x + ca * r * 0.5, z + sa * r * 0.5, r * 0.5, 0.5, c, 3);
    FX.shake = Math.max(FX.shake, 0.16); },
  hvEs(e, x, z, c, h) {       // somebody who was hidden, found by the lantern: the eye is on him for as long as he is shown
    hvMark(e.tid, hvEyeTex(), c, e.dur, 0.8, 0); ring3(x, z, 1.3, 0.4, 0.4, c, 0.9, true, 0.1); glint3(x, 2.4, z, 1.1, 0.35, '#ffffff'); if (V.me && e.tid === V.me.id) text3(x, 3.1, z, 'REVEALED', c, false, 1.0); },
  hvW(e, x, z, c, h) {       // Incense Echoes: he goes through the lantern's smoke, and it is left standing in the air behind him
    const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), d = e.d * S3;
    ring3(x, z, 0.3, 1.5, 0.3, c, 0.7, true); vring3(x + ca * 0.4, 1.0, z + sa * 0.4, a, 0.3, 1.2, 0.26, c, 0.7); streak3(x, z, x + ca * d * 0.5, z + sa * d * 0.5, 0.7, 0.34, c, 0.5, 0.4);
    for (let i = 0; i < 7; i++) later(i * 0.05, () => { const v = V.views.get(e.id); if (!v || !v.root.visible) return; hvSmoke(v.root.position.x, 0.4, v.root.position.z, 4, c, 0.35, 1.0, 0.7, 0.9); if (i === 1 || i === 4) ghost3(v, c, 0.34, 0.4); }); },
  hvW2(e, x, z, c, h) {       // Spark Vault: a foot on the echo, which bursts under it, and he is over; where he will come down is marked
    const ex = e.ex * S3, ez = e.ey * S3, tx = e.x1 * S3, tz = e.y1 * S3, R = VAULT_R * S3;
    streak3(x, z, ex, ez, 0.4, 0.2, c, 0.9, 0.6);
    later(0.04, () => { flash3(ex, 1.2, ez, 2.2, 0.2, '#ffffff'); ring3(ex, ez, 0.2, 1.5, 0.3, c, 0.9); ring3(ex, ez, 0.2, 1.0, 0.36, '#ffffff', 0.6, true, 1.1); sparks(ex, 1.2, ez, 14, c, 4.5, 0.15, 0.45, 0.6); hvSmoke(ex, 0.5, ez, 8, c, 0.4, 1.4, 0.7, 0.6); });
    decal3(hvSunTex(), tx, tz, R * 0.9, e.t + 0.05, c, 0.55, { spin: 2, r0: R * 0.5, fin: 0.3, fout: 0.2 }); ring3(tx, tz, R, R * 0.3, e.t, c, 0.6, true, 0.08);
    const v = V.views.get(e.id); if (v) for (let i = 1; i <= 2; i++) later(i * e.t / 3, () => ghost3(v, c, 0.3, 0.35)); },
  hvW2l(e, x, z, c, h) {       // and down: the ground cracks in a ring of gold
    const r = e.r * S3; quakeFx(x, z, r, c, 0.9); sunburst3(x, z, r * 1.05, 10, lite(c, 0.4), 0.4); flash3(x, 0.6, z, r * 1.6, 0.2, '#ffffff'); sparks(x, 0.4, z, 12, hvL(h, 'ember', '#ff8a2a'), 4, 0.14, 0.6, 2); if (hvStars(h)) starmap3(x, z, r * 0.9, 0.7, c, 3); },
  hvR(e, x, z, c, h) {       // Unchained Sovereign: the lantern opens, and what was shut in it stands up round him as fire
    const core = hvL(h, 'core', '#a070ff'), em = hvL(h, 'ember', '#ff8a2a');
    flash3(x, 1.2, z, 5.5, 0.32, '#ffffff'); flash3(x, 1.2, z, 3.8, 0.42, c); pillar3(x, z, 1.3, 6.5, 0.7, c, 0.7); pillar3(x, z, 0.6, 7.5, 0.5, '#ffffff', 0.5);
    ring3(x, z, 0.4, 3.6, 0.5, c, 0.9); ring3(x, z, 0.3, 2.4, 0.4, '#ffffff', 0.7, true); ring3(x, z, 0.3, 2.9, 0.62, core, 0.5, true);
    decal3(hvSunTex(), x, z, 2.2, 1.2, c, 0.85, { spin: 2.4, r0: 0.5, fout: 0.5 }); sunburst3(x, z, 3.2, 14, lite(c, 0.4), 0.5, 0.26);
    vnFire(x, 0.2, z, 14, c, 0.9, 3.4, 0.9, 0.6); later(0.12, () => vnFire(x, 0.8, z, 8, em, 0.6, 3.8, 0.7, 0.6));
    sparks(x, 1.0, z, 26, c, 5.5, 0.18, 0.7, 1.6, 3); sparks(x, 1.4, z, 10, core, 4, 0.14, 0.6, 1.8); scorch3(x, z, 1.5, 2.6); FX.shake = Math.max(FX.shake, 0.3);
    if (hvStars(h)) starmap3(x, z, 2.6, 1.2, c, 3); },
  hvC(e, x, z, c, h) {       // Sovereign Collapse, the flame drawn in: all he wears goes to one core between his hands, dark violet in gold, and the line it will take shows on the ground
    const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), t = e.t, len = e.len * S3, w = e.w * S3, core = hvL(h, 'core', '#a070ff'), hx = x + ca * 0.55, hz = z + sa * 0.55;
    const m = flat(FG.plane, core, 0.1, x + ca * len / 2, 0.07, z + sa * len / 2, { map: GX.tex.band }); m.rotation.y = -a; m.scale.set(len, 1, w); fxAdd(m, t, k => { m.material.opacity = 0.1 + 0.35 * k; m.scale.z = w * (1.15 - 0.5 * k); });
    for (const s of [-1, 1]) { const q = flat(FG.plane, c, 0.25, x + ca * len / 2 - sa * s * w / 2, 0.075, z + sa * len / 2 + ca * s * w / 2); q.rotation.y = -a; q.scale.set(len, 1, 0.04); fxAdd(q, t, k => { q.material.opacity = 0.25 + 0.5 * k; }); }
    const g = new THREE.Group(), o1 = new THREE.Mesh(FG.sphere, fxMat(core, 0.9, { blending: THREE.NormalBlending })), o2 = new THREE.Mesh(FG.sphere, fxMat(c, 0.45)), gl = shared(halo(c, 1, 0.9)); g.add(o2); g.add(o1); g.add(gl); g.position.set(hx, 1.15, hz); g.renderOrder = 5;
    fxAdd(g, t, k => { const q = 0.08 + 0.3 * k + Math.sin(k * 60) * 0.012; o1.scale.setScalar(q * 0.62); o2.scale.setScalar(q); gl.scale.setScalar(1 + 3.4 * k); });
    ring3(x, z, 3.2, 0.5, t, c, 0.7, true, 0.08); ring3(x, z, 2.2, 0.4, t * 0.75, core, 0.6, true, 0.1);
    for (let i = 0; i < 8; i++) later(i * t / 8, () => { conv3(hx, 1.15, hz, 2.2 - i * 0.12, 5, i % 2 ? core : c, t / 4, 0.16); if (i % 2) bolt3(hx + (Math.random() - .5) * 2.4, 0.3 + Math.random() * 2.2, hz + (Math.random() - .5) * 2.4, hx, 1.15, hz, i % 4 === 1 ? core : lite(c, 0.4), 0.04, 0.14, 0.2, 5); });
    FX.shake = Math.max(FX.shake, 0.08); },
  hvC2(e, x, z, c, h) {       // and let go: a beam of gold with the violet at its heart, as wide as a gate, the ground burnt under it all the way, and it bursts where it ends
    const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), x2 = e.x2 * S3, z2 = e.y2 * S3, w = e.w * S3, core = hvL(h, 'core', '#a070ff'), hot = lite(c, 0.6), sx = x + ca * 0.6, sz = z + sa * 0.6;
    hvBeam(sx, sz, x2, z2, w, c, core, 0.7);
    flash3(sx, 1.1, sz, w * 3.2, 0.4, '#ffffff'); flash3(sx, 1.1, sz, w * 2.2, 0.5, c); ring3(x, z, 0.5, 3.4, 0.5, c, 0.9); ring3(x, z, 0.4, 2.2, 0.4, core, 0.7, true);
    for (let i = 0; i < 6; i++) { const q = (i + 0.5) / 6; later(i * 0.045, () => { const px = lerp(sx, x2, q), pz = lerp(sz, z2, q); vring3(px, 1.1, pz, a, w * 0.35, w * (0.75 + (i % 3) * 0.12), 0.42, i % 3 === 1 ? core : c, 0.75); vnFire(px, 0.2, pz, 3, c, w * 0.35, 2.6, 0.7, 0.5); sparks(px, 1.0, pz, 3, i % 2 ? core : hot, 3.4, 0.15, 0.5, 1.4); }); }
    let px = sx, pz = sz; for (let i = 1; i <= 3; i++) { const q = i / 3, nx = lerp(sx, x2, q), nz = lerp(sz, z2, q); bolt3(px, 0.5 + Math.random() * 1.3, pz, nx, 0.5 + Math.random() * 1.3, nz, core, 0.06, 0.4, 0.22, 6); px = nx; pz = nz; }
    charLine(sx, sz, x2, z2, w * 1.15, 3, 0.55);
    later(0.1, () => { fireBurst(x2, z2, w * 0.85, c, h, 1.2); ring3(x2, z2, 0.3, w * 1.4, 0.5, core, 0.8, true); flash3(x2, 1.2, z2, w * 2.4, 0.3, core); });
    FX.shake = Math.max(FX.shake, 0.42); },
  /* the Starherd's own: */
  halvar0S(e, x, z, c) { ring3(x, z, 0.3, 2.0, 0.34, c, 0.8, true); starmap3(x, z, 1.5, 0.6, c, 5); flash3(x, 1.0, z, 2.0, 0.18, c); glint3(x, 1.3, z, 1.8, 0.3, '#ffffff'); twinkle(x, 1.1, z, 1.4, 6, c); dustS(x, 1.0, z, 10, c, 2.4, 0.5); },       // Echoes: three of him out of one patch of sky
  halvar1S(e, x, z, c) { const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), d = FIST_D * S3; vring3(x + ca * 0.4, 1.0, z + sa * 0.4, a, 0.25, 0.9, 0.22, c, 0.8); streak3(x, z, x + ca * d, z + sa * d, 0.5, 0.24, c, 0.9, 0.6); for (let i = 1; i <= 3; i++) later(i * 0.035, () => glint3(x + ca * d * i / 3.4, 1.0 + (i % 2) * 0.3, z + sa * d * i / 3.4, 0.8, 0.26, i % 2 ? '#ffffff' : c)); },       // Stormknuckle: a falling star, level
  halvar1hS(e, x, z, c) { const a = e.ang, ca = Math.cos(a), sa = Math.sin(a); flash3(x, 1.1, z, 3.4, 0.2, '#ffffff'); flash3(x, 1.1, z, 2.2, 0.26, c); ring3(x, z, 0.3, 1.9, 0.3, c, 0.9); vring3(x, 1.1, z, a, 0.3, 1.5, 0.24, '#ffffff', 0.8);
    sunburst3(x, z, 1.9, 9, c, 0.32, 0.1, 0.12); glint3(x, 1.2, z, 2.8, 0.34, '#ffffff'); twinkle(x, 1.2, z, 1.2, 5, c); starmap3(x, z, 1.2, 0.5, STAR_S, -5);
    streak3(x, z, x + ca * FIST_PUSH * S3, z + sa * FIST_PUSH * S3, 0.6, 0.25, '#ffffff', 0.6, 0.5); dustS(x, 1.1, z, 16, c, 4.6, 0.6); FX.shake = Math.max(FX.shake, 0.2); },
  halvar2S(e, x, z, c) {       // the Ram comes down out of the sky: a line of light to where he stands, and the star-map opens under him
    skyline3(x, z, c, 0.55, 0.5, 2.2, -1.6); pillar3(x, z, 1.3, 6.5, 0.6, c, 0.5); starmap3(x, z, 3.0, 1.2, c, 3, { r0: 0.6 }); ring3(x, z, 0.4, 3.4, 0.5, c, 0.9); ring3(x, z, 0.3, 2.2, 0.36, '#ffffff', 0.8, true); later(0.1, () => ring3(x, z, 0.5, 4.0, 0.6, STAR_S, 0.5, true));
    flash3(x, 1.4, z, 5.5, 0.3, '#ffffff'); glint3(x, 1.8, z, 4.2, 0.5, '#ffffff'); sunburst3(x, z, 3.0, 12, c, 0.5, 0.14, 0.12); twinkle(x, 1.6, z, 2.2, 12, c); dustS(x, 1.0, z, 30, c, 5.2, 0.9); FX.shake = Math.max(FX.shake, 0.3); },
  halvar0bS(e, x, z, c) { const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), d = CHARGE_D * S3; vring3(x + ca * 0.5, 1.1, z + sa * 0.5, a, 0.4, 1.4, 0.28, c, 0.7); streak3(x, z, x + ca * d, z + sa * d, 1.1, 0.42, c, 0.08, 0.45); streak3(x, z, x + ca * d, z + sa * d, 0.4, 0.5, STAR_S, 0.1, 0.4); for (let i = 1; i <= 5; i++) later(i * 0.05, () => glint3(x + ca * d * i / 5.5 + (Math.random() - .5) * 0.6, 0.5 + Math.random() * 1.2, z + sa * d * i / 5.5 + (Math.random() - .5) * 0.6, 0.7 + Math.random() * 0.5, 0.3, i % 2 ? '#ffffff' : c)); dustS(x, 0.4, z, 8, c, 2.4, 0.5); },       // Headlong
  halvar0hS(e, x, z, c) { flash3(x, 1.0, z, 2.2, 0.18, '#ffffff'); glint3(x, 1.1, z, 1.6, 0.28, '#ffffff'); dustS(x, 1.0, z, 9, c, 3.8, 0.45); ring3(x, z, 0.2, 1.1, 0.24, c, 0.8, true); FX.shake = Math.max(FX.shake, 0.12); },
  halvar1bS(e, x, z, c) {       // Thunderbleat: the bellow goes out as a fan of starlight
    const a = e.ang, r = e.r * S3, h = e.a, ca = Math.cos(a), sa = Math.sin(a);
    slash3(x, z, a, h, r, 0.36, c, 0.08, { op: 0.3, flat: 1 }); later(0.04, () => slash3(x, z, a, h, r * 1.03, 0.3, '#ffffff', 0.1, { thin: 1, op: 0.3, edge: 0.8 })); later(0.1, () => slash3(x, z, a, h, r * 0.7, 0.3, STAR_S, 0.1, { thin: 1, op: 0.25, edge: 0.6 }));
    for (let i = 0; i < 3; i++) later(i * 0.07, () => vring3(x + ca * (0.6 + i * 1.1), 1.3, z + sa * (0.6 + i * 1.1), a, 0.4 + i * 0.3, 1.2 + i * 0.6, 0.3, i ? c : '#ffffff', 0.7));
    for (let i = 0; i < 9; i++) { const q = a + (Math.random() - 0.5) * 2 * h, d = r * (0.3 + Math.random() * 0.65); later(0.04 + d / r * 0.16, () => glint3(x + Math.cos(q) * d, 0.5 + Math.random() * 1.3, z + Math.sin(q) * d, 0.7 + Math.random() * 0.7, 0.3, i % 3 ? c : '#ffffff')); }
    FX.shake = Math.max(FX.shake, 0.14); },
  halvar2jS(e, x, z, c) { const tx = e.x1 * S3, tz = e.y1 * S3, R = SKY_AOE * S3; ring3(x, z, 0.4, 1.8, 0.3, c, 0.7); dustS(x, 0.4, z, 12, c, 3, 0.6); starmap3(tx, tz, R, 0.6, c, 4, { r0: R * 0.8 }); ring3(tx, tz, R, R * 0.25, 0.55, c, 0.75, true); ring3(tx, tz, R, R, 0.55, c, 0.4, true); },       // Skybreaker: up among them
  halvar2lS(e, x, z, c) {       // and down, as a star comes down
    const r = e.r * S3; skyline3(x, z, c, 0.5, 0.4); flash3(x, 1.0, z, r * 2.6, 0.3, '#ffffff'); flash3(x, 0.8, z, r * 3.2, 0.4, c); ring3(x, z, r * 0.2, r * 1.05, 0.42, c, 0.95); ring3(x, z, r * 0.1, r * 0.8, 0.3, '#ffffff', 0.8, true); later(0.08, () => ring3(x, z, 0.3, r * 1.3, 0.5, STAR_S, 0.55, true));
    sunburst3(x, z, r * 1.3, 16, c, 0.42, 0.16, 0.12); sunburst3(x, z, r * 0.8, 9, '#ffffff', 0.3, 0.09, 0.14); starmap3(x, z, r * 1.05, 0.9, c, 5); pillar3(x, z, r * 0.4, 5, 0.45, c, 0.55); decal3(GX.tex.crack, x, z, r * 1.0, 1.6, c, 0.8, { r0: r * 0.6, gk: 0.1, fout: 0.6 }); scorch3(x, z, r * 0.7, 3);
    dustS(x, 0.6, z, 34, c, 5.5, 0.8); twinkle(x, 1.2, z, r, 8, c); debris(x, 0.3, z, 10, '#3a3f6a', 4.2, 0.22, 0.9); FX.shake = Math.max(FX.shake, 0.4); },
  halvar0b(e, x, z, c) { const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), d = CHARGE_D * S3; vring3(x + ca * 0.5, 1.1, z + sa * 0.5, a, 0.4, 1.4, 0.28, c, 0.7); streak3(x, z, x + ca * d, z + sa * d, 1.1, 0.4, c, 0.08, 0.45); smoke(x, 0.2, z, 6, '#d8cfb4', 0.7, 0.5, 0.6); debris(x, 0.2, z, 6, '#7a6a52', 2.6, 0.18, 0.6); },       // Headlong
  halvar0h(e, x, z, c) { flash3(x, 1.0, z, 2.2, 0.18, '#ffffff'); sparks(x, 1.0, z, 9, c, 4.2, 0.15, 0.4, 1.3); ring3(x, z, 0.2, 1.1, 0.24, c, 0.8, true); FX.shake = Math.max(FX.shake, 0.12); },
  halvar1b(e, x, z, c) {       // Thunderbleat: the bellow goes out before him, and the storm with it
    const a = e.ang, r = e.r * S3, h = e.a, ca = Math.cos(a), sa = Math.sin(a);
    slash3(x, z, a, h, r, 0.36, c, 0.08, { op: 0.3, flat: 1 }); later(0.04, () => slash3(x, z, a, h, r * 1.03, 0.3, '#ffffff', 0.1, { thin: 1, op: 0.3, edge: 0.8 }));
    for (let i = 0; i < 3; i++) later(i * 0.07, () => vring3(x + ca * (0.6 + i * 1.1), 1.3, z + sa * (0.6 + i * 1.1), a, 0.4 + i * 0.3, 1.2 + i * 0.6, 0.3, i ? c : '#ffffff', 0.7));
    for (let i = 0; i < 5; i++) { const q = a + (Math.random() - 0.5) * 2 * h, d = r * (0.4 + Math.random() * 0.55); bolt3(x + ca * 0.6, 1.4, z + sa * 0.6, x + Math.cos(q) * d, 0.1, z + Math.sin(q) * d, i % 2 ? '#ffffff' : c, 0.06, 0.2, 0.2, 6); }
    FX.shake = Math.max(FX.shake, 0.14); },
  halvar2j(e, x, z, c) { const tx = e.x1 * S3, tz = e.y1 * S3, R = SKY_AOE * S3; ring3(x, z, 0.4, 1.8, 0.3, '#d8cfb4', 0.7); smoke(x, 0.2, z, 8, '#d8cfb4', 0.8, 0.5, 0.8); debris(x, 0.2, z, 8, '#7a6a52', 3, 0.2, 0.6); ring3(tx, tz, R, R * 0.25, 0.55, c, 0.75, true); ring3(tx, tz, R, R, 0.55, c, 0.4, true); },       // Skybreaker: off the ground, and where he will come down
  halvar2l(e, x, z, c) {       // and down
    const r = e.r * S3; flash3(x, 1.0, z, r * 2.6, 0.3, '#ffffff'); ring3(x, z, r * 0.2, r * 1.05, 0.42, c, 0.95); ring3(x, z, r * 0.1, r * 0.8, 0.3, '#ffffff', 0.8, true); scorch3(x, z, r * 0.7, 3); pillar3(x, z, r * 0.5, 4.5, 0.4, c, 0.6);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + Math.random() * 0.4; bolt3(x, 0.5, z, x + Math.cos(a) * r, 0.05, z + Math.sin(a) * r, i % 2 ? '#ffffff' : c, 0.08, 0.24, 0.16, 7); }
    debris(x, 0.3, z, 16, '#6e6252', 4.6, 0.24, 0.9); smoke(x, 0.3, z, 12, '#b8b0c8', 1.1, 0.9, 1.3); sparks(x, 0.8, z, 20, c, 6, 0.18, 0.6, 1.5, 5); FX.shake = Math.max(FX.shake, 0.4); },
  sorrel2(e, x, z, c) { ring3(x, z, 1.6, 0.35, 0.4, c, 0.8, true, 0.1); glint3(x, 1.6, z, 1.6, 0.45, '#ffffff'); if (UI.state === 'play') snd('cock', 0.9); snipeSight(e.id, e.tid, c); },       // Four Rounds: she settles to it (the line to her mark is drawn by snipeSight, from whichever end is in view)
  sorrel2t(e, x, z, c) { const tv = V.views.get(e.tid), top = (tv && tv.top) || 1.7; ring3(x, z, 2.4, 0.7, 0.4, c, 0.9, true, 0.1); glint3(x, top + 0.5, z, 1.4, 0.4, c); snipeSight(e.id, e.tid, c);
    if (V.me && e.tid === V.me.id) { text3(x, top + 0.9, z, 'IN HER SIGHTS', '#ff8a6a', true, 1.2); if (UI.state === 'play') snd('deny', 0.9); } },
  sorrel2s(e, x, z, c) {       // a round leaves the long gun
    const v = V.views.get(e.id), a = e.ang; let mx = x + Math.cos(a) * 1.3, my = 1.1, mz = z + Math.sin(a) * 1.3; if (v && v.root.visible) { const m = muzzleOf(v); mx = m.x; my = m.y; mz = m.z; }
    flash3(mx, my, mz, 2.6, 0.14, '#ffffff'); flash3(mx, my, mz, 3.6, 0.2, c); vring3(mx, my, mz, a, 0.12, 0.7, 0.22, c, 0.9); sparks(mx, my, mz, 6, '#ffe9b0', 4, 0.12, 0.25, 0.6); smoke(mx, my, mz, 3, '#dfe6ea', 0.35, 0.5, 0.2);
    streak3(mx, mz, mx + Math.cos(a) * 9, mz + Math.sin(a) * 9, 0.16, 0.16, c, my, 0.8); if (V.me && e.id === V.me.id) FX.shake = Math.max(FX.shake, 0.1); },
  sorrel2h(e, x, z, c) { const a = e.ang || 0; flash3(x, 1.0, z, 2.4, 0.2, c); flash3(x, 1.0, z, 1.3, 0.12, '#ffffff'); cut3(x, 1.0, z, 2.2, -a + HP2, c, 0.2); ring3(x, z, 0.2, 1.2, 0.28, c, 0.85, true, 0.9);
    for (let i = 0; i < 9; i++) { const q = a + (Math.random() - .5) * 0.9, s = 3 + Math.random() * 4; FX.add.emit(x, 1.0, z, Math.cos(q) * s, 0.5 + Math.random() * 1.5, Math.sin(q) * s, 0.35, 0.13, 0.02, i % 3 ? c : '#ffffff', 0.95, 4, 1); } },
  hesta0(e, x, z, c) { const a = e.ang, mx = x + Math.cos(a) * 0.6, mz = z + Math.sin(a) * 0.6; ring3(x, z, 0.3, 1.3, 0.35, c, 0.8, true); smoke(x, 0.1, z, 6, '#d8cfb4', 0.6, 0.5, 0.35); vring3(mx, 1.1, mz, a, 0.3, 1.0, 0.3, c, 0.85); glint3(mx, 1.2, mz, 1.4, 0.3, '#ffffff'); },       // off she goes, the gong before her
  hesta0h(e, x, z, c) { flash3(x, 1, z, 2.0, 0.2, c); ring3(x, z, 0.2, 1.0, 0.28, '#ffffff', 0.7, true); sparks(x, 0.9, z, 9, c, 4, 0.14, 0.35, 1); vring3(x, 1.0, z, e.ang, 0.2, 0.8, 0.25, c, 0.8); },       // someone she ran through
  hesta1(e, x, z, c) {       // the gong struck: the sound goes out in rings, and a line of it runs to everyone it has called out
    const r = e.r * S3, P = e.pts || []; flash3(x, 1.2, z, 3.6, 0.3, c); decal3(GX.tex.rings, x, z, r, 0.75, c, 0.85, { r0: r * 0.25, gk: 0.45, rot: 0 });
    for (let i = 0; i < 4; i++) later(i * 0.09, () => ring3(x, z, r * 0.15, r * (1 - i * 0.05), 0.5, i % 2 ? '#ffffff' : c, 0.85 - i * 0.12, i > 0, 0.07 + i * 0.25));
    sparks(x, 1.1, z, 14, c, r * 2.4, 0.14, 0.45, 0.9); FX.shake = Math.max(FX.shake, 0.14);
    for (let i = 0; i < P.length; i += 2) { const px = P[i] * S3, pz = P[i + 1] * S3; streak3(x, z, px, pz, 0.3, 0.4, TAUNT_C, 1.0, 0.8); } },
  hesta2(e, x, z, c) { const r = e.r * S3; flash3(x, 1.8, z, 5, 0.4, c); pillar3(x, z, 0.9, 4.4, 0.8, c, 0.45); dome3(x, z, r, 0.8, c, 0.2, { sy: 0.42 }); ring3(x, z, r * 0.2, r, 0.55, c, 0.8); rise3(x, z, r * 0.9, 20, lite(c), 1.8, 1.0, 0.14); FX.shake = Math.max(FX.shake, 0.1); },       // the gong raised: the shield goes up over everyone in reach
  hesta2a(e, x, z, c) { ring3(x, z, 0.2, 0.95, 0.4, c, 0.85); pillar3(x, z, 0.5, 2.6, 0.5, c, 0.4); glint3(x, 2.0, z, 1.1, 0.4, '#ffffff'); },       // an ally comes under it
  hesta2x(e, x, z, c) { const r = e.r * S3; ring3(x, z, r * 0.9, r * 1.12, 0.4, '#ffffff', 0.8, true); shards3(x, 1.2, z, 14, c, 4.5, 0.7); flash3(x, 1.2, z, 3.5, 0.3, c); },       // worn through
  hestaR(e, x, z, c) { ring3(x, z, 1.0, 0.3, 0.4, c, 0.9, true, 1.0); glint3(x, 2.2, z, 1.3, 0.45, c); },       // the gong is full
  hestaP(e, x, z, c) { const r = e.r * S3; flash3(x, 1.1, z, 3.2, 0.28, c); decal3(GX.tex.rings, x, z, r, 0.55, c, 0.7, { r0: r * 0.2, gk: 0.5, rot: 0 }); for (let i = 0; i < 3; i++) later(i * 0.07, () => ring3(x, z, r * 0.2, r * (1 - i * 0.1), 0.42, i ? '#ffffff' : c, 0.85 - i * 0.2, i > 0, 0.08 + i * 0.3)); sparks(x, 1.0, z, 12, c, r * 2.6, 0.14, 0.4, 0.9); FX.shake = Math.max(FX.shake, 0.1); },       // and let out
  /* Vance. What burns is the brew's colour (c: by his skin), what is hottest nearly white; the smoke is his boiler's. What flies and
     what stays on the ground are the shots' and the areas' own looks (cinder, molten; scorch, cinder, shell, crater) */
  vanceF(e, x, z, c, h) {       // the gauge is full: the boiler blows a ring of steam, and whoever plays him is told
    ring3(x, z, 0.3, 1.5, 0.4, c, 0.8, true); flash3(x, 1.3, z, 1.8, 0.22, c); sparks(x, 1.6, z, 10, lite(c, 0.4), 2.6, 0.13, 0.5, 1.6); smoke(x, 1.8, z, 5, vnSmoke(h), 0.4, 0.7, 0.25);
    if (V.me && e.id === V.me.id) text3(x, 3.1, z, 'OVERPRESSURE', c, false, 0.9); },
  vanceP(e, x, z, c, h) {       // an Overpressure Round: the blast is there at once, from his cannon through all of them
    const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), L = e.len * S3, x0 = x + ca * 0.9, z0 = z + sa * 0.9, x1 = x + ca * L, z1 = z + sa * L, hot = lite(c, 0.55);
    fireBeam(x0, 1.0, z0, x1, 1.0, z1, 0.27, 0.3, c); streak3(x0, z0, x1, z1, 1.1, 0.5, c, 0.09, 0.4); flash3(x0, 1.0, z0, 2.6, 0.2, c); flash3(x0, 1.0, z0, 1.3, 0.12, hot); flash3(x1, 1.0, z1, 1.6, 0.25, c); vnFire(x0, 0.9, z0, 4, c, 0.15, 0.8, 0.5, 0.25);
    for (let i = 0; i < 5; i++) { const q = (i + 0.5) / 5; later(i * 0.02, () => vring3(lerp(x0, x1, q), 1.0, lerp(z0, z1, q), a, 0.25, 0.9, 0.32, c, 0.7)); }
    for (let i = 0; i < 12; i++) { const q = Math.random(); sparks(lerp(x0, x1, q), 0.95, lerp(z0, z1, q), 1, i % 3 ? c : hot, 2.2, 0.13, 0.45, 1.3); }
    smoke(x - ca * 0.3, 1.0, z - sa * 0.3, 4, vnSmoke(h), 0.4, 0.6, 0.3); charLine(x0, z0, x1, z1, 0.7, 1.8); shake(0.14); },
  vanceB(e, x, z, c) {       // alight from it: flames on him for as long as he burns (the last to set him alight has the say)
    const tok = {}, g = new THREE.Group(); let acc = 0; { const v = V.views.get(e.tid); if (v) v.vnB = tok; }
    fxAdd(g, e.dur + 0.1, () => { const v = V.views.get(e.tid); if (!v || v.vnB !== tok || !v.u || v.u.dead || !v.u.cb || !v.root.visible) return; const u = v.u, rr = u.r * S3 * 0.8 + 0.1; acc += FX.dt;
      while (acc > 0.05) { acc -= 0.05; const q = Math.random() * TAU, d = Math.random() * rr; FX.add.emit(u.x * S3 + Math.cos(q) * d, 0.3 + Math.random() * 1.0, u.y * S3 + Math.sin(q) * d, 0, 1.5 + Math.random() * 1.2, 0, 0.36, 0.22, 0.03, Math.random() < 0.25 ? '#ffffff' : c, 0.9, -0.8, 0); } }); },
  vance0(e, x, z, c, h) {       // the Siege Blast: a bar of molten fire out of both the cannon's mouths, as far as the blast has got to; a ring of it at the mouths, the smoke blown back past him, the ground blackened under it. On a full gauge the bar is the thicker, and rings go down the whole of its way
    const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), x0 = x + ca * 0.95, z0 = z + sa * 0.95, k = e.over ? 1.4 : 1, hot = lite(c, 0.55), sm = vnSmoke(h), L = e.len * S3, x1 = x + ca * L, z1 = z + sa * L, T = L / (SB_SPEED * S3);
    fireBeam(x0, 1.0, z0, x1, 1.0, z1, 0.24 * k, 0.26, c, T); later(T * 0.5, () => charLine(x0, z0, x1, z1, 0.8 * k, e.over ? 0.8 : 1.5, 0.5));
    flash3(x0, 1.0, z0, 3.0 * k, 0.24, c); flash3(x0, 1.0, z0, 1.6 * k, 0.3, hot); vring3(x0, 1.0, z0, a, 0.2, 1.1 * k, 0.3, c, 0.9); later(0.05, () => vring3(x0 + ca * 0.6, 1.0, z0 + sa * 0.6, a, 0.15, 0.8 * k, 0.3, hot, 0.6)); vnFire(x0, 0.9, z0, 5, c, 0.2, 0.9, 0.55 * k, 0.26);
    for (let i = 0; i < (e.over ? 16 : 10); i++) { const s = (Math.random() - .5) * 0.9, v = 5 + Math.random() * 7; FX.add.emit(x0, 1.0, z0, (ca - sa * s) * v, (Math.random() - .3) * 2.4, (sa + ca * s) * v, 0.3 + Math.random() * 0.2, 0.17, 0.03, i % 3 ? c : hot, 1, 2, 2); }
    for (let i = 0; i < 6; i++) { const s = (Math.random() - .5) * 1.4; FX.alpha.emit(x - ca * 0.2, 0.9 + Math.random() * 0.4, z - sa * 0.2, (-ca - sa * s) * 1.6, 0.7 + Math.random() * 0.6, (-sa + ca * s) * 1.6, 0.7 + Math.random() * 0.4, 0.3, 1.0, sm, 0.5, -0.2, 0.8); }
    ring3(x, z, 0.3, 1.5 * k, 0.35, '#d8cfb4', 0.4, true); shake(e.over ? 0.22 : 0.12);
    if (e.over) for (let i = 0; i < 6; i++) { const q = (i + 0.5) / 6; later(T * q, () => vring3(x + ca * L * q, 1.0, z + sa * L * q, a, 0.3, 1.2, 0.4, c, 0.6)); } },
  vance1c(e, x, z, c, h) {       // the canister on its way: out of his left hand, tumbling, the brew alight in it
    const x0 = e.x0 * S3, z0 = e.y0 * S3, L = h && h.look, br = shade((L && L.brass) || '#c9923c', -0.15), sm = vnSmoke(h), g = new THREE.Group(), sp = new THREE.Group();
    const body = shared(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.24, 8), glowMat(br))), band = shared(new THREE.Mesh(new THREE.CylinderGeometry(0.093, 0.093, 0.08, 8), glowMat(c))); body.userData.ownGeo = band.userData.ownGeo = 1;
    sp.add(body); sp.add(band); g.add(sp); g.add(shared(halo(c, 1.1, 0.85))); g.renderOrder = 4;
    fxAdd(g, e.t, k => { const px = lerp(x0, x, k), pz = lerp(z0, z, k), py = 1.15 * (1 - k) + 0.12 + Math.sin(k * Math.PI) * 1.7; g.position.set(px, py, pz); sp.rotation.set(k * 11, 0, k * 7);
      FX.add.emit(px, py, pz, 0, 0.2, 0, 0.3, 0.15, 0.02, c, 0.8, 0, 0); if (Math.random() < 0.4) FX.alpha.emit(px, py, pz, 0, 0.4, 0, 0.5, 0.12, 0.4, sm, 0.35, -0.2, 0.8); }); },
  vance1(e, x, z, c, h) {       // it lands and breaks: the brew goes up, and the ground it wets is alight
    const r = e.r * S3, hot = lite(c, 0.5);
    flash3(x, 0.5, z, r * 1.6, 0.22, c); flash3(x, 0.5, z, r * 0.7, 0.14, hot); vnFire(x, 0.2, z, 8, c, r * 0.5, 1.8, 0.7, 0.45); ring3(x, z, r * 0.2, r * 1.02, 0.35, c, 0.9); disc3(x, z, r * 0.3, r, 0.4, c, 0.3, true); sparks(x, 0.3, z, 14, c, r * 2.2, 0.15, 0.5, 1.5);
    debris(x, 0.1, z, 6, (h && h.look && h.look.brass) || '#c9923c', 2.6, 0.12, 0.6); smoke(x, 0.2, z, 6, vnSmoke(h), 0.5, 0.7, r * 0.5);
    for (let i = 0; i < 8; i++) { const q = i / 8 * TAU + Math.random() * 0.5, d = r * (0.3 + Math.random() * 0.6); pillar3(x + Math.cos(q) * d, z + Math.sin(q) * d, 0.18, 0.9 + Math.random() * 0.7, 0.4, c, 0.5); }
    shake(0.06); },
  vance1x(e, x, z, c, h) {       // Thermal Reaction: a round through the burning ground, and all of it goes up at once
    const r = e.r * S3; fireBurst(x, z, r, c, h, 1.6); decal3(GX.tex.crack, x, z, r * 1.03, 0.9, c, 0.95, { fin: 0.03, fout: 0.8, r0: r * 0.5, gk: 0.12 }); decal3(GX.tex.crack, x, z, r * 1.05, 2.6, '#1f160e', 0.85, { nb: 1, fin: 0.03, fout: 0.45, r0: r * 0.5, gk: 0.06 });
    for (let i = 0; i < 6; i++) { const q = i / 6 * TAU + Math.random(), d = r * (0.35 + Math.random() * 0.5); later(Math.random() * 0.12, () => pillar3(x + Math.cos(q) * d, z + Math.sin(q) * d, 0.32, 2.2 + Math.random() * 1.2, 0.5, i % 2 ? c : lite(c, 0.5), 0.6)); }
    glint3(x, 1.4, z, 2.4, 0.3, '#ffffff'); shake(0.26); },
  vance1v(e, x, z, c, h) {       // Recoil Vent: the boiler emptied through the barrels, a fan of fire and steam before him, and he is gone backwards out of it; on a full gauge, in a bank of his own smoke
    const a = e.ang, ca = Math.cos(a), sa = Math.sin(a), R = e.r * S3, hot = lite(c, 0.55), sm = vnSmoke(h);
    slash3(x, z, a, RV_A, R, 0.3, c, 0.9, { op: 0.4 }); slash3(x, z, a, RV_A * 0.7, R * 0.7, 0.22, lite(c, 0.4), 0.95, { flat: 1, op: 0.3 });
    flash3(x + ca * 0.9, 1.0, z + sa * 0.9, 3.0, 0.22, c); flash3(x + ca * 0.9, 1.0, z + sa * 0.9, 1.5, 0.14, hot); vring3(x + ca * 0.8, 1.0, z + sa * 0.8, a, 0.3, 1.3, 0.3, c, 0.8);
    for (let i = 0; i < 22; i++) { const q = a + (Math.random() - .5) * 2 * RV_A, v = R * (2.2 + Math.random() * 2.2); FX.add.emit(x + Math.cos(q) * 0.8, 0.7 + Math.random() * 0.6, z + Math.sin(q) * 0.8, Math.cos(q) * v, (Math.random() - .4) * 1.5, Math.sin(q) * v, 0.28 + Math.random() * 0.14, 0.2, 0.04, i % 3 ? c : hot, 1, 1, 2.4); }
    { const deep = shade(c, -0.3); for (let i = 0; i < 12; i++) { const q = a + (Math.random() - .5) * 2 * RV_A, v = R * (1.5 + Math.random() * 1.9); FX.alpha.emit(x + Math.cos(q) * 0.8, 0.7 + Math.random() * 0.5, z + Math.sin(q) * 0.8, Math.cos(q) * v, (Math.random() - .4) * 1.0, Math.sin(q) * v, 0.3 + Math.random() * 0.14, 0.46, 0.1, i % 3 === 2 ? deep : c, 0.85, 0.5, 2.6); } }       // (the fire of it, with a body)
    for (let i = 0; i < 12; i++) { const q = a + (Math.random() - .5) * 2 * RV_A, v = R * (0.8 + Math.random() * 1.2); FX.alpha.emit(x + Math.cos(q) * 0.9, 0.6 + Math.random() * 0.7, z + Math.sin(q) * 0.9, Math.cos(q) * v, 0.5 + Math.random() * 0.6, Math.sin(q) * v, 0.6 + Math.random() * 0.5, 0.35, 1.2, '#e9e4dc', 0.45, -0.3, 1.6); }       // (the steam)
    ring3(x, z, 0.3, 1.4, 0.3, '#d8cfb4', 0.5, true); grit(x, 0.15, z, 8, '#b9a98a', 4); shake(0.1);
    const H = e.hop * S3, bx = x - ca * H, bz = z - sa * H;
    if (e.over) for (let i = 0; i < 9; i++) { const q = i / 8; later(q * 0.3, () => { const px = lerp(x, bx, q), pz = lerp(z, bz, q); for (let j = 0; j < 3; j++) FX.alpha.emit(px + (Math.random() - .5) * 0.7, 0.3 + Math.random() * 1.1, pz + (Math.random() - .5) * 0.7, (Math.random() - .5) * 0.5, 0.25 + Math.random() * 0.4, (Math.random() - .5) * 0.5, 1.0 + Math.random() * 0.5, 0.6, 1.5, sm, 0.6, -0.1, 0.9); }); } },
  vance2a(e, x, z, c) {       // Siege Barrage: the braces are driven in. A ring drawn in to him while they go down; then sparks off each of the three, dust, and the ground shakes (what says he is anchored after that: the view, vanceExtras)
    ring3(x, z, 1.7, 0.6, e.set, c, 0.7, true);
    later(e.set, () => { ring3(x, z, 0.3, 1.5, 0.3, c, 0.9); ring3(x, z, 0.2, 1.2, 0.4, '#d8cfb4', 0.5, true); smoke(x, 0.1, z, 5, '#d8cfb4', 0.4, 0.6, 0.6); shake(0.07);
      for (let i = 0; i < 3; i++) { const q = i / 3 * TAU + 0.5, px = x + Math.cos(q) * 0.55, pz = z + Math.sin(q) * 0.55; sparks(px, 0.1, pz, 5, lite(c, 0.4), 2.6, 0.12, 0.35, 2); debris(px, 0.05, pz, 2, '#7a7468', 1.8, 0.12, 0.5); } }); },
  vance2z(e, x, z, c) { ring3(x, z, 0.9, 0.3, 0.3, c, 0.6, true); smoke(x, 0.1, z, 4, '#d8cfb4', 0.35, 0.5, 0.5); },       // and pulled up again
  vance2s(e, x, z, c, h) {       // a shell on its way: out of the barrels and up, over whatever is between, and down on its mark
    const a = Math.atan2(e.y1 - e.y, e.x1 - e.x), ca = Math.cos(a), sa = Math.sin(a), vw = h && V.views.get(h.id), mz = vw && vw.b && vw.root.visible ? muzzleOf(vw) : null,       // (from the cannon's mouths, where they are to be seen)
      x0 = mz ? mz.x : x + ca * 0.9, y0 = mz ? mz.y : 1.5, z0 = mz ? mz.z : z + sa * 0.9, x1 = e.x1 * S3, z1 = e.y1 * S3, hot = lite(c, 0.55), sm = vnSmoke(h), H = 2.0 + Math.hypot(x1 - x0, z1 - z0) * 0.2;
    flash3(x0, y0, z0, 2.6, 0.2, c); flash3(x0, y0, z0, 1.3, 0.12, hot); vnFire(x0, y0 - 0.1, z0, 4, c, 0.15, 1.0, 0.5, 0.25); vring3(x0, y0, z0, a, 0.2, 0.9, 0.26, c, 0.8); sparks(x0, y0, z0, 6, c, 3.5, 0.13, 0.3, 1); smoke(x0, y0 - 0.1, z0, 3, sm, 0.4, 0.6, 0.2); shake(0.06);
    const g = new THREE.Group(), core = shared(new THREE.Mesh(FG.oct, glowMat('#ffffff'))), sh = shared(new THREE.Mesh(FG.oct, glowMat(c))); core.scale.set(0.09, 0.09, 0.2); sh.scale.set(0.15, 0.15, 0.3); g.add(sh); g.add(core); g.add(shared(halo(c, 1.5, 0.9))); g.renderOrder = 4;
    let lx = x0 - ca * 0.1, ly = y0 - 0.2, lz = z0 - sa * 0.1;
    fxAdd(g, e.t, k => { const px = lerp(x0, x1, k), pz = lerp(z0, z1, k), py = lerp(y0, 0.15, k) + Math.sin(k * Math.PI) * H; g.position.set(px, py, pz); g.lookAt(px * 2 - lx, py * 2 - ly, pz * 2 - lz); lx = px; ly = py; lz = pz;
      FX.add.emit(px, py, pz, 0, 0, 0, 0.3, 0.22, 0.03, c, 0.9, 0, 0); FX.alpha.emit(px, py, pz, 0, 0.2, 0, 0.6, 0.14, 0.5, sm, 0.4, -0.1, 0.8); }); },
  vance2(e, x, z, c, h) { const r = e.r * S3; fireBurst(x, z, r, c, h, 1.2); decal3(GX.tex.crack, x, z, r * 0.9, 2.4, '#1f160e', 0.8, { nb: 1, fin: 0.03, fout: 0.45, r0: r * 0.5, gk: 0.06 }); shake(0.12); },       // and it lands (the fire it leaves: the area's look, 'crater')
  /* Golgoth's (gRootClump, gBind, gCloud, gRot: above). Decomposition: a pod flung off his back, which comes down a little way off and
     takes root there (the pod: the area's look, 'spore'). */
  golgothP(e, x, z, c, h) {
    const x0 = e.x0 * S3, z0 = e.y0 * S3, sp = hvL(h, 'spore', '#9dff5a'), cp = hvL(h, 'cap', '#5ff2e0');
    for (let i = 0; i < 8; i++) { const q = (i + 1) / 8; later(q * 0.28, () => FX.add.emit(lerp(x0, x, q), 2.1 - q * 1.8 + Math.sin(q * Math.PI) * 0.9, lerp(z0, z, q), 0, 0.2, 0, 0.35, 0.14, 0.04, i % 2 ? sp : cp, 0.9, 0, 0)); }
    later(0.3, () => { ring3(x, z, 0.1, 0.9, 0.4, sp, 0.7, true); smoke(x, 0.1, z, 4, '#5f7a3a', 0.35, 0.6, 0.2); sparks(x, 0.3, z, 6, sp, 1.6, 0.1, 0.5, 1.2, 1); });
  },
  golgoth0(e, x, z, c, h) {       // Overgrowth: his claws driven into the ground before him, and it breaks open there (the roots going on from it: the shot's look, 'roots')
    const a = e.ang || 0, x0 = x + Math.cos(a) * 0.7, z0 = z + Math.sin(a) * 0.7, bk = hvL(h, 'bark', '#66503a');
    ring3(x0, z0, 0.2, 1.4, 0.4, c, 0.8); debris(x0, 0.05, z0, 8, bk, 2.4, 0.13, 0.6); smoke(x0, 0.05, z0, 5, '#8a7a5e', 0.45, 0.6, 0.4); decal3(GX.tex.crack, x0, z0, 0.9, 1.6, '#1f160e', 0.7, { nb: 1, fin: 0.03, fout: 0.5, gk: 0.08 }); gRootClump(x0, z0, bk, c, 1.1); shake(0.06);
  },
  golgoth0h(e, x, z, c, h) {       // and the first it meets is held: roots up round them
    const bk = hvL(h, 'bark', '#66503a'); gBind(e.tid, bk, c, Math.max(0.3, e.dur || 1.2)); gRootClump(x, z, bk, c, 1.3); flash3(x, 1, z, 2, 0.2, c);
    if (V.me && (e.id === V.me.id || e.tid === V.me.id)) text3(x, 2.9, z, 'ROOTED', c, false, 0.9);
  },
  golgoth1(e, x, z, c, h) {       // Spore Burst: the pods on his back burst, and a cloud of spores rolls out from him over the ground as far as it reaches
    const r = (e.r || 320) * S3, sp = hvL(h, 'spore', '#9dff5a'), cp = hvL(h, 'cap', '#5ff2e0'), rnd = Math.random;
    flash3(x, 2.0, z, 3.2, 0.25, c); ring3(x, z, 0.3, r * 1.02, 0.5, c, 0.9); ring3(x, z, 0.2, r * 0.8, 0.4, '#ffffff', 0.4, true); disc3(x, z, r * 0.3, r, 0.5, c, 0.22, true);
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + rnd() * 0.2, v = r * (1.6 + rnd() * 0.8); FX.alpha.emit(x + Math.cos(a) * 0.4, 0.2 + rnd() * 0.5, z + Math.sin(a) * 0.4, Math.cos(a) * v, 0.3 + rnd() * 0.4, Math.sin(a) * v, 0.8 + rnd() * 0.3, 0.45, 1.1, i % 3 ? '#4f6a34' : '#6d8a3e', 0.45, -0.1, 2.2); }       // the cloud
    for (let i = 0; i < 30; i++) { const a = rnd() * TAU, v = 1.5 + rnd() * r * 1.4; FX.add.emit(x + Math.cos(a) * 0.3, 1.6 + rnd() * 0.8, z + Math.sin(a) * 0.3, Math.cos(a) * v, 1.2 + rnd() * 2, Math.sin(a) * v, 0.7 + rnd() * 0.5, 0.13, 0.03, rnd() < 0.3 ? cp : rnd() < 0.5 ? sp : c, 0.95, 2.2, 1.6); }       // the spores, out of the pods on his back
    smoke(x, 1.8, z, 6, '#5f7a3a', 0.6, 0.8, 0.5); shake(0.08);
  },
  golgoth1h(e, x, z, c, h) {       // somebody in it, who cannot see out of it
    gCloud(e.tid, hvL(h, 'spore', '#9dff5a'), Math.max(0.3, e.dur || 1.5));
    if (V.me && (e.id === V.me.id || e.tid === V.me.id)) later(0.2, () => text3(x, 3.1, z, 'BLINDED', c, false, 0.9));
  },
  golgoth2(e, x, z, c, h) {       // Mycelial Onslaught: his claws sunk in, and the rot goes away from him under the ground, heaving it up as it goes, to where it comes up (there: the area's look, 'mycelium', and then golgoth2x)
    const x0 = e.x0 * S3, z0 = e.y0 * S3, T = e.t || 0.6, bk = hvL(h, 'bark', '#66503a'), dx = x - x0, dz = z - z0, n = Math.max(2, Math.round(Math.hypot(dx, dz) / 0.7));
    ring3(x0, z0, 0.3, 1.8, 0.45, c, 0.85); flash3(x0, 0.6, z0, 2.4, 0.25, c); debris(x0, 0.05, z0, 10, bk, 2.8, 0.15, 0.7); smoke(x0, 0.05, z0, 6, '#7a6a52', 0.5, 0.7, 0.5); shake(0.1);
    for (let i = 1; i <= n; i++) { const q = i / n, px = x0 + dx * q, pz = z0 + dz * q; later(q * T * 0.8, () => { debris(px, 0.05, pz, 3, bk, 1.6, 0.12, 0.5); FX.add.emit(px, 0.1, pz, 0, 1.2, 0, 0.5, 0.2, 0.04, c, 0.85, 0, 1); decal3(GX.tex.crack, px, pz, 0.45, 1.2, '#1f160e', 0.6, { nb: 1, fin: 0.05, fout: 0.5, gk: 0.15 }); }); }
  },
  golgoth2x(e, x, z, c, h) {       // and it erupts: the ground thrown up, his roots out of it with the rot alight in them, and the rot left glowing in the cracks
    const r = (e.r || 300) * S3, bk = hvL(h, 'bark', '#66503a'), sp = hvL(h, 'spore', '#9dff5a'), rnd = Math.random;
    quakeFx(x, z, r, c, 1.2); spikes3(x, z, r * 0.75, 12, bk, 1.5, 1.2, { wood: 1, w: 0.16, lean: 0.75 }); spikes3(x, z, r * 0.4, 7, bk, 1.2, 1.1, { wood: 1, w: 0.13, lean: 0.5 }); spikes3(x, z, r * 0.55, 6, c, 0.9, 0.9, { glow: true, w: 0.07, lean: 0.6 });
    pillar3(x, z, r * 0.55, 3.2, 0.5, c, 0.55); flash3(x, 0.8, z, r * 2.2, 0.3, c); sunburst3(x, z, r * 1.05, 12, c, 0.4, 0.13, 0.12); decal3(GX.tex.crack, x, z, r * 0.95, 3.4, c, 0.7, { fin: 0.03, fout: 0.6, r0: r * 0.5, gk: 0.1 });
    for (let i = 0; i < 30; i++) { const a = rnd() * TAU, v = 1 + rnd() * 3.4; FX.add.emit(x + Math.cos(a) * r * 0.4, 0.3, z + Math.sin(a) * r * 0.4, Math.cos(a) * v, 2.5 + rnd() * 3.5, Math.sin(a) * v, 0.8 + rnd() * 0.5, 0.15, 0.03, rnd() < 0.3 ? sp : c, 0.95, 4, 0.5); }
    smoke(x, 0.3, z, 10, '#5a4a32', 0.8, 1.1, r * 0.6); shake(0.24);
  },
  golgothR(e, x, z, c, h) {       // the rot in somebody (in the colour of the ultimate, whatever this was named for)
    const c2 = h ? skinColor(h.key, h.skin, 2) : c; gRot(e.tid, c2, hvL(h, 'spore', '#9dff5a'), Math.max(0.3, e.dur || 4));
    if (V.me && (e.id === V.me.id || e.tid === V.me.id)) text3(x, 3.4, z, 'ROT', c2, false, 0.9);
  },
  /* Ravel. Everything of his is thread: thin, green and alight. What he has stolen comes out of him in his own colour (e.st: the dispatcher). */
  ravel0(e, x, z, c, h) {       // Marionette: a thread from his hand to each of their limbs; and over them, for as long as they hang, a cross of light that the threads run up to
    const x0 = e.x0 * S3, z0 = e.y0 * S3, hot = lite(c, 0.5); for (let i = 0; i < 4; i++) later(i * 0.03, () => bolt3(x0, 1.7, z0, x + (i % 2 ? 0.35 : -0.35), i < 2 ? 1.5 : 0.5, z, i % 2 ? c : hot, 0.045, 0.3, 0.1, 7)); ring3(x, z, 1.7, 0.4, 0.35, c, 0.95, true); flash3(x, 1.2, z, 2.0, 0.2, c); rise3(x, z, 0.6, 14, hot, 3.4, 0.5, 0.1);
    decal3(sealTex('ravel'), x, z, MR_R * S3 * 0.8, 0.9, c, 0.6, { spin: 1.2, r0: 0.6 }); if (V.me && (e.tid === V.me.id || e.id === V.me.id)) text3(x, 3.6, z, 'STRUNG UP', c, false, 0.9);
    nerFollow(e.tid, e.dur || MR_T, () => { const q = new THREE.Group(), bar = (sx, sz) => { const m = new THREE.Mesh(FG.box || (FG.box = new THREE.BoxGeometry(1, 1, 1)), fxMat(hot, 0.95)); m.scale.set(sx, 0.05, sz); q.x.add(m); }; q.x = new THREE.Group(); bar(1.3, 0.07); bar(0.07, 0.9); q.x.add(halo(c, 1.9, 0.5)); q.add(q.x); q.l = [];
      for (const [bx, bz, tx, ty] of [[-0.62, 0, -0.42, 1.05], [0.62, 0, 0.42, 1.05], [0, 0.42, 0.14, 0.3], [0, -0.42, -0.14, 0.3], [0, 0, 0, 1.75]]) { const m = new THREE.Mesh(FG.cyl, fxMat(c, 0.9)); m.userData.p = [bx, bz, tx, ty]; q.add(m); q.l.push(m); } return q; },
      (q, k, v, T) => { const f = Math.min(1, T / 0.16), end = Math.min(1, (1 - k) * 9), H = (v.top || 1.7) + 1.55, w = Math.sin(T * 7) * 0.14; q.x.position.set(0, H + 0.1 * Math.sin(T * 5), 0); q.x.rotation.set(0.12 * Math.sin(T * 6), 0.35, w);
        q.x.children.forEach(m => { m.material.opacity = (m.isSprite ? 0.5 : 0.95) * f * end; }); for (const m of q.l) { const [bx, bz, tx, ty] = m.userData.p, dx = tx - bx, y1 = H + bx * w, dy = ty - y1, dz = -bz, L = Math.hypot(dx, dy, dz); m.position.set(bx, y1, bz); m.scale.set(0.016, L * f, 0.016); m.quaternion.setFromUnitVectors(_ov.set(0, 1, 0), new THREE.Vector3(dx / L, dy / L, dz / L)); m.material.opacity = 0.85 * end; }
        if (Math.random() < FX.dt * 16) FX.add.emit(q.position.x + (Math.random() - .5) * 0.8, q.position.y + Math.random() * H, q.position.z + (Math.random() - .5) * 0.8, 0, -0.5, 0, 0.5, 0.08, 0.02, hot, 0.9, 0, 0); }); },
  ravel0t(e, x, z, c, h) {       // swung: the way through the air, and where they are coming down
    const x1 = e.x1 * S3, z1 = e.y1 * S3, r = (e.r || MR_R) * S3, T = e.dur || 0.5, hot = lite(c, 0.5); bolt3(e.x0 * S3, 1.7, e.y0 * S3, x, 2.4, z, hot, 0.06, 0.25, 0.1, 7);
    for (let i = 1; i <= 12; i++) { const q = i / 12; later(q * T * 0.5, () => FX.add.emit(lerp(x, x1, q), 0.25 + 1.9 * Math.sin(q * Math.PI), lerp(z, z1, q), 0, 0, 0, 0.55, 0.26, 0.05, i % 2 ? c : hot, 0.95, 0, 0)); } ring3(x1, z1, r * 1.5, r, T, c, 0.9, true); decal3(sealTex('ravel'), x1, z1, r, T + 0.15, c, 0.75, { spin: -2.2, r0: r * 1.25 }); },
  ravel0x(e, x, z, c, h) {       // and down: whatever was holding them snaps
    const r = (e.r || MR_R) * S3, big = e.r > 150, hot = lite(c, 0.5); if (!big) { flash3(x, 1.1, z, 1.6, 0.16, c); sparks(x, 1.1, z, 8, hot, 3, 0.1, 0.35, 1.2); return; }
    ring3(x, z, r * 0.25, r, 0.4, c, 1); ring3(x, z, r * 0.1, r * 0.7, 0.3, '#ffffff', 0.7, true); flash3(x, 0.7, z, r * 2.1, 0.24, c); decal3(GX.tex.crack, x, z, r * 0.8, 1.6, '#12201a', 0.75, { nb: 1, fin: 0.03, fout: 0.45, gk: 0.08 }); decal3(GX.tex.crack, x, z, r * 0.75, 0.9, c, 0.85, { fin: 0.03, fout: 0.8, gk: 0.1 });
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + 0.4; bolt3(x, 2.6, z, x + Math.cos(a) * r * 0.85, 0.1, z + Math.sin(a) * r * 0.85, i % 2 ? c : hot, 0.05, 0.26, 0.16, 6); } sparks(x, 0.5, z, 16, hot, 5, 0.13, 0.5, 1.8); debris(x, 0.1, z, 8, '#8a8272', 3.4, 0.15, 0.6); shake(0.16); },
  ravel1(e, x, z, c) { const a = e.ang || 0, px = x + Math.cos(a) * 0.6, pz = z + Math.sin(a) * 0.6; flash3(px, 1.4, pz, 1.8, 0.16, c); vring3(px, 1.4, pz, a, 0.08, 0.7, 0.28, c, 0.9); sparks(px, 1.4, pz, 7, '#f4ffd8', 2.6, 0.09, 0.35, 0.8); },
  ravel1h(e, x, z, c, h) {       // Fraying Bolt: the thread it came by, still in the air behind it, coming apart; and on a hero its loose ends go round and round for as long as it weakens them
    const x0 = e.x0 * S3, z0 = e.y0 * S3, hot = '#f4ffd8'; bolt3(x0, 1.25, z0, x, 1.1, z, c, 0.11, 0.34, 0.13, 9); bolt3(x0, 1.3, z0, x, 1.1, z, hot, 0.045, 0.24, 0.09, 9); flash3(x, 1.1, z, e.hero ? 2.2 : 1.3, 0.16, c); sparks(x, 1.1, z, e.hero ? 10 : 5, hot, 3.2, 0.1, 0.4, 1.2); xcut(x, 1.1, z, e.hero ? 1.3 : 0.8, c, 0.2); if (!e.hero) return;
    const v0 = V.views.get(e.tid); if (!v0) return; v0.frN = (v0.frN || 0) + 1; const mine = v0.frN;
    nerFollow(e.tid, e.dur || FB_T, () => { const q = new THREE.Group(); q.r = [0, 1, 2].map(i => { const m = new THREE.Mesh(arcGeo(0.9, 1.0, i * 2.1, 1.5, 18, 1), fxMat(i ? c : hot, 0.7, { map: GX.tex.swipe })); m.userData.ownGeo = 1; q.add(m); return m; }); return q; },
      (q, k, v, T) => { const on = v.frN === mine, f = Math.min(1, T * 6) * Math.min(1, (1 - k) * 6); q.r.forEach((m, i) => { m.visible = on; m.position.y = 0.35 + i * 0.42; const s = 0.72 + 0.05 * Math.sin(T * 5 + i * 2); m.scale.set(s, 1, s); m.rotation.set(0.22 * (i - 1), T * (i % 2 ? 3.6 : -4.2), 0.12); m.material.opacity = 0.62 * f; }); }); },
  ravel1s(e, x, z, c) {       // and what came off them wound round a friend
    const x0 = e.x0 * S3, z0 = e.y0 * S3; bolt3(x0, 1.5, z0, x, 1.2, z, '#e9ffd0', 0.04, 0.4, 0.12, 8); ring3(x, z, 1.3, 0.55, 0.4, c, 0.85, true, 0.9); glint3(x, 1.7, z, 1.1, 0.35, '#ffffff'); rise3(x, z, 0.45, 8, lite(c, 0.4), 1.6, 0.7, 0.1); },
  ravel2(e, x, z, c, h) {       // Spell Theft: it is drawn out of them as a light with a thread to it, and goes to the ring of his cane
    const c2 = e.c2 || c, big = e.ult, mine = V.me && (e.id === V.me.id || e.tid === V.me.id); ring3(x, z, 1.6, 0.3, 0.35, c2, 0.95, true); flash3(x, 1.4, z, 2.4, 0.22, c2); conv3(x, 1.4, z, 1.5, 14, c2, 0.3, 0.14); decal3(sealTex('ravel'), x, z, 1.7, 0.9, c, 0.85, { spin: -3, r0: 2.2 }); if (mine) text3(x, 3.4, z, 'STOLEN', c2, !!big, 1.1);
    const g = new THREE.Group(); g.add(halo(c2, big ? 2.4 : 1.7, 1)); g.add(halo('#ffffff', big ? 1.0 : 0.7, 0.95)); fxAdd(g, 0.42, k => { const v = h && V.views.get(h.id), q = k * k * (3 - 2 * k); _hkA.set(h ? h.x * S3 : x, 2.3, h ? h.y * S3 : z); if (v && v.root.visible && v.b.wpnR) v.b.wpnR.localToWorld(_hkA.set(0, 1.09, 0)); const s = Math.sin(k * Math.PI); g.position.set(lerp(x, _hkA.x, q), lerp(1.4, _hkA.y, q) + s * 1.1, lerp(z, _hkA.z, q));
      FX.add.emit(g.position.x, g.position.y, g.position.z, 0, 0.1, 0, 0.45, 0.24, 0.04, Math.random() < 0.5 ? c2 : c, 0.95, 0, 0); });
    later(0.42, () => { if (h && !h.dead) { flash3(h.x * S3, 2.2, h.y * S3, big ? 2.8 : 2.0, 0.24, c2); ring3(h.x * S3, h.y * S3, 0.3, 1.3, 0.4, c, 0.85, true); } }); },
  /* Sable. What strikes is gold, what finds and marks is teal (her lens). A hawk that goes out on a dive is the shot itself (its look,
     'hawk'); hawkBack brings it home from where it struck: to her, or to the post it is keeping. */
  sableL(e, x, z, c, h) {       // Aether Lock: a sight closes on whoever it is (the mark that stays: the view's lockMark)
    const g = nrC(h, 'lens', '#6fe6ec'); decal3(GX.tex.mark, x, z, 0.75, 0.4, g, 0.95, { r0: 1.7, gk: 0.6, spin: 5, fout: 0.35 }); ring3(x, z, 1.4, 0.6, 0.3, g, 0.9, true); glint3(x, 1.5, z, 1.1, 0.3, g); },
  sableD(e, x, z, c, h) {       // a hawk off the gauntlet (or down off its post): a beat of its wings, and a feather or two left behind
    const y = e.up ? 3.0 : 1.7; if (FX.list.length > 150) return; flash3(x, y, z, 0.9, 0.12, '#ffd76a'); petals3(x, y, z, 3, 0.7, '#ffd76a', '#b98328', 1.6); },
  sableH(e, x, z, c, h) {       // and home on somebody: talons across them, sparks off the brass; under a third of their health it is a killing stroke
    const v = V.views.get(e.tid), y = v && v.root.visible ? (v.top || 1.7) * 0.55 : 0.9, g = '#ffcf5c', hot = '#fff2c0', a = Math.random() * 0.8 - 0.4;
    for (let i = -1; i <= 1; i++) cut3(x + i * 0.13, y, z, e.low ? 1.7 : 1.15, 0.9 + a + i * 0.06, i ? g : hot, 0.22); flash3(x, y, z, e.low ? 2.3 : 1.4, 0.16, g); sparks(x, y, z, e.low ? 10 : 6, hot, 3.4, 0.1, 0.35, 1.2);
    if (e.low) { ring3(x, z, 0.2, 1.1, 0.28, g, 0.9, true); xcut(x, y, z, 1.9, '#ffb02e', 0.26); }
    hawkBack(h, e.hk, x, y, z, e.back, e.px == null ? null : [e.px * S3, e.py * S3]); },
  sable0(e, x, z, c, h) {       // Razor-Feather Volley: the flare out of the rifle's mouth, and a line of gold light all the way it goes
    const a = e.ang || 0, v = h && V.views.get(h.id), L = (e.len || RF_RANGE) * S3; let mx = x + Math.cos(a) * 0.9, my = 1.15, mz = z + Math.sin(a) * 0.9; if (v && v.root.visible) { const m = muzzleOf(v); mx = m.x; my = m.y; mz = m.z; }
    flash3(mx, my, mz, 2.6, 0.18, c); flash3(mx, my, mz, 1.2, 0.12, '#ffffff'); vring3(mx, my, mz, a, 0.1, 0.75, 0.28, c, 0.95); sparks(mx, my, mz, 10, '#fff0b8', 4, 0.12, 0.35, 0.8); smoke(mx, my, mz, 3, '#d9cfc0', 0.35, 0.5, 0.2);
    streak3(x, z, x + Math.cos(a) * L, z + Math.sin(a) * L, RF_W * S3 * 1.4, 0.5, c, 0.075, 0.55); },
  sable0e(e, x, z, c) { flash3(x, 0.9, z, 1.8, 0.2, c); ring3(x, z, 0.2, 1.0, 0.3, c, 0.8, true); sparks(x, 0.9, z, 8, '#fff0b8', 3, 0.12, 0.4, 1.2); },
  sable0f(e, x, z, c) {       // each hawk rears and looses its fan
    const a = e.ang || 0, px = x + Math.cos(a) * 0.4, pz = z + Math.sin(a) * 0.4; vring3(px, 1.3, pz, a, 0.1, 0.65, 0.24, c, 0.85); flash3(px, 1.3, pz, 1.3, 0.14, c); slash3(x, z, a, 0.34, 1.7, 0.22, c, 1.05, { thin: 1, op: 0.5, edge: 0.8 }); },
  sable0h(e, x, z, c) { cut3(x, 1.0, z, e.m ? 0.7 : 1.1, -(e.ang || 0) + 0.3, e.m ? c : '#fff2c0', 0.18); sparks(x, 1.0, z, e.m ? 3 : 6, c, 2.6, 0.09, 0.3, 1); if (!e.m) flash3(x, 1.0, z, 1.1, 0.12, c); },
  sable3(e, x, z, c, h) {       // Skyward Patrol: a hawk thrown up off her arm, and a dotted way through the air to where it is going (the hawk: the area's look, 'patrol')
    const x1 = e.x1 * S3, z1 = e.y1 * S3, T = Math.max(0.15, e.t || 0.4), n = Math.min(16, Math.max(5, Math.round(Math.hypot(x1 - x, z1 - z) / 0.7))); flash3(x, 1.8, z, 1.3, 0.16, c); ring3(x, z, 0.2, 0.9, 0.35, c, 0.7, true);
    for (let i = 1; i <= n; i++) { const q = i / n; later(q * T * 0.85, () => FX.add.emit(lerp(x, x1, q), 1.7 + 1.5 * Math.sin(q * HP2) + 0.6 * Math.sin(q * Math.PI), lerp(z, z1, q), 0, 0, 0, 0.7, 0.2, 0.06, c, 0.95, 0, 0, 0)); }
    later(T, () => { ring3(x1, z1, 0.4, SKP_R * S3, 0.5, c, 0.5, true); decal3(GX.tex.rune, x1, z1, SKP_R * S3 * 0.8, 0.9, c, 0.55, { spin: 1.4, r0: 1 }); }); },
  sable3h(e, x, z, c) {       // the darts it grazes whoever comes in with
    const x0 = e.x0 * S3, z0 = e.y0 * S3; for (let i = 0; i < 3; i++) later(i * 0.06, () => { const jx = (Math.random() - .5) * 0.7, jz = (Math.random() - .5) * 0.7; beam3(x0 + (x - x0) * 0.6 + jx, 3.0, z0 + (z - z0) * 0.6 + jz, x + jx, 0.15, z + jz, 0.05, 0.22, '#ffe08a', 0.9); sparks(x + jx, 0.15, z + jz, 3, c, 1.8, 0.09, 0.3, 1); }); ring3(x, z, 0.9, 0.4, 0.4, c, 0.8, true); },
  sable3b(e, x, z, c) { flash3(x, 2.4, z, 1.4, 0.16, c); ring3(x, z, SKP_R * S3 * 0.9, 0.5, 0.35, c, 0.4, true); petals3(x, 2.4, z, 5, 0.9, '#ffd76a', '#b98328', 2); },
  sable3z(e, x, z, c, h) { hawkBack(h, e.hk, x, 3.1, z, Math.max(0.3, e.back || 0.5), null); },
  sable1(e, x, z, c, h) {       // Aegis Wing: the blank goes off before her, and throws her off her feet
    const a = e.ang || 0, ca = Math.cos(a), sa = Math.sin(a); flash3(x + ca * 0.8, 1.1, z + sa * 0.8, 3.0, 0.18, c); vring3(x + ca * 0.9, 1.1, z + sa * 0.9, a, 0.2, 1.4, 0.32, c, 0.9); slash3(x, z, a, 0.6, 2.2, 0.26, c, 0.9, { op: 0.4 });
    for (let i = 0; i < 9; i++) { const q = a + (Math.random() - .5) * 1.1, v = 3 + Math.random() * 3; FX.alpha.emit(x + ca * 0.6, 0.9, z + sa * 0.6, Math.cos(q) * v, 0.3 + Math.random() * 0.5, Math.sin(q) * v, 0.5, 0.3, 0.9, '#d9d0c4', 0.5, -0.2, 3); } smoke(x, 0.1, z, 5, '#d8cfb4', 0.5, 0.5, 0.3); shake(0.07); },
  sable1b(e, x, z, c) {       // a shot stopped on it
    const o = e.c2 && e.c2 !== '#ffffff' ? e.c2 : c; flash3(x, 1.1, z, e.small ? 1.0 : 2.6, 0.2, o); if (e.small) return; ring3(x, z, 0.15, 1.1, 0.3, '#ffffff', 0.9, true, 1.0); sparks(x, 1.1, z, 14, o, 4.5, 0.14, 0.45, 1.2); sparks(x, 1.1, z, 8, '#fff2c0', 3.4, 0.1, 0.4, 1); glint3(x, 1.2, z, 2.4, 0.35, '#ffffff'); if (V.me && e.id === V.me.id) text3(x, 2.4, z, 'BLOCKED', c, false, 0.9); },
  sable1x(e, x, z, c, h) {       // the wings snap open: two great sweeps of gold plumes to either side, and everything before them blown back
    const a = e.ang || 0, r = (e.r || AW_R) * S3, half = e.a || AW_A, ca = Math.cos(a), sa = Math.sin(a);
    sweep3(x, z, a, half, r, 1, 0.42, c, { y: 0.95, r0: 0.35, op: 0.8, swing: 0.35 }); sweep3(x, z, a, half, r * 0.92, -1, 0.42, '#fff2c0', { y: 1.15, r0: 0.5, op: 0.5, swing: 0.35 }); slash3(x, z, a, half, r * 1.02, 0.4, c, 0.08, { op: 0.5, flat: 1 }); flash3(x + ca * 0.5, 1.1, z + sa * 0.5, 3.6, 0.22, c);
    for (let i = 0; i < 26; i++) { const q = a + (Math.random() * 2 - 1) * half, v = r * (2.2 + Math.random() * 1.8); FX.alpha.emit(x + Math.cos(q) * 0.3, 0.5 + Math.random() * 1.1, z + Math.sin(q) * 0.3, Math.cos(q) * v, 0.4 + Math.random(), Math.sin(q) * v, 0.5, 0.16, 0.05, i % 3 ? '#ffd76a' : '#a87424', 1, 2, 2.6, 0); }
    hawkBack(h, 0, x - sa * 0.6, 1.2, z + ca * 0.6, 0.5, null); hawkBack(h, 1, x + sa * 0.6, 1.2, z - ca * 0.6, 0.55, null); shake(0.14); },
  sable2(e, x, z, c, h) {       // Sovereign's Reckoning: the flare goes up from her and comes down over them; her circle opens on the ground, and the flock climbs
    const x0 = e.x0 * S3, z0 = e.y0 * S3, r = SRK_R * S3; flash3(x0, 2.2, z0, 2.6, 0.2, c); for (let i = 0; i < 10; i++) { const q = (i + 1) / 10; later(q * 0.24, () => FX.add.emit(lerp(x0, x, q), 2 + Math.sin(q * Math.PI) * 3.2 - q * 0.8, lerp(z0, z, q), 0, 0, 0, 0.5, 0.42 - 0.02 * i, 0.08, i % 2 ? '#fff2c0' : c, 1, 0, 0, 1)); }
    later(0.24, () => { flash3(x, 3.6, z, 3.6, 0.28, c); ring3(x, z, 0.4, r, 0.5, c, 0.95); decal3(GX.tex.rune, x, z, r, 1.1, c, 0.8, { spin: 1.1, r0: r * 0.35 }); pillar3(x, z, 0.9, 4.6, 0.6, c, 0.5); });
    if (V.me && (e.tid === V.me.id || e.id === V.me.id)) text3(x, 3.6, z, 'MARKED', c, true, 1.1); },
  sable2d(e, x, z, c) { ring3(x, z, 2.2, 0.3, e.t || 0.3, c, 1); decal3(GX.tex.mark, x, z, 0.8, (e.t || 0.3) + 0.1, c, 0.95, { r0: 2.2, gk: 0.9, spin: 7 }); glint3(x, 4.4, z, 3.2, 0.32, '#ffffff'); },       // the wings are folded (the fall itself: the area's look, 'converge')
  sable2x(e, x, z, c) {       // and all of them at once
    flash3(x, 0.9, z, 6.4, 0.32, c); flash3(x, 0.9, z, 3.0, 0.2, '#ffffff'); pillar3(x, z, 0.9, 5.4, 0.5, c, 0.75); pillar3(x, z, 0.45, 6.4, 0.38, '#fff2c0', 0.6); ring3(x, z, 0.3, 2.9, 0.45, c, 1); ring3(x, z, 0.2, 2.0, 0.34, '#ffffff', 0.7, true); sunburst3(x, z, 2.8, 6, c, 0.4, 0.2, 0.12);
    decal3(GX.tex.rune, x, z, 2.4, 0.9, c, 0.95, { spin: -2, r0: 1.0 }); decal3(GX.tex.crack, x, z, 1.7, 2.2, '#1f160e', 0.8, { nb: 1, fin: 0.03, fout: 0.45, gk: 0.08 }); decal3(GX.tex.crack, x, z, 1.6, 1.1, c, 0.9, { fin: 0.03, fout: 0.8, gk: 0.1 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; beam3(x + Math.cos(a) * 1.6, 3.4, z + Math.sin(a) * 1.6, x, 0.4, z, 0.16, 0.3, i % 2 ? c : '#fff2c0', 0.9); } petals3(x, 1.0, z, 18, 1.3, '#ffd76a', '#b98328', 5, true); debris(x, 0.1, z, 10, '#8a8272', 4, 0.17, 0.7); shake(0.26); },
  sableB(e, x, z, c, h) {       // Blooded Flock: the royal hawks stay with her, and there is gold in the air about her for as long as they do
    const g = '#ffd76a'; flash3(x, 1.8, z, 3.0, 0.28, g); ring3(x, z, 0.4, 2.0, 0.5, g, 0.95); decal3(GX.tex.rune, x, z, 1.7, 0.9, g, 0.85, { spin: 2.5, r0: 0.6 }); rise3(x, z, 0.8, 16, '#fff0b8', 2.2, 0.8, 0.14); petals3(x, 1.8, z, 12, 1.2, g, '#b98328', 3, true); if (V.me && e.id === V.me.id) text3(x, 3.5, z, 'BLOODED FLOCK', g, true, 1.3);
    nerFollow(e.id, e.dur || SRK_BLOOD, () => { const q = new THREE.Group(); q.r = new THREE.Mesh(FG.plane, fxMat(g, 0.6, { map: sealTex('sable') })); q.r.position.y = 0.06; q.add(q.r); return q; }, (q, k) => { const s = 2.3 + 0.1 * Math.sin(k * 40); q.r.scale.set(s, 1, s); q.r.rotation.y += FX.dt * 1.6; q.r.material.opacity = 0.55 * Math.min(1, k * 10) * Math.min(1, (1 - k) * 5); }); },
  /* Nerith */
  nerithN(e, x, z, c, h) { const g = nrC(h, 'glow', '#7fe9ff'); flash3(x, 1.0, z, 0.8 + 0.25 * e.n, 0.16, g); for (let i = 0; i < 3 + e.n; i++) FX.add.emit(x, 1.0, z, (Math.random() - .5) * 2.2, (Math.random() - .2) * 1.6, (Math.random() - .5) * 2.2, 0.3, 0.08, 0.02, i % 2 ? '#ffffff' : g, 0.95, 0, 1.5); },       // a nettle left on somebody (how many: the pips at the end of his bar)
  nerithX(e, x, z, c, h) {       // the fourth: numbed. A shock, and threads of light wound round them that twitch for as long as it lasts
    const g = nrC(h, 'glow', '#7fe9ff'), g2 = nrC(h, 'bell2', '#ff8fd8'); flash3(x, 1.0, z, 2.6, 0.24, g); ring3(x, z, 0.2, 1.5, 0.35, g, 0.9, true); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; bolt3(x, 1.0, z, x + Math.cos(a) * 1.1, 0.4 + Math.random() * 1.2, z + Math.sin(a) * 1.1, i % 2 ? g2 : g, 0.03, 0.22, 0.3, 4); }
    if (V.me && (e.tid === V.me.id || e.id === V.me.id)) text3(x, 3.2, z, 'NUMBED', g, false, 0.9);
    nerFollow(e.tid, e.dur || 2.5, () => { const q = new THREE.Group(); q.rs = [0, 1, 2].map(i => { const r = new THREE.Mesh(FG.ringThin, fxMat(i === 1 ? g2 : g, 0.9)), s = 0.5 - i * 0.05; r.scale.set(s, 1, s); q.add(r); return r; }); return q; },
      (q, k, v, T) => { const f = Math.min(1, T / 0.12) * Math.min(1, (1 - k) * 6), top = v.top || 1.7; q.rs.forEach((r, i) => { r.position.y = top * (0.2 + i * 0.2) + Math.sin(T * 9 + i) * 0.03; r.rotation.set(Math.sin(T * 13 + i * 2) * 0.35, T * 5, Math.cos(T * 11 + i * 2) * 0.35); r.material.opacity = 0.9 * f * (0.55 + 0.45 * Math.abs(Math.sin(T * 17 + i * 2))); });
        if (Math.random() < FX.dt * 9) FX.add.emit(q.position.x + (Math.random() - .5) * 0.7, 0.4 + Math.random() * 1.2, q.position.z + (Math.random() - .5) * 0.7, 0, 0.3, 0, 0.35, 0.1, 0.02, g, 0.95, 0, 0); });
  },
  nerithD(e, x, z, c, h) {       // what it took from them, come to the friend who needed it: drops of light that go over in an arc
    const g = nrC(h, 'glow', '#7fe9ff'), x0 = e.x0 * S3, z0 = e.y0 * S3; for (let i = 0; i < 7; i++) { const T = 0.42 + i * 0.035, jx = (Math.random() - .5) * 0.5, jz = (Math.random() - .5) * 0.5; FX.add.emit(x0 + jx, 1.0, z0 + jz, (x - x0 - jx) / T, 4.5 * T, (z - z0 - jz) / T, T, 0.17, 0.08, i % 3 ? g : '#ffffff', 1, 9, 0); }
    later(0.42, () => { ring3(x, z, 0.9, 0.25, 0.35, g, 0.9, true); rise3(x, z, 0.45, 10, lite(g, 0.4), 1.6, 0.7, 0.12); flash3(x, 1.0, z, 1.4, 0.2, g); });
  },
  nerith0(e, x, z, c) {       // Ebb and Flow: the water gathered up before her as it goes (the wave: the shot's look, 'tide')
    const a = e.ang || 0, px = x + Math.cos(a) * 0.7, pz = z + Math.sin(a) * 0.7; splash3(px, pz, 1.1, c, 0.7); vring3(px, 0.8, pz, a, 0.2, 1.1, 0.3, c, 0.8); bubbles3(px, 0.2, pz, 0.7, 4, lite(c, 0.4)); },
  nerith0a(e, x, z, c) { ring3(x, z, 0.2, 0.95, 0.4, c, 0.85); rise3(x, z, 0.45, 12, lite(c, 0.4), 1.7, 0.8, 0.12); glint3(x, 1.6, z, 1.0, 0.35, '#ffffff'); },       // and a friend it passes over
  nerith1(e, x, z, c) { const a = e.ang || 0, px = x + Math.cos(a) * 0.6, pz = z + Math.sin(a) * 0.6; vring3(px, 1.2, pz, a, 0.08, 0.8, 0.35, c, 0.95); flash3(px, 1.2, pz, 1.5, 0.2, c); bubbles3(px, 0.9, pz, 0.35, 5, lite(c, 0.4), 1.2); SKFX.nerith1a({ tid: e.id, dur: NB_SH_T, own: 1 }, x, z, c); },       // Drift Bubble: blown off her palms
  nerith1a(e, x, z, c) {       // a friend it has passed over: a bubble of his own round him for as long as the shield can last (gone with the shield)
    if (!e.own) { ring3(x, z, 0.2, 1.0, 0.4, c, 0.85, true); bubbles3(x, 0.3, z, 0.5, 4, lite(c, 0.4)); } const v0 = V.views.get(e.tid); if (!v0) return; v0.nrB = (v0.nrB || 0) + 1; const mine = v0.nrB;
    nerFollow(e.tid, e.dur || 3.5, () => { const q = new THREE.Group(); q.s = bubbleSpr(lite(c, 0.25), 0.1, 0.5); q.add(q.s); return q; },
      (q, k, v, T) => { const on = v.nrB === mine && shieldOf(v.u) > 1, f = Math.min(1, T / 0.25); q.s.visible = on; if (!on) return; const s = (v.top || 1.7) * 0.88 * (0.4 + 0.6 * f) * (1 + 0.025 * Math.sin(T * 5)); q.s.position.y = (v.top || 1.7) * 0.4; q.s.scale.set(s, s, 1); q.s.material.opacity = 0.42 * Math.min(1, (1 - k) * 5); }); },
  nerith1h(e, x, z, c) {       // a hero caught in it: the great bubble closes round them, and wobbles as they turn over in it
    ring3(x, z, 1.4, 0.5, 0.3, c, 0.9, true); flash3(x, 1.2, z, 2.4, 0.22, c); if (V.me && (e.tid === V.me.id || e.id === V.me.id)) text3(x, 3.6, z, 'ADRIFT', c, false, 0.9);
    nerFollow(e.tid, e.dur || 1.1, () => { const q = new THREE.Group(); q.s = bubbleSpr(c, 1, 1); q.h = shared(halo(c, 3.0, 0.22)); q.r = new THREE.Mesh(FG.ringThin, fxMat(c, 0.7)); q.add(q.s, q.h, q.r); return q; },
      (q, k, v, T) => { const f = Math.min(1, T / 0.14), s = 2.75 * f, y = 1.0 + Math.sin(T * 5) * 0.05; q.s.position.y = q.h.position.y = y; q.s.scale.set(s * (1 + 0.06 * Math.sin(T * 13)), s * (1 - 0.06 * Math.sin(T * 13)), 1); const rr = 0.75 + 0.35 * (1 - k); q.r.position.y = 0.07 - q.position.y; q.r.scale.set(rr, 1, rr); if (Math.random() < FX.dt * 14) FX.add.emit(q.position.x + (Math.random() - .5) * 1.2, 0.2, q.position.z + (Math.random() - .5) * 1.2, 0, 1.3, 0, 0.6, 0.1, 0.03, lite(c, 0.4), 0.9, 0, 0); });
  },
  nerith1x(e, x, z, c) {       // it bursts
    const r = (e.r || 210) * S3, big = e.r > 120; ring3(x, z, r * 0.3, r, 0.4, c, 0.95); if (!big) { flash3(x, 0.9, z, 1.3, 0.18, c); bubbles3(x, 0.5, z, 0.5, 5, lite(c, 0.4)); return; }
    splash3(x, z, r * 0.9, c, 1.1); flash3(x, 1.0, z, r * 1.8, 0.24, c); bubbles3(x, 0.3, z, r * 0.8, 9, lite(c, 0.4), 2); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; FX.add.emit(x + Math.cos(a) * 1.2, 1.0 + Math.sin(a * 2) * 0.6, z + Math.sin(a) * 1.2, Math.cos(a) * 3.4, 0.6, Math.sin(a) * 3.4, 0.35, 0.16, 0.02, '#ffffff', 0.95, 0, 1); } shake(0.08);
  },
  nerith2(e, x, z, c, h) {       // Drowned Hour: the bell tolls over her, and the water comes up where she points (it, and what hangs over it: the area's look, 'flood')
    const x0 = e.x0 * S3, z0 = e.y0 * S3, r = (e.r || 420) * S3, g = nrC(h, 'glow', '#7fe9ff'); for (let i = 0; i < 3; i++) later(i * 0.12, () => ring3(x0, z0, 0.3, 2.4, 0.6, i % 2 ? g : c, 0.8, true, 2.2)); flash3(x0, 2.4, z0, 3, 0.3, c);
    splash3(x, z, r, c, 1.8); ring3(x, z, r, r * 0.4, 0.5, g, 0.6, true); bubbles3(x, 0.1, z, r * 0.8, 12, lite(c, 0.5), 2.2); shake(0.1);
  },
  nerith2x(e, x, z, c, h) {       // and the tide goes out: everything drawn into the middle, and up in one column
    const r = (e.r || 420) * S3, g = nrC(h, 'glow', '#7fe9ff'); ring3(x, z, r, 0.4, 0.42, c, 1); ring3(x, z, r * 0.9, 0.3, 0.55, '#ffffff', 0.6, true); decal3(GX.tex.swirl, x, z, r, 0.75, g, 0.85, { spin: 11, gk: 0.05, fin: 0.05 });
    for (let i = 0; i < 40; i++) { const a = Math.random() * TAU, d = r * (0.5 + Math.random() * 0.5), T = 0.32 + Math.random() * 0.12; FX.add.emit(x + Math.cos(a) * d, 0.2 + Math.random() * 0.4, z + Math.sin(a) * d, -Math.cos(a) * d / T - Math.sin(a) * 2, 0.4, -Math.sin(a) * d / T + Math.cos(a) * 2, T, 0.2, 0.06, i % 3 ? c : '#ffffff', 0.95, 0, 0); }
    later(0.3, () => { pillar3(x, z, 1.0, 5.2, 0.6, c, 0.7); pillar3(x, z, 0.5, 6, 0.45, '#ffffff', 0.55); splash3(x, z, r * 0.6, c, 2.2); flash3(x, 1.2, z, 5, 0.3, c); bubbles3(x, 0.4, z, 1.2, 12, lite(c, 0.4), 3.4); shake(0.24); });
  },
  /* Zarek: his lightning is cyan (bolt) and gold (bolt2) by turns, whatever colour the skill itself is */
  zarek0(e, x, z, c, h) {       // Arcing Discharge: his palm thrust out, and the bolt loosed from it in a flash, a crack of light round it (the bolt: the shot's look, 'zbolt')
    const a = e.ang || 0, px = x + Math.cos(a) * 0.9, pz = z + Math.sin(a) * 0.9, b2 = zkC(h, 'bolt2', '#ffd25a');
    flash3(px, 1.2, pz, 2.8, 0.22, c); flash3(px, 1.2, pz, 1.4, 0.15, '#ffffff'); vring3(px, 1.2, pz, a, 0.1, 1.2, 0.3, c, 0.9); vring3(px, 1.2, pz, a, 0.1, 0.7, 0.22, b2, 0.9); glint3(px, 1.2, pz, 1.6, 0.25, '#ffffff');
    for (let i = 0; i < 6; i++) { const q = a + (Math.random() - .5) * 1.6, d = 0.8 + Math.random() * 1.0; bolt3(px, 1.2, pz, px + Math.cos(q) * d, 1.2 + (Math.random() - .5) * 1.2, pz + Math.sin(q) * d, i % 2 ? c : b2, 0.05, 0.2, 0.35, 4); }
    bolt3(x, 1.3, z, px + Math.cos(a) * 1.6, 1.15, pz + Math.sin(a) * 1.6, '#ffffff', 0.07, 0.15, 0.2, 5); sparks(px, 1.2, pz, 12, '#ffffff', 3, 0.09, 0.35, 1); sparks(px, 1.2, pz, 8, b2, 2.6, 0.1, 0.4, 1);
  },
  zarek0h(e, x, z, c, h) {       // and where it strikes: a burst of it, arcs leaping off whoever it struck (gold in it, and bigger, once it has ricocheted)
    const b2 = zkC(h, 'bolt2', '#ffd25a'), big = e.ric ? 1.35 : 1;
    flash3(x, 1.0, z, 3.2 * big, 0.25, e.ric ? b2 : c); flash3(x, 1.0, z, 1.6 * big, 0.15, '#ffffff'); glint3(x, 1.1, z, 1.8 * big, 0.25, '#ffffff'); ring3(x, z, 0.15, 1.5 * big, 0.35, c, 0.9, true); ring3(x, z, 0.1, 1.0 * big, 0.3, b2, 0.8);
    for (let i = 0; i < (e.ric ? 9 : 6); i++) { const q = Math.random() * TAU, d = (0.9 + Math.random() * 0.9) * big; bolt3(x, 1.0, z, x + Math.cos(q) * d, 0.05 + Math.random() * 1.6, z + Math.sin(q) * d, i % 2 ? b2 : c, 0.055, 0.24, 0.3, 4); }
    bolt3(x, 7, z, x, 1.1, z, e.ric ? b2 : c, 0.07 * big, 0.18, 0.1, 6);
    sparks(x, 1.0, z, 10, '#ffffff', 3, 0.09, 0.35, 1.2); sparks(x, 1.0, z, 6, e.ric ? b2 : c, 2.4, 0.1, 0.4, 1); if (UI.state === 'play') snd('zap', 0.55);
  },
  zarek0r(e, x, z, c, h) {       // off a spire or a rod: the bolt caught at its head in a flash of gold, earthed down it, and loosed again at whoever is nearest
    const b2 = zkC(h, 'bolt2', '#ffd25a'), y = e.k === 'rod' ? 1.3 : 1.5, a = e.ang || 0;
    flash3(x, y, z, 2.6, 0.25, b2); glint3(x, y, z, 1.6, 0.28, '#ffffff'); vring3(x, y, z, a, 0.15, 1.1, 0.3, b2, 0.85); ring3(x, z, 0.2, 1.4, 0.35, c, 0.8, true);
    for (let i = 0; i < 3; i++) bolt3(x, y, z, x + (Math.random() - .5) * 0.7, 0.05, z + (Math.random() - .5) * 0.7, i % 2 ? b2 : c, 0.04, 0.2, 0.2, 4);
    sparks(x, y, z, 10, b2, 2.6, 0.1, 0.4, 1.2); if (UI.state === 'play') snd('bolt', 0.7);
  },
  zarekI(e, x, z, c, h) { zkIon(e.tid, zkC(h, 'bolt', c), zkC(h, 'bolt2', '#ffd25a'), e.id); flash3(x, 1.0, z, 1.1, 0.15, c); },       // an Ionic Charge put on somebody
  zarekC(e, x, z, c, h) {       // the Ionic Circuit, as it stands this half second: a line of lightning from each charged enemy to the nearest of Zarek and the others charged (thicker and whiter where a spire of his feeds it)
    const L = e.L || [], b1 = zkC(h, 'bolt', c), b2 = zkC(h, 'bolt2', '#ffd25a');
    for (let i = 0; i + 2 < L.length; i += 3) zkLink(L[i], L[i + 1], b1, b2, (e.dur || 0.55) + 0.08, L[i + 2]);
  },
  zarek1(e, x, z, c, h) {       // Voltage Tether: the two rods come down and go in (the rods and their beams: the zone's look, 'ztether'), a crack of lightning from his hand to each
    const b1 = zkC(h, 'bolt', '#7fe6ff'), x0 = e.x0 * S3, z0 = e.y0 * S3;
    for (const [px, pz] of [[e.x1 * S3, e.y1 * S3], [e.x2 * S3, e.y2 * S3]]) { flash3(px, 0.8, pz, 1.8, 0.22, c); ring3(px, pz, 0.1, 1.0, 0.35, c, 0.85, true); debris(px, 0.05, pz, 5, '#7a6a52', 2, 0.1, 0.5); smoke(px, 0.05, pz, 3, '#cfc6b0', 0.35, 0.5, 0.2); sparks(px, 1.0, pz, 8, c, 2.2, 0.09, 0.35, 1.2); bolt3(x0, 1.3, z0, px, 1.2, pz, b1, 0.035, 0.18, 0.12, 6); }
    streak3(e.x1 * S3, e.y1 * S3, e.x2 * S3, e.y2 * S3, 0.5, 0.35, c, 0.08, 0.8);
  },
  zarek1h(e, x, z, c, h) {       // and somebody caught on its beams: lightning out of both rods into them, and held there with it crawling over them
    const b1 = zkC(h, 'bolt', '#7fe6ff'), d = Math.max(0.3, e.dur || 1.2);
    for (const [px, pz] of [[e.x1 * S3, e.y1 * S3], [e.x2 * S3, e.y2 * S3]]) bolt3(px, 1.25, pz, x, 1.0, z, c, 0.05, 0.3, 0.14, 7);
    flash3(x, 1.0, z, 2.4, 0.25, c); glint3(x, 1.2, z, 1.4, 0.25, '#ffffff'); sparks(x, 1.0, z, 12, '#ffffff', 2.8, 0.09, 0.4, 1.2);
    bindFx(x, z, c, d); zkCrackle(e.tid, b1, c, d);
    if (V.me && (e.id === V.me.id || e.tid === V.me.id)) text3(x, 2.9, z, 'ROOTED', c, false, 0.9);
    if (UI.state === 'play') snd('zap', 0.7);
  },
  zarek2c(e, x, z, c, h) {       // Fulgurite Cataclysm: four spires stood in a diamond round it (the spires: props, 'zspire'), the diamond drawn on the ground between them, and for its 0.9s lightning running in from each to the middle and gathering there, under a sky gone dark (then zarek2x)
    const r = (e.r || 320) * S3, T = e.t || 0.9, a = e.ang || 0, b1 = zkC(h, 'bolt', '#7fe6ff'), b2 = zkC(h, 'bolt2', '#ffd25a'), P = [0, 1, 2, 3].map(k => [x + Math.cos(a + k * HP2) * r, z + Math.sin(a + k * HP2) * r]);
    for (const [px, pz] of P) { flash3(px, 1.0, pz, 2, 0.25, c); ring3(px, pz, 0.1, 1.2, 0.35, c, 0.8, true); debris(px, 0.05, pz, 5, '#7a6a52', 2.2, 0.1, 0.5); }
    for (let i = 0; i < 4; i++) { streak3(P[i][0], P[i][1], P[(i + 1) % 4][0], P[(i + 1) % 4][1], 0.5, T + 0.25, b2, 0.09, 0.85); streak3(P[i][0], P[i][1], x, z, 0.3, T + 0.25, b1, 0.09, 0.6); }
    for (let j = 0; j < 4; j++) later(T * j / 4, () => { for (let i = 0; i < 4; i++) bolt3(P[i][0], 1.28, P[i][1], P[(i + 1) % 4][0], 1.28, P[(i + 1) % 4][1], Math.random() < 0.5 ? b2 : b1, 0.05, 0.2, 0.12, 9); });
    const n = Math.max(1, Math.round(T / 0.09));
    for (let j = 0; j < n; j++) later(j * 0.09, () => { const k = j / n; for (const [px, pz] of P) { bolt3(px, 1.28, pz, lerp(px, x, 0.55 + 0.45 * k), 0.8 + 1.4 * k, lerp(pz, z, 0.55 + 0.45 * k), Math.random() < 0.5 ? b1 : b2, 0.06 + 0.05 * k, 0.14, 0.18, 7); flash3(px, 1.28, pz, 1.2 + k, 0.12, b2); } conv3(x, 1.8, z, 1.3, 3, Math.random() < 0.5 ? b2 : '#ffffff', 0.3, 0.12); });
    later(T * 0.25, () => flash3(x, 2.0, z, 3.4, T * 0.75, b2)); decal3(GX.tex.blob, x, z, r * 1.25, T + 0.3, '#000000', 0.45, { nb: 1, fin: 0.3, fout: 0.15, rot: 0 });       // (the shadow of the storm over it)
    if (UI.state === 'play') snd('ult', 0.6);
  },
  zarek2x(e, x, z, c, h) {       // and the thunderbolt: a colossal bolt out of the sky on the middle, lightning out over the ground, and the ground shattered into glass, molten and alight, splinters of it flung up
    const r = (e.r || 320) * S3, b1 = zkC(h, 'bolt', '#7fe6ff'), b2 = zkC(h, 'bolt2', '#ffd25a'), cr = zkC(h, 'crys', '#c4f6ff'), co = zkC(h, 'core', '#ffd25a');
    for (let i = 0; i < 3; i++) bolt3(x + (Math.random() - .5) * 0.6, 16, z + (Math.random() - .5) * 0.6, x, 0.05, z, i === 1 ? b2 : b1, 0.28 - i * 0.06, 0.45, 0.06, 10);
    beam3(x, 14, z, x, 0, z, 0.5, 0.32, b1, 0.75); pillar3(x, z, r * 0.42, 5, 0.45, b1, 0.5); flash3(x, 1.5, z, r * 2.3, 0.3, '#ffffff'); flash3(x, 0.5, z, r * 1.8, 0.45, b2);
    for (let i = 0; i < 8; i++) { const q = i / 8 * TAU + Math.random() * 0.4, d = r * (0.7 + Math.random() * 0.35); later(0.02 * i, () => bolt3(x, 0.1, z, x + Math.cos(q) * d, 0.05, z + Math.sin(q) * d, i % 2 ? b2 : b1, 0.06, 0.35, 0.12, 6)); }
    ring3(x, z, 0.3, r * 1.1, 0.5, b2, 0.95); ring3(x, z, 0.2, r * 0.9, 0.6, '#ffffff', 0.6, true); disc3(x, z, r * 0.3, r, 0.45, b1, 0.3, true);
    decal3(GX.tex.crack, x, z, r * 1.05, 3.4, '#14100c', 0.85, { nb: 1, fin: 0.03, fout: 0.45, r0: r * 0.6, gk: 0.06 }); decal3(GX.tex.shatter, x, z, r * 0.95, 3.0, co, 0.85, { fin: 0.03, fout: 0.7, r0: r * 0.5, gk: 0.08 });
    spikes3(x, z, r * 0.65, 12, cr, 0.9, 1.6, { glow: true, w: 0.13, lean: 0.55 }); spikes3(x, z, r * 0.35, 6, co, 0.7, 1.3, { glow: true, w: 0.1, lean: 0.3 });
    shards3(x, 0.4, z, 18, cr, 4.4, 0.9); shards3(x, 0.4, z, 10, co, 3.4, 0.8); sparks(x, 0.5, z, 26, b2, r * 3, 0.15, 0.7, 1.4); sparks(x, 0.5, z, 16, '#ffffff', r * 2.6, 0.1, 0.5, 1.6);
    smoke(x, 0.2, z, 10, '#8a8a96', 0.8, 1.0, r * 0.6); debris(x, 0.1, z, 12, '#5a5048', r * 1.8, 0.16, 0.8); shake(0.32);
    if (UI.state === 'play') snd('thunder', 1);
  },
  zarek2s(e, x, z, c, h) {       // somebody in his circuit when it struck: stunned, the lightning crawling all over them
    zkCrackle(e.tid, zkC(h, 'bolt', '#7fe6ff'), zkC(h, 'bolt2', '#ffd25a'), Math.max(0.3, e.dur || 1.5), true); glint3(x, 2.0, z, 1.6, 0.3, '#ffffff');
    if (V.me && (e.id === V.me.id || e.tid === V.me.id)) later(0.15, () => text3(x, 3.2, z, 'STUNNED', c, true, 1.0));
  },
  zarek3c(e, x, z, c, h) {       // Grounding Spire: the spire hurled from his hand in an arc, point first, coming upright as it comes down (its landing: zarek3)
    const x0 = e.x0 * S3, z0 = e.y0 * S3, T = e.t || 0.3, S = zkSpire((h && h.look) || {}, c), a = Math.atan2(z - z0, x - x0), b1 = zkC(h, 'bolt', c);
    S.g.scale.setScalar(0.85);
    fxAdd(S.g, T, k => { S.g.position.set(lerp(x0, x, k), 1.5 * (1 - k) + Math.sin(k * Math.PI) * 1.4, lerp(z0, z, k)); S.g.rotation.set(0, -a, -HP2 * 0.8 * (1 - k * k));
      if (Math.random() < 0.7) FX.add.emit(S.g.position.x, S.g.position.y + 0.6, S.g.position.z, 0, 0, 0, 0.3, 0.14, 0.02, Math.random() < 0.4 ? '#ffffff' : b1, 0.9, 0, 0); });
  },
  zarek3(e, x, z, c, h) {       // and it goes in: a crack of lightning down onto its head out of the sky, a blast of it out over the ground as far as it reaches, and the ground cracked
    const r = (e.r || 220) * S3, b1 = zkC(h, 'bolt', c), b2 = zkC(h, 'bolt2', '#ffd25a');
    flash3(x, 1.2, z, r * 2.8, 0.32, c); flash3(x, 1.4, z, r * 1.2, 0.2, '#ffffff'); glint3(x, 1.6, z, 2.4, 0.35, '#ffffff'); ring3(x, z, 0.2, r * 1.1, 0.45, c, 1); ring3(x, z, 0.1, r * 0.85, 0.55, b2, 0.8, true); later(0.08, () => ring3(x, z, 0.2, r * 1.2, 0.4, '#ffffff', 0.6, true)); disc3(x, z, r * 0.3, r, 0.45, c, 0.35, true);
    for (let i = 0; i < 11; i++) { const q = i / 11 * TAU + Math.random() * 0.4, d = r * (0.8 + Math.random() * 0.3); later(0.015 * i, () => bolt3(x, 0.15, z, x + Math.cos(q) * d, 0.06, z + Math.sin(q) * d, i % 2 ? b2 : b1, 0.08, 0.4, 0.16, 6)); }
    for (let i = 0; i < 3; i++) later(i * 0.05, () => bolt3(x + (Math.random() - .5) * 0.8, 12, z + (Math.random() - .5) * 0.8, x, 1.5, z, i === 1 ? b2 : b1, 0.16 - i * 0.03, 0.3, 0.08, 9));
    beam3(x, 12, z, x, 0, z, 0.3, 0.25, b1, 0.7); pillar3(x, z, 0.5, 4, 0.4, b1, 0.5); shards3(x, 0.4, z, 8, zkC(h, 'crys', '#c4f6ff'), 3, 0.6);
    decal3(GX.tex.crack, x, z, r * 0.8, 2.2, '#1f160e', 0.7, { nb: 1, fin: 0.03, fout: 0.5, r0: r * 0.4, gk: 0.06 }); sparks(x, 0.4, z, 14, c, r * 2.4, 0.11, 0.45, 1.2); debris(x, 0.05, z, 8, '#7a6a52', r * 1.6, 0.12, 0.6); smoke(x, 0.1, z, 6, '#cfc6b0', 0.5, 0.6, r * 0.5); shake(0.1);
    if (UI.state === 'play') snd('zap', 0.8);
  }
};
const TAUNT_C = '#ff6a4a';       // the colour of being called out: on the line that calls, on the mark over the head
/* Bees for a place on the ground: n of them on rounds of their own within r, in three lanes that go opposite ways. With a queen, she
   is there too: twice the size, crowned, circling overhead with a glow about her. */
function hiveBees(v, a, g, r, n, s, queen) {
  const pal = a.src && a.src.look ? a.src.look.bee : null; v.bees = [];
  for (let i = 0; i < n; i++) { const m = beeMesh(s, pal), lane = i % 3; g.add(m);
    v.bees.push({ m, wing: m.children[1], s: s * (0.9 + ((i * 0.53) % 1) * 0.3), r: r * (0.3 + 0.22 * lane + 0.2 * ((i * 0.618) % 1)), y: 0.6 + lane * 0.42 + ((i * 0.37) % 1) * 0.45, w: (1.25 + ((i * 0.29) % 1) * 1.0) * (lane === 1 ? -1 : 1), ph: i * 2.4, dart: null }); }
  if (queen) { const m = beeMesh(s * 1.9, pal, true), hl = shared(halo('#ffd76a', 1.4, 0.5)); g.add(m); g.add(hl); v.queen = { m, wing: m.children[1], s: s * 1.9, hl }; }
}
/* The Queen's Flight, moment by moment. The bees come out of the skep in a widening spiral and go home the same way at the end; in
   between each keeps its round, banking into it, and every half second a few leave theirs to sting whoever of the other side is in
   reach and come back. */
function hiveSync(v, a, t, dt, x, z, fade, c) {
  const out = smooth(clamp((a.dur - a.t) / 0.7, 0, 1)) * smooth(clamp(a.t / 0.6, 0, 1)), sc = 0.3 + 0.7 * out;       // (a.t is what is left of it: out in the first 0.7s, home in the last 0.6)
  v.dartT = (v.dartT || 0) - dt;
  if (v.dartT <= 0 && out > 0.9) { v.dartT = 0.5; let n = 0; const R2 = (a.r + 40) * (a.r + 40);
    for (const u of G.units) { if (n >= 4) break; if (u.dead || u.team === a.team || u.kind === 'turret' || u.kind === 'crystal') continue; const dx = u.x - a.x, dy = u.y - a.y; if (dx * dx + dy * dy > R2) continue; const uv = V.views.get(u.id); if (!uv || !uv.o.visible) continue;
      const b = v.bees[(Math.random() * v.bees.length) | 0]; if (!b.dart) { b.dart = { u, k: 0, hit: 0 }; n++; } } }
  for (const b of v.bees) {
    const q = b.ph + t * b.w, br = b.r * out; let px = Math.cos(q) * br, py = (b.y + Math.sin(t * 5 + b.ph) * 0.18) * (0.45 + 0.55 * out) + (1 - out) * 0.7, pz = Math.sin(q) * br, face = -q - (b.w > 0 ? HP2 : -HP2), bank = b.w > 0 ? -0.4 : 0.4;
    if (b.dart) { const d = b.dart, u = d.u; d.k += dt / 0.42;
      if (d.k >= 1 || u.dead) b.dart = null;
      else { const k = Math.sin(d.k * Math.PI), tx = u.x * S3 - x, tz = u.y * S3 - z; face = -Math.atan2(tz - pz, tx - px) + (d.k > 0.5 ? Math.PI : 0); px = lerp(px, tx, k * 0.92); pz = lerp(pz, tz, k * 0.92); py = lerp(py, 1.0, k); bank = 0;
        if (!d.hit && d.k > 0.5) { d.hit = 1; sparks(u.x * S3, 1.0, u.y * S3, 4, c, 2.2, 0.08, 0.25, 1); } } }
    b.m.position.set(px, py, pz); b.m.rotation.set(bank, face, 0); b.m.scale.setScalar(b.s * sc); b.wing.scale.y = Math.cos(t * 55 + b.ph);
  }
  if (v.queen) { const Q = v.queen, qa = t * 1.5, qr = 1.05 * out; Q.m.position.set(Math.cos(qa) * qr, 2.95 + Math.sin(t * 2.2) * 0.14 - (1 - out) * 1.4, Math.sin(qa) * qr); Q.m.rotation.set(-0.35, -qa - HP2, 0); Q.m.scale.setScalar(Q.s * sc); Q.wing.scale.y = Math.cos(t * 42); Q.hl.position.copy(Q.m.position); Q.hl.scale.setScalar(1.4 * sc); }
  while (v.acc > 0.07) { v.acc -= 0.07; const b = v.bees[(Math.random() * v.bees.length) | 0], bp = b.m.position; FX.add.emit(x + bp.x, bp.y, z + bp.z, 0, -0.15, 0, 0.3, 0.07, 0.02, Math.random() < 0.3 ? '#ffffff' : c, 0.55, 0, 0); }
  if (Math.random() < dt * 6) for (const h of G.heroes) { if (h.team !== a.team || h.dead || Math.hypot(h.x - a.x, h.y - a.y) > a.r) continue; FX.add.emit(h.x * S3 + (Math.random() - .5) * 0.5, 0.4, h.y * S3 + (Math.random() - .5) * 0.5, 0, 1.5, 0, 0.7, 0.12, 0.03, '#ffe9a8', 0.9, 0, 0); }       // honey for friends
}
/* Held by a Starfall: a cage of starlight. Five bars of light stand round whoever it holds, a small star at the head of each, a ring
   joining their heads and another their feet, and a five-pointed star drawn on the ground between them; the whole of it turns slowly.
   It closes in as it takes hold, lasts while the root does and breaks into sparks when the root ends (sooner, if something frees
   them). It stands up out of the ground so that it shows over the Starfall's own light. */
function starBind(tid, c, dur) {
  const g = new THREE.Group(), star = new THREE.Group(), line = fxMat(c, 0.9), bar = fxMat(c, 0.7), N = 5, P = [], top = new THREE.Mesh(FG.ringThin, fxMat('#ffffff', 0.8)); g.add(star); g.add(top); star.position.y = 0.08;
  for (let i = 0; i < N; i++) { const a0 = i / N * TAU, a1 = (i + 2) / N * TAU, x0 = Math.cos(a0), z0 = Math.sin(a0), x1 = Math.cos(a1), z1 = Math.sin(a1), m = shared(new THREE.Mesh(FG.plane, line));
    m.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.scale.set(Math.hypot(x1 - x0, z1 - z0), 1, 0.07); star.add(m); }
  star.add(shared(new THREE.Mesh(FG.ring, line)));
  for (let i = 0; i < N; i++) { const s = shared(new THREE.Mesh(FG.oct, glowMat('#ffffff'))), h = shared(halo(c, 0.8, 0.9)), b = shared(new THREE.Mesh(FG.beam, bar)), w = shared(new THREE.Mesh(FG.beam, glowMat('#ffffff'))); b.rotation.x = HP2; w.rotation.x = HP2; g.add(s); g.add(h); g.add(b); g.add(w); P.push({ a: i / N * TAU, s, h, b, w }); }
  g.renderOrder = 4; let done = false; const life = dur + 0.3;
  const e = fxAdd(g, life, k => {
    const v = V.views.get(tid), u = v && v.u, T = k * life, on = !!(u && !u.dead && v.root.visible) && (u.rootT > 0 || T < 0.2);
    g.visible = on;
    if (!on) { if (!done && u && T > 0.2) { done = true; if (v.root.visible && !u.dead) { const x = u.x * S3, z = u.y * S3; sparks(x, 1.0, z, 14, c, 3.6, 0.14, 0.45, 1.2); shards3(x, 1.2, z, 6, c, 3.2, 0.5); ring3(x, z, 0.4, 1.5, 0.3, c, 0.7, true, 0.1); } } return; }
    const t = V.t, grip = easeOut(Math.min(1, T / 0.25)), R = (u.r * S3 + 0.42) * (1.7 - 0.7 * grip), ht = ((v.top || 1.7) * 0.72 + 0.2) * (0.3 + 0.7 * grip), ux = u.x * S3, uz = u.y * S3, pulse = 0.78 + 0.22 * Math.sin(t * 9);
    g.position.set(ux, 0, uz); g.rotation.y = t * 1.1; star.scale.set(R, 1, R); line.opacity = 0.9 * Math.min(1, T / 0.15) * pulse; bar.opacity = 0.85 * grip * pulse; top.position.y = ht; top.scale.set(R, 1, R); top.material.opacity = 0.8 * grip;
    for (const p of P) { const px = Math.cos(p.a) * R, pz = Math.sin(p.a) * R;
      p.b.position.set(px, ht / 2, pz); p.b.scale.set(0.06, 0.06, ht); p.w.position.set(px, ht / 2, pz); p.w.scale.set(0.017, 0.017, ht);
      p.s.position.set(px, ht + 0.08, pz); p.s.scale.set(0.1, 0.22, 0.1); p.s.rotation.y = t * 4 + p.a; p.h.position.set(px, ht + 0.08, pz); }
    if (Math.random() < FX.dt * 18) { const q = Math.random() * TAU; FX.add.emit(ux + Math.cos(q) * R, 0.1 + Math.random() * ht, uz + Math.sin(q) * R, 0, 0.9 + Math.random(), 0, 0.5, 0.12, 0.02, Math.random() < 0.4 ? '#ffffff' : c, 0.9, 0, 0); }
  });
  e.mat = line; e.mat2 = bar;
}
/* Four Rounds, for the eye: a thread of light from the muzzle of her gun to her mark, and on the mark a ring that closes as each round
   comes due, with four ticks turning about it. It lasts as long as she is counting at that mark and is drawn from whichever end is in
   view (S._fx: once for a count, though both ends ask for it). */
function snipeSight(hid, tid, c) {
  const hv0 = V.views.get(hid), h = hv0 && hv0.u, S = h && h.snipe; if (!S || S._fx) return; S._fx = 1;
  const g = new THREE.Group(), beam = new THREE.Group(), rm = fxMat(c, 0.95), a = new THREE.Mesh(FG.beam, fxMat(c, 0.5)), b = new THREE.Mesh(FG.beam, fxMat('#ffffff', 0.8)), r = new THREE.Mesh(FG.ringThin, rm), r2 = new THREE.Mesh(FG.ring, fxMat(c, 0.4)), dot = shared(halo(c, 0.8, 0.9)), tick = [];
  beam.add(a); beam.add(b); g.add(beam); g.add(r); g.add(r2); g.add(dot); for (let i = 0; i < 4; i++) { const m = shared(new THREE.Mesh(FG.plane, rm)); g.add(m); tick.push(m); }
  g.renderOrder = 4;
  fxAdd(g, SNIPE_AIM + SNIPE_GAP * SNIPE_N + 0.6, () => {
    const hv = V.views.get(hid), u = hv && hv.u, tv = V.views.get(tid), tg = tv && tv.u, on = !!(u && tg && u.snipe === S && !tg.dead);
    g.visible = on; if (!on) return;
    const t = V.t, sh = hv.root.visible, st = seen(tg), tx = tg.x * S3, tz = tg.y * S3, ty = 1.0 + (tg.z || 0) * S3; let mx = u.x * S3, my = 1.15, mz = u.y * S3; if (sh) { const m = muzzleOf(hv); mx = m.x; my = m.y; mz = m.z; }
    const len = Math.hypot(tx - mx, ty - my, tz - mz), q = 1 - clamp(S.acc / SNIPE_GAP, 0, 1), fl = 0.7 + 0.3 * Math.sin(t * 34);
    beam.visible = seen(u) && len > 0.3; beam.position.set((mx + tx) / 2, (my + ty) / 2, (mz + tz) / 2); beam.lookAt(tx, ty, tz); a.scale.set(0.035, 0.035, len); b.scale.set(0.011, 0.011, len); a.material.opacity = 0.42 * fl; b.material.opacity = 0.7 * fl;
    const r0 = tg.r * S3 + 0.42, rr = r0 * (1.9 - 0.95 * q); r.visible = r2.visible = dot.visible = st; for (const m of tick) m.visible = st;
    r.position.set(tx, 0.075, tz); r.scale.set(rr, 1, rr); r2.position.set(tx, 0.07, tz); r2.scale.set(r0, 1, r0); r2.rotation.y = t * 1.6; rm.opacity = 0.55 + 0.4 * q; dot.position.set(tx, ty, tz); dot.scale.setScalar(0.45 + 0.5 * q);
    tick.forEach((m, i) => { const an = i * HP2 + t * 1.6; m.position.set(tx + Math.cos(an) * (r0 + 0.24), 0.075, tz + Math.sin(an) * (r0 + 0.24)); m.rotation.y = -an; m.scale.set(0.36, 1, 0.06); });
  });
}
/* Teleport: where he stands, light gathers for as long as he is on his way; where he is going, a gate of it stands and closes on the
   moment he arrives. Each is shown to whoever is near it, friend or foe, and both go at once if he breaks it off. */
function tpFx(e, there) {
  const c = SPELLS.teleport.c, g = new THREE.Group(), ring = new THREE.Mesh(FG.ring, fxMat(c, 0.85)), rune = new THREE.Mesh(FG.plane, fxMat(c, 0.7, { map: GX.tex.rune })), col = new THREE.Mesh(FG.cyl, fxMat(c, 0.3, { map: GX.tex.pillar }));
  ring.position.y = 0.07; rune.position.y = 0.06; g.add(ring); g.add(rune); g.add(col); g.renderOrder = 3; g.position.set(e.x * S3, 0, e.y * S3);
  const life = e.dur + 0.2;
  fxAdd(g, life, k => {
    const h = heroById(e.id), on = !!(h && h.tp && !h.dead), q = Math.min(1, k * life / e.dur), t = V.t;
    g.visible = on && nearCam(g.position.x / S3, g.position.z / S3, 400); if (!on) return;
    if (there) g.position.set(h.tp.a.x * S3, 0, h.tp.a.y * S3);
    const s = there ? 1.7 - 0.8 * q : 0.9 + 0.08 * Math.sin(t * 6); ring.scale.set(s, 1, s); ring.rotation.y = t * 2.2; rune.scale.set(s * 2.4, 1, s * 2.4); rune.rotation.y = -t * 1.4; rune.material.opacity = 0.3 + 0.5 * q; col.scale.set(s * 0.8, 1.5 + 3.5 * q, s * 0.8); col.material.opacity = 0.12 + 0.4 * q;
    if (Math.random() < FX.dt * 16) { const a = Math.random() * TAU; FX.add.emit(g.position.x + Math.cos(a) * s * 0.8, 0.05, g.position.z + Math.sin(a) * s * 0.8, 0, 2.6, 0, 0.7, 0.13, 0.03, c, 0.9, 0, 0); }
  });
}
/* ---------------- Halvar, the Lantern-Heart: his lantern's fire and its smoke ---------------- */
function hvL(h, k, d) { const L = h && h.look; return (L && L[k]) || d; }
function hvStars(h) { return !!(h && h.look && h.look.stars); }
function hvSmoke(x, y, z, n, c, spread, up, size, life) {       // the lantern's smoke: thin and golden, going up and widening as it goes
  const pale = lite(c, 0.45);
  for (let i = 0; i < n; i++) { const q = Math.random() * TAU, d = Math.random() * spread; FX.add.emit(x + Math.cos(q) * d, y + Math.random() * 0.4, z + Math.sin(q) * d, Math.cos(q) * 0.35, up * (0.5 + Math.random() * 0.8), Math.sin(q) * 0.35, life * (0.7 + Math.random() * 0.6), size * (0.5 + Math.random() * 0.4), size * 1.7, i % 3 ? c : pale, 0.22, -0.25, 1.1); }
}
function hvSunTex() {       // a small sun: a disc in a ring, twelve rays, every other one short
  return GX.tex.hvsun || (GX.tex.hvsun = canvasTex(128, 128, g => { g.translate(64, 64); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.lineCap = 'round'; g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fill(); g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.stroke();
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r1 = i % 2 ? 46 : 58; g.lineWidth = i % 2 ? 5 : 8; g.beginPath(); g.moveTo(Math.cos(a) * 35, Math.sin(a) * 35); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke(); } }));
}
function hvEyeTex() {       // an open eye with three lashes: what hangs over somebody the lantern has found
  return GX.tex.hveye || (GX.tex.hveye = canvasTex(128, 128, g => { g.translate(64, 68); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineWidth = 7; g.lineCap = g.lineJoin = 'round';
    g.beginPath(); g.moveTo(-54, 0); g.quadraticCurveTo(0, -46, 54, 0); g.quadraticCurveTo(0, 46, -54, 0); g.closePath(); g.stroke(); g.beginPath(); g.arc(0, 0, 13, 0, TAU); g.fill(); g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 21, 0, TAU); g.stroke();
    g.lineWidth = 5; for (const s of [-1, 0, 1]) { g.beginPath(); g.moveTo(s * 24, -33 + Math.abs(s) * 7); g.lineTo(s * 33, -50 + Math.abs(s) * 9); g.stroke(); } }));
}
function hvMark(tid, tex, c, dur, size, spin) {       // a sign over somebody's head for a while, going where he goes: the sun of a Twin Gyre over the one it stunned, the eye over one found
  const g = new THREE.Group(), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: lin(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })), gl = shared(halo(c, size * 1.8, 0.5));
  g.add(gl); g.add(s); s.renderOrder = 5; g.visible = false;
  fxAdd(g, dur, k => { const v = V.views.get(tid), u = v && v.u, on = !!(u && !u.dead && v.root.visible); g.visible = on; if (!on) return;
    const q = size * (k < 0.1 ? 2 - k / 0.1 : 1 + Math.sin(V.t * 6) * 0.05); s.scale.set(q, q, 1); s.material.rotation = spin * k * dur; s.material.opacity = Math.min(1, (1 - k) / 0.15);
    g.position.set(v.root.position.x, v.root.position.y + (v.top || 1.7) + 0.7, v.root.position.z); });
}
function hvShred(tid, c, dur) {       // armour broken by the Gyre: a ring in pieces round the feet of the one struck, for as long as it stays broken (its five pieces are one shape, drawn once)
  if (!FG.hvBits) { const P = []; for (let i = 0; i < 5; i++) { const g = new THREE.RingGeometry(0.86, 1, 8, 1, i / 5 * TAU, 0.8).rotateX(-HP2).toNonIndexed(); P.push(...g.attributes.position.array); g.dispose(); } FG.hvBits = new THREE.BufferGeometry(); FG.hvBits.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); }
  const mat = fxMat(c, 0.6), g = shared(new THREE.Mesh(FG.hvBits, mat)); g.renderOrder = 3; g.visible = false;
  const e = fxAdd(g, dur, k => { const v = V.views.get(tid), u = v && v.u, on = !!(u && !u.dead && v.root.visible && u.shredT > G.t); g.visible = on; if (!on) return;
    const rr = (u.r * S3 + 0.3) * (k < 0.05 ? 1.6 - k / 0.05 * 0.6 : 1); g.position.set(v.root.position.x, 0.07, v.root.position.z); g.scale.set(rr, 1, rr); g.rotation.y = -V.t * 0.8; mat.opacity = 0.6 * Math.min(1, (1 - k) / 0.12); });
  e.mat = mat;
}
function hvGyre(id, x, z, ang, c, dur, big) {       // the gyre round his fist as he goes in: arcs of amber turning about the line of the blow, wider the further behind it
  const g = new THREE.Group(), geo = FG.hvArc || (FG.hvArc = new THREE.RingGeometry(0.8, 1, 22, 1, 0, 4.3)), ca = Math.cos(ang), sa = Math.sin(ang);
  for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(geo, fxMat(i % 2 ? '#ffffff' : c, 0.8)), q = (0.4 + i * 0.3) * (big ? 1.25 : 1); m.position.z = -i * 0.36; m.scale.set(q, q, 1); m.rotation.z = i * 1.7; g.add(m); }
  g.rotation.y = HP2 - ang; g.renderOrder = 4; g.position.set(x + ca * 0.6, 1.05, z + sa * 0.6);
  fxAdd(g, dur, k => { const v = V.views.get(id); if (v) g.position.set(v.root.position.x + ca * 0.6, 1.05, v.root.position.z + sa * 0.6);
    g.children.forEach((m, i) => { m.rotation.z += FX.dt * (i % 2 ? -1 : 1) * (22 - i * 3); m.material.opacity = (i % 2 ? 0.7 : 0.85) * (1 - k) * Math.min(1, k * 8 + 0.3); }); });
}
function hvSpark(x, z, hid, c) {       // a Returning Spark: what is left of an echo goes back into the lantern, in an arc
  const v0 = V.views.get(hid); if (!v0 || !v0.root.visible) return;
  const g = new THREE.Group(), bend = (Math.random() - 0.5) * 0.5; g.add(shared(halo(c, 0.7, 0.9))); g.add(shared(halo('#ffffff', 0.3, 0.9))); g.position.set(x, 1.0, z);
  let lx = x, ly = 1.0, lz = z;
  fxAdd(g, 0.42, k => { const v = V.views.get(hid), tx = v ? v.root.position.x : x, tz = v ? v.root.position.z : z, q = k * k * (3 - 2 * k), b = bend * Math.sin(k * Math.PI);
    const nx = lerp(x, tx, q) - (tz - z) * b, nz = lerp(z, tz, q) + (tx - x) * b, ny = 1.0 + Math.sin(k * Math.PI) * 0.9 + 0.15 * k;
    g.position.set(nx, ny, nz); g.scale.setScalar(1 - 0.4 * k); if (k > 0) FX.add.emit(lx, ly, lz, 0, 0.2, 0, 0.3, 0.16, 0.02, c, 0.8, 0, 0); lx = nx; ly = ny; lz = nz; });
  later(0.42, () => { const v = V.views.get(hid); if (v && v.root.visible) { flash3(v.root.position.x, 1.15, v.root.position.z, 1.0, 0.16, c); sparks(v.root.position.x, 1.15, v.root.position.z, 4, c, 1.8, 0.1, 0.3, 1.2); } });
}
function hvGuard(x, z, c, dur) {       // the skin of light on him while he draws breath for the Palm
  const m = new THREE.Mesh(FG.sphere, fxMat(c, 0.2)); m.position.set(x, 1.0, z); m.renderOrder = 4;
  fxAdd(m, dur + 0.1, k => { const q = 1.25 - 0.3 * easeOut(k); m.scale.set(0.8 * q, 1.2 * q, 0.8 * q); m.material.opacity = 0.22 * Math.sin(Math.min(1, k * 1.15) * Math.PI); });
}
function hvCone(x, z, ang, half, r, c, dur) {       // the Palm let go: a fan of light going out from him, on the ground and at the height of his hands
  const g = new THREE.Group(), mk = (ri, hex, op, y) => { const m = new THREE.Mesh(new THREE.RingGeometry(ri, 1, 22, 1, -ang - half, half * 2).rotateX(-HP2), fxMat(hex, op)); m.userData.ownGeo = 1; m.userData.op = op; m.position.y = y; g.add(m); return m; };
  mk(0.1, c, 0.55, 0.09); mk(0.92, '#ffffff', 0.9, 0.11); mk(0.3, lite(c, 0.3), 0.36, 1.0);
  g.position.set(x, 0, z); g.renderOrder = 4;
  fxAdd(g, dur, k => { const q = r * (0.25 + 0.75 * easeOut(Math.min(1, k / 0.4))); g.scale.set(q, 1, q); const f = 1 - k * k * k; for (const m of g.children) m.material.opacity = m.userData.op * f; });
}
function hvBeam(x0, z0, x1, z1, w, c, core, dur) {       // the Collapse: gold light outside, the violet inside it, white at the very heart, and its glow on the ground under it; it comes to its full width at once and thins away
  const len = Math.hypot(x1 - x0, z1 - z0), g = new THREE.Group(), P = [[fxMat(c, 0.32), 0.5, 0.32], [fxMat(lite(c, 0.45), 0.5), 0.34, 0.5], [fxMat(core, 0.88, { blending: THREE.NormalBlending }), 0.2, 0.88], [fxMat('#ffffff', 0.95), 0.08, 0.95]];
  for (const p of P) { const m = new THREE.Mesh(FG.beam, p[0]); m.position.z = len / 2; g.add(m); p[0] = m; }
  const cap = new THREE.Mesh(FG.sphere, fxMat(lite(c, 0.6), 0.9)), cap2 = new THREE.Mesh(FG.sphere, fxMat(c, 0.4)); g.add(cap); g.add(cap2);       // (where it leaves his hands: a ball of the same light, so that the beam has no open end)
  g.position.set(x0, 1.1, z0); g.lookAt(x1, 1.1, z1); g.renderOrder = 4;
  const fl = flat(FG.plane, c, 0.55, (x0 + x1) / 2, 0.08, (z0 + z1) / 2, { map: GX.tex.band }); fl.rotation.y = -Math.atan2(z1 - z0, x1 - x0); fxAdd(fl, dur, k => { const f = k < 0.1 ? k / 0.1 : 1 - Math.pow((k - 0.1) / 0.9, 2); fl.scale.set(len, 1, w * 1.7 * (0.6 + 0.4 * f)); fl.material.opacity = 0.55 * f; });
  fxAdd(g, dur, k => { const f = k < 0.1 ? k / 0.1 : 1 - Math.pow((k - 0.1) / 0.9, 2), q = Math.max(0.001, f * (0.93 + 0.07 * Math.sin(k * dur * 80))), a = Math.min(1, f * 1.6);
    for (const p of P) { p[0].scale.set(w * p[1] * q, w * p[1] * q, len); p[0].material.opacity = p[2] * a; } cap.scale.setScalar(w * 0.36 * q); cap.material.opacity = 0.9 * a; cap2.scale.setScalar(w * 0.56 * q); cap2.material.opacity = 0.4 * a; });
}
function heroById(id) { for (const h of G.heroes) if (h.id === id) return h; return null; }
/* Where Odile went into the glass, marked for as long as she is in it: a ring on the ground that anyone may see; and, for her own
   side only, a pane of light standing on it for as long as she means to step out by it (gw.back: the skill pressed again). */
function glassDoor(id, x, z, c) {
  const h = heroById(id), mine = !!h && (V.team < 0 || h.team === V.team), m = flat(FG.ringThin, c, 0.5, x, 0.07, z);
  fxAdd(m, 1.4, (k, e) => { const on = !!(h && h.gw); if (!on && e.end == null) e.end = e.t; const f = e.end != null ? Math.max(0, 1 - (e.t - e.end) / 0.15) : Math.min(1, e.t / 0.1), back = mine && on && !!h.gw.back, r = (back ? 0.66 : 0.5) + Math.sin(e.t * 9) * 0.03; m.scale.set(r, 1, r); m.material.opacity = (back ? 0.95 : 0.45) * f; m.visible = f > 0; });
  if (!mine) return;
  const p = flat(FG.cyl, '#ffffff', 0, x, 0.02, z, { map: GX.tex.pillar }); p.visible = false;
  fxAdd(p, 1.4, (k, e) => { const back = !!(h && h.gw && h.gw.back); e.a = (e.a || 0) + ((back ? 1 : 0) - (e.a || 0)) * Math.min(1, (FX.dt || 0.016) * 22); p.visible = e.a > 0.02; p.scale.set(0.46, 2.7, 0.46); p.material.opacity = 0.6 * e.a; });
}

/* Riverback is slain (TURTLES): its light breaks out of the pit, and every hero of the side that slew it takes the blessing: a
   column of each of its colours comes down on him, wherever he is. */
function boonFx(e, x, z) {
  const d = TURTLES[e.kind], cs = [1, 2, 4].filter(b => d.bits & b).map(b => BOON_C[b]), me = V.me;
  if (nearCam(e.x, e.y, 600)) {
    cs.forEach((c, i) => later(i * 0.12, () => { ring3(x, z, 0.6, 5.5 + i * 0.9, 0.9, c, 0.9); pillar3(x, z, 1.6 - i * 0.3, 7, 1.1, c, 0.55); sparks(x, 0.8, z, 18, c, 5, 0.18, 0.9, 2.2, 1.5); }));
    flash3(x, 1.4, z, 7, 0.5, d.c); decal3(GX.tex.rune, x, z, 3.2, 1.6, d.c, 0.8, { spin: 2, r0: 1 }); FX.shake = Math.max(FX.shake, 0.16);
  }
  for (const h of G.heroes) {
    if (h.team !== e.team || h.dead || !seen(h) || !nearCam(h.x, h.y, 200)) continue; const hx = h.x * S3, hz = h.y * S3;
    cs.forEach((c, i) => later(0.25 + i * 0.14, () => { pillar3(hx, hz, 0.75, 4.2, 0.8, c, 0.6); ring3(hx, hz, 2.0, 0.5, 0.45, c, 0.85, true); rise3(hx, hz, 0.6, 7, c, 2.4, 0.7, 0.13); }));
    later(0.3, () => glint3(hx, 2.9, hz, 1.6, 0.6, '#ffffff'));
    if (h === me) text3(hx, 3.4, hz, d.boon.toUpperCase(), d.c, true, 1.8);
  }
}
/* sim effect events -> visuals */
function ingestFx() {
  const me = V.me, mid = me ? me.id : -1; sayFx(); sfxFx();       // (first, what a hero has to say about it: 06v_voice)
  for (const e of G.fx) {
    const x = e.x * S3, z = e.y * S3;
    if (e.k !== 'dmg' && e.k !== 'gold' && e.k !== 'boon' && e.k !== 'tp' && e.k !== 'tpAt' && fowDark(e.x, e.y)) continue;       // in the jungle out of sight: not seen
    if (e.k === 'dmg') {
      if (mid < 0 || (e.src !== mid && e.tgt !== mid) || e.v < 1) continue;
      text3(x, 1.9, z, String(Math.round(e.v)), e.tgt === mid ? '#ff7a6a' : e.crit ? '#ffd76a' : e.type === 'magic' ? '#c9a4ff' : e.type === 'true' ? '#ffffff' : '#ffe9d6', e.crit); continue;
    }
    if (e.k === 'heal') { if (nearCam(e.x, e.y, 0)) for (let i = 0; i < 5; i++) FX.add.emit(x + (Math.random() - .5) * 0.7, 0.3 + Math.random() * 0.8, z + (Math.random() - .5) * 0.7, 0, 1.3, 0, 0.7, 0.16, 0.04, '#7dff9a', 0.9, -0.5, 0); if (e.tgt === mid && e.v > 15) text3(x, 2.1, z, '+' + Math.round(e.v), e.w ? WITHER_C : '#7dff9a', false, 0.9); continue; }       // (w: a heal that was cut, on a withered hero)
    if (e.k === 'mana') { if (nearCam(e.x, e.y, 0)) for (let i = 0; i < 4; i++) FX.add.emit(x + (Math.random() - .5) * 0.7, 0.3 + Math.random() * 0.8, z + (Math.random() - .5) * 0.7, 0, 1.3, 0, 0.7, 0.15, 0.04, '#6fb7ff', 0.9, -0.5, 0); if (e.tgt === mid && e.v > 8) text3(x + 0.55, 1.75, z, '+' + Math.round(e.v), '#6fb7ff', false, 0.85); continue; }
    if (e.k === 'gold') { if (e.id === mid) { text3(x, e.plate ? 3.5 : 1.3, z, '+' + e.v + 'g', '#f2c14e', false, 1.0); sparks(x, e.plate ? 2.0 : 0.6, z + (e.plate ? 0.55 : 0), 6, '#ffd76a', 1.6, 0.14, 0.6, 1.6, 7); } continue; }
    if (e.k === 'boon') { boonFx(e, x, z); continue; }
    if (e.k === 'lordQuake') { if (nearCam(e.x, e.y, 900)) { ring3(x, z, e.r ? e.r * S3 * 1.9 : 7.2, 1.2, e.t || 1.4, e.c || '#ffb040', 0.85, true); text3(x, 5.2, z, e.say || 'SHATTER', e.c || '#ffb040', true, 1.2); } continue; }       // the Shardlord's Shatter: the ring closing on it as the ground is about to break
    if (e.k === 'glass') { if (nearCam(e.x, e.y, 300)) { ring3(x, z, 0.3, 1.7, 0.45, '#ffd76a', 0.9, true); sparks(x, 1.5, z, 9, '#ffe9a8', 1.8, 0.12, 0.6, 1.3, 5); } if (e.id === mid) text3(x, 3.2, z, 'ULTIMATE −' + (e.v >= 9.5 ? Math.round(e.v) : +e.v.toFixed(1)) + 's', '#ffd76a', false, 1.3); continue; }       // Victor's Hourglass turns: for its bearer, how many seconds it took off
    if (e.k === 'tp' || e.k === 'tpAt') { tpFx(e, e.k === 'tpAt'); continue; }       // (wherever the camera is now: it lasts, and the camera may come)
    if (!nearCam(e.x, e.y, 300)) continue;
    if (e.k === 'sk') { const h = heroById(e.id), m = /\d/.exec(e.n), sx = h && SKINS[h.key][h.skin].fx, f = (sx && SKFX[e.n + sx]) || SKFX[e.n]; if (f) { const c = richOf(h, e.c || (h ? skinColor(h.key, h.skin, m && !(h.def.steal && !/^ravel/.test(e.n)) ? +m[0] : 0) : '#ffffff')); FX.who = h && !/^sp/.test(e.n) ? h.key : null; FX.hue = c; try { f(e, x, z, c, h); } finally { FX.who = FX.hue = null; } } continue; }
    let c = e.c || '#ffffff'; const r = (e.r || 100) * S3;
    if (e.id && (e.ci != null || (e.k === 'cast' && e.i !== 3))) { const h = heroById(e.id); if (h) c = richOf(h, skinColor(h.key, h.skin, e.ci != null ? e.ci : e.i)); }
    if (e.id && (e.k === 'hit' || e.k === 'cast' || e.k === 'death')) {       // a skin that dresses its own blows, casts and death
      const h = heroById(e.id), sx = h && SKINS[h.key][h.skin].fx, f = sx && SKFX[e.k + sx];
      if (f) { f(e, x, z, e.k === 'cast' && e.i !== 3 ? c : skinColor(h.key, h.skin, 0), h); continue; }
    }
    { const h = e.id ? heroById(e.id) : null; FX.who = h ? h.key : null; FX.hue = c !== '#ffffff' ? c : null; }
    switch (e.k) {
      case 'hit': flash3(x, 0.95, z, e.big ? 1.7 : 1.0, 0.14, e.big ? '#ffd76a' : '#ffffff'); sparks(x, 0.95, z, e.big ? 9 : 4, e.big ? '#ffd76a' : '#fff4d6', 3.2, 0.12, 0.28, 1);
        if (e.big) cut3(x, 1.0, z, 2.0, (Math.random() - .5) * 1.6, '#ffd76a', 0.22);
        if (e.ax != null) { const ax = e.ax * S3, az = e.ay * S3, d = Math.hypot(x - ax, z - az); slash3(ax, az, Math.atan2(e.y - e.ay, e.x - e.ax), e.hero ? 0.8 : 0.6, Math.min(2.1, d + (e.hero ? 0.35 : 0.15)), 0.16, e.hero ? c : '#ffffff', e.hero ? 0.95 : 0.6, true); } break;
      case 'spark': if (e.small) { flash3(x, 0.7, z, 0.6, 0.12, c); break; } flash3(x, 0.9, z, e.ci != null ? 2.3 : 1.2, 0.2, c); sparks(x, 0.9, z, 7, c, 3.4, 0.16, 0.35, 1); if (e.ci != null) { ring3(x, z, 0.15, 1.0, 0.3, c, 0.9, true, 0.5); motif3(FX.who, x, 0.9, z, 6, c, 2.6, 1.6); }
        if (e.lf) { cut3(x, 0.95, z, 1.25, (Math.random() - .5) * 1.5, c, 0.17); for (let i = 0; i < 4; i++) FX.alpha.emit(x, 0.9, z, (Math.random() - .5) * 2.4, 0.6 + Math.random() * 1.2, (Math.random() - .5) * 2.4, 0.55, 0.1, 0.04, i % 2 ? '#6f9a3a' : c, 0.9, 3, 1); }       // a thrown leaf bites: a cut, and a few leaves knocked loose
        break;
      case 'burst': disc3(x, z, r * 0.3, r, 0.4, c, 0.3, true); ring3(x, z, r * 0.4, r * 1.05, 0.42, c, 0.85); flash3(x, 0.6, z, r * 1.5, 0.26, c); sparks(x, 0.5, z, 10, c, r * 3.2, 0.16, 0.5, 0.8); break;
      case 'ring': ring3(x, z, r * 0.2, r, 0.5, c, 0.9); break;
      case 'fallen': ring3(x, z, 0.5, 5.2, 0.9, '#b04aff', 0.95, true); ring3(x, z, 0.3, 3.4, 0.7, '#ff5ad0', 0.8, true); flash3(x, 1.4, z, 5, 0.45, '#b04aff'); smoke(x, 0.5, z, 16, '#0d0a14', 1.1, 1.5, 1.2); sparks(x, 0.8, z, 18, '#d79aff', 4.2, 0.17, 0.9, 2.6); break;       // a fallen hero steps out
      case 'super': text3(x, 4.6, z, e.say, e.c, true, 1.25); ring3(x, z, 0.4, 2.6, 0.5, e.c, 0.9, true); flash3(x, 1.4, z, 3.2, 0.3, e.c); break;       // and does what no hero of his kind could
      case 'lurk': smoke(x, 0.3, z, 12, '#1a2016', 0.7, 0.9, 1.0); debris(x, 0.4, z, 10, '#3a4630', 3, 0.12, 0.7); ring3(x, z, 0.3, 2.4, 0.5, '#c43a3a', 0.6, true); break;       // crawlers out of the grass
      case 'hoard': ring3(x, z, 0.4, 4.2, 0.8, '#ffd76a', 0.95, true); flash3(x, 1, z, 4, 0.4, '#ffe28a'); sparks(x, 0.7, z, 34, '#ffd76a', 4.4, 0.17, 1.1, 3.2, 8); break;       // a Gildback bursts into coin
      case 'burrow': smoke(x, 0.2, z, 9, '#8a7450', 0.7, 0.9, 0.8); debris(x, 0.1, z, 14, '#6b5232', 3, 0.14, 0.7); ring3(x, z, 0.3, 1.8, 0.4, '#ffd76a', 0.6, true); break;       // a Gildback gone under the ground: the pit's great beast is coming
      case 'wardUp': { const tc = teamHex(e.team); for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, q = 1.2 + Math.random() * 1.4, T = 0.35 + Math.random() * 0.2; FX.add.emit(x + Math.cos(a) * q, 0.2 + Math.random(), z + Math.sin(a) * q, -Math.cos(a) * q / T, 0.6, -Math.sin(a) * q / T, T, 0.16, 0.05, i % 3 ? '#ffd76a' : tc, 0.95, 0, 0); }
        later(0.35, () => { ring3(x, z, 0.3, 2.6, 0.7, tc, 0.95, true); ring3(x, z, 0.2, 1.5, 0.5, '#ffd76a', 0.9); pillar3(x, z, 0.4, 4.5, 0.8, tc, 0.55); flash3(x, 1.1, z, 2.6, 0.3, '#ffe28a'); debris(x, 0.1, z, 6, '#6b5232', 2, 0.1, 0.5); }); if (UI.state === 'play') snd('ward', 0.8); break; }       // what is left of a Gildback drawn together into a ward
      case 'wardHit': flash3(x, 0.9, z, 1.5, 0.16, '#ffe28a'); sparks(x, 0.9, z, 10, '#ffd76a', 3.4, 0.13, 0.45, 1.6, 6); shards3(x, 0.8, z, 5, '#ffd766', 3, 0.5); ring3(x, z, 0.3, 0.95, 0.24, '#ffd76a', 0.8, true, 0.8); text3(x, 2.2, z, e.n > 0 ? e.n + ' LEFT' : 'BROKEN', '#ffd76a', false, 0.75); if (UI.state === 'play' && nearCam(e.x, e.y, 200)) snd('plate', 0.8); break;
      case 'wardEnd': { const tc = teamHex(e.team); if (e.hit) { shards3(x, 0.8, z, 14, '#ffd766', 4.6, 0.8); flash3(x, 1.0, z, 3, 0.26, '#ffe28a'); ring3(x, z, 0.3, 2.0, 0.45, tc, 0.9, true); sparks(x, 0.9, z, 18, '#ffd76a', 4, 0.15, 0.7, 2.4, 7); } else { smoke(x, 0.4, z, 6, '#d9c27a', 0.5, 0.9, 0.4); rise3(x, z, 0.4, 14, '#ffd76a', 1.5, 0.9, 0.11); } break; }       // broken, or its time up: gone to gold dust
      case 'rift': ring3(x, z, 0.5, 2.6, 0.55, '#e0a0ff', 0.85, true); flash3(x, 0.9, z, 2.6, 0.3, '#c070ff'); sparks(x, 0.4, z, 8, '#ffb0ec', 3, 0.14, 0.6, 2.2); break;       // Wave Defense: a rank comes through a rift
      case 'quake': quakeFx(x, z, r, c, 1); break;
      case 'slash': slash3(x, z, e.ang, e.a, r, 0.26, c); break;
      case 'beam': beamFx(x, z, e.x2 * S3, e.y2 * S3, e.w * S3 * 0.5, c); break;
      case 'strike': beam3(x + 0.5, 7, z - 0.4, x, 0.1, z, 0.16, 0.38, c, 0.9); flash3(x, 0.8, z, 3.2, 0.3, c); ring3(x, z, 0.2, 1.3, 0.4, c, 0.9); sparks(x, 0.6, z, 12, c, 4, 0.16, 0.5, 1.2); FX.shake = Math.max(FX.shake, 0.12); break;
      case 'cast': if (e.i === 3 || !FX.who) { ring3(x, z, 0.25, 0.8, 0.35, c, 0.7, true); sparks(x, 0.3, z, 5, c, 1.4, 0.14, 0.6, 2.4, -1); break; }       // (a battle spell has its own show)
        decal3(sealTex(FX.who), x, z, e.ult ? 2.15 : 1.12, e.ult ? 1.15 : 0.5, c, 1, { spin: e.ult ? 1.6 : 3.2, r0: e.ult ? 0.7 : 0.6, gk: 0.22, fin: 0.06, fout: 0.55 }); motif3(FX.who, x, 0.35, z, e.ult ? 14 : 6, c, e.ult ? 3.4 : 1.8, e.ult ? 3 : 1.6);
        if (e.ult) { ring3(x, z, 0.4, 2.5, 0.5, c, 1); later(0.09, () => ring3(x, z, 0.3, 1.9, 0.45, c, 0.8, true)); pillar3(x, z, 0.95, 3.8, 0.7, c, 0.75); flash3(x, 1.0, z, 3.6, 0.3, c); rise3(x, z, 1.3, 14, lite(c, 0.4), 3, 0.7, 0.15); } break;
      case 'block': { const v = V.views.get(e.id), top = (v && v.top) || 1.7; flash3(x, 1.0, z, 1.5, 0.16, c); ring3(x, z, 0.72, 0.98, 0.22, c, 0.95, true, 1.0); sparks(x, 1.1, z, 6, '#ffffff', 2.6, 0.12, 0.3, 1); text3(x, top + 0.8, z, e.all ? 'IMMUNE' : 'STEADY', c, false, 0.7); break; }
      case 'totem': totemFx(e, x, z, c); break;
      case 'pierce': { const v = V.views.get(e.id), top = (v && v.top) || 1.7; shards3(x, 1.2, z, 9, c, 4.4, 0.6); ring3(x, z, 1.1, 0.4, 0.24, '#ffffff', 0.9, true, 0.9); flash3(x, 1.1, z, 2.0, 0.18, '#ffffff'); text3(x, top + 0.8, z, 'PIERCED', '#ff8a6a', false, 0.9); break; }       // a hold has gone through the totem
      case 'camo': { const h = heroById(e.id); if (!e.on && h && (V.team < 0 || h.team === V.team)) ring3(x, z, 0.3, 1.2, 0.3, '#ffffff', 0.45, true, 0.1); break; }       // out from under the cape (the going under is the skill's own effect)
      case 'echo': { const x0 = e.x0 * S3, z0 = e.y0 * S3; streak3(x0, z0, x, z, 0.45, 0.22, c, 0.9, 0.6); flash3(x, 1.0, z, 1.6, 0.18, c); ring3(x, z, 0.2, 0.9, 0.26, c, 0.7, true); smoke(x, 0.3, z, 4, '#e6e0f4', 0.6, 0.4, 0.4); break; }
      case 'echoEnd': smoke(x, 0.6, z, 7, '#e6e0f4', 0.8, 0.5, 0.6); sparks(x, 1.0, z, e.hit ? 12 : 6, c, 3.2, 0.13, 0.4, 1); ring3(x, z, 0.3, 1.1, 0.26, c, 0.6, true); if (e.hit) shards3(x, 1.1, z, 6, c, 3.4, 0.5); break;
      case 'echoHit': flash3(x, 1.0, z, 1.5, 0.16, c); sparks(x, 1.0, z, 6, c, 3.6, 0.13, 0.3, 1); cut3(x, 1.0, z, 1.5, (Math.random() - .5) * 1.4, c, 0.18); break;
      case 'beastOff': { const h = heroById(e.id), hc = h ? skinColor(h.key, h.skin, 2) : '#b9a8ff'; ring3(x, z, 2.2, 0.4, 0.4, hc, 0.7, true); smoke(x, 0.5, z, 10, '#cfc8e0', 1.0, 0.7, 0.9); flash3(x, 1.2, z, 2.6, 0.22, '#ffffff'); break; }
      case 'twin': {       // Second Image: her reflection's blow, from the other side of whoever she is at
        const h = heroById(e.id), hc = h ? skinColor(h.key, h.skin, 0) : '#ff8fc0', ax = e.ax * S3, az = e.ay * S3, v = V.views.get(e.id), rot = (Math.random() - .5) * 1.6;
        if (v) ghost3(v, '#ffffff', 0.3, 0.6, 2 * x - ax, 2 * z - az, false, true); cut3(x, 1.1, z, 2.6, rot, '#ffffff', 0.2, 0.22); cut3(x, 1.1, z, 3.0, rot, hc, 0.26, 0.36); flash3(x, 1.0, z, 1.5, 0.14, hc); shards3(x, 1.0, z, 4, hc, 3, 0.35); glint3(2 * x - ax, 1.3, 2 * z - az, 1.2, 0.24, '#ffffff'); break; }
      case 'theftEnd': { const h = heroById(e.id); if (h && seen(h)) { smoke(x, 2.0, z, 5, '#cfe8d8', 0.4, 0.6, 0.3); ring3(x, z, 0.9, 0.3, 0.3, skinColor(h.key, h.skin, 2), 0.6, true); } break; }       // (Ravel let what he stole go to waste)
      case 'page': { const h = heroById(e.id); if (h && h === V.me) text3(x, 3.2, z, '+' + LT_PAGE + ' MAGIC', skinColor(h.key, h.skin, 2), false, 1.1); break; }       // a skill he had not cast before: written down
      case 'thread': { const h = heroById(e.id); if (!h || h !== V.me) break; const tc = skinColor(h.key, h.skin, 0); bolt3(x, 1.8, z, h.x * S3, 1.9, h.y * S3, tc, 0.028, 0.35, 0.12, 9); glint3(h.x * S3, 2.2, h.y * S3, 0.8, 0.25, tc); break; }       // and what he learnt from seeing one
      case 'quickMore': { const h = heroById(e.id), hc = h ? skinColor(h.key, h.skin, 2) : '#ffd0e4'; ring3(x, z, 0.4, 2.0, 0.35, hc, 0.8); flash3(x, 1.2, z, 2.2, 0.2, '#ffffff'); if (h && h === V.me) text3(x, 3.0, z, '+' + e.v + 's', hc, false, 1.0); break; }
      case 'cleave': { const h = heroById(e.id), hc = h ? skinColor(h.key, h.skin, 2) : '#b9a8ff', ha = e.a || BEAST_ARC, hr = (e.r || BEAST_RANGE + 110) * S3; slash3(x, z, e.ang, ha, hr, 0.18, hc, 0.9, { op: 0.4 });
        if (h && h.key === 'kaela') { slash3(x, z, e.ang, ha, hr * 0.96, 0.22, lite(hc, 0.6), 0.95, { thin: 1, op: 0.45 }); for (let i = 0; i < 7; i++) { const q = e.ang + (i / 6 * 2 - 1) * ha, rr = hr * (0.6 + Math.random() * 0.35); later(i * 0.012, () => vnFire(x + Math.cos(q) * rr, 0.6, z + Math.sin(q) * rr, 2, i % 2 ? hc : skinColor(h.key, h.skin, 1), 0.1, 1.4, 0.38, 0.32)); } }       // Kaela's in Bloodrage: the arc goes up in fire
        break; }       // (the Stormhorn's blows, and Kaela's in Bloodrage: e.r, e.a)
      /* Halvar's Lantern Echoes, and what else his passive and his form say: */
      case 'lan': { const x0 = e.x0 * S3, z0 = e.y0 * S3; streak3(x0, z0, x, z, 0.4, 0.3, c, 0.9, 0.45); ring3(x, z, 0.2, 0.9, 0.3, c, 0.7, true); flash3(x, 1.0, z, 1.4, 0.2, c); hvSmoke(x, 0.3, z, 8, c, 0.35, 1.5, 0.7, 0.7); rise3(x, z, 0.4, 5, lite(c, 0.4), 1.6, 0.6, 0.11); break; }       // one stands up out of the smoke
      case 'lanHit': flash3(x, 1.0, z, 1.3, 0.14, '#ffffff'); sparks(x, 1.0, z, 6, c, 3.4, 0.13, 0.3, 1); hvSmoke(x, 0.9, z, 4, c, 0.3, 1.0, 0.5, 0.4); ring3(x, z, 0.3, 0.8, 0.22, c, 0.6, true, 0.9); break;       // a blow on one
      case 'lanEnd': { const w = e.why; hvSmoke(x, 0.5, z, w === 'broken' ? 12 : 8, c, 0.4, 1.6, 0.8, 0.8); ring3(x, z, 0.9, 0.2, 0.3, c, 0.6, true);       // one goes out: broken, or spent; and its spark goes back to him (not from a Twin Gyre: that one comes from where the blow fell)
        if (w === 'broken') { flash3(x, 1.0, z, 1.8, 0.18, '#ffffff'); shards3(x, 1.1, z, 6, c, 3.2, 0.5); sparks(x, 1.0, z, 12, c, 3.6, 0.14, 0.45, 1); }
        else if (w === 'gone') smoke(x, 0.6, z, 5, '#b9b0a0', 0.6, 0.6, 0.4);
        else sparks(x, 1.0, z, 5, c, 2, 0.11, 0.4, 1.4);
        if (w === 'time' || w === 'broken' || w === 'vault') hvSpark(x, z, e.hid, c); break; }
      case 'sparks': { const h = heroById(e.id); if (!h || !seen(h)) break; const hc = skinColor(h.key, h.skin, 0), now = performance.now();       // a Returning Spark has come home: Kindled Momentum, so many deep
        ring3(x, z, 0.3, 1.1, 0.3, hc, 0.6, true); rise3(x, z, 0.5, 3 + e.n * 2, hc, 2.2, 0.5, 0.12);
        if (h === V.me && now - (FX.kinT || 0) > 500) { FX.kinT = now; text3(x, 2.8, z, 'KINDLED ×' + e.n, hc, false, 0.9); } break; }
      case 'temper': flash3(x, 1.1, z, 1.5, 0.14, '#ffffff'); glint3(x, 1.2, z, 1.3, 0.24, '#ffffff'); sparks(x, 1.1, z, 6, '#ffffff', 3.2, 0.12, 0.3, 1); ring3(x, z, 0.2, 0.8, 0.2, '#ffffff', 0.6, true, 1.0); break;       // a blow with Tempered Focus in it: white fire
      case 'sovClaw': { const h = heroById(e.id), hc = h ? skinColor(h.key, h.skin, 2) : '#ffcf5a', a = e.ang, rr = ((h ? h.range : SOV_RANGE) + 90) * S3; slash3(x, z, a, SOV_ARC, rr, 0.18, hc, 0.9, { op: 0.4 }); claws3(x + Math.cos(a) * rr * 0.62, 1.1, z + Math.sin(a) * rr * 0.62, a, 1.5, hc, 0.2); break; }       // the Sovereign's blow: claws of flame through the arc in front of him
      case 'sovOff': { const h = heroById(e.id), hc = h ? skinColor(h.key, h.skin, 2) : '#ffcf5a'; ring3(x, z, 2.2, 0.4, 0.4, hc, 0.7, true); hvSmoke(x, 0.8, z, 14, hc, 0.6, 1.8, 0.9, 0.9); sparks(x, 1.3, z, 14, hc, 2.4, 0.13, 0.8, 1.8); flash3(x, 1.2, z, 2.4, 0.22, '#ffffff'); break; }       // the flame goes out, and the lantern shuts
      case 'squall': { const sc = ITEMS.squallsong.c; ring3(x, z, 0.2, 1.3, 0.28, sc, 0.8, true);       // Squallsong: the squall leaps from its target to whoever else it takes in
        for (const id of e.ids) { const q = V.views.get(id), u = q && q.u; if (!u) continue; const ux = u.x * S3, uz = u.y * S3; if (Math.hypot(ux - x, uz - z) > 0.05) bolt3(x, 1.1, z, ux, 1.0, uz, sc, 0.05, 0.2, 0.18, 5); flash3(ux, 1.0, uz, e.crit ? 1.9 : 1.2, 0.16, sc); sparks(ux, 1.0, uz, 5, '#e8fff8', 3, 0.12, 0.3, 1); } break; }
      case 'laststand': { const lc = ITEMS.dawnshard.c, h = heroById(e.id); ring3(x, z, 0.4, 1.8, 0.4, lc, 0.9); pillar3(x, z, 0.9, 2.6, 0.5, lc, 0.5); flash3(x, 1.1, z, 2.6, 0.24, '#ffd0dc'); if (h && h === V.me) text3(x, 3.0, z, 'LAST STAND', '#ffc2d0', false, 1.1); break; }
      case 'ruin': ring3(x, z, 1.3, 0.3, 0.3, ITEMS.ruinblade.c, 0.8, true, 0.1); flash3(x, 1.2, z, 1.6, 0.2, '#ff5d7a'); break;
      case 'tether': { const h = heroById(e.id); if (!h || !seen(h)) break; const by = heroById(e.by), tc = by ? skinColor(by.key, by.skin, 1) : '#f4ecd6', px = e.px * S3, pz = e.py * S3;       // Senka's thread takes hold of a hero: the pin goes in, the ring is drawn (tieSync shows it from then on)
        ring3(px, pz, 0.2, e.r * S3, 0.3, tc, 0.75, true); flash3(px, 0.3, pz, 0.9, 0.14, '#ffffff'); if (e.id === mid) text3(x, 3.0, z, 'TETHERED', tc, false, 1.1); break; }
      case 'tetherEnd': { const h = heroById(e.id); if (!h || !seen(h)) break; sparks(x, 0.9, z, e.snap ? 9 : 5, '#f4ecd6', 2.2, 0.08, 0.35, 1); if (e.snap) glint3(x, 1.0, z, 1.0, 0.2, '#ffffff'); break; }       // the thread lets go (snap: he was carried off, and it broke)
      case 'sap': { const h = heroById(e.id), q = heroById(e.tid); if (!h || !q || !seen(q) || !seen(h)) break; const sc = h.look.glow || '#c9b6ff';       // Dusk Thief: a wisp of his quickness goes to her
        beam3(q.x * S3, 1.1, q.y * S3, h.x * S3, 1.1, h.y * S3, 0.03, 0.22, sc, 0.45); sparks(h.x * S3, 1.2, h.y * S3, 3, sc, 1.4, 0.08, 0.3, 1);
        if (e.tid === mid && e.n === 1) text3(x, 2.9, z, 'SPEED TAKEN', '#d9c8ff', false, 1.0); break; }
      case 'sapKeep': { const h = heroById(e.id); if (!h || !seen(h)) break; const sc = h.look.glow || '#c9b6ff'; ring3(x, z, 0.3, 1.5, 0.4, sc, 0.7, true); if (h === V.me) text3(x, 3.0, z, '+' + SAP_KEEP + '% SPEED KEPT', sc, false, 1.2); break; }
      case 'wither': { const wh = heroById(e.id); if (!wh || !seen(wh) || !nearCam(e.x, e.y, 0)) break; ring3(x, z, 0.95, 0.35, 0.32, WITHER_C, 0.6, true, 0.08);       // a hero is withered (the items of KIT_V 27): its life drawn down out of it
        for (let i = 0; i < 7; i++) FX.add.emit(x + (Math.random() - .5) * 0.8, 1.4 + Math.random() * 0.7, z + (Math.random() - .5) * 0.8, 0, -1.2, 0, 0.6, 0.16, 0.03, WITHER_C, 0.85, 0, 0);
        if (e.id === mid) text3(x, 2.9, z, 'WITHERED', WITHER_C, false, 1.0); break; }
      case 'shell': { const h = heroById(e.id); if (!h || !seen(h)) break; const sc = BOON_C[2]; ring3(x, z, 1.5, 0.75, 0.3, sc, 0.8, true); flash3(x, 1.1, z, 1.8, 0.2, sc); sparks(x, 0.3, z, 6, '#fff1c2', 1.6, 0.12, 0.45, 2.2, -1); break; }       // the shell of the Shield Riverback's blessing is whole again
      case 'boonLost': { const h = heroById(e.id); if (!h) break; ring3(x, z, 0.5, 1.8, 0.5, '#cfd6e0', 0.5, true); smoke(x, 0.8, z, 6, '#cfd6e0', 0.7, 0.6, 0.6); break; }       // slain, a hero's blessing leaves him
      case 'leaden': { const lc = ITEMS.hauberk.c; ring3(x, z, 0.3, 1.0, 0.28, lc, 0.7, true); for (let i = 0; i < 5; i++) FX.add.emit(x + (Math.random() - .5) * 0.6, 1.2 + Math.random() * 0.3, z + (Math.random() - .5) * 0.6, 0, -2.4, 0, 0.45, 0.12, 0.07, lc, 0.9, 0, 0); if (e.id === mid) text3(x, 2.9, z, 'LEADEN HANDS', '#d5deea', false, 1.0); break; }       // the Leaden Hauberk has made somebody's hands heavy
      case 'rally': { const rc = '#8dffb0', h = heroById(e.id); if (!h || !seen(h)) break; ring3(x, z, 0.3, 1.6, 0.45, rc, 0.8); pillar3(x, z, 0.8, 2.4, 0.6, rc, 0.4); sparks(x, 0.4, z, 8, '#eafff0', 2.2, 0.12, 0.5, 1.8); if (h && h === V.me) text3(x, 3.0, z, 'RALLY', rc, false, 1.1); break; }       // its bearer rallies
      case 'tpin': { const tc = SPELLS.teleport.c; pillar3(x, z, 1.1, 6, 0.5, tc, 0.8); ring3(x, z, 0.3, 2.2, 0.4, tc, 0.9); flash3(x, 1.2, z, 3.5, 0.26, '#ffffff'); sparks(x, 1.0, z, 14, tc, 4, 0.15, 0.5, 1.6, 2); if (nearCam(e.x0, e.y0, 300)) { ring3(e.x0 * S3, e.y0 * S3, 1.4, 0.2, 0.35, tc, 0.6, true); smoke(e.x0 * S3, 0.4, e.y0 * S3, 6, '#d8d0f0', 0.8, 0.5, 0.6); } break; }
      case 'tpx': { const h = heroById(e.id); ring3(x, z, 1.0, 0.2, 0.25, '#ffffff', 0.5, true); smoke(x, 0.4, z, 5, '#d8d0f0', 0.7, 0.4, 0.5); if (h && h === V.me) text3(x, 3.0, z, 'BROKEN OFF', '#d8d0f0', false, 1.0); break; }
      case 'snipe': break;
      case 'mood': if (e.id === mid) snd('ui'); break;       // a temper changed (what it looks like is the view's business: see moodExtras)
      case 'taunt': { const v = V.views.get(e.id), top = (v && v.top) || 1.7; ring3(x, z, 1.0, 0.4, 0.3, TAUNT_C, 0.9, true, 0.1); flash3(x, top * 0.7, z, 1.6, 0.25, TAUNT_C); if (e.id === mid) { text3(x, top + 0.9, z, 'TAUNTED', '#ff8a6a', true, 1.0); if (!UI.hints.taunt && UI.state === 'play') { UI.hints.taunt = 1; hint('Taunted: until it ends, your hero can only go for whoever called it out.', 6); } } break; }       // called out: for the one it happens to, the word for it
      case 'flurry': deathMark(e.tgt, e.id, c, FLURRY_T); ring3(x, z, 1.5, 0.5, 0.3, c, 0.9, true, 0.1); glint3(x, 2.4, z, 1.3, 0.35, c); break;       // Death Mark has landed: the mark is on
      case 'flurryHit': { const last = e.n <= 0, a = (e.ang || 0) + (e.n - 1) * 0.9;       // one of the fast attacks: a cut across the marked hero, each from another side; the last one bursts
        cut3(x, 1.0, z, last ? 2.6 : 1.9, -a + HP2, c, last ? 0.26 : 0.18); cut3(x, 1.0, z, last ? 2.0 : 1.4, -a + HP2, '#ffffff', 0.12, 0.08); flash3(x, 1.0, z, last ? 2.2 : 1.3, 0.14, c); sparks(x, 1.0, z, last ? 14 : 7, c, last ? 4.5 : 3.2, 0.14, 0.4, 1);
        if (last) { ring3(x, z, 0.2, 1.7, 0.32, c, 0.9, true, 0.9); shards3(x, 1.0, z, 8, c, 3.4, 0.6); FX.shake = Math.max(FX.shake, 0.09); } break; }
      case 'plate': for (let i = e.n; i < e.n + (e.lost || 1) && i < PLATE_Y.length; i++) plateBreak(x, PLATE_Y[i], z); break;
      case 'plateOff': for (let i = 0; i < e.n && i < PLATE_Y.length; i++) { const y = PLATE_Y[i]; later(i * 0.1, () => plateBreak(x, y, z, true)); } break;
      case 'level': ring3(x, z, 0.2, 1.5, 0.8, '#ffd76a', 0.9); pillar3(x, z, 0.7, 3.6, 0.9, '#ffd76a', 0.6); decal3(GX.tex.rune, x, z, 1.3, 0.9, '#ffd76a', 0.8, { spin: 3, r0: 0.4 }); sparks(x, 0.2, z, 16, '#ffe9a0', 1.3, 0.15, 1.0, 2.6, -1.5); glint3(x, 2.6, z, 1.6, 0.6, '#ffffff'); if (e.id === mid) text3(x, 2.4, z, 'LEVEL UP', '#ffd76a', true, 1.3); break;
      case 'death': ring3(x, z, 0.3, 1.9, 0.6, c, 0.9); flash3(x, 0.9, z, 3.6, 0.4, c); for (let i = 0; i < 22; i++) { const a = Math.random() * TAU, d = Math.random() * 0.5; FX.add.emit(x + Math.cos(a) * d, 0.2 + Math.random() * 1.2, z + Math.sin(a) * d, Math.cos(a) * 0.5, 1.2 + Math.random() * 1.6, Math.sin(a) * 0.5, 1.0 + Math.random() * 0.5, 0.2, 0.03, i % 3 ? c : '#ffffff', 1, -0.4, 0.5); } break;
      case 'revive': pillar3(x, z, 0.9, 4.2, 2.0, '#ffe08a', 0.7); ring3(x, z, 0.3, 1.8, 0.7, '#ffe08a', 0.9); decal3(GX.tex.rune, x, z, 1.6, 2.0, '#ffe08a', 0.8, { spin: 2 }); sparks(x, 0.3, z, 18, '#fff1b8', 1.6, 0.16, 1.2, 2.6, -1.2); if (e.id === mid) text3(x, 2.5, z, 'SECOND WIND', '#ffe08a', true, 1.4); break;
      case 'turned': { const h = heroById(e.id), wc = h ? skinColor(h.key, h.skin, 1) : '#c9fff4', a = e.ang + (Math.random() < 0.5 ? 1 : -1) * (1.2 + Math.random() * 0.5), ca = Math.cos(a), sa = Math.sin(a), now = performance.now();       // a shot lost in Zephyrus' wind: struck aside, and gone. Whoever raised the wind, and whoever threw the shot, is told so in a word
        flash3(x, 1.0, z, 1.1, 0.16, '#ffffff'); vring3(x, 1.0, z, e.ang, 0.15, 0.7, 0.24, wc, 0.8); streak3(x, z, x + ca * 1.3, z + sa * 1.3, 0.22, 0.26, c, 1.0, 0.7); sparks(x, 1.0, z, 6, c === '#ffffff' ? wc : c, 3.2, 0.12, 0.32, 1);
        if (e.back) { vring3(x, 1.0, z, e.ang + Math.PI, 0.2, 1.1, 0.3, wc, 0.9); vring3(x, 1.0, z, e.ang + Math.PI, 0.1, 0.6, 0.22, '#ffffff', 0.7); }       // (thrown back: a gust the other way)
        if ((e.id === mid || e.sid === mid) && now - (FX.turnT || 0) > 450) { FX.turnT = now; text3(x, 1.7, z, e.back ? 'RETURNED' : 'DEFLECTED', wc, false, 0.8); } break; }
      case 'mirrorSh': { const h = heroById(e.id); glint3(x, 1.5, z, 1.2, 0.3, '#ffffff'); ring3(x, z, 0.3, 0.9, 0.3, h ? skinColor(h.key, h.skin, 1) : '#ffd9f4', 0.6, true); break; }       // a Mirror Mark spent: its light is his shield
      case 'air': launchFx(x, z, c === '#ffffff' ? '#ffe9c4' : c, e.big); break;       // thrown into the air
      case 'land': ring3(x, z, 0.2, 0.75, 0.28, '#e6dcc0', 0.55, true, 0.07); smoke(x, 0.08, z, 3, '#d8cfb4', 0.32, 0.4, 0.3); break;       // and down again
      case 'poof': smoke(x, 0.3, z, e.big ? 7 : 3, '#e6e0d0', e.big ? 0.6 : 0.4, 0.5, 0.3); sparks(x, 0.5, z, e.big ? 10 : 4, c, 1.8, 0.13, 0.45, 1.3); break;
      case 'explode': { const b = e.big ? 2 : 1; flash3(x, 1.5 * b, z, 7 * b, 0.5, '#ffd9a0'); ring3(x, z, 0.5, 3.4 * b, 0.8, '#ffb35c', 1); ring3(x, z, 0.3, 2.4 * b, 1.0, '#ffffff', 0.6, true); disc3(x, z, 1, 3 * b, 0.7, '#ff9a5a', 0.5, true); scorch3(x, z, 2 * b, 4);
        debris(x, 0.6, z, 26 * b, '#7d8690', 3.4 * b, 0.34, 1.3); debris(x, 1.6, z, 12 * b, '#a9b1ba', 2.2 * b, 0.22, 1.1); smoke(x, 0.4, z, 14 * b, '#8a8f96', 1.3 * b, 1.6, 1.2 * b); sparks(x, 1.2, z, 30 * b, '#ffb35c', 5 * b, 0.22, 0.9, 1.4, 6); FX.shake = Math.max(FX.shake, e.big ? 0.5 : 0.28); break; }
    }
  }
  G.fx.length = 0; FX.who = FX.hue = null;
}
function beamFx(x, z, x2, z2, w, c) {      // a released beam: core, sheath, gust rings, arcing lightning and a scorched line
  const a = Math.atan2(z2 - z, x2 - x), len = Math.hypot(x2 - x, z2 - z);
  beam3(x, 0.95, z, x2, 0.95, z2, w * 0.62, 0.55, c, 0.4); flash3(x, 0.95, z, w * 3.6, 0.35, c); flash3(x2, 0.95, z2, w * 3, 0.35, c);
  for (let i = 0; i < 7; i++) { const q = (i + 0.5) / 7; later(i * 0.025, () => vring3(lerp(x, x2, q), 0.95, lerp(z, z2, q), a, w * 0.6, w * 1.7, 0.4, c, 0.7)); }
  let px = x, pz = z; for (let i = 1; i <= 4; i++) { const q = i / 4, nx = lerp(x, x2, q), nz = lerp(z, z2, q); bolt3(px, 0.6 + Math.random() * 0.8, pz, nx, 0.6 + Math.random() * 0.8, nz, lite(c, 0.4), 0.05, 0.32, 0.18, 5); px = nx; pz = nz; }
  const n = 16; for (let i = 0; i < n; i++) { const q = i / n; sparks(lerp(x, x2, q), 0.9, lerp(z, z2, q), 2, c, 2.4, 0.16, 0.5, 1.2); }
  const m = flat(FG.plane, '#000000', 0.5, (x + x2) / 2, 0.056, (z + z2) / 2, { map: GX.tex.band, blending: THREE.NormalBlending }); m.rotation.y = -a; m.scale.set(len, 1, w * 1.6); m.renderOrder = 2; fxAdd(m, 2.2, k => { m.material.opacity = 0.5 * Math.min(1, (1 - k) / 0.5); });
  FX.shake = Math.max(FX.shake, 0.24);
}

/* ---------- projectiles ---------- */
/* ---- Sable (KIT_V 52) ---- */
/* A hawk on its way home, from where it struck (x, y, z) in about `dur` seconds: up and over, wings beating, to its place about her (or to `post`, the
   middle of the ground it is patrolling), wherever that has got to by then. */
function hawkBack(h, i, x, y, z, dur, post) {
  if (!h || !h.look || FX.list.length > 150) return; dur = clamp(dur, 0.2, 1.4); const g = hawkObj(h.look, 1.1, i >= HK_N), a0 = Math.random() * TAU, sx = Math.cos(a0) * 0.9, sz = Math.sin(a0) * 0.9; let px = x, py = y, pz = z; g.rotation.order = 'YXZ';
  fxAdd(g, dur, k => {
    const v = V.views.get(h.id), b = v && v.b && v.b['hk' + i]; let tx = h.x * S3, ty = 1.8, tz = h.y * S3; if (post) { tx = post[0]; tz = post[1]; ty = 3.1; } else if (b && v.root.visible) { b.getWorldPosition(_hkB); tx = _hkB.x; ty = Math.max(1.2, _hkB.y); tz = _hkB.z; }
    const e = k * k * (3 - 2 * k), w = Math.sin(k * Math.PI), nx = lerp(x, tx, e) + sx * w, ny = lerp(y, ty, e) + w * 1.3, nz = lerp(z, tz, e) + sz * w, dx = nx - px, dy = ny - py, dz = nz - pz, d = Math.hypot(dx, dz);
    if (d > 1e-4) { g.rotation.y = Math.atan2(dx, dz); g.rotation.x = -clamp(Math.atan2(dy, d), -0.9, 0.9); } g.position.set(nx, ny, nz); px = nx; py = ny; pz = nz; hawkPose(g.userData.w, 1, Math.sin(k * dur * 26) * 0.6);
  });
}
/* ---- Nerith (Version 71) ---- */
const nrC = (h, k, d) => (h && h.look && h.look[k]) || d;
/* a bubble as a picture that faces whoever looks: a bright rim, thin in the middle, a gleam at its shoulder and another low on the other side */
function bubbleTex() {
  return GX.tex.bubble || (GX.tex.bubble = canvasTex(128, 128, g => { let r = g.createRadialGradient(64, 64, 30, 64, 64, 62); r.addColorStop(0, 'rgba(255,255,255,0.07)'); r.addColorStop(0.62, 'rgba(255,255,255,0.16)'); r.addColorStop(0.88, 'rgba(255,255,255,0.62)'); r.addColorStop(0.955, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.beginPath(); g.arc(64, 64, 62, 0, TAU); g.fill(); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 45, 3.6, 4.45); g.stroke(); g.lineWidth = 4; g.beginPath(); g.arc(64, 64, 47, 0.55, 1.05); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(88, 31, 4.5, 0, TAU); g.fill(); }));
}
function bubbleSpr(c, size, op) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex(), color: lin(c), transparent: true, opacity: op == null ? 0.95 : op, depthWrite: false, toneMapped: false })); s.userData.own = 1; s.renderOrder = 6; s.scale.set(size, size, 1); return s; }
function bubbles3(x, y, z, r, n, c, up) {       // little ones, going up and popping
  const g = new THREE.Group(), B = []; if (FX.list.length > 165) return; g.position.set(x, y, z);
  for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * r, s = bubbleSpr(i % 3 ? c : '#ffffff', 0.1); g.add(s); B.push({ s, x: Math.cos(a) * q, z: Math.sin(a) * q, w: 0.1 + Math.random() * 0.2, v: (up || 1.6) * (0.6 + Math.random() * 0.8), d: Math.random() * 0.35, ph: Math.random() * 6 }); }
  fxAdd(g, 1.1, k => { for (const b of B) { const u = clamp((k - b.d) / (1 - b.d), 0, 1), z1 = u > 0 && u < 1 ? b.w * Math.min(1, u * 6) * (u > 0.93 ? 1.5 : 1) : 0.001; b.s.position.set(b.x + Math.sin(u * 7 + b.ph) * 0.08, u * b.v, b.z); b.s.scale.set(z1, z1, 1); b.s.material.opacity = u > 0.93 ? 0.4 : 0.95; } });
}
function splash3(x, z, r, c, k) {       // water thrown up: a ring of it, drops that fall again, foam left on the ground
  k = k || 1; ring3(x, z, r * 0.2, r, 0.5, c, 0.9); ring3(x, z, r * 0.1, r * 0.72, 0.65, '#ffffff', 0.55, true);
  for (let i = 0; i < 16 * k; i++) { const a = Math.random() * TAU, q = r * (0.15 + Math.random() * 0.5), v = 1 + Math.random() * 2.4; FX.alpha.emit(x + Math.cos(a) * q, 0.15, z + Math.sin(a) * q, Math.cos(a) * v, 2.6 + Math.random() * 3 * k, Math.sin(a) * v, 0.55 + Math.random() * 0.4, 0.13 + Math.random() * 0.1, 0.03, i % 3 ? lite(c, 0.45) : '#ffffff', 0.9, 11, 0.3); }
}
/* the wave of Ebb and Flow, by the width of it: a curved wall of water with a lip of foam, seen through, and its foot along the ground */
function waveObj(c, w, back) {
  const g = new THREE.Group(), wg = FG.nwave || (FG.nwave = (() => { const P = [], C = [], ix = [], N = 18, prof = [[-0.62, 0, 0.0], [-0.3, 0.16, 0.22], [-0.06, 0.52, 0.5], [0.06, 0.9, 0.85], [0.2, 1.06, 1]];       // (a cut across it, from its back up to its lip: along, up, how bright)
    for (let i = 0; i <= N; i++) { const u = i / N * 2 - 1, e = Math.pow(1 - Math.abs(u), 0.55); for (const [px, py, b] of prof) { P.push(px * (0.5 + 0.5 * e) - 0.55 * u * u, py * e, u); const q = b * (0.35 + 0.65 * e); C.push(q, q, q); } }
    for (let i = 0; i < N; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j, b = a + 5; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(ix); return q; })());
  const body = new THREE.Mesh(wg, fxMat(shade(c, -0.42), 0.8, { blending: THREE.NormalBlending })), lit = new THREE.Mesh(wg, fxMat(c, 0.95, { vertexColors: true })), foot = new THREE.Mesh(FG.plane, fxMat(c, 0.4, { map: GX.tex.glow }));
  const h = back ? 0.72 : 1; body.userData.own = 1; for (const q of [body, lit]) { q.scale.set(1.15, h, w); q.renderOrder = 4; g.add(q); } lit.renderOrder = 5; lit.position.x = 0.02; foot.scale.set(2.4, 1, w * 2.5); foot.position.set(-0.4, 0.06, 0); g.add(foot); return g;
}
function nerFollow(tid, dur, make, upd) {       // something that stays on a unit for a while (and goes with it when it falls)
  const v0 = V.views.get(tid); if (!v0 || !v0.root || FX.list.length > 165) return; const g = make(v0); g.renderOrder = 5; const last = { x: v0.root.position.x, z: v0.root.position.z };
  fxAdd(g, dur, (k, E) => { const v = V.views.get(tid), u = v && v.u, on = !!(u && !u.dead && v.root.visible); if (E && k > 0 && u && u.dead) { g.visible = false; E.t = E.dur; return; } g.visible = on; if (!on) return; last.x = v.root.position.x; last.z = v.root.position.z; g.position.set(last.x, v.root.position.y, last.z); upd(g, k, v, k * dur); });
}
/* Drowned Hour's own creature: a great jellyfish of light that hangs over the drowned ground, its bell beating, its arms trailing in the water */
function jellyObj(c, c2, r) {
  const g = new THREE.Group(), bell = new THREE.Group(), dome = new THREE.Mesh(FG.dome, fxMat(c, 0.3, { blending: THREE.NormalBlending, side: THREE.FrontSide })), dome2 = new THREE.Mesh(FG.dome, fxMat(c2, 0.4, { blending: THREE.NormalBlending, side: THREE.FrontSide })), rim = new THREE.Mesh(FG.ring, fxMat(lite(c, 0.25), 0.8, { blending: THREE.NormalBlending })), arms = [];
  dome.scale.set(r, r * 0.72, r); dome2.scale.set(r * 0.6, r * 0.4, r * 0.6); rim.scale.set(r * 1.02, 1, r * 1.02); bell.add(dome, dome2, rim); for (let i = 0; i < 4; i++) { const q = new THREE.Mesh(zkTor(), fxMat(lite(c2, 0.35), 0.5, { blending: THREE.NormalBlending })), a = i / 4 * TAU; q.scale.set(r * 0.16, r * 0.16, r * 0.16); q.position.set(Math.cos(a) * r * 0.27, r * 0.32, Math.sin(a) * r * 0.27); bell.add(q); }
  const sg = FG.nstrand || (FG.nstrand = (() => { const q = new THREE.PlaneGeometry(1, 1, 1, 8).translate(0, -0.5, 0), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const y = -P.getY(i); P.setX(i, P.getX(i) * (1 - y * 0.8) + Math.sin(y * 9) * 0.5); } return q; })());
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, big = i % 3 === 0, m = new THREE.Mesh(sg, fxMat(big ? c2 : c, big ? 0.55 : 0.42)); m.scale.set(big ? 0.2 : 0.09, 1.9 + (i % 4) * 0.15, 1); m.position.set(Math.cos(a) * r * (big ? 0.3 : 0.88), 0, Math.sin(a) * r * (big ? 0.3 : 0.88)); m.userData.a = a; g.add(m); arms.push(m); }
  const gl = halo(c, r * 2.4, 0.16); gl.position.y = r * 0.3; bell.add(gl); shared(gl); g.add(bell); g.traverse(q => { if (q.isMesh) q.renderOrder = 5; }); return { g, bell, arms, mats: [dome.material, dome2.material, rim.material] };
}
function projColor(p) { const s = p.vs || p.src; return p.ci != null && s && s.kind === 'hero' ? richOf(s, skinColor(s.key, s.skin, p.cx && p.cx.st ? 0 : p.ci)) : p.c || '#ffffff'; }       // (vs: whose shot it looks like, when that is not whose it is: one thrown back by Zephyrus' wind)
function projDrop(v) { v.dead = true; FX.group.remove(v.m); v.m.traverse(x => { if (x.material && (x.userData.own === 1 || (x.material.blending === THREE.AdditiveBlending && x.isMesh))) x.material.dispose(); }); if (v.chain) { FX.group.remove(v.chain); v.chain.geometry.dispose(); v.chain.material.dispose(); } }
function zkDartHit(P, c, co) {       // where one of Zarek's darts strikes: a burst of sparks, white and his colour, a flash, a ring of light on the ground under it and a crack or two of lightning
  if (FX.list.length > 170) return; const x = P.x, y = P.y, z = P.z;
  flash3(x, y, z, 1.0, 0.12, c); sparks(x, y, z, 8, '#ffffff', 2.4, 0.07, 0.25, 1); sparks(x, y, z, 5, co, 2, 0.08, 0.3, 1); ring3(x, z, 0.1, 0.75, 0.3, c, 0.8, true);
  for (let i = 0; i < 2; i++) { const q = Math.random() * TAU; bolt3(x, y, z, x + Math.cos(q) * 0.45, 0.05, z + Math.sin(q) * 0.45, i ? co : c, 0.018, 0.12, 0.3, 3); }
}
function projView(p) {
  const g = new THREE.Group(), c = projColor(p), add = (geo, hex, sx, sy, sz) => { const m = new THREE.Mesh(geo, glowMat(hex === '#ffffff' ? lite(c, 0.62) : hex)); m.scale.set(sx, sy, sz); g.add(m); return m; };
  const big = p.ci != null && p.src && p.src.kind === 'hero', tail = (len, w, hex, op) => { const m = new THREE.Mesh(FG.plane, fxMat(hex === '#ffffff' ? lite(c, 0.45) : hex || c, Math.min(1, (op || 0.7) * 1.2), { map: GX.tex.streak })); w *= big ? 2.5 : 1.8; m.scale.set(len, 1, w); m.position.x = -len / 2; g.add(m); const u = m.clone(); u.material = m.material; u.rotation.x = HP2; g.add(u); m._tw = u; return m; };       // (_tw: its twin, set on edge)
  const S = p.vs || p.src, sk = S && S.kind === 'hero' ? SKINS[S.key][S.skin] : null, look = (sk && sk.proj && sk.proj[p.look]) || p.look;       // a skin may throw something of its own
  const v = { m: g, p, look, spin: null, chain: null, c, ts: 0.14, y0: 0, rings: 0, acc: 0, cor: null };
  switch (look) {
    case 'comet': add(FG.oct, '#ffffff', 0.34, 0.1, 0.1); add(FG.oct, c, 0.5, 0.16, 0.16).material = fxMat(c, 0.7); g.add(halo(c, 1.5, 0.9)); g.add(halo('#ffffff', 0.7, 0.9)); tail(2.6, 0.42, c, 0.8); tail(1.7, 0.24, STAR2, 0.7); tail(1.0, 0.1, '#ffffff', 0.95); v.ts = 0.17; v.dust = 1; break;       // a comet
    case 'void': { const cor = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.corona, color: lin(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })), moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.moon, color: 0x000000, depthWrite: false, transparent: true, toneMapped: false }));       // Kiri's: a small dark orb ringed with light, a mote going round it
      cor.scale.set(0.8, 0.8, 1); moon.scale.set(0.38, 0.38, 1); cor.renderOrder = 5; moon.renderOrder = 6; cor.userData.own = moon.userData.own = 1; g.add(cor); g.add(moon); v.cor = cor; tail(1.3, 0.24, c, 0.7); tail(0.7, 0.08, '#ffffff', 0.6);
      v.spin = new THREE.Group(); { const m = new THREE.Mesh(FG.sphere, glowMat('#ffffff')); m.scale.setScalar(0.045); m.position.set(0, 0.26, 0); v.spin.add(m); } g.add(v.spin); v.ts = 0.16; break; }
    case 'vlance': { const cor = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.corona, color: lin(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })), moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.moon, color: 0x000000, depthWrite: false, transparent: true, toneMapped: false }));       // Far Flight: a dark sun drawn out into a lance of light, shards of crystal going round it
      cor.scale.set(1.3, 1.3, 1); moon.scale.set(0.6, 0.6, 1); cor.renderOrder = 5; moon.renderOrder = 6; cor.userData.own = moon.userData.own = 1; g.add(cor); g.add(moon); v.cor = cor; add(FG.oct, '#ffffff', 0.9, 0.04, 0.04).position.x = -0.3;
      tail(3.0, 0.4, c, 0.85); tail(1.6, 0.14, '#ffffff', 0.9); v.spin = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(FG.oct, glowMat(i ? c : '#ffffff')), a = i * 2.094; m.scale.set(0.05, 0.13, 0.05); m.position.set(0, Math.cos(a) * 0.34, Math.sin(a) * 0.34); v.spin.add(m); } g.add(v.spin); v.ts = 0.16; v.rings = 0.09; v.grow = 1; break; }
    case 'spirit': add(FG.oct, '#ffffff', 0.62, 0.05, 0.05); add(FG.oct, c, 0.85, 0.035, 0.16).material = fxMat(c, 0.75); add(FG.oct, c, 0.3, 0.16, 0.03).position.x = -0.25; g.add(halo(c, 1.3, 0.8)); tail(2.2, 0.3, c, 0.8); tail(1.2, 0.12, '#ffffff', 0.9); v.ts = 0.14; v.rings = 0.09; v.grow = 1; break;       // a spirit arrow: it swells the further it flies
    case 'ring': v.spinY = chakram(c, 0.2); g.add(v.spinY); g.add(halo(c, 1.0, 0.7)); tail(1.2, 0.26, c, 0.7); v.ts = 0.1; break;       // a ring blade, spinning flat
    case 'stardisc': { const q = chakram(c, 0.42), d = new THREE.Mesh(FG.plane, fxMat(c, 0.9, { map: hvSunTex() })), d2 = new THREE.Mesh(FG.plane, fxMat('#ffffff', 0.8, { map: GX.tex.star })); d.scale.set(1.7, 1, 1.7); d2.scale.set(0.9, 1, 0.9); d2.position.y = 0.01; q.add(d); q.add(d2); const tilt = new THREE.Group(); tilt.rotation.set(0.18, 0, 0.22); tilt.add(q); g.add(tilt); v.spinY = q; g.add(halo(c, 2.4, 0.8)); g.add(halo('#ffffff', 0.9, 0.9)); tail(2.4, 0.5, c, 0.7); tail(1.3, 0.2, '#ffffff', 0.85); v.ts = 0.16; v.rings = 0.08; break; }       // Halvar's Searing Star-Disc: a sun with a toothed rim, spinning flat
    case 'eclipse': {       // a small black sun that spins as it flies
      const cor = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.corona, color: lin(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false })), moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.moon, color: 0x000000, depthWrite: false, transparent: true, toneMapped: false }));
      cor.scale.set(1.5, 1.5, 1); moon.scale.set(0.75, 0.75, 1); cor.renderOrder = 5; moon.renderOrder = 6; cor.userData.own = moon.userData.own = 1; g.add(cor); g.add(moon); v.cor = cor;
      tail(2.3, 0.36, c, 0.85); tail(1.2, 0.12, '#ffffff', 0.7); v.rings = 0.09; v.ts = 0.2; break; }
    case 'spikes': { const sp = (len, th, hex, x, y, z, ry, rz) => { const m = add(FG.oct, hex, len, th, th); m.position.set(x, y, z); m.rotation.set(0, ry || 0, rz || 0); return m; };       // Caelen's Prism Spike: a cascade of long spikes of glass, the foremost clear, those behind it each of its own colour
      sp(0.95, 0.085, '#ffffff', 0.3, 0, 0); sp(0.8, 0.07, GLASS_C[4], 0.02, 0.11, 0.08, 0.1, 0.1); sp(0.76, 0.07, GLASS_C[2], -0.05, -0.1, 0.1, 0.12, -0.1); sp(0.72, 0.07, GLASS_C[0], -0.08, 0.03, -0.15, -0.14); sp(0.62, 0.06, GLASS_C[1], -0.36, -0.06, -0.06, -0.08, -0.08); sp(0.58, 0.06, GLASS_C[3], -0.44, 0.11, 0.03, 0.05, 0.12); sp(0.5, 0.05, '#ffffff', -0.6, -0.02, 0.12, 0.1);
      g.add(halo(c, 1.9, 0.8)); g.add(halo('#ffffff', 0.9, 0.9)); tail(2.8, 0.44, c, 0.7); tail(1.6, 0.18, '#ffffff', 0.9); v.ts = 0.2; v.rings = 0.06; break; }
    case 'glass': add(FG.oct, '#ffffff', 0.36, 0.06, 0.11); add(FG.oct, GLASS_C[((p.x + p.y) | 0) % 5], 0.26, 0.04, 0.17).position.x = -0.18; g.add(halo(c, 0.8, 0.7)); tail(1.1, 0.16, c, 0.6); v.ts = 0.09; break;       // and what he throws when he attacks: a splinter of it
    case 'crane': { const q = craneObj(p.gk === 1 ? c : PAPER_G, 0.36); q.rotation.y = HP2; g.add(q); v.flap = q; g.add(halo(c, 1.5, 0.65)); tail(1.6, 0.3, c, 0.55); tail(0.8, 0.1, '#ffffff', 0.8); v.ts = 0.12; break; }       // Hana's Crane Dart: a paper crane, its wings beating, the middle one of her colour and the two beside it gold
    case 'gear': { const q = gearObj(c, 0.33), tilt = new THREE.Group(); tilt.rotation.set(0.22, 0, 0.28); tilt.add(q); g.add(tilt); v.spinY = q; g.add(halo(c, 1.5, 0.7)); tail(1.7, 0.34, c, 0.6); tail(0.9, 0.14, '#ffffff', 0.8); v.ts = 0.13; break; }       // Sari's Chrono-Shards: a cog of brass as wide as a hand is long, spinning flat
    case 'cog': { const q = gearObj(c, 0.15), tilt = new THREE.Group(); tilt.rotation.set(0.3, 0, 0.3); tilt.add(q); g.add(tilt); v.spinY = q; g.add(halo(c, 0.8, 0.7)); tail(1.0, 0.16, c, 0.6); v.ts = 0.09; break; }       // and what she throws when she attacks: a small one
    case 'needle': add(FG.shaft, '#ffffff', 0.62, 0.9, 0.9); add(FG.tip, c, 0.62, 0.55, 0.55); g.add(halo(c, 0.4, 0.5)); tail(1.5, 0.045, '#ffffff', 0.5); tail(0.8, 0.1, c, 0.5); v.ts = 0.05; break;       // one of Senka's needles, and the thread behind it
    case 'arrow': if (p.big) { add(FG.shaft, '#fffbe8', 1.7, 1.6, 1.6); add(FG.tip, c, 1.7, 2, 2); g.add(halo(c, 1.2, 0.8)); tail(2.2, 0.3, c, 0.8); v.rings = 0.07; v.ts = 0.14; }
      else { add(FG.shaft, '#f4efe0', 1, 1, 1); add(FG.tip, c, 1, 1, 1); g.add(halo(c, 0.5, 0.5)); tail(0.9, 0.12, c, 0.5); v.ts = 0.09; } break;
    case 'leaf': { const big = p.big ? 1.5 : 1, lb = leafBlade(c, big); g.add(lb[0]); v.spinY = lb[1]; g.add(halo(c, big > 1 ? 1.4 : 0.8, 0.75)); tail(big > 1 ? 2.2 : 1.2, big > 1 ? 0.36 : 0.2, c, 0.75); tail(big > 1 ? 1.2 : 0.7, 0.08, '#ffffff', 0.9); v.ts = big > 1 ? 0.15 : 0.1; v.leaf = S && S.skin ? 2 : 1; if (big > 1) v.rings = 0.08; break; }       // a leaf of iron, whirling (what it sheds is green, or the skin's own colour)
    case 'skip': { const lb = leafBlade(c, 0.85); g.add(lb[0]); v.spinY = lb[1]; g.add(halo(c, 0.75, 0.7)); tail(1.4, 0.17, c, 0.8); tail(0.8, 0.07, '#ffffff', 0.9); v.ts = 0.1; v.arc = 0.5; v.leaf = S && S.skin ? 2 : 1; break; }       // the same leaf on its way from one target to the next
    case 'pod': { v.spin = new THREE.Group(); const pm = (geo, hex, sx, sy, sz) => { const m = new THREE.Mesh(geo, glowMat(hex)); m.scale.set(sx, sy, sz); v.spin.add(m); return m; };
      pm(FG.sphere, '#4d5f2c', 0.2, 0.17, 0.17); pm(FG.sphere, c, 0.1, 0.1, 0.1).position.x = 0.16; for (let i = 0; i < 5; i++) { const m = pm(FG.oct, '#8fae4a', 0.035, 0.2, 0.035), a = i / 5 * TAU; m.position.set(-0.02, Math.cos(a) * 0.14, Math.sin(a) * 0.14); m.rotation.x = a; }
      g.add(v.spin); add(FG.shaft, '#e9dcc0', 0.9, 1.2, 1.2).position.x = -0.42; g.add(halo(c, 1.3, 0.8)); tail(2.0, 0.3, '#8fd04a', 0.7); tail(1.1, 0.12, c, 0.9); v.rings = 0.08; v.ts = 0.15; v.leaf = 1; break; }
    case 'seed': add(FG.oct, '#ffffff', 0.15, 0.06, 0.06); add(FG.oct, c, 0.24, 0.1, 0.1).material = fxMat(c, 0.7); g.add(halo(c, 0.9, 0.8)); tail(1.2, 0.16, '#8fd04a', 0.8); tail(0.7, 0.07, '#ffffff', 0.9); v.ts = 0.1; v.arc = 1.0; v.leaf = 1; break;
    case 'pellet': add(FG.sphere, shade(c, 0.3), 0.07, 0.07, 0.07); g.add(halo(c, 0.45, 0.7)); v.ts = 0; break;
    case 'slug': add(FG.oct, '#fff4d0', 0.26, 0.045, 0.045); g.add(halo('#ffe2b0', 0.45, 0.6)); tail(1.5, 0.09, '#ffe9b0', 0.6); v.ts = 0.05; break;       // a plain round from the long gun: small, quick, a pale line behind it
    case 'longshot': add(FG.oct, '#ffffff', 0.6, 0.07, 0.07); add(FG.oct, c, 0.9, 0.045, 0.2).material = fxMat(c, 0.7); g.add(halo(c, 1.2, 0.85)); v.tails = [[tail(3.4, 0.24, c, 0.85), 3.4], [tail(1.9, 0.09, '#ffffff', 0.95), 1.9]]; v.rings = 0.05; v.ts = 0.14; break;       // a Long Shot: the shard's own light in it
    case 'round': add(FG.oct, '#ffffff', 0.8, 0.09, 0.09); add(FG.oct, c, 1.1, 0.05, 0.26).material = fxMat(c, 0.75); g.add(halo(c, 1.7, 0.9)); v.tails = [[tail(5.0, 0.3, c, 0.9), 5.0], [tail(2.8, 0.12, '#ffffff', 0.95), 2.8]]; v.rings = 0.035; v.ts = 0.2; break;       // one of the four: a long bright line
    case 'bolt': add(FG.sphere, '#ffffff', 0.26, 0.13, 0.13); g.add(halo(c, 1.5, 0.9)); tail(1.3, 0.26, c, 0.8); v.ts = 0.24; break;
    case 'dart': v.spin = add(FG.oct, '#e8e2f5', 0.5, 0.05, 0.18); g.add(halo(c, 0.9, 0.7)); tail(1.5, 0.22, c, 0.8); v.ts = 0.12; break;
    case 'lance': add(FG.oct, '#ffffff', 0.95, 0.09, 0.09); add(FG.oct, c, 1.3, 0.05, 0.24); g.add(halo(c, 1.3, 0.6)); tail(2.4, 0.3, c, 0.7); v.rings = 0.06; v.ts = 0.2; break;
    case 'hook': add(FG.hook, '#eef2f5', 1, 1, 1); g.add(halo(c, 1.0, 0.6)); v.chain = chainStrip('#c9d0d5', false); FX.group.add(v.chain); v.ts = 0.1; break;
    case 'chain': add(FG.sphere, '#ffffff', 0.12, 0.12, 0.12); v.spin = add(FG.oct, c, 0.26, 0.26, 0.26); v.spin.material = fxMat(c, 0.6); g.add(halo(c, 1.5, 0.9)); v.chain = chainStrip(lite(c, 0.3), true); FX.group.add(v.chain); v.ts = 0.16; break;
    case 'frostbolt': { add(FG.oct, '#ffffff', 0.34, 0.07, 0.07); add(FG.oct, c, 0.48, 0.14, 0.14).material = fxMat(c, 0.6); g.add(halo(c, 1.4, 0.85)); tail(1.8, 0.3, c, 0.65); tail(1.0, 0.1, '#ffffff', 0.9);       // Lyra's Arc Bolt: a lance of ice, three splinters of it going round it
      v.spin = new THREE.Group(); for (let i = 0; i < 3; i++) { const m = new THREE.Mesh(FG.oct, glowMat(i ? lite(c, 0.5) : '#ffffff')), a = i * 2.094; m.scale.set(0.12, 0.035, 0.035); m.position.set(-0.08, Math.cos(a) * 0.24, Math.sin(a) * 0.24); v.spin.add(m); } g.add(v.spin); v.ts = 0.18; break; }
    case 'icicle': add(FG.oct, '#ffffff', 0.28, 0.045, 0.045); add(FG.oct, c, 0.36, 0.08, 0.08).material = fxMat(c, 0.6); g.add(halo(c, 0.8, 0.75)); tail(1.0, 0.15, c, 0.6); v.ts = 0.1; break;       // and what she throws when she attacks: a splinter of it
    case 'orb': { add(FG.sphere, '#ffffff', 0.13, 0.13, 0.13); add(FG.sphere, c, 0.21, 0.21, 0.21).material = fxMat(c, 0.55); g.add(halo(c, 1.6, 0.9)); tail(1.4, 0.3, c, 0.6);
      v.spin = new THREE.Group(); for (const k of [-1, 1]) { const m = new THREE.Mesh(FG.sphere, glowMat('#ffffff')); m.scale.setScalar(0.05); m.position.set(0, k * 0.32, 0); v.spin.add(m); } g.add(v.spin); v.ts = 0.2; break; }
    case 'swarm': { v.sw = []; const pal = S && S.look ? S.look.bee : null;       // bees in a knot, a leader and those behind her, weaving about the line they fly
      for (let i = 0; i < 7; i++) { const m = beeMesh(i ? 0.3 : 0.38, pal), a = i / 6 * TAU; g.add(m); v.sw.push({ m, wing: m.children[1], ox: i ? -0.2 - ((i * 0.37) % 1) * 0.6 : 0.26, a, r: i ? 0.24 + ((i * 0.61) % 1) * 0.18 : 0, ph: i * 1.3 }); }
      g.add(halo(c, 1.5, 0.55)); tail(1.5, 0.3, c, 0.4); v.ts = 0.1; v.buzz = 1; break; }
    case 'cinder': add(FG.oct, '#fff4d6', 0.2, 0.075, 0.075); add(FG.oct, c, 0.32, 0.11, 0.11).material = fxMat(c, 0.7); g.add(halo(c, 0.9, 0.85)); tail(1.5, 0.2, c, 0.75); tail(0.8, 0.08, '#ffffff', 0.9); v.ts = 0.11; v.ember = 1; break;       // what Vance's cannon throws: a gout of the burning brew, shedding embers
    case 'molten': add(FG.oct, lite(c, 0.7), 0.9, 0.13, 0.13); add(FG.oct, c, 1.3, 0.2, 0.2).material = fxMat(c, 0.75); g.add(halo(c, 2.2, 0.95)); g.add(halo(lite(c, 0.7), 0.9, 0.9)); v.tails = [[tail(2.4, 0.5, c, 0.8), 2.4], [tail(1.3, 0.2, lite(c, 0.6), 0.9), 1.3]]; v.rings = 0.045; v.ts = 0.26; v.ember = 2; break;       // his Siege Blast: the head of the bar of fire (the bar itself: SKFX vance0)
    case 'moltenx': add(FG.oct, lite(c, 0.7), 1.2, 0.2, 0.2); add(FG.oct, c, 1.7, 0.3, 0.3).material = fxMat(c, 0.8); g.add(halo(c, 3.2, 1)); g.add(halo(lite(c, 0.7), 1.4, 0.95)); v.tails = [[tail(3.2, 0.75, c, 0.85), 3.2], [tail(1.8, 0.3, lite(c, 0.6), 0.95), 1.8]]; v.rings = 0.03; v.ts = 0.34; v.ember = 3; break;       // and on a full gauge: the whole boiler behind it
    case 'hawk': case 'hawkhome': { const q = hawkObj((S && S.look) || {}, look === 'hawk' ? 1.18 : 1.3, p.ry), home = look === 'hawkhome'; q.rotation.y = HP2; g.add(q); v.hawk = q; v.home = home; g.add(halo('#ffd76a', home ? 1.5 : 0.9, home ? 0.6 : 0.45)); const t0 = tail(home ? 2.6 : 1.7, home ? 0.34 : 0.16, '#ffcf5c', 0.75), t1 = tail(home ? 1.4 : 0.9, 0.07, '#fff2c0', 0.9);       // a hawk of Sable's: on a dive, its wings drawn in; or flying home low, wings out, through whoever is in its way
      v.tails = home ? [[t0, 2.6], [t1, 1.4]] : [[t0, 1.7], [t1, 0.9]]; v.ts = home ? 0.14 : 0.08; if (!home) v.arc = 0.75; break; }
    case 'feather': { const m = add(FG.oct, '#fff0b8', 0.42, 0.018, 0.06), n = add(FG.oct, c, 0.5, 0.012, 0.1); n.position.x = -0.12; m.position.x = 0.04; g.add(halo(c, 0.6, 0.55)); const t0 = tail(1.3, 0.09, c, 0.75); v.tails = [[t0, 1.3]]; v.ts = 0.05; v.mot = null; break; }       // a razor-feather: a splinter of gold, edge on
    case 'flare': add(FG.oct, '#ffffff', 0.5, 0.11, 0.11); add(FG.oct, c, 0.85, 0.17, 0.17).material = fxMat(c, 0.75); g.add(halo(c, 2.0, 0.95)); g.add(halo('#ffffff', 0.8, 0.9)); v.tails = [[tail(3.4, 0.34, c, 0.85), 3.4], [tail(1.9, 0.12, '#ffffff', 0.95), 1.9]]; v.rings = 0.05; v.ts = 0.2; v.ember = 1.4; break;       // the flare before them
    case 'tide': case 'ebb': g.add(waveObj(c, (p.w || 180) * S3 * 0.5, look === 'ebb')); v.low = 0.02; v.ts = 0; v.wet = (p.w || 180) * S3 * 0.5; break;       // Nerith's Ebb and Flow: a wave as wide as what it strikes, and lower on its way home
    case 'fray': add(FG.oct, '#ffffff', 0.34, 0.09, 0.09); add(FG.oct, c, 0.6, 0.15, 0.15).material = fxMat(c, 0.8); g.add(halo(c, 1.7, 0.95)); v.tails = [[tail(2.0, 0.2, c, 0.85), 2.0], [tail(1.2, 0.07, '#f4ffd8', 0.95), 1.2]]; v.ts = 0.12; break;       // Ravel's Fraying Bolt: the end of the thread, on its way
    case 'bubble': { const q = bubbleSpr(c, (p.w || 140) * S3 * 1.08, 1); g.add(q); v.bub = q; g.add(halo(c, 2.0, 0.4)); v.ts = 0; v.wob = (p.w || 140) * S3 * 1.08; const f = new THREE.Mesh(FG.ringThin, fxMat(c, 0.5)); f.position.y = -0.88; f.scale.set(v.wob * 0.42, 1, v.wob * 0.42); g.add(f); break; }       // her Drift Bubble
    case 'nettle': { add(FG.oct, '#ffffff', 0.17, 0.055, 0.055); add(FG.sphere, c, 0.09, 0.09, 0.09).material = fxMat(c, 0.7); g.add(halo(c, 0.8, 0.8)); tail(1.1, 0.14, c, 0.7); tail(0.7, 0.05, '#ffffff', 0.9); v.ts = 0.09; break; }       // and what she flings when she attacks: a stinging cell on its thread
    case 'zbolt': { const b2 = (S && S.look && S.look.bolt2) || '#ffd25a', big = p.big ? 1.3 : 1, hc = p.big ? b2 : c;       // Zarek's Arcing Discharge: a knot of lightning, white at its heart, cyan about it (gold, and bigger, once it has ricocheted), arcs leaping off it as it flies
      add(FG.sphere, '#ffffff', 0.2 * big, 0.11 * big, 0.11 * big); add(FG.oct, hc, 0.42 * big, 0.12 * big, 0.12 * big).material = fxMat(hc, 0.7); g.add(halo(c, 1.6 * big, 0.9)); g.add(halo('#ffffff', 0.6, 0.9)); tail(2.0 * big, 0.3 * big, c, 0.8); tail(1.1 * big, 0.12, p.big ? b2 : '#ffffff', 0.9); v.ts = 0.16; v.zap = [c, b2, big]; v.zarc = 1; if (p.big) v.rings = 0.07; break; }
    case 'zap': { const L = (S && S.look) || {}, cr = L.crys || '#c4f6ff', co = L.core || '#ffd25a', br = L.brass || '#b07838';       // and what he throws when he attacks: a Fulgurite Spire drawn from his back, point first: its blade of pale crystal with the golden core, the brass collar, the grip alight, the pommel; lightning running off it
      const cm = new THREE.Mesh(FG.oct, fxMat(cr, 0.88)); cm.scale.set(0.36, 0.085, 0.085); cm.position.x = 0.2; g.add(cm); add(FG.oct, co, 0.26, 0.032, 0.032).position.x = 0.18;
      const bm = zkLam(br), part = (geo, mt, sx, sy, sz, x) => { const m = new THREE.Mesh(geo, mt); m.scale.set(sx, sy, sz); m.position.x = x; g.add(m); return m; };
      part(FG.sphere, bm, 0.05, 0.06, 0.06, -0.14).userData.own = 0; part(FG.sphere, bm, 0.13, 0.025, 0.025, -0.24).userData.own = 0; part(FG.sphere, bm, 0.035, 0.035, 0.035, -0.37).userData.own = 0;
      add(FG.sphere, L.vial || c, 0.09, 0.028, 0.028).position.x = -0.06;
      g.add(halo(c, 1.15, 0.85)); g.add(halo(co, 0.5, 0.9)); tail(1.3, 0.22, c, 0.8); tail(0.7, 0.07, '#ffffff', 0.9); v.ts = 0.08; v.zap = [c, co, 0.6]; v.zhit = [c, co]; break; }
    case 'roots': add(FG.oct, lite(c, 0.5), 0.36, 0.1, 0.1); add(FG.oct, c, 0.5, 0.16, 0.16).material = fxMat(c, 0.6); g.add(halo(c, 1.2, 0.8)); tail(1.6, 0.36, c, 0.5); v.ts = 0.1; v.low = 0.28; v.roots = (S && S.look && S.look.bark) || '#66503a'; v.rd = 0.3; break;       // Golgoth's Overgrowth: the head of his roots, going along just under the ground (what it puts up behind it: syncProjs)
    default: add(FG.sphere, shade(c, 0.4), 0.1, 0.1, 0.1); g.add(halo(c, 0.8, 0.8)); tail(0.7, 0.14, c, 0.5); v.ts = 0.12;
  }
  if (p.back && p.src && p.src.kind === 'hero') { const wc = skinColor(p.src.key, p.src.skin, 1); g.add(halo(wc, 1.5, 0.75)); const q = new THREE.Mesh(FG.ringThin, fxMat(wc, 0.9)); q.rotation.z = HP2; q.scale.set(0.34, 1, 0.34); g.add(q); v.gust = q; }       // thrown back by Zephyrus' wind: a ring of it goes with the shot
  if (p.src && (p.src.kind === 'turret' || p.src.kind === 'crystal') && nearCam(p.src.x, p.src.y, 200)) { const y = p.src.kind === 'turret' ? 4.05 : 2.8; flash3(p.src.x * S3, y, p.src.y * S3, 2.2, 0.22, c); glint3(p.src.x * S3, y, p.src.y * S3, 1.6, 0.25, '#ffffff'); }
  if (big && ORB_LOOK.has(look)) { const s = new THREE.Sprite(painted(new THREE.SpriteMaterial({ map: GX.tex.swirl, color: lin(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false }))); s.scale.set(1.15, 1.15, 1); s.renderOrder = 5; s.userData.own = 1; g.add(s); v.orb = s; }       // (a skill that throws a ball of something throws a whirl of it)
  if (big && MOTIF[p.src.key] && look !== 'feather' && look !== 'hawk') { v.mot = MOTIF[p.src.key]; v.ma = 0; }
  FX.group.add(g); return v;
}
const ORB_LOOK = new Set(['orb', 'frostbolt', 'nettle', 'cinder', 'comet']);
/* what a skill leaves in the air behind it as it flies: a little of what its hero's skills are made of */
function motifTrail(v, x, y, z, c) {
  const R = () => Math.random() - .5, A = FX.add, B = FX.alpha;
  switch (v.mot) {
    case 'fire': case 'gun': A.emit(x + R() * 0.15, y + R() * 0.15, z + R() * 0.15, R(), 0.6, R(), 0.4, 0.44, 0.1, Math.random() < 0.5 ? c : lite(c, 0.4), 0.9, -1, 1, 1); break;
    case 'dark': B.emit(x, y, z, R() * 0.6, 0.3, R() * 0.6, 0.45, 0.35, 0.75, '#1e1230', 0.6, -0.3, 1, 1); A.emit(x, y, z, R(), 0.4, R(), 0.35, 0.36, 0.08, c, 0.85, -1, 1, 1); break;
    case 'leaf': B.emit(x, y, z, R() * 1.8, 0.5 + Math.random(), R() * 1.8, 0.6, 0.14, 0.07, Math.random() < 0.5 ? '#6fae44' : '#a8d65c', 0.95, 3, 1, 0); A.emit(x, y, z, 0, 0.2, 0, 0.4, 0.16, 0.03, c, 0.9, 0, 0, 0); break;
    case 'petal': case 'paper': B.emit(x, y, z, R() * 1.8, 0.5 + Math.random(), R() * 1.8, 0.6, 0.14, 0.07, v.mot === 'paper' ? (Math.random() < 0.5 ? '#fff3dc' : '#e2402f') : (Math.random() < 0.5 ? '#ffc6df' : '#ff8fc0'), 0.95, 2.4, 1, 0); break;
    case 'thread': A.emit(x + R() * 0.3, y + R() * 0.3, z + R() * 0.3, R() * 0.7, 0.3, R() * 0.7, 0.45, 0.13, 0.02, Math.random() < 0.4 ? '#f0ffdc' : c, 1, -0.2, 1, 0); break;
    case 'feather': if (Math.random() < 0.35) B.emit(x, y, z, R() * 1.4, 0.3 + Math.random() * 0.6, R() * 1.4, 0.6, 0.12, 0.05, Math.random() < 0.5 ? '#ffd76a' : '#a87424', 0.95, 2.2, 1, 0); A.emit(x + R() * 0.2, y + R() * 0.2, z + R() * 0.2, R() * 0.5, 0.2, R() * 0.5, 0.4, 0.15, 0.03, Math.random() < 0.4 ? '#fff0b8' : c, 1, 0.5, 1, 0); break;
    case 'ice': B.emit(x, y, z, R() * 0.5, 0.2, R() * 0.5, 0.6, 0.26, 0.7, '#d6f2fb', 0.32, -0.1, 1, 1); A.emit(x + R() * 0.3, y + R() * 0.3, z + R() * 0.3, R(), 0.2, R(), 0.6, 0.17, 0.03, '#e2faff', 1, 1.5, 1, 0); break;
    case 'water': A.emit(x + R() * 0.4, y + R() * 0.3, z + R() * 0.4, R() * 1.4, 1.2 + Math.random(), R() * 1.4, 0.5, 0.17, 0.06, Math.random() < 0.5 ? '#dffaff' : c, 1, 8, 0.5, 0); break;
    case 'wind': case 'sand': case 'sound': if (Math.random() < 0.4) B.emit(x + R() * 0.3, y + R() * 0.25, z + R() * 0.3, R() * 1.4, 0.3 + R(), R() * 1.4, 0.25 + Math.random() * 0.3, 0.26, 0.5 + Math.random() * 0.5, v.mot === 'wind' ? '#e6f6f0' : '#dfc592', 0.34, -0.1, 1, 1); A.emit(x + R() * 0.3, y + R() * 0.3, z + R() * 0.3, 0, 0.2, 0, 0.45, 0.15, 0.03, c, 1, 0, 0, 0); break;
    default: A.emit(x + R() * 0.3, y + R() * 0.3, z + R() * 0.3, R() * 0.8, 0.3, R() * 0.8, 0.55, 0.19, 0.03, Math.random() < 0.5 ? lite(c, 0.45) : c, 1, 1, 1, 0);
  }
}
function syncProjs(dt) {
  const tick = ++FX.tick;
  for (const p of G.projs) {
    let v = p._v; if (!v || v.dead) { v = p._v = projView(p); FX.pv.push(v); }
    v.tick = tick;
    let y = 0.95;
    if (p.homing && p.tgt) {
      const d = Math.hypot(p.tgt.x - p.x, p.tgt.y - p.y); if (v.d0 == null) { v.d0 = Math.max(d, 1); v.y0 = p.src && p.src.kind === 'turret' ? 4.0 : p.src && p.src.kind === 'crystal' ? 2.8 : p.src && p.src.kind === 'minion' ? 0.75 : v.hawk ? (p.up ? 3.1 : 1.8) : 1.05; }
      y = lerp(p.tgt.kind === 'minion' ? 0.6 : 0.95, v.y0, clamp(d / v.d0, 0, 1));
      if (v.arc) y += Math.sin(clamp(1 - d / v.d0, 0, 1) * Math.PI) * v.arc;       // a hop, not a straight line
    }
    if (v.low) y = v.low;
    const vis = (V.team < 0 || p.team === V.team || (nearCam(p.x, p.y, 0) && !fowDark(p.x, p.y))) && !(p.wait > 0); let px = p.x * S3, pz = p.y * S3;       // (wait: a needle of Senka's that has not left his hand yet)
    if (p.nn && !p.fan) { const o = (p.nk - (p.nn - 1) / 2) * 0.1; px -= Math.sin(p.ang) * o; pz += Math.cos(p.ang) * o; y += p.nk & 1 ? 0.07 : -0.03; }       // his needles fly side by side (those of a fan go each its own way)
    v.m.visible = vis; v.m.position.set(px, y, pz); v.m.rotation.y = -p.ang;
    if (v.grow) v.m.scale.setScalar(1 + (p.k || 0) * 1.1);
    if (v.tails) { v.trav = (v.trav || 0) + p.speed * dt * S3; for (const [m, len] of v.tails) { const l = Math.max(0.05, Math.min(len, v.trav)); m.scale.x = l; m.position.x = -l / 2; m._tw.scale.x = l; m._tw.position.x = -l / 2; } }       // a long line of light is paid out from the muzzle: it never reaches back behind whoever fired it
    if (v.sw) { v.age = (v.age || 0) + dt; for (const b of v.sw) { const q = b.a + v.age * 7; b.m.position.set(b.ox + Math.sin(v.age * 9 + b.ph) * 0.05, Math.cos(q) * b.r, Math.sin(q) * b.r); b.m.rotation.set(Math.sin(v.age * 6 + b.ph) * 0.25, 0, 0); b.wing.scale.y = Math.cos(v.age * 55 + b.ph); } }
    if (v.hawk) { v.age = (v.age || 0) + dt; hawkPose(v.hawk.userData.w, v.home ? 1 : clamp(1 - v.age * 5, 0.32, 1), v.home ? Math.sin(v.age * 22) * 0.3 : 0.1); const py = v.ly == null ? y : v.ly; v.pt = (v.pt || 0) + (clamp((py - y) / Math.max(0.01, p.speed * dt * S3), -0.5, 0.9) - (v.pt || 0)) * Math.min(1, dt * 18); v.ly = y; v.hawk.rotation.set(v.pt, HP2, v.home ? Math.sin(v.age * 6) * 0.3 : v.age * 9, 'YXZ'); }       // (it rolls over as it folds its wings, and comes down beak first)
    if (v.spin) v.spin.rotation.x += dt * 26; if (v.spinY) v.spinY.rotation.y += dt * 34; if (v.flap) { v.fp = (v.fp || 0) + dt * 26; craneFlap(v.flap, Math.sin(v.fp)); } if (v.cor) v.cor.material.rotation -= dt * 7;
    if (v.chain) { const s = p.src; v.chain.visible = vis; chainSet(v.chain, s.x * S3 + Math.cos(p.ang) * 0.4, s.y * S3 + Math.sin(p.ang) * 0.4, px, pz, 0.95, v.look === 'hook' ? 0.15 : 0.19); }
    if (!vis || !nearCam(p.x, p.y, 200)) continue; if (v.orb) v.orb.material.rotation -= dt * 9;
    if (v.mot) { v.ma += dt; const st = V.q === 0 ? 0.05 : 0.028; while (v.ma > st) { v.ma -= st; const bk = p.speed * S3 * v.ma; motifTrail(v, px - Math.cos(p.ang) * bk, y, pz - Math.sin(p.ang) * bk, v.c); } }
    if (v.ts) FX.add.emit(px + (Math.random() - .5) * 0.08, y + (Math.random() - .5) * 0.08, pz + (Math.random() - .5) * 0.08, 0, 0, 0, 0.26, v.ts, 0.02, v.c, 0.8, 0, 0);
    if (v.leaf && Math.random() < dt * 34) FX.alpha.emit(px, y, pz, (Math.random() - .5) * 1.2, 0.2 + Math.random() * 0.7, (Math.random() - .5) * 1.2, 0.5, 0.1, 0.04, v.leaf === 2 ? (Math.random() < 0.6 ? v.c : '#ffffff') : Math.random() < 0.5 ? '#6f9a3a' : '#c9d86a', 0.9, 3, 1);
    if (v.buzz && Math.random() < dt * 70) { const q = Math.random() * TAU, d = 0.12 + Math.random() * 0.34, sx = -Math.sin(p.ang), sz = Math.cos(p.ang); FX.add.emit(px + sx * Math.cos(q) * d, y + Math.sin(q) * d, pz + sz * Math.cos(q) * d, sx * (Math.random() - .5) * 3, (Math.random() - .5) * 3, sz * (Math.random() - .5) * 3, 0.22 + Math.random() * 0.16, 0.085, 0.02, Math.random() < 0.3 ? '#ffffff' : v.c, 0.95, 0, 2); }       // stragglers
    if (v.roots) { v.rd += p.speed * dt * S3; while (v.rd >= 0.6) { v.rd -= 0.6; gRootClump(px - Math.cos(p.ang) * v.rd, pz - Math.sin(p.ang) * v.rd, v.roots, v.c, 0.8 + Math.random() * 0.4); } if (Math.random() < dt * 30) FX.alpha.emit(px, 0.1, pz, (Math.random() - .5) * 1.2, 1 + Math.random(), (Math.random() - .5) * 1.2, 0.4, 0.12, 0.05, v.roots, 0.9, 9, 0.5); }       // Golgoth's roots, up out of the ground behind the head of them, and the earth thrown up over it
    if (v.wob) { v.age = (v.age || 0) + dt; const s = v.wob * Math.min(1, v.age / 0.25), q = 0.07 * Math.sin(v.age * 8); v.bub.scale.set(s * (1 + q), s * (1 - q), 1); v.bub.position.y = 0.06 * Math.sin(v.age * 4); if (Math.random() < dt * 14) FX.add.emit(px + (Math.random() - .5) * v.wob * 0.7, y - 0.3, pz + (Math.random() - .5) * v.wob * 0.7, 0, 0.7, 0, 0.6, 0.09, 0.03, lite(v.c, 0.4), 0.9, 0, 0); }       // (a bubble wobbles)
    if (v.wet) { v.age = (v.age || 0) + dt; const s = Math.min(1, 0.35 + v.age * 4); v.m.scale.set(1, s, s); v.acc += dt; while (v.acc > 0.016) { v.acc -= 0.016; const o = (Math.random() * 2 - 1) * v.wet * s, ca = Math.cos(p.ang), sa = Math.sin(p.ang), bx = px - sa * o - ca * 0.2, bz = pz + ca * o - sa * 0.2; FX.alpha.emit(bx, 0.3 + Math.random() * 0.6, bz, ca * 1.6 + (Math.random() - .5), 1 + Math.random() * 1.4, sa * 1.6 + (Math.random() - .5), 0.4, 0.13, 0.04, Math.random() < 0.5 ? '#ffffff' : lite(v.c, 0.5), 0.85, 8, 0.3); if (Math.random() < 0.3) FX.alpha.emit(bx - ca * 0.5, 0.07, bz - sa * 0.5, 0, 0, 0, 0.7, 0.3, 0.55, lite(v.c, 0.35), 0.3, 0, 0); } }       // (a wave throws spray off its lip and leaves the ground wet)
    if (v.ember && Math.random() < dt * 30 * v.ember) FX.add.emit(px, y, pz, (Math.random() - .5) * 1.6, 0.2 + Math.random() * 1.0, (Math.random() - .5) * 1.6, 0.4, 0.11, 0.02, Math.random() < 0.3 ? '#ffffff' : v.c, 0.95, 3, 1);       // embers off Vance's shot
    if (v.zarc) { if (v.lx != null && FX.list.length < 165) bolt3(v.lx, v.ly, v.lz, px, y, pz, Math.random() < 0.5 ? v.zap[0] : v.zap[1], 0.07 * v.zap[2], 0.3, 0.4, 3); v.lx = px; v.ly = y; v.lz = pz; }       // (Arcing Discharge leaves its path behind it in lightning)
    if (v.zap && Math.random() < dt * 16 * v.zap[2] && FX.list.length < 150) { const q = Math.random() * TAU, d = (0.25 + Math.random() * 0.4) * v.zap[2]; bolt3(px, y, pz, px + Math.cos(q) * d, y + (Math.random() - .5) * d * 1.4, pz + Math.sin(q) * d, Math.random() < 0.55 ? v.zap[0] : v.zap[1], 0.022 * v.zap[2], 0.1, 0.4, 3); }       // arcs leaping off Zarek's bolts
    if (v.dust && Math.random() < dt * 40) FX.add.emit(px, y, pz, (Math.random() - .5) * 1.4, 0.3 + Math.random() * 0.8, (Math.random() - .5) * 1.4, 0.5, 0.13, 0.02, Math.random() < 0.4 ? STAR2 : '#ffffff', 0.95, 0.6, 1);
    if (v.rings) { v.acc += dt; if (v.acc >= v.rings) { v.acc = 0; vring3(px, y, pz, p.ang, 0.1, 0.5, 0.3, v.c, 0.7); } }
  }
  for (let i = FX.pv.length - 1; i >= 0; i--) { const v = FX.pv[i]; if (v.tick !== tick) { if (v.zhit && v.m.visible) zkDartHit(v.m.position, v.zhit[0], v.zhit[1]); projDrop(v); FX.pv[i] = FX.pv[FX.pv.length - 1]; FX.pv.pop(); } }
}

/* ---------- area telegraphs and zones ---------- */
/* a pane of stained glass, arched: cells of Caelen's five colours between dark leads, in a gold frame (his mirrors are four of these) */
function paneTex() {
  return canvasTex(128, 192, g => {
    const arch = () => { g.beginPath(); g.moveTo(10, 186); g.lineTo(10, 68); g.arc(64, 68, 54, Math.PI, 0); g.lineTo(118, 186); g.closePath(); };
    g.save(); arch(); g.clip();
    const cell = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); g.stroke(); };
    g.strokeStyle = '#141a2e'; g.lineWidth = 4; g.lineJoin = 'round'; g.globalAlpha = 0.94;
    const xs = [10, 46, 82, 118], ys = [186, 148, 108, 68];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) cell(GLASS_D[(i * 2 + j * 3 + 1) % 5], [[xs[i], ys[j]], [xs[i + 1], ys[j]], [xs[i + 1], ys[j + 1]], [xs[i], ys[j + 1]]]);
    for (let i = 0; i < 5; i++) { const a0 = Math.PI + i * Math.PI / 5, a1 = a0 + Math.PI / 5; cell(GLASS_D[(i + 2) % 5], [[64, 68], [64 + Math.cos(a0) * 60, 68 + Math.sin(a0) * 60], [64 + Math.cos(a1) * 60, 68 + Math.sin(a1) * 60]]); }
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(64, 68, 13, 0, TAU); g.fill(); g.stroke();
    g.globalAlpha = 0.5; g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(18, 180); g.lineTo(40, 180); g.lineTo(104, 30); g.lineTo(82, 22); g.closePath(); g.fill();       // (a streak of light across it)
    g.restore(); g.globalAlpha = 1; g.strokeStyle = '#e6c46a'; g.lineWidth = 7; arch(); g.stroke();
  });
}
/* Splinters of glass as things, not lights (a light is lost on bright ground): n slivers in his colours. With o.r they go round a
   middle and in, rising (the storm); without, they are thrown from a point, along o.ang within o.fan, and fall. */
function glassBits(x, y, z, n, dur, o) {
  const g = new THREE.Group(), P = [], R = o.r || 0; g.position.set(x, 0, z);
  for (let i = 0; i < n; i++) {
    const m = shared(new THREE.Mesh(FG.oct, glowMat(i % 4 === 3 ? '#ffffff' : GLASS_D[i % 5]))), s = (o.s || 1) * (0.55 + Math.random() * 0.8), p = { m, s, tx: Math.random() * 6, tz: Math.random() * 6, a: Math.random() * TAU, r: 0, y: 0, w: 0, vx: 0, vy: 0, vz: 0 };
    if (R) { p.r = R * (0.2 + Math.random() * 0.85); p.y = 0.25 + Math.random() * 1.9; p.w = 5 + Math.random() * 5; }
    else { const q = (o.ang || 0) + (Math.random() - 0.5) * (o.fan == null ? 1.3 : o.fan), sp = (o.sp || 4) * (0.5 + Math.random() * 0.8); p.vx = Math.cos(q) * sp; p.vz = Math.sin(q) * sp; p.vy = 1.5 + Math.random() * 2.5; p.y = y + (Math.random() - 0.5) * 0.5; }
    g.add(m); P.push(p);
  }
  fxAdd(g, dur, k => { const t = k * dur, sh = Math.max(0.001, k < 0.1 ? k / 0.1 : k > 0.7 ? (1 - k) / 0.3 : 1);
    for (const p of P) {
      if (R) { const rr = p.r * (1 - 0.72 * k * k), a = p.a + p.w * k * (1.25 - 0.5 * k); p.m.position.set(Math.cos(a) * rr, p.y + Math.sin(k * 6 + p.a) * 0.15 + k * 0.5, Math.sin(a) * rr); }
      else p.m.position.set(p.vx * t, Math.max(0.05, p.y + p.vy * t - 6 * t * t), p.vz * t);
      p.m.rotation.set(p.tx + t * 9, p.a + t * 3, p.tz + t * 7); p.m.scale.set(0.07 * p.s * sh, 0.26 * p.s * sh, 0.03 * p.s * sh);
    } });
}
/* Sari's sand and brass. SAND_W: the pale of it; STASIS_C: the violet of time held still. A cog as a thing (gearGeo, gearObj: a
   wheel of ten teeth lying flat, a darker wheel within it, a light at its hub); small cogs thrown from a point (cogBits); her two
   signs, drawn once each: a toothed ring (cogTex) and a clock's face (clockTex); and the great hourglass (hourglassObj). */
const SAND_W = '#fff6d8', STASIS_C = '#8f6bff';
function gearGeo() {
  if (FG.gear) return FG.gear; const s = new THREE.Shape(), n = 10;
  for (let i = 0; i < n; i++) { const a0 = i / n * TAU, w = TAU / n; [[a0, 0.78], [a0 + w * 0.16, 1], [a0 + w * 0.5, 1], [a0 + w * 0.66, 0.78]].forEach(([a, r], j) => { const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i === 0 && j === 0) s.moveTo(x, y); else s.lineTo(x, y); }); }
  s.closePath(); { const h = new THREE.Path(); h.absarc(0, 0, 0.36, 0, TAU, true); s.holes.push(h); }
  return FG.gear = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -0.11).rotateX(HP2);
}
function gearObj(c, r) {
  const g = new THREE.Group(), geo = gearGeo(), a = shared(new THREE.Mesh(geo, glowMat(c))), b = shared(new THREE.Mesh(geo, glowMat(shade(c, -0.4)))), h = shared(new THREE.Mesh(FG.oct, glowMat(SAND_W)));
  a.scale.set(r, r, r); b.scale.set(r * 0.68, r * 1.45, r * 0.68); b.rotation.y = 0.3; h.scale.set(r * 0.26, r * 0.3, r * 0.26); g.add(a); g.add(b); g.add(h); return g;
}
function cogBits(x, y, z, n, dur, c, sp) {
  const g = new THREE.Group(), P = []; g.position.set(x, 0, z);
  for (let i = 0; i < n; i++) { const m = gearObj(i % 3 === 2 ? SAND_W : c, 0.07 + Math.random() * 0.07), q = Math.random() * TAU, s = (sp || 3.2) * (0.5 + Math.random() * 0.8); g.add(m); P.push({ m, vx: Math.cos(q) * s, vz: Math.sin(q) * s, vy: 2 + Math.random() * 2.5, y: y + (Math.random() - .5) * 0.4, tx: Math.random() * 6, tz: Math.random() * 6 }); }
  fxAdd(g, dur, k => { const t = k * dur, sh = Math.max(0.001, k > 0.7 ? (1 - k) / 0.3 : 1); for (const p of P) { p.m.position.set(p.vx * t, Math.max(0.06, p.y + p.vy * t - 6 * t * t), p.vz * t); p.m.rotation.set(p.tx + t * 8, t * 5, p.tz + t * 6); p.m.scale.setScalar(sh); } });
}
function cogTex() {
  return canvasTex(256, 256, g => { g.translate(128, 128); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; const n = 16, r0 = 98, r1 = 120;
    g.beginPath(); for (let i = 0; i < n; i++) { const a0 = i / n * TAU, w = TAU / n; for (const [a, r] of [[a0, r0], [a0 + w * 0.18, r1], [a0 + w * 0.5, r1], [a0 + w * 0.68, r0]]) g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
    g.moveTo(80, 0); g.arc(0, 0, 80, 0, TAU, true); g.fill('evenodd');
    g.lineWidth = 5; g.globalAlpha = 0.7; g.beginPath(); g.arc(0, 0, 62, 0, TAU); g.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * 20, Math.sin(a) * 20); g.lineTo(Math.cos(a) * 62, Math.sin(a) * 62); g.stroke(); } g.beginPath(); g.arc(0, 0, 20, 0, TAU); g.stroke(); });
}
function clockTex() {
  return canvasTex(256, 256, g => { g.translate(128, 128); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round';
    g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 116, 0, TAU); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 101, 0, TAU); g.stroke();
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, big = i % 5 === 0, q = i % 15 === 0, r = q ? 70 : big ? 82 : 91; g.lineWidth = q ? 9 : big ? 5 : 2; g.globalAlpha = big ? 1 : 0.6; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * 97, Math.sin(a) * 97); g.stroke(); }
    g.globalAlpha = 1; g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fill(); });
}
function hourglassObj(c, s) {
  const g = new THREE.Group(), cap = FG.hgCap || (FG.hgCap = new THREE.CylinderGeometry(1, 1, 1, 12)), cone = FG.hgCone || (FG.hgCone = new THREE.ConeGeometry(1, 1, 12, 1)), brass = glowMat('#c9963a'), dark = glowMat('#8a6420');
  const glass = new THREE.MeshBasicMaterial({ color: lin('#dff3ff'), transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false });
  const add = (geo, mat, sx, sy, sz, y, rx) => { const m = new THREE.Mesh(geo, mat); if (mat !== glass) shared(m); m.scale.set(sx * s, sy * s, sz * s); m.position.y = y * s; if (rx) m.rotation.x = rx; g.add(m); return m; };
  for (const k of [-1, 1]) { add(cap, brass, 0.34, 0.07, 0.34, k * 0.5); add(cap, dark, 0.28, 0.05, 0.28, k * 0.44); }
  for (let i = 0; i < 3; i++) { const a = i * 2.0944 + 0.5, m = add(cap, brass, 0.03, 0.94, 0.03, 0); m.position.x = Math.cos(a) * 0.29 * s; m.position.z = Math.sin(a) * 0.29 * s; }
  add(cone, glowMat(c), 0.2, 0.2, 0.2, -0.33); add(cone, glowMat(c), 0.13, 0.15, 0.13, 0.14, Math.PI); add(cap, glowMat(SAND_W), 0.012, 0.3, 0.012, -0.1);       // the sand: a heap below, what is left above, and the thread of it falling
  add(cone, glass, 0.26, 0.42, 0.26, 0.22, Math.PI).renderOrder = 4; add(cone, glass, 0.26, 0.42, 0.26, -0.22).renderOrder = 4;
  { const h = shared(halo(c, 1.7 * s, 0.6)); g.add(h); }
  return g;
}
/* Hana's paper. PAPER_R, PAPER_G, PAPER_W: its crimson, its gold and its white. A crane as a thing (craneObj: the body and two
   wings of craneGeo, lit from within; craneFlap beats them); a sheet (sheetGeo: a square folded once across); paper thrown from a
   point (paperBurst: cranes and sheets, tumbling and sinking; ang and spread: thrown that way rather than all round; up: 1 for
   paper that drifts up rather than out); and the folded square that marks where her furthest crane is (foldTex). */
const PAPER_R = '#ff5a4a', PAPER_G = '#ffcf5a', PAPER_W = '#fff1dc';
const _paperM = {};
function paperMat(c) { return _paperM[c] || (_paperM[c] = new THREE.MeshBasicMaterial({ color: lin(c), side: THREE.DoubleSide, toneMapped: false })); }
function sheetGeo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0.35, 1, -1, 0, -1, 1, 0.35, 1, -1, 0.35, 1, -1, 0, -1, -1, 0.35, 1, -1.2, 0.9, 0], 3)); return g; }
function craneObj(c, s) {
  const G3 = FG.crane || (FG.crane = [craneGeo(1, 0), craneGeo(1, 1), craneGeo(1, -1)]), g = new THREE.Group(), body = shared(new THREE.Mesh(G3[0], paperMat(c))), wm = paperMat(shade(c, 0.4));
  g.add(body); const W = [];
  for (const k of [1, -1]) { const pv = new THREE.Group(), m = shared(new THREE.Mesh(G3[k > 0 ? 1 : 2], wm)); pv.position.set(k * 0.1, 0.1, 0); pv.add(m); g.add(pv); W.push(pv); }
  g.scale.setScalar(s); g.userData.w = W; return g;
}
function craneFlap(g, u) { const W = g.userData.w; if (!W) return; const a = 0.25 + u * 0.55; W[0].rotation.z = a; W[1].rotation.z = -a; }
/* Petals: small leaves of colour flung from a point, that tumble, drift sideways as they go and settle (up: lifted first). The
   Nightbloom's, in the orchard's pink and the pale of her trim. */
const BLOOM_P = '#ff8fd6', BLOOM_L = '#f6e4ff', BLOOM_V = '#b44cff', BLOOM_G = '#5fe8d0';
function petals3(x, y, z, n, dur, c, c2, sp, up) {
  const P = [], geo = FG.petal || (FG.petal = new THREE.CircleGeometry(1, 7).scale(0.6, 1, 1)), g = new THREE.InstancedMesh(geo, GX.mat.petals || (GX.mat.petals = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false })), n), c1 = lin(c), cb = lin(c2); g.position.set(x, 0, z); g.renderOrder = 4; g.frustumCulled = false; shared(g);       // (all of them one thing to draw)
  for (let i = 0; i < n; i++) { const q = Math.random() * TAU, s = (sp || 2.6) * (0.3 + Math.random() * 0.8); g.setColorAt(i, i % 3 ? c1 : cb);
    P.push({ s0: 0.1 + Math.random() * 0.1, vx: Math.cos(q) * s, vz: Math.sin(q) * s, vy: up ? 1.3 + Math.random() * 1.8 : 0.4 + Math.random() * 1.7, y: y + (Math.random() - .5) * 0.5, tx: Math.random() * 6, tz: Math.random() * 6, ph: Math.random() * 6 }); }
  fxAdd(g, dur, k => { const t = k * dur, sh = Math.max(0.001, k > 0.6 ? (1 - k) / 0.4 : Math.min(1, k * 8)), dr = 1 - 0.5 * k;
    P.forEach((p, i) => { _P3.set(p.vx * t * dr + Math.sin(t * 3 + p.ph) * 0.14, Math.max(0.05, p.y + p.vy * t - (up ? 0.6 : 1.5) * t * t), p.vz * t * dr + Math.cos(t * 2.6 + p.ph) * 0.14); _E3.set(p.tx + t * 5, t * 3, p.tz + t * 4); _Q4.setFromEuler(_E3); _S3v.setScalar(p.s0 * sh); g.setMatrixAt(i, _M4.compose(_P3, _Q4, _S3v)); }); g.instanceMatrix.needsUpdate = true; });
}
function blossom3(x, y, z, size, dur) {       // a blossom of five petals that opens toward whoever is looking, turns a little and closes
  const g = new THREE.Group(), geo = FG.petal || (FG.petal = new THREE.CircleGeometry(1, 7).scale(0.6, 1, 1)); g.position.set(x, y, z); g.renderOrder = 5;
  for (let i = 0; i < 5; i++) { const m = shared(new THREE.Mesh(geo, paperMat(i % 2 ? BLOOM_P : '#ffb3e4'))), a = i / 5 * TAU; m.position.set(Math.sin(a) * 0.62, Math.cos(a) * 0.62, 0); m.rotation.z = -a; m.scale.setScalar(0.62); g.add(m); }
  { const m = shared(new THREE.Mesh(geo, paperMat('#fff0b8'))); m.scale.set(0.42, 0.25, 1); m.position.z = 0.01; g.add(m); }
  const r0 = Math.random() * TAU; fxAdd(g, dur, k => { const s = size * (k < 0.25 ? k / 0.25 : k > 0.7 ? Math.max(0.001, (1 - k) / 0.3) : 1); g.scale.setScalar(Math.max(0.001, s)); g.quaternion.copy(GX.cam.quaternion); g.rotateZ(r0 + k * 1.2); });
}
function paperBurst(x, y, z, n, dur, c, c2, sp, ang, spread, up) {
  const g = new THREE.Group(), P = []; g.position.set(x, 0, z);
  for (let i = 0; i < n; i++) { const cr = i % 3 === 0, col = i % 2 ? c2 : c, m = cr ? craneObj(col, 0.13 + Math.random() * 0.1) : shared(new THREE.Mesh(FG.sheet || (FG.sheet = sheetGeo()), paperMat(col)));
    const s0 = cr ? m.scale.x : 0.07 + Math.random() * 0.09, q = spread ? ang + (Math.random() - .5) * spread * 2 : Math.random() * TAU, s = (sp || 3.2) * (0.35 + Math.random() * 0.75);
    g.add(m); P.push({ m, cr, s0, vx: Math.cos(q) * s * (up ? 0.3 : 1), vz: Math.sin(q) * s * (up ? 0.3 : 1), vy: up ? 1.5 + Math.random() * 2 : 0.6 + Math.random() * 2.2, y: y + (Math.random() - .5) * 0.5, tx: Math.random() * 6, tz: Math.random() * 6, ry: -q + HP2, ph: Math.random() * 6 }); }
  fxAdd(g, dur, k => { const t = k * dur, sh = Math.max(0.001, k > 0.65 ? (1 - k) / 0.35 : Math.min(1, k * 8)), dr = 1 - 0.45 * k;
    for (const p of P) { p.m.position.set(p.vx * t * dr, Math.max(0.06, p.y + p.vy * t - (up ? 0.4 : 2.4) * t * t), p.vz * t * dr); p.m.scale.setScalar(p.s0 * sh);
      if (p.cr) { p.m.rotation.y = p.ry; craneFlap(p.m, Math.sin(t * 16 + p.ph)); } else p.m.rotation.set(p.tx + t * 9, t * 4, p.tz + t * 7); } });
}
function foldTex() {
  return canvasTex(128, 128, g => { g.translate(64, 64); g.strokeStyle = '#fff'; g.lineWidth = 4; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(0, -54); g.lineTo(54, 0); g.lineTo(0, 54); g.lineTo(-54, 0); g.closePath(); g.stroke();
    g.lineWidth = 2; g.globalAlpha = 0.7; g.beginPath(); g.moveTo(0, -54); g.lineTo(0, 54); g.moveTo(-54, 0); g.lineTo(54, 0); g.moveTo(-27, -27); g.lineTo(27, 27); g.moveTo(27, -27); g.lineTo(-27, 27); g.stroke(); });
}
const TORNADO_H = 5.2;       // how tall the whirlwind of Cyclone Crash stands
function areaColor(a) { const s = a.src; return a.ci != null && s && s.kind === 'hero' ? skinColor(s.key, s.skin, a.cx && a.cx.st ? 0 : a.ci) : a.c || '#ffffff'; }
function areaView(a) {
  const g = new THREE.Group(), c = richOf(a.src && a.src.key ? a.src : null, areaColor(a)), hostile = V.team >= 0 && a.team !== V.team, rimC = hostile ? '#ff5a5a' : c, r = (a.r || 100) * S3;
  const v = { m: g, a, acc: 0, c }, put = (geo, hex, op, y, o) => {       // (its edge is a painted ring of light, and a circle in it the one of whoever cast it)
    if (geo === FG.ringThin && !(o && (o.blending || o.map))) { geo = FG.ringTP; o = Object.assign({}, o, { map: GX.tex.waveT }); } else if (o && o.map === GX.tex.rune && a.src && SEAL[a.src.key]) o = Object.assign({}, o, { map: sealTex(a.src.key) });
    if (hex === '#ffffff' && !(o && o.blending)) hex = lite(c, 0.45); const m = flat(geo, hex, op, 0, y, 0, o); g.add(m); return m; };
  if (a.type === 'prop' && a.look === 'cranemark') {       // where Hana's furthest crane is: the place her second cast takes her to. A thin ring with a folded square in it, turning, and a small crane over it (fainter for the other side)
    v.dim = hostile ? 0.4 : 1; v.rim = put(FG.ringThin, c, 0.9, 0.06); v.rim.scale.set(0.62, 1, 0.62);
    v.sq = put(FG.plane, c, 0.35, 0.058, { map: GX.tex.fold || (GX.tex.fold = foldTex()) }); v.sq.scale.set(1.25, 1, 1.25);
    v.cr = craneObj(c, 0.2); v.cr.position.y = 0.75; g.add(v.cr); v.gl = shared(halo(c, 0.9, 0.5)); v.gl.position.y = 0.75; g.add(v.gl);
    FX.group.add(g); return v;
  }
  if (a.look === 'pstorm') {       // Paper Storm: a ring on the ground at its edge, arcs of crimson and gold going round at the height of a man, and sheets of paper and cranes carried round in it
    v.under = put(FG.disc, '#200a0c', 0.16, 0.05, { blending: THREE.NormalBlending }); v.under.scale.set(r, 1, r);
    v.dec = put(FG.plane, c, 0.3, 0.058, { map: GX.tex.swirl }); v.dec.scale.set(r * 2.05, 1, r * 2.05);
    v.rim2 = put(FG.ring, hostile ? '#c92a2a' : PAPER_R, 0.45, 0.06, { blending: THREE.NormalBlending }); v.rim2.scale.set(r * 1.01, 1, r * 1.01); v.rim = put(FG.ringThin, rimC, 0.9, 0.066); v.rim.scale.set(r, 1, r);
    v.rings = []; for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(arcGeo((i % 2 ? 0.95 : 0.89) * 0.62, 1.05, i * 1.05, 1.7, 28, 1), fxMat(i % 3 === 0 ? PAPER_G : i % 3 === 1 ? PAPER_R : lite(c, 0.35), 0.5, { map: GX.tex.swipe })); q.userData.ownGeo = 1; const k = r * (1 - (i >> 1) * 0.06); q.scale.set(k, 1, k); q.position.y = 0.3 + i * 0.32; g.add(q); v.rings.push(q); }
    v.bits = []; const n = V.q < 1 ? 8 : 16;
    for (let i = 0; i < n; i++) { const cr = i % 4 === 0, col = i % 3 === 0 ? PAPER_G : i % 3 === 1 ? PAPER_R : PAPER_W, m = cr ? craneObj(col, 0.16 + (i % 3) * 0.03) : shared(new THREE.Mesh(FG.sheet || (FG.sheet = sheetGeo()), paperMat(col)));
      if (!cr) m.scale.setScalar(0.09 + (i % 4) * 0.028); g.add(m); v.bits.push({ m, cr, a: i * 2.4, d: 0.35 + ((i * 7) % 10) / 10 * 0.62, y: 0.35 + ((i * 3) % 8) / 8 * 1.9, w: 5.5 + (i % 5) * 0.9, tx: i * 1.3, tz: i * 0.7 }); }
    FX.group.add(g); return v;
  }
  if (a.look === 'patrol') {       // Skyward Patrol: a hawk wheeling high over the place, a faint line of sight from it to the ground, and round the ground it watches a ring with four sights on it
    const L = (a.src && a.src.look) || {}, lc = hostile ? '#ff6a5a' : c; v.dim = hostile ? 0.75 : 1; v.hw = hawkObj(L, 1.35, a.hk >= HK_N); v.hw.rotation.order = 'YXZ'; g.add(v.hw); v.gl = shared(halo('#ffd76a', 1.3, 0.35)); g.add(v.gl);
    v.fill = put(FG.disc, lc, 0, 0.055); v.fill.scale.set(r, 1, r); v.rim = put(FG.ringThin, lc, 0, 0.066, { blending: THREE.AdditiveBlending }); v.rim.scale.set(r, 1, r); v.rim2 = put(FG.ringThin, shade(lc, -0.35), 0, 0.064, { blending: THREE.NormalBlending }); v.rim2.scale.set(r * 0.985, 1, r * 0.985); v.dec = put(FG.plane, lc, 0, 0.06, { map: sealTex('sable') }); v.dec.scale.set(r * 1.1, 1, r * 1.1);       // (thin: a hawk's ground is wide, and stays for ten seconds)
    v.pips = []; for (let i = 0; i < 4; i++) { const m = put(FG.plane, lc, 0, 0.07, { map: GX.tex.star }); m.scale.set(1.0, 1, 1.0); v.pips.push(m); } v.beam = new THREE.Mesh(FG.cyl, fxMat(lc, 0, { map: GX.tex.rise })); v.beam.renderOrder = 4; g.add(v.beam); v.rp = 0; FX.group.add(g); return v;
  }
  if (a.look === 'wings') {       // the Brass Screen: two hawks (or the one) wing across wing, and between and about them a bowed wall of golden light, plated like feathers
    const L = (a.src && a.src.look) || {}, w = a.w * S3, R = w * 1.35, half = Math.asin(Math.min(1, w / R)), H = 1.75; g.rotation.y = -a.ang; v.hks = [];
    v.walls = [[1, 0.42, GX.tex.hex, c], [0.985, 0.5, GX.tex.band, lite(c, 0.35)]].map(([k, op, map, hex], i) => { const geo = new THREE.CylinderGeometry(R * k, R * k * 0.94, i ? H * 1.02 : H, 20, 1, true, HP2 - half, half * 2), m = new THREE.Mesh(geo, fxMat(hex, op, { map, side: THREE.DoubleSide })); m.userData.ownGeo = 1; m.userData.op = op; m.position.set(-R * Math.cos(half) - 0.05, H / 2, 0); m.renderOrder = 4 + i; g.add(m); return m; });
    for (let i = 0; i < a.n; i++) { const q = hawkObj(L, 1.75, false), k = a.n > 1 ? (i ? -1 : 1) : 0; q.rotation.order = 'YXZ'; q.position.set(0.12 + i * 0.06, 1.05 + i * 0.12, k * w * 0.42); q.rotation.set(-1.05, HP2, k * 0.28); g.add(q); v.hks.push(q); }
    v.line = put(FG.plane, hostile ? '#ff6a5a' : c, 0.8, 0.066, { map: GX.tex.band }); v.line.scale.set(0.5, 1, w * 2.1); v.gl = shared(halo(c, 3.0, 0.45)); v.gl.position.y = 1.0; g.add(v.gl); FX.group.add(g); return v;
  }
  if (a.look === 'spiral') {       // the Apex Spiral: six hawks climbing in a tightening ring over their quarry, the wind of them golden, their feathers coming down; her circle on the ground
    const L = (a.src && a.src.look) || {}; v.hks = []; for (let i = 0; i < 6; i++) { const q = hawkObj(L, 1.45, i >= HK_N); q.rotation.order = 'YXZ'; g.add(q); v.hks.push(q); }
    v.fill = put(FG.disc, c, 0.14, 0.055); v.fill.scale.set(r, 1, r); v.rim = put(FG.ringThin, rimC, 0.95, 0.066); v.rim.scale.set(r, 1, r); v.dec = put(FG.plane, c, 0, 0.06, { map: sealTex('sable') }); v.dec.scale.set(SRK_R * S3 * 2, 1, SRK_R * S3 * 2); v.dec2 = put(FG.plane, c, 0, 0.074, { map: GX.tex.swirl });
    v.rings = []; for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(arcGeo((i % 2 ? 0.95 : 0.86) * 0.7, 1.05, i * 1.05, 1.9, 26, 1), fxMat(i % 3 === 0 ? '#fff2c0' : c, 0.5, { map: GX.tex.swipe })); q.userData.ownGeo = 1; g.add(q); v.rings.push(q); }
    v.col = new THREE.Mesh(FG.cyl, fxMat(c, 0.2, { map: GX.tex.rise })); v.col.renderOrder = 4; g.add(v.col); v.rp = 0; FX.group.add(g); return v;
  }
  if (a.type === 'prop' && a.look === 'sand') {       // a sand remnant of Sari's: a toothed ring of sand on the ground, turning slowly, light pooled in it, and a small cog hanging over it (dimmer for the other side: it is no use to them)
    const tex = GX.tex.cog || (GX.tex.cog = cogTex()); v.dim = hostile ? 0.45 : 1;
    v.dec2 = put(FG.plane, shade(c, -0.3), 0.5, 0.055, { map: tex, blending: THREE.NormalBlending }); v.dec2.scale.set(1.75, 1, 1.75);       // (the same ring under it, darker and not a light: a light alone is lost on bright ground)
    v.dec = put(FG.plane, c, 0.7, 0.06, { map: tex }); v.dec.scale.set(1.75, 1, 1.75); v.pool = put(FG.plane, c, 0.3, 0.05, { map: GX.tex.glow }); v.pool.scale.set(1.5, 1, 1.5);
    v.cog = gearObj(c, 0.16); v.tilt = new THREE.Group(); v.tilt.rotation.z = 0.35; v.tilt.position.y = 0.7; v.tilt.add(v.cog); g.add(v.tilt); v.gl = shared(halo(c, 1.1, 0.6)); v.gl.position.y = 0.7; g.add(v.gl);
    FX.group.add(g); return v;
  }
  if (a.look === 'rift') {       // the mark of a Recall Rift: a clock's face on the ground where they stood, its hand going once round in the three seconds, a ring closing on it; a pale shape standing where they stood; and a thread of light to wherever they are now
    const tex = GX.tex.clock || (GX.tex.clock = clockTex()), col = hostile ? '#ff9a6a' : c; v.col = col;
    v.under = put(FG.disc, '#1a1206', 0.34, 0.052, { blending: THREE.NormalBlending }); v.under.scale.set(0.97, 1, 0.97);
    v.dec2 = put(FG.plane, shade(col, -0.3), 0.85, 0.058, { map: tex, blending: THREE.NormalBlending }); v.dec2.scale.set(1.94, 1, 1.94);       // (the face itself, as a thing; and its light over it)
    v.dec = put(FG.plane, col, 0.7, 0.06, { map: tex }); v.dec.scale.set(1.94, 1, 1.94); v.rim = put(FG.ringThin, '#ffffff', 0.8, 0.066);
    v.hg = new THREE.Group(); { const hm = flat(FG.plane, '#ffffff', 0.95, 0.37, 0.068, 0); hm.scale.set(0.74, 1, 0.06); v.hg.add(hm); v.hand = hm; } g.add(v.hg);
    v.ghost = new THREE.Group(); { const gm = fxMat(col, 0.3, { blending: THREE.NormalBlending, side: THREE.FrontSide }), b1 = new THREE.Mesh(FG.cyl, gm), b2 = new THREE.Mesh(FG.sphere, gm), b3 = shared(halo(col, 1.6, 0.5)); b1.scale.set(0.26, 1.25, 0.26); b1.position.y = 0.72; b2.scale.setScalar(0.3); b2.position.y = 1.62; b3.position.y = 1.1; v.ghost.add(b1); v.ghost.add(b2); v.ghost.add(b3); v.gm = gm; } g.add(v.ghost);
    v.line = new THREE.Mesh(FG.beam, fxMat(shade(col, -0.2), 0.7, { blending: THREE.NormalBlending })); v.line2 = new THREE.Mesh(FG.beam, fxMat('#ffffff', 0.85)); v.line.renderOrder = 4; v.line2.renderOrder = 5; v.line.visible = v.line2.visible = false; g.add(v.line); g.add(v.line2);
    FX.group.add(g); return v;
  }
  if (a.look === 'stasis') {       // the dome of Hourglass Stasis: a clock's face and a toothed ring on the ground under it, hardly turning; the dome itself, gold with violet within; the hourglass standing in the middle of it; cogs hanging in its air; and sand that does not fall
    const tex = GX.tex.clock || (GX.tex.clock = clockTex()), ct = GX.tex.cog || (GX.tex.cog = cogTex());
    v.under = put(FG.disc, '#241a05', 0.2, 0.05, { blending: THREE.NormalBlending }); v.under.scale.set(r, 1, r); v.fill = put(FG.disc, c, 0.1, 0.055); v.fill.scale.set(r, 1, r);
    v.dec = put(FG.plane, c, 0.5, 0.06, { map: tex }); v.dec.scale.set(r * 1.92, 1, r * 1.92); v.dec2 = put(FG.plane, '#ffffff', 0.3, 0.062, { map: ct }); v.dec2.scale.set(r * 1.15, 1, r * 1.15);
    v.rim2 = put(FG.ring, hostile ? '#c92a2a' : shade(c, -0.3), 0.5, 0.06, { blending: THREE.NormalBlending }); v.rim2.scale.set(r * 1.01, 1, r * 1.01); v.rim = put(FG.ringThin, rimC, 0.95, 0.066); v.rim.scale.set(r, 1, r);
    v.dome = new THREE.Mesh(FG.dome, fxMat(c, 0.13, { map: GX.tex.hex })); v.dome.renderOrder = 4; g.add(v.dome); v.dome2 = new THREE.Mesh(FG.dome, fxMat(STASIS_C, 0.07)); v.dome2.renderOrder = 4; g.add(v.dome2);
    v.hg = hourglassObj(c, 1.25); v.hgT = new THREE.Group(); v.hgT.rotation.x = -0.75; v.hgT.position.y = 0.95; v.hgT.add(v.hg); g.add(v.hgT);       // (laid back from the eye, which looks down on it: its side is what says what it is)
    v.cogs = []; for (let i = 0; i < (V.q < 1 ? 3 : 6); i++) { const q = gearObj(i % 2 ? SAND_W : c, 0.12 + (i % 3) * 0.05), a0 = i * 1.05 + 0.4, d = r * (0.38 + (i % 3) * 0.2); q.position.set(Math.cos(a0) * d, 0.9 + (i % 4) * 0.42, Math.sin(a0) * d); q.rotation.set(0.6 + i, 0, 0.4 * i); g.add(q); v.cogs.push(q); }
    FX.group.add(g); return v;
  }
  if (a.type === 'prop' && a.look === 'shard') {       // a shard of Caelen's glass: stood in the ground at a slant, turning a little, in one of his five colours (a.sc), a sliver of white light in it, and a ring to mark where it is
    const gc = GLASS_D[(a.sc | 0) % 5], m = shared(new THREE.Mesh(FG.oct, glowMat(gc))), m2 = shared(new THREE.Mesh(FG.oct, glowMat('#ffffff'))), gl = shared(halo(GLASS_C[(a.sc | 0) % 5], 1.1, 0.6)); m.scale.set(0.115, 0.42, 0.045); m2.scale.set(0.04, 0.45, 0.052); v.sh = new THREE.Group(); v.sh.add(m); v.sh.add(m2); v.sh.position.y = 0.36; v.sh.rotation.z = 0.35; g.add(v.sh); gl.position.y = 0.4; g.add(gl);
    v.pool = put(FG.plane, GLASS_C[(a.sc | 0) % 5], 0.4, 0.05, { map: GX.tex.glow }); v.pool.scale.set(0.8, 1, 0.8);
    v.ring = put(FG.ringThin, hostile ? '#ff5a5a' : GLASS_C[(a.sc | 0) % 5], 0.6, 0.06); v.ring.scale.set(0.24, 1, 0.24); g.rotation.y = -a.ang; FX.group.add(g); return v;
  }
  if (a.type === 'prop' && a.look === 'zspire') {       // a spire of Zarek's (Grounding Spire, or one of a Cataclysm's four): stood in the ground, its glass alight, a pool of its light under it, and (a Grounding Spire's) a faint ring as far as it feeds his circuit
    const L = (a.src && a.src.look) || {}; v.sp = a.brief ? zkRod(L, (L.bolt2 || '#ffd25a')) : zkSpire(L, c); g.add(v.sp.g); v.dim = hostile ? 0.5 : 1; v.b1 = L.bolt || c; v.b2 = L.bolt2 || '#ffd25a';
    v.pool = put(FG.plane, c, 0.5 * v.dim, 0.055, { map: GX.tex.glow }); v.pool.scale.set(2.2, 1, 2.2);
    v.ring = put(FG.ringThin, hostile ? '#ff8a6a' : c, 0.3 * v.dim, 0.062); { const rr = a.brief ? 0.55 : ZW_AMP_R * S3; v.ring.scale.set(rr, 1, rr); }
    FX.group.add(g); return v;
  }
  if (a.look === 'ztether') {       // Zarek's Voltage Tether: his two brass rods, three beams of lightning between them at the height of a knee, a waist and a chest (laid out afresh every few hundredths of a second), and a seam of light on the ground under them
    const L = (a.src && a.src.look) || {}; v.rods = [zkRod(L, c), zkRod(L, c)]; for (const q of v.rods) g.add(q.g); v.b1 = L.bolt || '#7fe6ff';
    v.zz = [0, 1, 2].map(i => zkZig(g, 8, i === 1 ? v.b1 : c, 0.95)); v.line = put(FG.plane, hostile ? '#ff5a5a' : c, 0, 0.06, { map: GX.tex.band }); v.acc = 9;
    v.glo = [0, 1, 2, 3, 4, 5].map(i => { const q = shared(halo(i % 2 ? v.b1 : c, 1.4, 0.6)); g.add(q); return q; });       // (its light along it, to be seen on bright ground)
    FX.group.add(g); return v;
  }
  if (a.type === 'prop' && a.look === 'spore') {       // a pod of Golgoth's (Decomposition): a swollen sac of spores, alight, on a mound of rot with a few of his caps about it, and a ring as far out as it does him good (all fainter to the other side)
    const L = (a.src && a.src.look) || {}, sp = L.spore || '#9dff5a', cp = L.cap || c, bk = L.bark || '#66503a', pod = v.pod = new THREE.Group();
    const mound = new THREE.Mesh(FG.sphere, brushFx(shade(bk, -0.1), FX_WOOD)); mound.scale.set(0.3, 0.1, 0.3); mound.position.y = 0.02; pod.add(mound);
    v.sac = new THREE.Mesh(FG.sphere, fxMat(sp, 0.55)); v.sac.scale.set(0.2, 0.24, 0.2); v.sac.position.y = 0.24; pod.add(v.sac);
    const core = shared(new THREE.Mesh(FG.sphere, glowMat(lite(sp, 0.4)))); core.scale.setScalar(0.1); core.position.y = 0.24; pod.add(core);
    for (let i = 0; i < 3; i++) { const q = i / 3 * TAU + 0.5, st = shared(new THREE.Mesh(FG.oct, glowMat('#e6dab4'))), cap = shared(new THREE.Mesh(FG.sphere, glowMat(cp))); st.scale.set(0.02, 0.09, 0.02); st.position.set(Math.cos(q) * 0.24, 0.09, Math.sin(q) * 0.24); cap.scale.set(0.07, 0.035, 0.07); cap.position.set(Math.cos(q) * 0.24, 0.17, Math.sin(q) * 0.24); pod.add(st); pod.add(cap); }
    v.gl = shared(halo(sp, 1.3, 0.7)); v.gl.position.y = 0.26; pod.add(v.gl); g.add(pod); v.sp = sp; v.dim = hostile ? 0.45 : 1;
    v.pool = put(FG.plane, sp, 0.3 * v.dim, 0.055, { map: GX.tex.glow }); v.pool.scale.set(1.4, 1, 1.4);
    v.ring = put(FG.ringThin, hostile ? '#ff8a6a' : sp, 0.3 * v.dim, 0.062); v.ring.scale.set(DC_R * S3, 1, DC_R * S3);
    FX.group.add(g); return v;
  }
  if (a.type === 'prop') {       // a ring blade hanging in the air where it stopped, turning slowly, waiting to be called back
    const star = a.src && a.src.kind === 'hero' && SKINS[a.src.key][a.src.skin].fx === 'C', tilt = new THREE.Group(), k = star ? starProp(c) : chakram(c, 0.21), gl = shared(halo(c, star ? 1.5 : 1.0, 0.8)); v.star = star;
    tilt.rotation.z = 0.32; tilt.position.y = 0.6; tilt.add(k); g.add(tilt); gl.position.y = 0.6; g.add(gl); v.spinY = k; v.tilt = tilt;
    v.ring = put(FG.ringThin, rimC, 0.8, 0.06); v.ring.scale.set(0.3, 1, 0.3); g.rotation.y = -a.ang; FX.group.add(g); return v;
  }
  if (a.type === 'trap') {       // an Eclipse Sigil (Kiri's ward): a small dark sun hanging over a rune that turns on the ground; its owner's side sees the reach, the other side barely sees it at all
    const op = hostile ? 0.16 : 1;
    v.slip = new THREE.Group(); v.slip.position.y = 0.6; g.add(v.slip);
    const cor = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.corona, color: lin(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op, toneMapped: false })), moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: GX.tex.moon, color: 0x000000, depthWrite: false, transparent: true, opacity: op, toneMapped: false }));
    cor.scale.set(0.75, 0.75, 1); moon.scale.set(0.34, 0.34, 1); cor.renderOrder = 5; moon.renderOrder = 6; v.slip.add(cor); v.slip.add(moon); v.cor = cor;
    const dot = new THREE.Mesh(FG.oct, fxMat(c, 0.9 * op)); dot.scale.set(0.035, 0.035, 0.035); dot.position.set(0.24, 0, 0); v.slip.add(dot); v.dot = dot;
    v.rune = put(FG.plane, c, 0.5 * op, 0.065, { map: GX.tex.rune }); v.rune.scale.set(1.1, 1, 1.1);
    v.ring = put(FG.ringThin, c, hostile ? 0 : 0.5, 0.06); v.ring.scale.set(r, 1, r); v.op = op; if (!hostile) { v.gl = shared(halo(c, 0.9, 0.5)); v.gl.position.y = 0.6; g.add(v.gl); }
    FX.group.add(g); return v;
  }
  if (a.look === 'mirrors') {       // Caelen's row of mirrors: four arched panes of stained glass standing in the air along it (turned to the eye, so that they are seen whichever way the row runs), a line of light on the ground under them, and (laid out each frame) the beams his glass throws to them
    const tex = GX.tex.pane || (GX.tex.pane = paneTex()), pg = FG.pane || (FG.pane = new THREE.PlaneGeometry(1, 1)); v.panes = []; v.beams = [];
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(pg, fxMat('#ffffff', 0.95, { map: tex, blending: THREE.NormalBlending })), gl = shared(halo(GLASS_C[(i + 1) % 5], 2.0, 0.5)); m.renderOrder = 4; g.add(gl); g.add(m); v.panes.push([m, gl]); }
    for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(FG.beam, fxMat(GLASS_D[i % 5], 0.5, { blending: THREE.NormalBlending })), m2 = new THREE.Mesh(FG.beam, fxMat('#ffffff', 0.95)); m.visible = m2.visible = false; m.renderOrder = 4; m2.renderOrder = 5; g.add(m); g.add(m2); v.beams.push([m, m2]); }       // (each beam: a colour of his glass about a line of white light)
    v.line = put(FG.plane, c, 0.5, 0.06, { map: GX.tex.band }); FX.group.add(g); return v;
  }
  if (a.look === 'scorch') {       // the path a Siege Blast on a full gauge leaves: the ground burnt black along it, a seam of molten fire down its middle and an edge down either side (laid out each frame: it is paid out behind the blast as it goes)
    v.deep = shade(c, -0.3); v.char = put(FG.plane, '#000000', 0, 0.0565, { map: GX.tex.band, blending: THREE.NormalBlending }); v.char.renderOrder = 2; v.lava = put(FG.plane, shade(c, -0.08), 0, 0.058, { map: GX.tex.band, blending: THREE.NormalBlending }); v.lava.renderOrder = 2;
    v.band = put(FG.plane, c, 0, 0.06, { map: GX.tex.band }); v.core = put(FG.plane, lite(c, 0.6), 0, 0.064, { map: GX.tex.band }); v.e1 = put(FG.plane, rimC, 0, 0.066); v.e2 = put(FG.plane, rimC, 0, 0.066);
    FX.group.add(g); return v;
  }
  if (a.look === 'skyway') {       // the quick air of a Skyward Dash: a band of wind along the line he went, with an edge down either side of it (laid out each frame: it is paid out behind him as he goes)
    const ch = GX.tex.chev || (GX.tex.chev = canvasTex(64, 64, q => { q.strokeStyle = '#fff'; q.lineWidth = 9; q.lineCap = 'round'; q.lineJoin = 'round'; q.beginPath(); q.moveTo(16, 6); q.lineTo(48, 32); q.lineTo(16, 58); q.stroke(); }));
    v.band = put(FG.plane, c, 0, 0.06, { map: GX.tex.band }); v.e1 = put(FG.plane, c, 0, 0.065); v.e2 = put(FG.plane, c, 0, 0.065); v.chev = []; for (let i = 0; i < 6; i++) v.chev.push(put(FG.plane, i % 2 ? '#ffffff' : c, 0, 0.068, { map: ch })); FX.group.add(g); return v;
  }
  if (a.type === 'beam') {
    const len = a.len * S3, w = a.w * S3;
    v.fill = put(FG.plane, c, 0.14, 0.06); v.fill.scale.set(len, 1, w); v.fill.position.x = len / 2;
    v.core = put(FG.plane, '#ffffff', 0.0, 0.07); v.core.position.x = len / 2;
    for (const k of [-1, 1]) { const e = put(FG.plane, rimC, 0.85, 0.065); e.position.set(len / 2, 0.065, k * w / 2); e.scale.set(len, 1, 0.045); }
    v.orb = put(FG.sphere, c, 0.7, 1.3); v.orb.position.x = 0.85; v.glow = shared(halo(c, 1, 0.9)); v.glow.position.set(0.85, 1.3, 0); g.add(v.glow);
    g.rotation.y = -a.ang; v.len = len; v.w = w;
  } else {
    v.fill = put(FG.disc, c, a.type === 'zone' ? 0.16 : 0.13, 0.055); v.fill.scale.set(r, 1, r);
    v.rim = put(FG.ringThin, rimC, 0.95, 0.065); v.rim.scale.set(r, 1, r);
    if (a.type === 'delay') v.grow = put(FG.disc, c, a.look === 'frost' ? 0.14 : 0.24, 0.06);
    const deco = (tex, hex, k) => { v.dec = put(FG.plane, hex, 0, 0.07, { map: tex }); v.dec.scale.set(r * 2 * (k || 1), 1, r * 2 * (k || 1)); };
    if (a.look === 'flood') { const L = (a.src && a.src.look) || {}, g2 = L.glow || '#7fe9ff'; v.water = put(FG.disc, shade(g2, -0.62), 0, 0.053, { blending: THREE.NormalBlending }); v.water.scale.set(r, 1, r); v.water.renderOrder = 2; deco(GX.tex.swirl, g2); v.dec2 = put(FG.plane, c, 0, 0.074, { map: GX.tex.swirl }); v.dec2.scale.set(r * 1.5, 1, r * 1.5); v.j = jellyObj(c, g2, r * 0.26); g.add(v.j.g); v.g2 = g2; v.rp = 0; }       // Nerith's Drowned Hour: dark water with light turning in it, and the great jellyfish over it
    else if (a.look === 'floodend') { v.fill.material.opacity = 0; v.grow.material.opacity = 0.1; }       // (how long until its tide goes out: a pale disc that fills it)
    else if (a.look === 'converge') { v.fill.material.opacity = 0; v.grow.material.opacity = 0; v.hks = []; for (let i = 0; i < 6; i++) { const q = hawkObj((a.src && a.src.look) || {}, 1.45, i >= HK_N); q.rotation.order = 'YXZ'; g.add(q); v.hks.push(q); } }       // (Sable: the six of them on their way down)
    else if (a.look === 'bubblepop' || a.look === 'strings') v.grow.material.opacity = 0.14;
    else if (a.look === 'frost') deco(GX.tex.frost, lite(c, 0.4));
    else if (a.look === 'slam') deco(GX.tex.crack, c);
    else if (a.look === 'cinder' || a.look === 'crater') { const pit = a.look === 'crater', ku = pit ? 2.5 : 2.2;       // Vance's fires, a Cinder Zone and a shell's crater: the ground burnt black, a bed of coals on it, fire in its cracks, and its light on the ground round it (the crater the blacker)
      v.deep = shade(c, -0.3); v.under = put(FG.plane, '#000000', 0, 0.0565, { map: GX.tex.char || (GX.tex.char = charTex()), blending: THREE.NormalBlending }); v.under.scale.set(r * ku, 1, r * ku); v.under.renderOrder = 2; v.under.rotation.y = a.x * 0.013;
      v.coal = put(FG.plane, shade(c, -0.06), 0, 0.058, { map: GX.tex.coals || (GX.tex.coals = coalsTex()), blending: THREE.NormalBlending }); v.coal.scale.set(r * 2.05, 1, r * 2.05); v.coal.renderOrder = 2; v.coal.rotation.y = a.y * 0.017; deco(GX.tex.crack, c, 1.0);
      v.dec2 = put(FG.plane, lite(c, 0.45), 0, 0.072, { map: GX.tex.coals }); v.dec2.scale.set(r * 1.7, 1, r * 1.7); v.dec2.rotation.y = a.y * 0.017 + 2.1; v.pool = put(FG.plane, c, 0, 0.062, { map: GX.tex.glow }); v.pool.scale.set(r * 2.3, 1, r * 2.3); }
    else if (a.look === 'shell') deco(GX.tex.mark, hostile ? '#ff5a5a' : c, 0.92);       // (where a shell of his is coming down)
    else if (a.look === 'canister') deco(GX.tex.mark, hostile ? '#ff5a5a' : c, 0.6);       // (and a canister)
    else if (a.look === 'storm') deco(GX.tex.shatter, lite(c, 0.3));       // (Crystal Storm, gathering)
    else if (a.look === 'hourglass') deco(GX.tex.clock || (GX.tex.clock = clockTex()), c, 1.0);       // (where the hourglass will land)
    else if (a.look === 'stars') { deco(GX.tex.rune, c); v.fill.material.opacity = 0.08; }
    else if (a.look === 'icefall') { deco(GX.tex.frost, lite(c, 0.35), 1.05); v.fill.material.opacity = 0.08; }
    else if (a.look === 'bramble') { deco(GX.tex.crack, hostile ? '#ff8a6a' : '#9fe05a', 1.0); v.fill.material.opacity = 0.07; }       // roots spreading under the ground
    else if (a.look === 'zspireland') { deco(GX.tex.rune, c, 1.0); v.fill.material.opacity = 0.08; }       // (where Zarek's spire will come down)
    else if (a.look === 'zcata') { deco(GX.tex.shatter, lite(c, 0.2), 1.05); v.fill.material.opacity = 0.1; }       // (and his Cataclysm: the ground about to break into glass)
    else if (a.look === 'mycelium') { deco(GX.tex.crack, hostile ? '#ff8a6a' : c, 1.0); v.fill.material.opacity = 0.09; }       // (Golgoth's Mycelial Onslaught: the ground about to break, the rot already alight in the cracks of it)
    else if (a.look === 'trap') { deco(GX.tex.mark, c, 0.8); v.trap = new THREE.Group(); v.trap.add(shared(new THREE.Mesh(FG.trap, GX.mat.trap))); for (const k of [-1, 1]) { const j = shared(new THREE.Mesh(FG.jaw, GX.mat.trap)); j.rotation.x = k * 1.45; v.trap.add(j); } v.trap.position.y = 0.06; v.trap.scale.setScalar(1.35); g.add(v.trap); v.lamp = shared(halo(c, 0.6, 0.9)); v.lamp.position.y = 0.25; g.add(v.lamp); }
    else if (a.look === 'comb') { deco(GX.tex.comb, c, 1.0); v.fill.material.opacity = 0.06; hiveBees(v, a, g, r * 0.8, 3, 0.3, false); }       // (three bees about their business over it)
    else if (a.look === 'bronze') { deco(GX.tex.rings, c, 1.0); v.fill.material.opacity = 0.05; v.dome = new THREE.Mesh(FG.dome, fxMat(c, 0.1, { map: GX.tex.hex })); v.dome.scale.set(r, r * 0.42, r); v.dome.renderOrder = 4; g.add(v.dome); }       // the shield a side shares: a low dome over the ground it covers
    else if (a.look === 'hive') { deco(GX.tex.comb, lite(c, 0.25), 1.0); v.fill.material.opacity = 0.04; hiveBees(v, a, g, r, V.q < 1 ? 9 : 14, 0.36, !!a.q); }       // the hive in the air about her: bees on their rounds at every distance out to its reach, and (the Queen's Flight) the queen over her head
    else if (a.look === 'vortex') { deco(GX.tex.swirl, lite(c, 0.25), 1.1); v.fill.material.opacity = 0.06; v.rings = [];       // what a Searing Star-Disc bursts into: arcs of sunfire going round and in, lower and tighter toward the middle, and a small sun turning at the heart of it
      for (let i = 0; i < 5; i++) { const q = new THREE.Mesh(arcGeo((i % 2 ? 0.93 : 0.84) * 0.62, 1.05, i * 1.26, 2.2, 26, 1), fxMat(i % 2 ? lite(c, 0.35) : c, 0.5, { map: GX.tex.swipe })); q.userData.ownGeo = 1; const k = r * (1 - i * 0.16); q.scale.set(k, 1, k); q.position.y = 0.2 + i * 0.22; g.add(q); v.rings.push(q); }
      v.sun = new THREE.Mesh(FG.plane, fxMat(c, 0.8, { map: hvSunTex() })); v.sun.scale.set(r * 0.9, 1, r * 0.9); v.sun.position.y = 1.0; g.add(v.sun); v.sunG = shared(halo(c, r * 1.6, 0.7)); v.sunG.position.y = 1.0; g.add(v.sunG); }
    else if (a.look === 'cyclone') { deco(GX.tex.swirl, lite(c, 0.3), 1.15); v.rings = []; for (let i = 0; i < 7; i++) { const q = new THREE.Mesh(arcGeo((0.87) * 0.62, 1.05, 0, 3.4, 24, 1), fxMat(i % 2 ? lite(c, 0.35) : lite(c, 0.2), 0.3, { map: GX.tex.swipe })); q.userData.ownGeo = 1; const k = r * (0.22 + i * 0.115); q.scale.set(k, 1, k); q.position.y = 0.15 + i * 0.4; g.add(q); v.rings.push(q); } }
    else if (a.look === 'spin') { v.fill.visible = false; v.rim.visible = false; deco(GX.tex.swirl, c, 1.05); v.rings = []; for (let i = 0; i < 4; i++) { const q = new THREE.Mesh(arcGeo((i % 2 ? 0.94 : 0.76) * 0.62, 1.05, (i >> 1) * Math.PI, 1.7, 24, 1), fxMat(i % 2 ? lite(c, 0.35) : c, 0.5, { map: GX.tex.swipe })); q.userData.ownGeo = 1; const k = r * (i < 2 ? 1 : 0.82); q.scale.set(k, 1, k); q.position.y = i < 2 ? 0.85 : 1.3; g.add(q); v.rings.push(q); } }
    else if (a.look === 'gale') { v.fill.visible = false; deco(GX.tex.swirl, c, 1.02); v.rings = []; for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(arcGeo((i % 2 ? 0.955 : 0.9) * 0.62, 1.05, i * 1.05, 1.5, 28, 1), fxMat(i % 2 ? lite(c, 0.35) : c, 0.5, { map: GX.tex.swipe })); q.userData.ownGeo = 1; const k = r * (1 - (i >> 1) * 0.03); q.scale.set(k, 1, k); q.position.y = 0.35 + i * 0.3; g.add(q); v.rings.push(q); } }       // the wind Gale Burst leaves round him: arcs of it going round at the height of a man, at the edge of what it keeps out
    else if (a.look === 'tornado') { deco(GX.tex.swirl, lite(c, 0.25), 1.1); v.fill.material.opacity = 0.07; v.fun = []; v.rings = [];       // the whirlwind of Cyclone Crash: a funnel, narrow at the ground and wide above, turning, with rings of wind up it that go round at their own paces
      const fg = FG.funnel || (FG.funnel = new THREE.CylinderGeometry(1, 0.24, 1, 24, 1, true).translate(0, 0.5, 0)), tw = GX.tex.twist || (GX.tex.twist = canvasTex(128, 128, q => { q.strokeStyle = '#fff'; q.lineCap = 'round'; for (let i = -4; i < 10; i++) { q.globalAlpha = 0.25 + 0.6 * ((i * 37 % 10 + 10) % 10) / 10; q.lineWidth = 5 + ((i * 53 % 7 + 7) % 7) * 2.2; q.beginPath(); q.moveTo(-10, i * 26); q.lineTo(138, i * 26 - 74); q.stroke(); } }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping }));
      for (let i = 0; i < 3; i++) { const q = new THREE.Mesh(fg, fxMat(i === 2 ? '#ffffff' : i ? lite(c, 0.3) : shade(c, -0.12), 0.3, { map: tw, blending: i ? THREE.AdditiveBlending : THREE.NormalBlending })), kq = r * (i === 0 ? 0.8 : i === 1 ? 0.68 : 0.5); q.scale.set(kq, TORNADO_H * (i === 2 ? 0.92 : 1), kq); q.renderOrder = 4; g.add(q); v.fun.push(q); }       // (its body, in its own colour; the light on it; and the bright core)
      for (let i = 0; i < 6; i++) { const q = new THREE.Mesh(arcGeo((0.9) * 0.62, 1.05, i * 0.9, 2.6, 24, 1), fxMat(i % 2 ? lite(c, 0.35) : lite(c, 0.3), 0.3, { map: GX.tex.swipe })), u = (i + 0.5) / 6; q.userData.ownGeo = 1; const k = r * (0.26 + 0.6 * u); q.scale.set(k, 1, k); q.position.y = 0.3 + u * (TORNADO_H - 0.5); g.add(q); v.rings.push(q); } }
  }
  FX.group.add(g); return v;
}
function syncAreas(t, dt) {
  const tick = FX.tick;
  for (const a of G.areas) {
    let v = a._v; if (!v || v.dead) { v = a._v = areaView(a); FX.av.push(v); }
    v.tick = tick; const g = v.m, x = a.x * S3, z = a.y * S3, r = (a.r || 100) * S3, c = v.c, near = (a.look === 'scorch' ? nearCam((a.x0 + a.x1) / 2, (a.y0 + a.y1) / 2, 950) : nearCam(a.x, a.y, 400)) && !(a.team !== V.team && fowDark(a.x, a.y));
    g.position.set(x, 0, z); g.visible = near; if (!near) continue; if (v.rim && v.rim.geometry === FG.ringTP) v.rim.rotation.y = t * 0.55 + a.x;       // (its edge of light goes slowly round)
    if (a.look === 'cranemark') { const k = Math.min(1, (a.dur - a.t) / 0.2), out = Math.min(1, Math.max(0, a.t) / 0.4), f = k * out * v.dim; v.rim.material.opacity = (0.7 + 0.2 * Math.sin(t * 7)) * f; v.sq.material.opacity = 0.4 * f; v.sq.rotation.y = t * 1.4; v.cr.rotation.y = -t * 2; v.cr.position.y = v.gl.position.y = 0.75 + Math.sin(t * 3) * 0.06; craneFlap(v.cr, Math.sin(t * 11)); v.cr.visible = v.gl.visible = f > 0.3; continue; }
    if (a.look === 'pstorm') {       // (it opens out as she begins and falls in through its last third of a second)
      const rise = Math.min(1, (a.dur - a.t) / 0.2), fade = rise * Math.min(1, Math.max(0, a.t) / 0.3);
      v.under.material.opacity = 0.16 * fade; v.dec.material.opacity = 0.3 * fade; v.dec.rotation.y = -t * 9; v.rim.material.opacity = (0.75 + 0.15 * Math.sin(t * 9)) * fade; v.rim2.material.opacity = 0.45 * fade;
      v.rings.forEach((q, i) => { q.rotation.y = -t * (11 + (i % 3) * 2.4) + i; q.material.opacity = (i % 2 ? 0.5 : 0.34) * fade; });
      for (const b of v.bits) { const an = b.a - t * b.w, d = r * b.d * (0.4 + 0.6 * rise); b.m.position.set(Math.cos(an) * d, b.y + Math.sin(t * 3 + b.a) * 0.18, Math.sin(an) * d); b.m.visible = fade > 0.25;
        if (b.cr) { b.m.rotation.y = -an + Math.PI; craneFlap(b.m, Math.sin(t * 13 + b.a)); } else b.m.rotation.set(b.tx + t * 7, -an, b.tz + t * 5); }
      v.acc += dt; while (v.acc > 0.04) { v.acc -= 0.04; const q = Math.random() * TAU, d = r * (0.3 + Math.random() * 0.7); FX.add.emit(x + Math.cos(q) * d, 0.2 + Math.random() * 2, z + Math.sin(q) * d, Math.sin(q) * 7, 0.4, -Math.cos(q) * 7, 0.3, 0.14, 0.03, Math.random() < 0.5 ? PAPER_G : c, 0.8 * fade, 0, 0); }
      continue;
    }
    if (a.look === 'patrol') {       // (it flies out to its post, wheels there, and is not there while it dives and for as long as it takes to come back up)
      const age = a.dur - a.t, fl = a.fly || 0.01, q = clamp(age / fl, 0, 1), here = q >= 1, on = here ? Math.min(1, (age - fl) / 0.3) * Math.min(1, Math.max(0, a.t) / 0.3) : 0, H = a.src && a.src.pv && a.src.pv.hk, k = H && H[a.hk], w = t * 1.25 + a.x, rr = r * 0.34;
      v.hw.visible = v.gl.visible = !(here && k && k.at > G.t && k.a === a); let hx = Math.cos(w) * rr, hy = 3.15 + 0.16 * Math.sin(t * 1.9), hz = Math.sin(w) * rr, ry = -w, bank = -0.42;
      if (!here) { const e = q * q * (3 - 2 * q), x0 = (a.x0 - a.x) * S3, z0 = (a.y0 - a.y) * S3; ry = Math.atan2(hx - x0, hz - z0); hx = lerp(x0, hx, e); hz = lerp(z0, hz, e); hy = lerp(1.7, hy, Math.sin(q * HP2)) + 0.5 * Math.sin(q * Math.PI); bank = 0; }
      v.hw.position.set(hx, hy, hz); v.gl.position.set(hx, hy, hz); v.hw.rotation.set(here ? -0.05 : -0.3 * (1 - q), ry, bank); hawkPose(v.hw.userData.w, 1, here ? Math.sin(t * 7) * 0.3 * (0.35 + 0.65 * Math.max(0, Math.sin(t * 0.8 + a.x))) : Math.sin(t * 24) * 0.55);
      v.fill.material.opacity = 0.075 * on * v.dim; v.rim.material.opacity = (0.72 + 0.14 * Math.sin(t * 3)) * on * v.dim; v.rim2.material.opacity = 0.55 * on * v.dim; v.dec.material.opacity = 0.16 * on * v.dim; v.dec.rotation.y = -t * 0.22; v.pips.forEach((m, i) => { const an = i * HP2 + t * 0.35; m.position.x = Math.cos(an) * r; m.position.z = Math.sin(an) * r; m.rotation.y = -an; m.material.opacity = 0.9 * on * v.dim; });
      v.beam.position.set(hx * 0.5, 0, hz * 0.5); v.beam.scale.set(0.5, hy, 0.5); v.beam.material.opacity = v.hw.visible ? 0.1 * on * v.dim : 0; v.rp -= dt; if (on > 0.9 && v.rp <= 0) { v.rp = 1.7; ring3(x, z, 0.4, r, 1.3, v.c, 0.16 * v.dim, true, 0.08); }
      if (on > 0 && Math.random() < dt * 7) { const an = Math.random() * TAU; FX.add.emit(x + Math.cos(an) * r, 0.08, z + Math.sin(an) * r, 0, 0.7, 0, 0.8, 0.12, 0.02, v.c, 0.8 * v.dim, 0, 0); } continue;
    }
    if (a.look === 'wings') {
      const age = a.dur - a.t, up = easeOut(Math.min(1, age / 0.14)), f = up * Math.min(1, Math.max(0, a.t) / 0.12); for (const m of v.walls) { m.material.opacity = m.userData.op * f * (0.85 + 0.15 * Math.sin(t * 17)); m.scale.set(1, up, 1); } v.line.material.opacity = 0.8 * f; v.gl.scale.setScalar(3.0 * f + 0.01);
      v.hks.forEach((q, i) => { hawkPose(q.userData.w, up, 0.12 + 0.07 * Math.sin(t * 14 + i * 2)); q.scale.setScalar(1.75 * (0.5 + 0.5 * up)); }); if (Math.random() < dt * 26) { const o = (Math.random() * 2 - 1) * a.w * S3; FX.add.emit(x - Math.sin(a.ang) * o, 0.1 + Math.random() * 1.6, z + Math.cos(a.ang) * o, 0, 0.6, 0, 0.4, 0.12, 0.02, Math.random() < 0.4 ? '#fff2c0' : c, 0.95, 0, 0); } continue;
    }
    if (a.look === 'spiral') {
      const k = clamp(1 - a.t / a.dur, 0, 1), age = a.dur - a.t, f = Math.min(1, age / 0.3) * Math.min(1, Math.max(0, a.t) / 0.1 + 0.4), R = lerp(2.3, 0.95, k), y0 = lerp(2.3, 3.9, k), sp = lerp(3.4, 8.5, k); v.an = (v.an == null ? a.x : v.an) + dt * sp;
      v.hks.forEach((q, i) => { const w = v.an + i / 6 * TAU, e = Math.min(1, age / 0.45), yy = y0 + (i % 2) * 0.35; q.position.set(Math.cos(w) * R * (2 - e), lerp(5.4, yy, e), Math.sin(w) * R * (2 - e)); q.rotation.set(-0.16, -w, -0.55 - 0.3 * k); hawkPose(q.userData.w, 1, Math.sin(t * 15 + i * 1.7) * 0.35); });
      v.fill.material.opacity = 0.15 * f; v.rim.material.opacity = 0.9 * f; v.dec.material.opacity = 0.42 * f; v.dec.rotation.y = -t * 0.9; v.dec2.material.opacity = 0.5 * f; v.dec2.rotation.y = t * 6; v.dec2.scale.set(r * 2.2, 1, r * 2.2); v.col.scale.set(R * 0.55, y0 + 0.4, R * 0.55); v.col.rotation.y = -t * 5; v.col.material.opacity = (0.16 + 0.16 * k) * f;
      v.rings.forEach((q, i) => { const s = R * (1.12 - i * 0.05); q.scale.set(s, 1, s); q.position.y = y0 * (0.42 + i * 0.13); q.rotation.y = -v.an * (1.5 + (i % 3) * 0.3) + i; q.material.opacity = (i % 2 ? 0.6 : 0.4) * f; });
      v.acc += dt; while (v.acc > 0.02) { v.acc -= 0.02; const q = Math.random() * TAU, d = Math.sqrt(Math.random()) * r, T = 0.34; if (Math.random() < 0.55) FX.add.emit(x + Math.cos(q) * d, y0, z + Math.sin(q) * d, 0, -y0 / T, 0, T, 0.13, 0.09, Math.random() < 0.4 ? '#fff2c0' : c, 1, 0, 0); else FX.alpha.emit(x + Math.cos(q) * R, y0 + Math.random() * 0.4, z + Math.sin(q) * R, -Math.sin(q) * 3, -1.4 - Math.random(), Math.cos(q) * 3, 0.8, 0.13, 0.06, Math.random() < 0.5 ? '#ffd76a' : '#a87424', 0.95 * f, 0, 0.8, 0); }
      v.rp += dt; if (v.rp > SRK_TICK) { v.rp -= SRK_TICK; ring3(x, z, 0.2, r, 0.3, c, 0.8, true); for (let i = 0; i < 4; i++) { const q = Math.random() * TAU, d = Math.sqrt(Math.random()) * r * 0.9; beam3(x + Math.cos(q) * d * 1.4, y0, z + Math.sin(q) * d * 1.4, x + Math.cos(q) * d, 0.05, z + Math.sin(q) * d, 0.06, 0.2, '#ffe9a0', 0.9); sparks(x + Math.cos(q) * d, 0.1, z + Math.sin(q) * d, 3, c, 2.2, 0.1, 0.3, 1.2); } } continue;
    }
    if (a.look === 'converge') { const k = clamp(1 - a.t / a.dur, 0, 1), e = k * k; v.rim.material.opacity = 0; v.hks.forEach((q, i) => { const w = a.x + i / 6 * TAU + k * 0.8, R = lerp(1.0, 0.05, e); q.position.set(Math.cos(w) * R, lerp(4.3, 0.85, e), Math.sin(w) * R); q.rotation.set(1.25, -w - HP2, 0); hawkPose(q.userData.w, 0.12, 0); if (Math.random() < dt * 60) FX.add.emit(x + q.position.x, q.position.y, z + q.position.z, 0, 1.5, 0, 0.25, 0.2, 0.03, i % 2 ? '#fff2c0' : c, 1, 0, 0); }); continue; }
    if (a.look === 'sand') { const k = Math.min(1, (a.dur - a.t) / 0.4), out = Math.min(1, Math.max(0, a.t) / 0.5), f = k * out * v.dim; g.scale.setScalar(0.5 + 0.5 * k); v.dec.rotation.y = v.dec2.rotation.y = t * 0.7 + a.x; v.dec.material.opacity = (0.6 + 0.15 * Math.sin(t * 3 + a.x)) * f; v.dec2.material.opacity = 0.5 * f; v.pool.material.opacity = (0.3 + 0.1 * Math.sin(t * 2.3 + a.y)) * f; v.cog.rotation.y = -t * 2.2; v.tilt.position.y = v.gl.position.y = 0.7 + Math.sin(t * 2 + a.x) * 0.06; v.tilt.visible = v.gl.visible = out > 0.3;
      if (Math.random() < dt * 9) { const q = Math.random() * TAU, d = Math.random() * 0.75; FX.add.emit(x + Math.cos(q) * d, 0.05, z + Math.sin(q) * d, 0, 0.5 + Math.random() * 0.6, 0, 0.9, 0.1, 0.02, Math.random() < 0.3 ? SAND_W : c, 0.8 * f, 0, 0); }
      continue; }
    if (a.look === 'rift') {       // (the hand has gone once round when the three seconds are up; the thread is drawn to an enemy only while the eye's own side can see him)
      const k = clamp(1 - (a.t - 0.05) / RR_T, 0, 1), fade = Math.min(1, (a.dur - a.t) / 0.15) * Math.min(1, Math.max(0, a.t) / 0.1 + 0.3), u = a.tgt;
      v.dec.material.opacity = (0.6 + 0.15 * Math.sin(t * 8)) * fade; v.dec2.material.opacity = 0.85 * fade; v.under.material.opacity = 0.34 * fade; v.hg.rotation.y = HP2 - k * TAU; v.hand.material.opacity = 0.95 * fade; { const q = 0.97 - 0.72 * k; v.rim.scale.set(q, 1, q); v.rim.material.opacity = 0.8 * fade; }
      v.gm.opacity = (0.24 + 0.08 * Math.sin(t * 5)) * fade; v.ghost.rotation.y = t * 0.8;
      const on = !!u && !u.dead && a.t > 0 && (V.team < 0 || u.team === V.team || u.vis[V.team]) && u.away !== true, dx = on ? u.x * S3 - x : 0, dz = on ? u.y * S3 - z : 0, len = Math.hypot(dx, dz), show = on && len > 0.5;
      v.line.visible = v.line2.visible = show;
      if (show) { const w = 0.012 + 0.006 * Math.abs(Math.sin(t * 23)); for (const [m, kk, op] of [[v.line, 2.6, 0.7], [v.line2, 1, 0.85]]) { m.position.set(dx / 2, 0.9, dz / 2); m.rotation.set(0, Math.atan2(dx, dz), 0); m.scale.set(w * kk, w * kk, len); m.material.opacity = op * (0.6 + 0.4 * k) * fade; }
        if (Math.random() < dt * (5 + 14 * k)) { const q = Math.random(); FX.add.emit(x + dx * q, 0.9, z + dz * q, -dx * 1.2, 0.2, -dz * 1.2, 0.3, 0.12, 0.03, Math.random() < 0.4 ? '#ffffff' : v.col, 0.9, 0, 0); } }
      if (Math.random() < dt * (3 + 10 * k)) { const q = Math.random() * TAU; FX.add.emit(x + Math.cos(q) * 0.9, 0.08, z + Math.sin(q) * 0.9, -Math.cos(q) * 1.4, 0.7, -Math.sin(q) * 1.4, 0.55, 0.12, 0.03, v.col, 0.85 * fade, 0, 0); }
      continue;
    }
    if (a.look === 'stasis') {       // (it swells up as it lands and sinks through its last third of a second)
      const rise = Math.min(1, (a.dur - a.t) / 0.25), fade = rise * Math.min(1, Math.max(0, a.t) / 0.35), e = 1 + 2.2 * Math.pow(rise - 1, 3) + 1.2 * Math.pow(rise - 1, 2);
      v.dome.scale.set(r * e, r * 0.6 * e, r * e); v.dome.rotation.y = t * 0.05; v.dome.material.opacity = (0.13 + 0.03 * Math.sin(t * 2)) * fade; v.dome2.scale.set(r * 0.985 * e, r * 0.59 * e, r * 0.985 * e); v.dome2.material.opacity = 0.07 * fade;
      v.fill.material.opacity = 0.1 * fade; v.under.material.opacity = 0.2 * fade; v.dec.material.opacity = 0.5 * fade; v.dec.rotation.y = -t * 0.12; v.dec2.material.opacity = 0.28 * fade; v.dec2.rotation.y = t * 0.2; v.rim.material.opacity = (0.8 + 0.15 * Math.sin(t * 5)) * fade; v.rim2.material.opacity = 0.5 * fade;
      v.hg.rotation.y = t * 0.4; v.hg.scale.setScalar(Math.max(0.01, fade)); v.hgT.position.y = 0.95 + Math.sin(t * 1.2) * 0.04;
      v.cogs.forEach((q, i) => { q.rotation.y = t * (0.15 + i * 0.04) * (i % 2 ? 1 : -1); q.visible = fade > 0.4; });
      v.acc += dt; while (v.acc > 0.05) { v.acc -= 0.05; const q = Math.random() * TAU, d = Math.sqrt(Math.random()) * r * 0.95, w = Math.random(); FX.add.emit(x + Math.cos(q) * d, 0.1 + Math.random() * 2.2, z + Math.sin(q) * d, 0, 0.04, 0, 1.4, 0.09, 0.05, w < 0.25 ? STASIS_C : w < 0.5 ? SAND_W : c, 0.75 * fade, 0, 0); }       // sand hanging in the air, hardly moving
      if (Math.random() < dt * 6) { const q = Math.random() * TAU; glint3(x + Math.cos(q) * r, 0.2 + Math.random() * 0.8, z + Math.sin(q) * r, 0.6, 0.25, '#ffffff'); }
      continue;
    }
    if (a.look === 'shard') { const k = Math.min(1, (a.dur - a.t) / 0.18), out = Math.min(1, Math.max(0, a.t) / 0.4); g.scale.setScalar((0.4 + 0.6 * k) * (0.3 + 0.7 * out)); v.sh.rotation.y = t * 1.4 + a.x; v.sh.position.y = 0.36 + Math.sin(t * 2.2 + a.x) * 0.04; v.ring.material.opacity = 0.4 + 0.2 * Math.sin(t * 4 + a.y); v.pool.material.opacity = 0.3 + 0.12 * Math.sin(t * 3 + a.x); if (Math.random() < dt * 1.4) glint3(x, 0.6, z, 0.5, 0.3, '#ffffff'); continue; }
    if (a.look === 'zspire') {       // (it comes up out of the ground as it lands and sinks back through its last third of a second; a Grounding Spire's glass breathes, and now and then earths a crack of lightning into the ground about it)
      const up = easeOut(Math.min(1, (a.dur - a.t) / 0.18)), f = up * Math.min(1, Math.max(0, a.t) / 0.3), b = 0.5 + 0.5 * Math.sin(t * 9 + a.x), S = v.sp;
      S.g.scale.set(0.6 + 0.4 * f, Math.max(0.01, f), 0.6 + 0.4 * f); S.g.position.y = -0.4 * (1 - up); S.crys.material.opacity = (0.45 + 0.25 * b) * f; S.crys.rotation.y = t * 0.8; S.gl.scale.setScalar((1.3 + 0.4 * b) * f);
      v.pool.material.opacity = (0.4 + 0.2 * b) * f * v.dim; v.ring.material.opacity = (0.35 + 0.15 * b) * f * v.dim;
      if (f > 0.5 && Math.random() < dt * (a.brief ? 6 : 5) && FX.list.length < 160) { const q = Math.random() * TAU, d = 0.5 + Math.random() * 0.8; bolt3(x, S.h, z, x + Math.cos(q) * d, 0.05, z + Math.sin(q) * d, Math.random() < 0.5 ? v.b1 : v.b2, 0.05, 0.18, 0.25, 4); }
      if (f > 0.5 && Math.random() < dt * 4 && FX.list.length < 160) { const q = Math.random() * TAU, d = 0.25 + Math.random() * 0.3; bolt3(x, S.h, z, x + Math.cos(q) * d, S.h * (0.4 + Math.random() * 0.7), z + Math.sin(q) * d, Math.random() < 0.5 ? v.b1 : '#ffffff', 0.035, 0.1, 0.4, 3); }
      if (Math.random() < dt * 5) FX.add.emit(x + (Math.random() - .5) * 0.2, 1.2 + Math.random() * 0.7, z + (Math.random() - .5) * 0.2, (Math.random() - .5) * 0.8, 0.6, (Math.random() - .5) * 0.8, 0.4, 0.08, 0.02, Math.random() < 0.4 ? '#ffffff' : v.b1, 0.9, 0, 1);
      continue;
    }
    if (a.look === 'ztether') {       // (the rods come up out of the ground as it begins and it all fades through its last third of a second)
      const x1 = a.x1 * S3 - x, z1 = a.y1 * S3 - z, x2 = a.x2 * S3 - x, z2 = a.y2 * S3 - z, len = Math.hypot(x2 - x1, z2 - z1), up = easeOut(Math.min(1, (a.dur - a.t) / 0.2)), f = up * Math.min(1, Math.max(0, a.t) / 0.35);
      v.rods[0].g.position.set(x1, -1.3 * (1 - up), z1); v.rods[1].g.position.set(x2, -1.3 * (1 - up), z2); for (const q of v.rods) q.gl.scale.setScalar(0.9 + 0.3 * Math.random());
      v.acc += dt; const re = v.acc > 0.05; if (re) v.acc = 0;
      v.zz.forEach((Z, i) => { Z.mat.opacity = (0.8 + 0.2 * Math.random()) * f; Z.core.opacity = f; if (re) { const y = (0.42 + i * 0.36) * up; zkLay(Z, x1, y, z1, x2, y, z2, 0.13 + 0.05 * Math.random(), 0.08); } });
      v.glo.forEach((q, i) => { const u = (i + 0.5) / v.glo.length; q.position.set(lerp(x1, x2, u), 0.8 * up, lerp(z1, z2, u)); q.scale.setScalar((1.9 + 0.6 * Math.random()) * f); });
      if (f > 0.3 && Math.random() < dt * 6 && FX.list.length < 160) { const R0 = Math.random() < 0.5 ? [x1, z1] : [x2, z2], q = Math.random() * TAU, d = 0.4 + Math.random() * 0.5; bolt3(x + R0[0], 1.26 * up, z + R0[1], x + R0[0] + Math.cos(q) * d, 0.05, z + R0[1] + Math.sin(q) * d, Math.random() < 0.5 ? v.b1 : c, 0.04, 0.14, 0.3, 4); }
      v.line.position.set((x1 + x2) / 2, 0.06, (z1 + z2) / 2); v.line.rotation.y = -Math.atan2(z2 - z1, x2 - x1); v.line.scale.set(len, 1, 0.9); v.line.material.opacity = (0.55 + 0.2 * Math.sin(t * 13)) * f;
      if (f > 0.3 && Math.random() < dt * 20) { const q = Math.random(); sparks(x + lerp(x1, x2, q), 0.4 + Math.random() * 0.8, z + lerp(z1, z2, q), 2, Math.random() < 0.5 ? '#ffffff' : c, 1.4, 0.08, 0.3, 1); }
      continue;
    }
    if (a.look === 'mirrors') {       // (the panes rise as it begins and sink as it ends; a beam is there for as long as the piece of glass it comes from)
      const x0 = a.x0 * S3, z0 = a.y0 * S3, x1 = a.x1 * S3, z1 = a.y1 * S3, len = Math.hypot(x1 - x0, z1 - z0), rise = Math.min(1, (a.dur - a.t) / 0.22), fade = rise * Math.min(1, Math.max(0, a.t) / 0.3), ry = -0.6 * Math.cos(a.ang);
      v.panes.forEach((q, i) => { const u = (i + 0.5) / 4, px = lerp(x0, x1, u) - x, pz = lerp(z0, z1, u) - z, hh = 1.75 * (0.4 + 0.6 * rise), py = 0.3 + hh / 2 + Math.sin(t * 2 + i * 1.7) * 0.05; q[0].position.set(px, py, pz); q[0].rotation.y = ry + Math.sin(t * 1.3 + i) * 0.12; q[0].scale.set(Math.max(0.6, len / 4 * 0.92), hh, 1); q[0].material.opacity = 0.95 * fade; q[1].position.set(px, py, pz); q[1].material.opacity = 0.5 * fade; });
      v.line.position.set((x0 + x1) / 2 - x, 0.06, (z0 + z1) / 2 - z); v.line.rotation.y = -Math.atan2(z1 - z0, x1 - x0); v.line.scale.set(len * 1.05, 1, 0.5); v.line.material.opacity = (0.4 + 0.15 * Math.sin(t * 9)) * fade;
      const B = a.beams || []; v.beams.forEach((mm, i) => { const b = B[i], on = !!b && fade > 0.05; mm[0].visible = mm[1].visible = on; if (!on) return; const bx0 = b[0] * S3 - x, bz0 = b[1] * S3 - z, bx1 = b[2] * S3 - x, bz1 = b[3] * S3 - z, bl = Math.hypot(bx1 - bx0, bz1 - bz0) || 0.01, w = 0.022 + 0.012 * Math.abs(Math.sin(t * 31 + i * 2.1));
        for (const [m, k, op] of [[mm[0], 2.5, 0.55], [mm[1], 1, 0.95]]) { m.position.set((bx0 + bx1) / 2, 0.8, (bz0 + bz1) / 2); m.rotation.set(0, Math.atan2(bx1 - bx0, bz1 - bz0), 0); m.scale.set(w * k, w * k, bl); m.material.opacity = op * (0.7 + 0.3 * Math.sin(t * 43 + i * 1.3)) * fade; }
        if (Math.random() < dt * 6) glint3(b[2] * S3, 1.0, b[3] * S3, 0.6, 0.18, '#ffffff'); if (Math.random() < dt * 4) glint3(b[0] * S3, 0.7, b[1] * S3, 0.5, 0.18, '#ffffff'); });
      continue;
    }
    if (a.look === 'scorch') {       // (from where he fired to where the blast has got to, or ended; it burns down through its last half second)
      const x0 = a.x0 * S3, z0 = a.y0 * S3, x1 = a.x1 * S3, z1 = a.y1 * S3, len = Math.hypot(x1 - x0, z1 - z0), w = a.w * S3, ang = Math.atan2(z1 - z0, x1 - x0), fade = Math.min(1, Math.max(0, a.t) / 0.5), fl = 0.75 + 0.25 * Math.sin(t * 13 + a.x0);
      g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); g.rotation.y = -ang; g.visible = len > 0.05; if (!g.visible) continue;
      v.char.scale.set(len, 1, w * 2.5); v.char.material.opacity = 0.85 * fade; v.lava.scale.set(len, 1, w * 1.5); v.lava.material.opacity = (0.62 + 0.2 * fl) * fade; v.band.scale.set(len, 1, w * 1.1); v.band.material.opacity = 0.26 * fl * fade; v.core.scale.set(len, 1, w * 0.26); v.core.material.opacity = 0.6 * fl * fade;
      v.e1.position.z = w / 2; v.e2.position.z = -w / 2; v.e1.scale.set(len, 1, 0.03); v.e2.scale.set(len, 1, 0.03); v.e1.material.opacity = v.e2.material.opacity = 0.5 * fade;
      v.acc += dt; while (v.acc > 0.024) { v.acc -= 0.024; const u = Math.random(), sd = (Math.random() - .5) * w * 0.8, px = lerp(x0, x1, u) - Math.sin(ang) * sd, pz = lerp(z0, z1, u) + Math.cos(ang) * sd, q = Math.random();
        if (q < 0.4) FX.alpha.emit(px, 0.1, pz, 0, 1.1 + Math.random() * 1.1, 0, 0.36 + Math.random() * 0.22, 0.36, 0.05, q < 0.13 ? v.deep : c, 0.85 * fade, -0.5, 0);       // a flame: the body of it
        else if (q < 0.6) FX.add.emit(px, 0.12, pz, 0, 1.4 + Math.random() * 1.2, 0, 0.3 + Math.random() * 0.2, 0.2, 0.03, lite(c, 0.5), 0.8 * fade, -0.6, 0);       // and its heart
        else if (q < 0.9) FX.add.emit(px, 0.1, pz, (Math.random() - .5) * 0.5, 1.5 + Math.random() * 1.5, (Math.random() - .5) * 0.5, 0.7, 0.085, 0.02, lite(c, 0.4), 0.95 * fade, -0.3, 0.4);
        else FX.alpha.emit(px, 0.3, pz, 0, 0.6, 0, 1.1, 0.28, 0.8, '#3a332e', 0.3 * fade, -0.2, 0.7); }
      continue;
    }
    if (a.look === 'skyway') {       // (from where the dash began to where he is, or ended; it fades through its last half second)
      const x0 = a.x0 * S3, z0 = a.y0 * S3, x1 = a.x1 * S3, z1 = a.y1 * S3, len = Math.hypot(x1 - x0, z1 - z0), w = a.w * S3, ang = Math.atan2(z1 - z0, x1 - x0), fade = Math.min(1, (a.dur - a.t) / 0.12) * Math.min(1, Math.max(0, a.t) / 0.5);
      g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); g.rotation.y = -ang; g.visible = len > 0.05; if (!g.visible) continue;
      v.band.scale.set(len, 1, w * 1.15); v.band.material.opacity = (0.34 + 0.06 * Math.sin(t * 6)) * fade; v.e1.position.z = w / 2; v.e2.position.z = -w / 2; v.e1.scale.set(len, 1, 0.035); v.e2.scale.set(len, 1, 0.035); v.e1.material.opacity = v.e2.material.opacity = 0.6 * fade;
      { const n = v.chev.length, sp = 0.86, ph = (t * 2.6) % 1; for (let i = 0; i < n; i++) { const m = v.chev[i], d = (i + ph) * sp, on = d < len - 0.2; m.visible = on; if (!on) continue; m.position.x = d - len / 2; m.scale.set(w * 0.42, 1, w * 0.62); m.material.opacity = 0.62 * fade * Math.min(1, d / 0.5) * Math.min(1, (len - 0.2 - d) / 0.6); } }       // (chevrons along it, the way he went)
      v.acc += dt; while (v.acc > 0.04) { v.acc -= 0.04; const u = Math.random(), s = (Math.random() - .5) * w * 0.9; FX.add.emit(lerp(x0, x1, u) - Math.sin(ang) * s, 0.15 + Math.random() * 0.9, lerp(z0, z1, u) + Math.cos(ang) * s, Math.cos(ang) * 6, 0.1, Math.sin(ang) * 6, 0.3, 0.2, 0.03, Math.random() < 0.3 ? '#ffffff' : c, 0.7 * fade, 0, 0); }       // the wind in it, going the way he went
      continue;
    }
    if (a.look === 'spore') {       // (the pod comes down onto the ground and swells as it comes, breathes while it lasts and shrinks away through its last half second; while Golgoth is near enough to it, its spores drift off it to him)
      const age = a.dur - a.t, land = Math.min(1, age / 0.3), out = Math.min(1, Math.max(0, a.t) / 0.5), b = Math.sin(t * 4 + a.x), S = a.src, nr = !!S && !S.dead && Math.hypot(S.x - a.x, S.y - a.y) <= DC_R;
      v.pod.position.y = (1 - land) * (1 - land) * 1.4; v.pod.scale.setScalar(Math.max(0.01, (0.4 + 0.6 * land) * out)); v.sac.scale.set(0.2 + 0.015 * b, 0.24 + 0.02 * b, 0.2 + 0.015 * b);
      v.gl.scale.setScalar((1.1 + 0.25 * b) * (nr ? 1.3 : 1)); v.pool.material.opacity = (0.22 + 0.08 * b) * out * v.dim; v.ring.material.opacity = (nr ? 0.5 + 0.15 * Math.sin(t * 6) : 0.22) * out * v.dim;
      if (Math.random() < dt * 5) FX.add.emit(x + (Math.random() - .5) * 0.3, 0.35, z + (Math.random() - .5) * 0.3, (Math.random() - .5) * 0.3, 0.4 + Math.random() * 0.5, (Math.random() - .5) * 0.3, 1.4, 0.1, 0.03, v.sp, 0.85 * out, -0.05, 0.3);
      if (nr && Math.random() < dt * 9) { const hx = S.x * S3, hz = S.y * S3; FX.add.emit(x, 0.4, z, (hx - x) / 0.7, 0.6, (hz - z) / 0.7, 0.7, 0.11, 0.04, v.sp, 0.8 * out, 0, 0); }
      continue;
    }
    if (a.type === 'prop') { v.ring.material.opacity = 0.5 + 0.4 * Math.sin(t * 8 + a.x); g.scale.setScalar(0.6 + 0.4 * Math.min(1, a.t / 0.3)); v.spinY.rotation.y += dt * 7; v.tilt.position.y = 0.6 + Math.sin(t * 3 + a.x) * 0.06; if (Math.random() < dt * 3) FX.add.emit(x, 0.4 + Math.random() * 0.5, z, 0, 0.5, 0, 0.6, 0.1, 0.02, c, 0.8, 0, 0); continue; }
    if (a.type === 'trap') { const arm = Math.min(1, (a.dur - a.t) / a.arm); v.slip.rotation.y = t * 2.2 + a.x; v.slip.position.y = 0.6 + Math.sin(t * 3 + a.y) * 0.04; v.cor.material.rotation = t * 0.8; v.rune.rotation.y = t * 0.5; g.scale.setScalar(0.3 + 0.7 * arm); v.ring.material.opacity = v.op < 1 ? 0 : arm < 1 ? 0.2 : 0.28 + 0.14 * Math.sin(t * 3 + a.x); v.dot.material.opacity = v.op * (0.6 + 0.4 * Math.sin(t * 5)); continue; }
    if (a.type === 'delay') {
      const k = clamp(1 - a.t / a.dur, 0, 1); v.grow.scale.set(r * k, 1, r * k); v.rim.material.opacity = 0.7 + 0.3 * Math.sin(t * 18);
      if (v.dec) { v.dec.material.opacity = 0.25 + 0.6 * k; v.dec.rotation.y = a.look === 'frost' ? t * 1.5 : a.look === 'trap' ? -t * 2 : a.look === 'bramble' ? t * 0.6 : a.look === 'storm' ? t * 5 : a.look === 'hourglass' ? -t * 3 : a.look === 'shell' ? t * 2.6 : a.look === 'canister' ? -t * 2 : a.look === 'zspireland' ? t * 3 : a.look === 'zcata' ? -t * 1.6 : 0; }
      if (a.look === 'mycelium' && Math.random() < dt * 40) { const q = Math.random() * TAU, d = Math.sqrt(Math.random()) * r; if (Math.random() < 0.6) FX.add.emit(x + Math.cos(q) * d, 0.05, z + Math.sin(q) * d, 0, 0.6 + k * 1.6, 0, 0.5, 0.12, 0.03, Math.random() < 0.3 ? '#ffffff' : c, 0.9, 0, 0); else FX.alpha.emit(x + Math.cos(q) * d, 0.05, z + Math.sin(q) * d, (Math.random() - .5) * 0.6, 1 + Math.random() * 1.5 * k, (Math.random() - .5) * 0.6, 0.45, 0.07, 0.04, '#5a4a32', 0.9, 9, 0.3); }       // (the rot going up out of it, and the earth starting to jump)
      if (a.look === 'frost' && Math.random() < dt * 30) { const q = Math.random() * TAU, d = Math.sqrt(Math.random()) * r; FX.add.emit(x + Math.cos(q) * d, 0.05, z + Math.sin(q) * d, 0, 0.9, 0, 0.7, 0.12, 0.03, '#e8f8ff', 0.9, 0, 0); }
      if (v.trap) { const on = a.dur - a.t > 0.28; v.trap.visible = on; v.lamp.visible = on && Math.sin(t * (6 + k * 22)) > 0; }
    } else if (a.type === 'beam') {
      const k = clamp(1 - a.t / a.dur, 0, 1); v.fill.material.opacity = 0.12 + 0.22 * k; v.core.scale.set(v.len, 1, v.w * (0.1 + 0.25 * k)); v.core.material.opacity = 0.5 * k;
      const q = 0.1 + 0.3 * k + Math.sin(t * 40) * 0.02; v.orb.scale.setScalar(q); v.glow.scale.setScalar(1 + 3.2 * k);
      const mx = x + Math.cos(a.ang) * 0.85, mz = z + Math.sin(a.ang) * 0.85; v.acc += dt; while (v.acc > 0.025) { v.acc -= 0.025; conv3(mx, 1.3, mz, 1.5, 1, c, 0.3, 0.15); }
      if (Math.random() < dt * 9) bolt3(mx, 1.3, mz, mx + (Math.random() - .5) * 1.6, 0.2 + Math.random() * 2, mz + (Math.random() - .5) * 1.6, lite(c, 0.4), 0.03, 0.14, 0.25, 4);
    } else {
      const fade = Math.min(1, (a.dur - a.t) / 0.3) * Math.min(1, Math.max(0, a.t) / 0.25 + 0.2); v.fill.material.opacity = (a.look === 'stars' || a.look === 'icefall' ? 0.08 : 0.16) * fade; v.rim.material.opacity = 0.9 * fade;
      v.acc += dt;
      if (a.look === 'cinder' || a.look === 'crater') { const pit = a.look === 'crater', fl = 0.75 + 0.25 * Math.sin(t * 11 + a.x) * Math.sin(t * 7.3 + a.y), gap = pit ? 0.045 : 0.022;       // (the coals breathe; flames stand up off them, embers go up, and it smokes)
        v.under.material.opacity = (pit ? 1 : 0.92) * fade; v.coal.material.opacity = (0.72 + 0.25 * fl) * fade; v.dec.material.opacity = 0.5 * fl * fade; v.dec2.material.opacity = 0.4 * (1.5 - fl) * fade; v.pool.material.opacity = (pit ? 0.24 : 0.18) * fl * fade; v.fill.material.opacity = 0.07 * fade;
        while (v.acc > gap) { v.acc -= gap; const q = Math.random() * TAU, d = Math.sqrt(Math.random()) * r * 0.92, px = x + Math.cos(q) * d, pz = z + Math.sin(q) * d, w = Math.random();
          if (w < 0.42) FX.alpha.emit(px, 0.1, pz, 0, 1.2 + Math.random() * 1.3, 0, 0.38 + Math.random() * 0.26, 0.4, 0.05, w < 0.13 ? v.deep : c, 0.85 * fade, -0.5, 0);       // a flame: the body of it
          else if (w < 0.6) FX.add.emit(px, 0.12, pz, 0, 1.5 + Math.random() * 1.3, 0, 0.32 + Math.random() * 0.2, 0.22, 0.03, lite(c, 0.5), 0.8 * fade, -0.6, 0);       // and its heart
          else if (w < 0.88) FX.add.emit(px, 0.1, pz, (Math.random() - .5) * 0.6, 1.6 + Math.random() * 1.6, (Math.random() - .5) * 0.6, 0.7 + Math.random() * 0.5, 0.09, 0.02, lite(c, 0.4), 0.95 * fade, -0.3, 0.4);
          else FX.alpha.emit(px, 0.3, pz, 0, 0.6 + Math.random() * 0.5, 0, 1.0 + Math.random() * 0.5, 0.3, 0.9, '#3a332e', 0.3 * fade, -0.2, 0.7); } }
      else if (a.look === 'flood') { const age = a.dur - a.t, bt = Math.pow(0.5 + 0.5 * Math.sin(age * 5.2), 2), J = v.j, y0 = 2.7 - 1.4 * Math.max(0, 1 - a.t / 0.25);       // (the bell beats, the water turns, ripples go out from under it, bubbles come up)
        v.water.material.opacity = 0.5 * fade; v.dec.material.opacity = 0.42 * fade; v.dec.rotation.y = -t * 0.7; v.dec2.material.opacity = 0.34 * fade; v.dec2.rotation.y = t * 1.1; v.fill.material.opacity = 0.1 * fade;
        J.g.position.y = (y0 + 0.25 * bt) * Math.min(1, 0.3 + age * 1.8); J.g.scale.setScalar(Math.min(1, age / 0.35)); J.bell.scale.set(1 - 0.14 * bt, 1 + 0.16 * bt, 1 - 0.14 * bt); J.g.rotation.y = t * 0.35; J.mats[0].opacity = 0.34 * fade; J.mats[1].opacity = 0.42 * fade; J.mats[2].opacity = 0.7 * fade;
        J.arms.forEach((m, i) => { m.rotation.set(Math.sin(t * 2.4 + i) * 0.16, m.userData.a, Math.cos(t * 2 + i * 1.7) * 0.2); m.material.opacity = (i % 3 ? 0.42 : 0.55) * fade; });
        v.rp -= dt; if (v.rp <= 0 && a.t > 0.3) { v.rp = 0.6; ring3(x, z, r * 0.12, r * 0.95, 1.0, v.g2, 0.4, true, 0.08); }
        while (v.acc > 0.05) { v.acc -= 0.05; const q = Math.random() * TAU, d = Math.sqrt(Math.random()) * r * 0.95; FX.add.emit(x + Math.cos(q) * d, 0.06, z + Math.sin(q) * d, 0, 0.7 + Math.random() * 0.9, 0, 0.9, 0.12, 0.05, Math.random() < 0.4 ? '#ffffff' : Math.random() < 0.5 ? v.g2 : c, 0.85 * fade, 0, 0); } }
      else if (a.look === 'stars') { v.dec.material.opacity = 0.58 * fade; v.dec.rotation.y = t * 0.8; while (v.acc > 0.075) { v.acc -= 0.075; const q = Math.random() * TAU, d = Math.sqrt(Math.random()) * r * 0.92; starFall(x + Math.cos(q) * d, z + Math.sin(q) * d, Math.random() < 0.3 ? '#ffffff' : c); } if (Math.random() < dt * 16) { const q = Math.random() * TAU, d = Math.sqrt(Math.random()) * r; FX.add.emit(x + Math.cos(q) * d, 0.05, z + Math.sin(q) * d, 0, 1.4, 0, 0.7, 0.13, 0.03, c, 0.9, 0, 0); } }
      else if (a.look === 'icefall') { v.dec.material.opacity = 0.38 * fade; v.dec.rotation.y = t * 0.3;       // Starfall: stars of ice coming down, and snow
        while (v.acc > 0.075) { v.acc -= 0.075; const q = Math.random() * TAU, d = Math.sqrt(Math.random()) * r * 0.92; iceFall(x + Math.cos(q) * d, z + Math.sin(q) * d, Math.random() < 0.3 ? '#ffffff' : c); }
        if (Math.random() < dt * 40) { const q = Math.random() * TAU, d = Math.sqrt(Math.random()) * r; FX.alpha.emit(x + Math.cos(q) * d, 3 + Math.random() * 2, z + Math.sin(q) * d, 0.25, -1.1, 0.1, 2.8, 0.08, 0.07, '#f4fbff', 0.9 * fade, 0, 0); }
        if (Math.random() < dt * 14) { const q = Math.random() * TAU, d = Math.sqrt(Math.random()) * r; FX.add.emit(x + Math.cos(q) * d, 0.05, z + Math.sin(q) * d, 0, 1.0, 0, 0.7, 0.12, 0.03, c, 0.9, 0, 0); } }
      else if (a.look === 'comb') { v.dec.material.opacity = (0.46 + 0.1 * Math.sin(t * 3 + a.x)) * fade; v.dec.rotation.y = 0.3 + t * 0.1; v.fill.material.opacity = 0.06 * fade;
        for (const b of v.bees) { const q = b.ph + t * b.w * 0.6; b.m.position.set(Math.cos(q) * b.r, 0.5 + (b.y - 0.5) * 0.35 + Math.sin(t * 4 + b.ph) * 0.1, Math.sin(q) * b.r); b.m.rotation.set(0, -q - (b.w > 0 ? HP2 : -HP2), 0); b.m.scale.setScalar(b.s * Math.min(1, fade * 1.2)); b.wing.scale.y = Math.cos(t * 50 + b.ph); }
        if (v.acc > 0.1) { v.acc = 0; const q = Math.random() * TAU, d = Math.sqrt(Math.random()) * r * 0.92; FX.add.emit(x + Math.cos(q) * d, 0.08, z + Math.sin(q) * d, 0, 0.8 + Math.random() * 0.6, 0, 0.9, 0.13, 0.03, Math.random() < 0.3 ? '#ffffff' : c, 0.9, 0, 0); } }
      else if (a.look === 'bronze') { const pf = a.pool ? clamp(a.pool.v / a.pool.v0, 0, 1) : 1;       // (it thins as it is worn down)
        v.dec.material.opacity = (0.12 + 0.16 * pf) * fade; v.dec.rotation.y = 0; { const q = r * 2 * (0.94 + 0.06 * Math.sin(t * 4)); v.dec.scale.set(q, 1, q); } v.fill.material.opacity = 0.05 * fade; v.rim.material.opacity = (0.45 + 0.5 * pf) * fade;
        v.dome.material.opacity = (0.03 + 0.08 * pf) * fade * (0.85 + 0.15 * Math.sin(t * 5)); v.dome.rotation.y = -t * 0.3;
        if (v.acc > 0.7) { v.acc = 0; ring3(x, z, r * 0.15, r * 0.97, 0.9, c, 0.22, true, 0.08); } }
      else if (a.look === 'hive') { v.dec.material.opacity = 0.2 * fade; v.dec.rotation.y = -t * 0.45; v.fill.material.opacity = 0.04 * fade; hiveSync(v, a, t, dt, x, z, fade, c); }
      else if (a.look === 'vortex') { v.dec.material.opacity = 0.5 * fade; v.dec.rotation.y = t * 9; v.rings.forEach((q, i) => { q.rotation.y = -t * (14 - i * 1.5) + i; q.material.opacity = (i % 2 ? 0.5 : 0.4) * fade; }); v.sun.rotation.y = t * 6; v.sun.material.opacity = 0.75 * fade; v.sunG.visible = fade > 0.3;
        while (v.acc > 0.03) { v.acc -= 0.03; const q = Math.random() * TAU, d = r * (0.5 + Math.random() * 0.5); FX.add.emit(x + Math.cos(q) * d, 0.15 + Math.random() * 0.9, z + Math.sin(q) * d, -Math.sin(q) * 4.5 - Math.cos(q) * 3.2, 0.5, Math.cos(q) * 4.5 - Math.sin(q) * 3.2, 0.42, 0.17, 0.03, Math.random() < 0.35 ? '#ffffff' : c, 0.85 * fade, 0, 0.3); } }
      else if (a.look === 'cyclone') { v.dec.material.opacity = 0.42 * fade; v.dec.rotation.y = t * 7; v.rings.forEach((q, i) => { q.rotation.y = -t * (10 - i * 0.9) + i * 1.3; q.position.x = Math.sin(t * 3 + i * 0.8) * 0.05 * i; q.material.opacity = (i % 2 ? 0.26 : 0.36) * fade; });
        while (v.acc > 0.03) { v.acc -= 0.03; const q = Math.random() * TAU, d = r * (0.25 + Math.random() * 0.7); FX.add.emit(x + Math.cos(q) * d, 0.1 + Math.random() * 0.4, z + Math.sin(q) * d, -Math.sin(q) * 5, 2.6, Math.cos(q) * 5, 0.55, 0.16, 0.04, Math.random() < 0.5 ? '#ffffff' : c, 0.8, 0, 0.5); if (Math.random() < 0.25) FX.alpha.emit(x + Math.cos(q) * d, 0.1, z + Math.sin(q) * d, -Math.sin(q) * 4, 2.2, Math.cos(q) * 4, 0.6, 0.12, 0.08, '#b9a98a', 0.9, 3, 0.4); } }
      else if (a.look === 'spin') { v.dec.material.opacity = 0.55 * fade; v.dec.rotation.y = -t * 16; v.rings.forEach((q, i) => { q.rotation.y = -t * (i < 2 ? 21 : 17) + (i < 2 ? 0 : 1.2); q.material.opacity = (i % 2 ? 0.6 : 0.34) * fade; });
        while (v.acc > 0.03) { v.acc -= 0.03; const q = Math.random() * TAU; FX.add.emit(x + Math.cos(q) * r * 0.9, 0.85, z + Math.sin(q) * r * 0.9, -Math.sin(q) * 4, 0.3, Math.cos(q) * 4, 0.25, 0.14, 0.03, c, 1, 0, 0); if (Math.random() < 0.3) FX.alpha.emit(x + Math.cos(q) * r * 0.8, 0.08, z + Math.sin(q) * r * 0.8, -Math.sin(q) * 3, 0.8, Math.cos(q) * 3, 0.5, 0.18, 0.5, '#d8cfb4', 0.35, -0.2, 1); } }
      else if (a.look === 'gale') { v.dec.material.opacity = 0.26 * fade; v.dec.rotation.y = -t * 12; v.rim.material.opacity = 0.75 * fade; v.rings.forEach((q, i) => { q.rotation.y = -t * (13 + (i % 3) * 2.5) + i; q.material.opacity = (i % 2 ? 0.55 : 0.36) * fade; });
        while (v.acc > 0.028) { v.acc -= 0.028; const q = Math.random() * TAU; FX.add.emit(x + Math.cos(q) * r * 0.97, 0.3 + Math.random() * 1.6, z + Math.sin(q) * r * 0.97, -Math.sin(q) * 7, 0.2, Math.cos(q) * 7, 0.26, 0.15, 0.03, Math.random() < 0.3 ? '#ffffff' : c, 0.9 * fade, 0, 0); } }
      else if (a.look === 'tornado') { v.dec.material.opacity = 0.45 * fade; v.dec.rotation.y = t * 8; v.rim.material.opacity = 0.85 * fade; const sway = Math.sin(t * 2.3 + a.x) * 0.12;
        v.fun.forEach((q, i) => { q.rotation.y = -t * (i === 0 ? 8 : i === 1 ? 12 : 17); q.position.x = sway * (i === 2 ? 0.5 : 1); q.material.opacity = (i === 0 ? 0.62 : i === 1 ? 0.3 : 0.22) * fade * (0.88 + 0.12 * Math.sin(t * 9 + i)); });
        v.rings.forEach((q, i) => { q.rotation.y = -t * (11 - i * 0.9) + i * 1.3; q.position.x = sway * (i / 5) + Math.sin(t * 3 + i * 0.8) * 0.05 * i; q.material.opacity = (i % 2 ? 0.22 : 0.3) * fade; });
        while (v.acc > 0.03) { v.acc -= 0.03; const q = Math.random() * TAU, d = r * (0.2 + Math.random() * 0.7); FX.add.emit(x + Math.cos(q) * d, 0.1 + Math.random() * 0.5, z + Math.sin(q) * d, -Math.sin(q) * 6 - Math.cos(q) * 2, 3.4 + Math.random() * 2, Math.cos(q) * 6 - Math.sin(q) * 2, 0.6, 0.17, 0.04, Math.random() < 0.45 ? '#ffffff' : c, 0.8 * fade, 0, 0.4); if (Math.random() < 0.3) FX.alpha.emit(x + Math.cos(q) * d, 0.1, z + Math.sin(q) * d, -Math.sin(q) * 4, 2.6, Math.cos(q) * 4, 0.7, 0.13, 0.09, '#b9c4c0', 0.8 * fade, 3, 0.4); }
        if (Math.random() < dt * 5 * fade) { const q = Math.random() * TAU, d = r * Math.random() * 0.85, h0 = 2.2 + Math.random() * 2.2; bolt3(x + sway + Math.cos(q) * r * 0.3, h0, z + Math.sin(q) * r * 0.3, x + Math.cos(q) * d, 0.05, z + Math.sin(q) * d, Math.random() < 0.5 ? '#ffffff' : lite(c, 0.4), 0.05, 0.16, 0.2, 6); } }
      else if (v.acc > 0.1) { v.acc = 0; const q = Math.random() * TAU, d = Math.sqrt(Math.random()) * r; FX.add.emit(x + Math.cos(q) * d, 0.1, z + Math.sin(q) * d, 0, 1.2, 0, 0.6, 0.14, 0.03, c, 0.9, 0, 0); }
    }
  }
  for (let i = FX.av.length - 1; i >= 0; i--) { const v = FX.av[i]; if (v.tick !== tick) { v.dead = true; fxDrop(v.m); FX.av[i] = FX.av[FX.av.length - 1]; FX.av.pop(); } }
}
