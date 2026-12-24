/* ============================================================
   What the world is made of: painted pictures (art/: grass, earth,
   paving, rock, leaves), a few small patterns drawn by the graphics
   card as the game starts (noise, water), and the materials made of
   them
   ============================================================ */
const SURF = { ok: false, size: 512, tex: {} };
/* ---------- pictures ----------
   They come in on their own time, each from a file of its own beside the page (art/make.py makes them out of the painter's work). Until one is
   here its place is held by one plain spot of its colour, so nothing has to wait for it and nothing has to be made again when it comes. */
const ART = { at: null, tex: {}, props: {}, wait: 0, cb: [] };
function artUrl(f) { return (ART.at != null ? ART.at : typeof ART_AT === 'string' ? ART_AT : 'art/') + f + (typeof ART_V === 'string' ? '?' + ART_V : ''); }
async function artPic(bl, S) {       // the numbers in it as they are, also where it is clear (so that no dark rim comes round a leaf)
  if (typeof createImageBitmap === 'function') { try { return await createImageBitmap(bl, Object.assign({ premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, S ? { resizeWidth: S, resizeHeight: S, resizeQuality: 'high' } : {})); } catch (e) { /* (some know only the plain call) */ } }
  return new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(bl); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = no; i.src = u; });
}
async function artGet(f, n) { for (let i = 0; ; i++) { try { const r = await fetch(artUrl(f)); if (!r.ok) throw new Error(f + ': ' + r.status); return await (n || (x => x.blob()))(r); } catch (e) { if (i > 2) throw e; await new Promise(o => setTimeout(o, 700 * (i + 1))); } } }
function artDone() { ART.wait--; for (const c of ART.cb) c(); }
function artTex(name, hex, o) {       // hex: the plain spot, #rrggbbaa; o: { clamp, mirror, max, near: its numbers are not to be mixed; plain: never seen small, so it needs no smaller copies; then: called when the picture is here }
  if (ART.tex[name]) return ART.tex[name]; o = o || {}; const n = parseInt(hex.slice(1), 16), a = hex.length > 7, q = a ? [n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255] : [n >> 16, n >> 8 & 255, n & 255, 255];
  const t = ART.tex[name] = new THREE.Texture(); { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'), d = g.createImageData(1, 1); d.data.set(q); g.putImageData(d, 0, 0); t.image = c; }
  t.flipY = !!o.flip; t.format = THREE.RGBAFormat; t.wrapS = t.wrapT = o.clamp ? THREE.ClampToEdgeWrapping : o.mirror ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping; t.generateMipmaps = false; t.minFilter = t.magFilter = THREE.LinearFilter; t.anisotropy = Math.min(o.an || 4, GX.maxAniso || 1); t.needsUpdate = true;
  ART.wait++; artGet(name + '.webp').then(b => artPic(b, o.max && PB.k < 1 ? o.max : 0)).then(im => { t.image = im; if (o.near) t.minFilter = t.magFilter = THREE.NearestFilter; else if (o.plain) t.minFilter = THREE.LinearFilter; else { t.generateMipmaps = true; t.minFilter = t.lowF ? THREE.LinearMipmapNearestFilter : THREE.LinearMipmapLinearFilter; } t.needsUpdate = true; if (o.then) o.then(t); }).catch(e => console.warn('no picture: ' + e)).then(artDone); return t;
}
/* A file of props (figures/props.py): shapes that stand still, many to one painted sheet. artProps(name) gives { geo: {name: shape}, tex } once they are here. */
function artProps(f) {
  if (ART.props[f]) return ART.props[f]; ART.wait++;
  return ART.props[f] = (async () => {
    const a = await artGet(f + '.prop', r => r.arrayBuffer()), u = new Uint8Array(a), hl = new DataView(a).getUint32(4, true), H = JSON.parse(new TextDecoder().decode(u.subarray(8, 8 + hl))), b = await figBytes(u.subarray(8 + hl, 8 + hl + H.geo)), geo = {}; let p = 0;
    const u16 = n => { const r = new Uint16Array(n); for (let i = 0; i < n; i++, p += 2) r[i] = b[p] | b[p + 1] << 8; return r; };
    for (const q of H.items) {
      const n = q.n, P = [u16(n), u16(n), u16(n)], T = [u16(n), u16(n)], ix = u16(q.f * 3), N = new Int8Array(b.buffer, b.byteOffset + p, n * 3); p += n * 3 + (n * 3) % 2;
      const pos = new Float32Array(n * 3), uv = new Uint16Array(n * 2), nr = new Int8Array(n * 4); for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = q.lo[k] + (q.hi[k] - q.lo[k]) * P[k][i] / 65535; nr[i * 4 + k] = N[k * n + i]; } uv[i * 2] = T[0][i]; uv[i * 2 + 1] = T[1][i]; }
      const g = geo[q.name] = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere();
    }
    const im = await artPic(new Blob([u.subarray(8 + hl + H.geo)], { type: 'image/webp' }), PB.k < 1 && H.tex > 1024 ? 1024 : 0), t = new THREE.Texture(im); t.flipY = false; t.format = THREE.RGBAFormat; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = Math.min(4, GX.maxAniso || 1); t.needsUpdate = true; return { geo, tex: t, H };
  })().catch(e => { console.warn('no props: ' + e); return null; }).finally(artDone);
}
/* ---------- patterns ---------- */
/* Each is a short program that says, for every point of a square that repeats without a seam, how light it is and how high it stands. */
const SURF_LIB = `precision highp float; varying vec2 vUv; uniform float uSize;
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float vn(vec2 p, vec2 per){ vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.);
  float a = h1(mod(i, per)), b = h1(mod(i + vec2(1., 0.), per)), c = h1(mod(i + vec2(0., 1.), per)), d = h1(mod(i + 1., per)); return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
float fbm(vec2 uv, vec2 per){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * vn(uv * per + float(i) * 7.3, per); per *= 2.; a *= .5; } return s / .96875; }
float ridge(vec2 uv, vec2 per){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { float n = 1. - abs(2. * vn(uv * per + float(i) * 3.7, per) - 1.); s += a * n * n; per *= 2.; a *= .5; } return s / .96875; }
// cells: how far to the nearest border, which cell, how far to its middle
vec4 cells(vec2 p, vec2 per, float jit, float brick){
  vec2 n = floor(p), f = p - n, mg = vec2(0.), mr = vec2(0.); float md = 9.;
  for (int j = -1; j <= 1; j++) for (int i = -2; i <= 2; i++) { vec2 g = vec2(float(i), float(j)), c = mod(n + g, per), o = .5 + (h2(c + 3.1) - .5) * jit; o.x += brick * (mod(c.y, 2.) - .5); vec2 r = g + o - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
  float bd = 9.;
  for (int j = -2; j <= 2; j++) for (int i = -2; i <= 2; i++) { vec2 g = mg + vec2(float(i), float(j)), c = mod(n + g, per), o = .5 + (h2(c + 3.1) - .5) * jit; o.x += brick * (mod(c.y, 2.) - .5); vec2 r = g + o - f, q = r - mr; if (dot(q, q) > 1e-5) bd = min(bd, dot(.5 * (mr + r), normalize(q))); }
  return vec4(bd, h2(mod(n + mg, per) + 11.7), sqrt(md)); }
`;
const SURF_END = `void main(){ float e = 1. / uSize; vec2 a = S(vUv), b = S(vUv + vec2(e, 0.)), c = S(vUv + vec2(0., e)); vec2 n = vec2(a.y - b.y, a.y - c.y) / e * SLOPE; gl_FragColor = vec4(clamp(a.x, 0., 1.), clamp(n / (1. + abs(n) * .55) * .5 + .5, 0., 1.), clamp(LAST, 0., 1.)); }`;
const SURF_SRC = {
  // lumps and grit: what everything uneven takes its unevenness from
  dirt: [0.05, `vec2 S(vec2 uv){
    float n = fbm(uv + .02 * vec2(fbm(uv, vec2(7.)), fbm(uv + .5, vec2(7.))), vec2(5.)), g = fbm(uv, vec2(34.)), m = fbm(uv + .21, vec2(15.)); float H = n * .5 + g * .26 + m * .2, L = .3 + .32 * n + .2 * (g - .5) + .16 * (m - .5);
    vec4 q = cells(uv * 9. + n, vec2(9.), 1., 0.); float cr = smoothstep(.03, .0, q.x) * smoothstep(.52, .66, n); H -= cr * .12; L -= cr * .1;
    vec2 w = vec2(g, m) - .5; vec4 c = cells(uv * 17. + w * .5, vec2(17.), .95, 0.); if (c.y > .8) { float r = .1 + .24 * c.z * c.z, d = c.w + w.x * .35 + w.y * .2, k = smoothstep(r, r * .35, d); H = mix(H, H + .1 + .2 * k, k); L = mix(L, .4 + .24 * c.z + (g - .5) * .3, smoothstep(0., .5, k) * .85); L *= 1. - .25 * smoothstep(r * 1.6, r, d) * (1. - smoothstep(0., .4, k)); }
    return vec2(L, H); }`],
};
/* water: the slope of its small waves, two sorts of them, and the net of light (caustics) under it */
const SURF_WATER = `float wv(vec2 uv){ return fbm(uv + .03 * vec2(vn(uv * 5., vec2(5.)), vn(uv * 5. + 3., vec2(5.))), vec2(6.)); }
  float ca(vec2 uv){ vec4 c = cells(uv * 7. + .5 * vec2(fbm(uv, vec2(5.)), fbm(uv + .4, vec2(5.))), vec2(7.), 1., 0.); return c.x; }
  void main(){ float e = 1.5 / uSize, a = wv(vUv), b = wv(vUv + vec2(e, 0.)), c = wv(vUv + vec2(0., e)); vec2 n = vec2(a - b, a - c) / e * .16; gl_FragColor = vec4(clamp(n * .5 + .5, 0., 1.), pow(1. - smoothstep(0., .16, ca(vUv)), 2.), a); }`;

function surfBake(src, size, slope, last) {       // a surface, worked out by the card into a texture that repeats
  const r = GX.r, rt = new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, generateMipmaps: true, depthBuffer: false, stencilBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(2, GX.maxAniso || 1) });       // (seen from above, a surface is never very slanted)
  const m = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: SURF_LIB + (slope ? '#define SLOPE ' + slope.toFixed(4) + '\n' + src + SURF_END.replace('void main(){', last ? 'void main(){ S(vUv); float p0 = ps; ' : 'void main(){ ').replace('LAST', last ? 'p0' : 'a.y') : src), uniforms: { uSize: { value: size } }, depthTest: false, depthWrite: false });
  const P = SURF.quad || (SURF.quad = (() => { const s = new THREE.Scene(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); const q = new THREE.Mesh(g, null); q.frustumCulled = false; s.add(q); return { s, q, c: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1) }; })());
  P.q.material = m; r.setRenderTarget(rt); r.render(P.s, P.c); r.setRenderTarget(null); m.dispose(); return rt.texture;
}
function surfInit(size) {
  const T = SURF.tex; SURF.size = size; for (const k in SURF_SRC) T[k] = surfBake(SURF_SRC[k][1], 512, SURF_SRC[k][0]); T.water = surfBake(SURF_WATER, 512);
  T.grass = artTex('grass', '#808080', { an: 2 }); T.earth = artTex('dirt', '#808080', { an: 2 }); T.pave = artTex('pave', '#87959000', { an: 2 }); T.rock = artTex('rock', '#7a8278', { an: 2 }); artGet('slabs.webp').then(b => artPic(b, 0)).then(im => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); SURF.slabs = { n: im.width, d: g.getImageData(0, 0, im.width, im.height).data }; if (typeof slabsLay === 'function') slabsLay(); }).catch(e => console.warn('no picture: ' + e));
  for (const [k, c] of [['leaf', '#5e7c4f00'], ['pine', '#3c566800'], ['blossom', '#c58ece00'], ['blades', '#4a6f4500']]) T[k] = artTex(k, c, { clamp: true });
  SURF.ok = true;
}

/* ---------- the materials ----------
   Everything is painted: its own light and shade are in its picture, so the lamp only leans on it (CEL, 05ab_fig), and shade is a cooler,
   darker version of the thing and never black. Colours are mixed as they are to be seen, the way paint is mixed, and only at the end turned
   into light (pdec). */
/* Light that would come out whiter than white is bent over instead of cut off, so that a sunlit stone keeps its colour and its grain. */
const SURF_SHOULDER = '{ vec3 hc = gl_FragColor.rgb; float hm = max(hc.r, max(hc.g, hc.b)); if (hm > 0.62) gl_FragColor.rgb = hc * ((0.62 + 0.38 * (1.0 - exp((0.62 - hm) / 0.38))) / hm); }\n';
/* The ground. What lies where is told by a mask painted with the map (05b_world: red: the roads' paving; green: bare earth; blue: the
   yards' slabs; the fourth: the river's bed); the rest is grass. One thing runs softly into the other, broken up by the brushwork; where the
   land is steep the rock comes through. The tint (map) lays shade under the walls and the sides' colours over it all. */
const GROUND_C = {
  day: { g0: '#709257', g1: '#5e844e', g2: '#477045', gc: '#4c7f5b', gw: '#7d9459', d0: '#98956f', d1: '#7b815a', d2: '#5c7049', p: '#d3dbec', r0: '#ffffff', r1: '#55695a', b0: '#56695a' },
  gloom: { g0: '#5a6a58', g1: '#46574c', g2: '#35443f', gc: '#3f5a58', gw: '#66644e', d0: '#77706a', d1: '#5c5652', d2: '#454541', p: '#b9bcc8', r0: '#b4b6c4', r1: '#3c4648', b0: '#3c4a48' },
};
/* The air over the land: a breath of green mist that lies on the ground, the stones and the leaves, and on nobody who walks there: nothing of the land is
   black, and whoever stands before it stands out. hazeOn: the last thing done to a material of the land. */
let HAZE = null; function hazeSet(gloom) { HAZE = HAZE || { value: new THREE.Vector4() }; if (gloom) HAZE.value.set(0.0045, 0.0065, 0.0085, 0.98); else HAZE.value.set(0.0150, 0.0235, 0.0175, 0.945); return HAZE; }
function hazeOn(sh) { sh.uniforms.uHaze = HAZE || hazeSet(WORLD.gloom); sh.fragmentShader = 'uniform vec4 uHaze;\n' + sh.fragmentShader.replace('#include <tonemapping_fragment>', 'gl_FragColor.rgb = gl_FragColor.rgb * uHaze.a + uHaze.rgb;\n#include <tonemapping_fragment>'); }
const groundCol = gloom => { const C = GROUND_C[gloom ? 'gloom' : 'day']; return k => { const n = parseInt(C[k].slice(1), 16); return 'vec3(' + [n >> 16, n >> 8 & 255, n & 255].map(v => (v / 255).toFixed(4)).join(', ') + ')'; }; };
/* what lies at P: grass in its greens, bare earth, the river's bed (c); gd, dd: the brushwork of the grass and of the earth, br how light the first is */
const groundMix = col => `float lo = texture2D(tN, P * 0.031).w, lo2 = texture2D(tN, P.yx * 0.083 + 0.3).w, lb = texture2D(tN, P * 0.017 + 0.6).w, n1 = lo * 0.6 + lo2 * 0.4 + br * 0.10;
      vec3 c = mix(${col('g2')}, ${col('g1')}, smoothstep(0.36, 0.50, n1)); c = mix(c, ${col('g0')}, smoothstep(0.48, 0.64, n1)); c = mix(c, ${col('gc')}, smoothstep(0.50, 0.66, lb) * 0.60); c = mix(c, ${col('gw')}, smoothstep(0.52, 0.70, texture2D(tN, P * 0.043 + 0.17).w) * 0.45); c *= gd;
      float bare = mk.g * (0.58 - 0.10 * mk.r) + (lo2 - 0.5) * 0.80 + (lo - 0.5) * 1.10 - br * 0.35, wd = smoothstep(0.42, 0.78, bare);
      { vec3 d = mix(${col('d1')}, ${col('d0')}, smoothstep(0.42, 0.62, lo2 * 0.6 + lo * 0.4)); d = mix(${col('d2')}, d, smoothstep(0.40, 0.80, bare)) * dd; c = mix(c, d, wd * 0.92); }
      if (mk.a > 0.01) c = mix(c, ${col('b0')} * (0.8 + 0.5 * lo2) * gd, smoothstep(0.25, 0.7, mk.a + (lo2 - 0.5) * 0.4));`;
/* On Low and Medium the mixing is done once, for the whole map (groundBake: its colours, and in the fourth channel where the slabs are), and the ground asks only
   for that, the brush's strokes, the slabs and the rock. */
function groundBake(mask, gloom, rt) {
  const r = GX.r, col = groundCol(gloom), S = WORLD.msize; rt = rt || new THREE.WebGLRenderTarget(S, S, { minFilter: THREE.LinearMipmapNearestFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: false });
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uMask: { value: mask }, tN: { value: SURF.tex.dirt } }, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D uMask, tN; varying vec2 vUv; void main() { vec2 P = vUv * ${WM.toFixed(2)}; vec4 mk = texture2D(uMask, vUv); vec3 gd = vec3(1.0), dd = vec3(1.0); float br = 0.0; ${groundMix(col)} gl_FragColor = vec4(clamp(c, 0.0, 1.0), smoothstep(0.35, 0.65, mk.b)); }` });
  SURF.quad.q.material = m; const o = r.getRenderTarget(), sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(rt); r.render(SURF.quad.s, SURF.quad.c); r.setRenderTarget(o); r.shadowMap.autoUpdate = sh; m.dispose(); return rt;
}
function groundMat(q, tint, mask, gloom) {       // mask: below High, what groundBake made of it. Low has its rock laid from above, the others from three sides
  const T = SURF.tex, full = q > 1, tri = q > 0, M = new THREE.MeshToonMaterial({ map: tint }), col = groundCol(gloom);
  for (const t of [T.grass, T.pave, T.rock]) { const mf = tri ? THREE.LinearMipmapLinearFilter : THREE.LinearMipmapNearestFilter, an = tri ? Math.min(2, GX.maxAniso || 1) : 1; t.lowF = !tri; if (t.generateMipmaps && (t.minFilter !== mf || t.anisotropy !== an)) { t.minFilter = mf; t.anisotropy = an; t.needsUpdate = true; } else t.anisotropy = an; }
  M.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uMask: { value: mask }, tG: { value: T.grass }, tD: { value: T.earth }, tP: { value: T.pave }, tR: { value: T.rock }, tN: { value: T.dirt } });
    sh.vertexShader = 'varying vec3 vWp; varying vec3 vWn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp = (modelMatrix * vec4(position, 1.0)).xyz; vWn = normal;');
    sh.fragmentShader = 'varying vec3 vWp; varying vec3 vWn; uniform sampler2D uMask, tG, tP, tR' + (full ? ', tD, tN' : '') + ';\n' + PAINT_DEC + celInto(sh.fragmentShader).replace('#include <map_fragment>', `
      vec3 tint = mapTexelToLinear(texture2D(map, vUv)).rgb * 2.0, Ng = normalize(vWn); vec2 P = vWp.xz; vec4 mk = texture2D(uMask, P / ${WM.toFixed(2)}); vec3 gd = texture2D(tG, P * 0.17).rgb * 2.0; float sl = 1.0 - Ng.y;
      ` + (full ? `vec3 dd = texture2D(tD, P * 0.15).rgb * 2.0; float br = gd.g - 1.0; ${groundMix(col)}
      { vec4 t = texture2D(tP, P * 0.132); float w = t.a * smoothstep(0.35, 0.65, mk.b);       // (which stones are there was settled beforehand: slabsLay)
        c = mix(c, t.rgb * ${col('p')} * (0.88 + 0.24 * lo2), w); }
      ` : `vec3 c = mk.rgb * gd; ${tri ? 'float lo2 = 0.5 + (gd.g - 1.0) * 0.35; ' : ''}{ vec4 t = texture2D(tP, P * 0.132); c = mix(c, t.rgb * ${col('p')}, t.a * mk.a); }
      `) + (tri ? `float wr = smoothstep(0.030, 0.16, sl + (lo2 - 0.5) * 0.06); if (wr > 0.01) { vec3 aw = pow(abs(Ng), vec3(4.0)); aw.xz += 0.02; aw /= aw.x + aw.y + aw.z; vec3 t = texture2D(tR, vWp.zy * 0.30).rgb * aw.x + texture2D(tR, vWp.xy * 0.30 + 0.37).rgb * aw.z + texture2D(tR, P * 0.30).rgb * aw.y;
        t = mix(t * ${col('r1')} * 1.25, t * ${col('r0')}, smoothstep(0.25, 0.85, Ng.y + 0.35 * smoothstep(0.1, 0.9, vWp.y) + Ng.z * 0.25)); t = mix(t, c * 0.92, smoothstep(0.80, 0.93, Ng.y + (lo2 - 0.5) * 0.25)); c = mix(c, t, wr); }`
      : `if (sl > 0.05) c = mix(c, texture2D(tR, P * 0.30).rgb * ${col('r1')} * 1.5, smoothstep(0.05, 0.12, sl));`) + `
      diffuseColor.rgb = pdec(clamp(c, 0.0, 1.0)) * tint;`).replace('#include <lights_toon_fragment>', '#include <lights_toon_fragment>\n celTone = vec3(0.42, 0.50, 0.52); celLo = -0.2; celHi = 0.9; ' + CEL_K); hazeOn(sh);
  };
  M.customProgramCacheKey = () => 'ground' + q + (gloom ? 'g' : 'd'); return M;
}
/* Rock painted all over with the wall's stone, for what has no picture of its own (rubble, statues, spikes): col: its colour, half grey as it is painted. */
const ROCK3 = 'vec3 rock3(sampler2D t, vec3 p, vec3 n) { vec3 a = pow(abs(n), vec3(4.0)); a /= a.x + a.y + a.z; return texture2D(t, p.zy).rgb * a.x + texture2D(t, p.xy + 0.37).rgb * a.z + texture2D(t, p.xz + 0.71).rgb * a.y; }\n';
function plainStone(hex, rough) {
  const k = 'ps' + hex; if (GX.mat[k]) return GX.mat[k]; const M = GX.mat[k] = new THREE.MeshToonMaterial({ color: lin(hex) });
  M.onBeforeCompile = sh => {
    sh.uniforms.tR = { value: SURF.tex.rock }; sh.vertexShader = 'varying vec3 vOp; varying vec3 vOn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOp = position; vOn = normal;');
    sh.fragmentShader = 'varying vec3 vOp; varying vec3 vOn; uniform sampler2D tR;\n' + PAINT_DEC + ROCK3 + celInto(sh.fragmentShader).replace('#include <color_fragment>', 'diffuseColor.rgb *= pdec(rock3(tR, vOp * 0.9, normalize(vOn))) * 4.2;').replace('#include <lights_toon_fragment>', '#include <lights_toon_fragment>\n' + CEL_K); hazeOn(sh);
  };
  M.customProgramCacheKey = () => 'pstone'; return M;
}
/* A prop with its own painted sheet (artProps). col of each copy leans its colour that way, white leaves it. */
/* Carved stones sunk in the ground (rune.webp: a round one, and a broken slab), the runes in them alight in the colour of each copy. */
function runeMat() {
  if (GX.mat.rune) return GX.mat.rune; const T = artTex('rune', '#80808000', { clamp: 1, an: 4 }), M = GX.mat.rune = new THREE.MeshToonMaterial({ color: 0xffffff, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  M.onBeforeCompile = sh => {
    sh.uniforms.tS = { value: T }; sh.uniforms.uRT = TIME; sh.vertexShader = 'varying vec2 vSv; varying vec3 vIc; varying float vPh;\n' + sh.vertexShader.replace('#include <color_vertex>', '').replace('#include <begin_vertex>', '#include <begin_vertex>\n vSv = uv; vIc = vec3(1.0); vPh = 0.0;\n#ifdef USE_INSTANCING_COLOR\n vIc = instanceColor;\n#endif\n#ifdef USE_INSTANCING\n vPh = instanceMatrix[3].x * 0.7 + instanceMatrix[3].z;\n#endif').replace('#include <uv_vertex>', '');
    sh.fragmentShader = 'varying vec2 vSv; varying vec3 vIc; varying float vPh; uniform sampler2D tS; uniform float uRT;\n' + PAINT_DEC + celInto(sh.fragmentShader).replace('#include <color_fragment>', 'vec4 pS = texture2D(tS, vSv); if (pS.a < 0.02) discard; vec3 pC = pdec(pS.rgb); float gl = smoothstep(0.10, 0.34, min(pS.g, pS.b) - pS.r), lm = max(pS.g, pS.b); diffuseColor.rgb = mix(pC * vec3(1.42, 1.48, 1.40), vIc * 0.12, gl); diffuseColor.a = pS.a;').replace('#include <lights_toon_fragment>', '#include <lights_toon_fragment>\n celTone = vec3(0.42, 0.50, 0.52); celLo = -0.2; celHi = 0.9; ' + CEL_K)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += mix(vIc * lm, vec3(1.0), smoothstep(0.86, 1.0, lm) * 0.45) * gl * (0.85 + 0.30 * sin(uRT * 1.4 + vPh));'); hazeOn(sh);
  };
  M.customProgramCacheKey = () => 'rune'; return M;
}
/* The painted crystals (keep.py's c2, c3) in any colour: their light and shade kept, their blue left behind. col: a colour to follow */
function shardMat(tex, col, fog) {
  const M = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: fog !== false });
  M.onBeforeCompile = sh => { sh.uniforms.tS = { value: tex }; sh.uniforms.uCol = { value: col }; sh.vertexShader = 'varying vec2 vSv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSv = uv;').replace('#include <uv_vertex>', '');
    sh.fragmentShader = 'varying vec2 vSv; uniform sampler2D tS; uniform vec3 uCol;\n' + PAINT_DEC + sh.fragmentShader.replace('#include <color_fragment>', 'vec3 pC = pdec(texture2D(tS, vSv).rgb); float l = dot(pC, vec3(0.30, 0.42, 0.28)); vec3 dp = uCol * uCol * 0.16 + vec3(0.010, 0.012, 0.055); diffuseColor.rgb = mix(mix(dp, uCol * 1.15, smoothstep(0.02, 0.52, l)), vec3(1.0), smoothstep(0.45, 0.92, l) * 0.80);       // (deep in the stone the dark of the night, then its colour, and white where the light is caught)'); };
  M.customProgramCacheKey = () => 'shard'; return M;
}
function propMat(name, tex, o) {       // o: ghost: seen through; lit: its fourth number says where it is alight (figures/props/keep.py)
  o = o || {}; const k = 'pr' + name + (o.ghost ? 'g' : '') + (o.set ? 's' : ''); if (GX.mat[k]) return GX.mat[k]; const M = GX.mat[k] = new THREE.MeshToonMaterial(o.ghost ? { color: 0xffffff, transparent: true, opacity: 0.38, depthWrite: false } : { color: 0xffffff, vertexColors: !!o.set }), lit = !!o.lit, land = name === 'rocks';
  M.onBeforeCompile = sh => {
    sh.uniforms.tS = { value: tex }; sh.vertexShader = 'varying vec2 vSv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSv = uv;').replace('#include <uv_vertex>', '');
    sh.fragmentShader = 'varying vec2 vSv; uniform sampler2D tS;\n' + PAINT_DEC + celInto(sh.fragmentShader).replace('#include <color_fragment>', '#include <color_fragment>\n vec4 pS = texture2D(tS, vSv); vec3 pC = pdec(pS.rgb); diffuseColor.rgb *= pC' + (o.set ? ' * 2.0' : '') + ';').replace('#include <lights_toon_fragment>', '#include <lights_toon_fragment>\n celTone = vec3(0.60, 0.66, 0.70); celLo = -0.8; celHi = 0.5; ' + CEL_K)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (lit ? ' totalEmissiveRadiance += pC * pC * (1.0 - pS.a) * 0.75;' : '')).replace('#include <tonemapping_fragment>', (lit ? ' gl_FragColor.a = opacity;\n' : '') + '#include <tonemapping_fragment>'); if (land) hazeOn(sh);
  };
  M.customProgramCacheKey = () => 'prop' + (lit ? 'l' : '') + (land ? 'h' : '') + (o.set ? 's' : ''); return M;
}
/* Leaves. A crown is a couple of dozen cards with a painted clump on each (its picture k); they are lit as the round crown they make up. The
   trunk is of the same mesh: its corners have a texture place left of -1. The colour of a copy leans the picture's that way (white leaves it),
   the corners' own say how deep in the crown they are. sway: how much the wind moves them. Whatever is drawn is solid (its fourth channel
   full: what is not is taken for alight, POST). */
const LEAF_CUT = `float lA = tl.a * (1.0 + max(0.0, 0.5 * log2(max(dot(dFdx(vLuv * 256.0), dFdx(vLuv * 256.0)), dot(dFdy(vLuv * 256.0), dFdy(vLuv * 256.0))))) * 0.3);`;
function leafMat(k, sway) {
  const key = 'lf' + k; if (GX.mat[key]) return GX.mat[key]; const M = GX.mat[key] = new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide });
  M.onBeforeCompile = sh => {
    swayInject(sway, 0.25)(sh); sh.uniforms.tL = { value: SURF.tex[k] }; sh.uniforms.tN = { value: SURF.tex.dirt };
    sh.vertexShader = 'attribute vec2 luv; varying vec2 vLuv; varying vec3 vBk;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vLuv = luv; vBk = color;');
    sh.fragmentShader = 'uniform sampler2D tL, tN; varying vec2 vLuv; varying vec3 vBk;\n' + PAINT_DEC + celInto(sh.fragmentShader).replace('#include <color_fragment>', `
      vec4 tl = texture2D(tL, vLuv); ${LEAF_CUT} bool wood = vLuv.x < -0.9;
      if (wood) diffuseColor.rgb = vBk * (0.40 + 1.25 * texture2D(tN, vec2(vLuv.x * 0.85, vLuv.y * 0.16 + 0.2)).w); else { if (lA < 0.45) discard; float ao = max(vBk.r, max(vBk.g, vBk.b)); diffuseColor.rgb = diffuse * pdec(tl.rgb) * vColor / max(ao, 0.05) * mix(${k === 'blades' ? 'vec3(0.40, 0.56, 0.44)' : 'vec3(0.26, 0.33, 0.42)'}, vec3(${({ pine: '1.75', blossom: '1.06, 1.20, 1.50', leaf: '1.20', blades: '1.12' })[k]}), smoothstep(0.10, 0.95, ao)); }`)
      .replace(/gl_FrontFacing/g, 'true').replace('#include <lights_toon_fragment>', '#include <lights_toon_fragment>\n celTone = vec3(0.62, 0.70, 0.78); celLo = -0.7; celHi = 0.7; ' + CEL_K); hazeOn(sh);
  };
  M.customProgramCacheKey = () => key; return M;
}
function leafDepth(k) {       // the shade the leaves throw: with the same holes in it
  const key = 'ld' + k; if (GX.mat[key]) return GX.mat[key]; const M = GX.mat[key] = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  M.onBeforeCompile = sh => { sh.uniforms.tL = { value: SURF.tex[k] }; sh.vertexShader = 'attribute vec2 luv; varying vec2 vLuv;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLuv = luv;'); sh.fragmentShader = 'uniform sampler2D tL; varying vec2 vLuv;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'if (vLuv.x > -0.9 && texture2D(tL, vLuv).a < 0.4) discard;'); };
  M.customProgramCacheKey = () => 'leafd'; return M;
}
/* Blades of grass: lit from both sides alike (their corners' colours say how light). */
function bladeMat(sway) {
  const key = 'bl' + sway; if (GX.mat[key]) return GX.mat[key]; const M = GX.mat[key] = new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide });
  M.onBeforeCompile = sh => { swayInject(sway, 0.0)(sh); sh.fragmentShader = celInto(sh.fragmentShader).replace(/gl_FrontFacing/g, 'true').replace('#include <lights_toon_fragment>', '#include <lights_toon_fragment>\n celTone = vec3(0.72, 0.78, 0.82); celBias = 0.3; ' + CEL_K); hazeOn(sh); };
  M.customProgramCacheKey = () => key; return M;
}

/* ---------- shapes ---------- */
/* Many-cornered things put together by hand: cards of leaves, blades, trunks. Corners are [place, which way they are lit, colour, place in
   the texture]. */
class Mesher {
  constructor() { this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  v(x, y, z, nx, ny, nz, r, g, b, u, v) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.c.push(r, g, b); this.u.push(u == null ? -2 : u, v || 0); return this.p.length / 3 - 1; }
  add(g, col, bark, sh) {       // a plain shape laid in; bark: how its surface goes up it (across, along) for the trunk's texture
    const P = g.attributes.position, N = g.attributes.normal, b = this.p.length / 3, c = lin(col), s = sh == null ? 0.7 : sh; let y0 = 1e9, y1 = -1e9; for (let i = 0; i < P.count; i++) { y0 = Math.min(y0, P.getY(i)); y1 = Math.max(y1, P.getY(i)); }
    for (let i = 0; i < P.count; i++) { const k = s + (1 - s) * (P.getY(i) - y0) / (y1 - y0 || 1), a = Math.atan2(N.getX(i), N.getZ(i)); this.v(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), c.r * k, c.g * k, c.b * k, -3 + Math.abs(a) / Math.PI * (bark || 1), P.getY(i) * 1.6); }
    if (g.index) { const I = g.index.array; for (let i = 0; i < I.length; i++) this.i.push(b + I[i]); } else for (let i = 0; i < P.count; i++) this.i.push(b + i); g.dispose(); return this;
  }
  blade(x, z, y, h, w, ry, bend, c0, c1, n) {       // one blade of grass, from its foot to its point, bent over
    const a = lin(c0), b = lin(c1), s = Math.sin(ry), c = Math.cos(ry), o = this.p.length / 3; n = n || 4;
    for (let i = 0; i <= n; i++) { const t = i / n, q = w * (1 - t * t * 0.92) * (0.72 + 0.6 * t * (1 - t) * 2), d = bend * t * t, yy = y + h * t * (1 - 0.22 * Math.abs(bend) / (h || 1) * t), X = x + s * d, Z = z + c * d, k = 0.35 + 0.65 * t, R = (a.r + (b.r - a.r) * t) * k, G = (a.g + (b.g - a.g) * t) * k, B = (a.b + (b.b - a.b) * t) * k, ny = 0.86, nx = s * 0.35, nz = c * 0.35;
      if (i === n) this.v(X, yy, Z, nx, ny, nz, R, G, B); else { this.v(X + c * q, yy, Z - s * q, nx + c * 0.3, ny, nz - s * 0.3, R, G, B); this.v(X - c * q, yy, Z + s * q, nx - c * 0.3, ny, nz + s * 0.3, R, G, B); } }
    for (let i = 0; i < n - 1; i++) { const k = o + i * 2; this.i.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } this.i.push(o + (n - 1) * 2, o + (n - 1) * 2 + 1, o + n * 2); return this;
  }
  geo() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('luv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
/* A stone: a ball pushed in and out by a few broad bumps and cut flat here and there, as a boulder is. */
function stoneGeo(seed, ws, hs, flat) {
  const g = new THREE.SphereGeometry(1, ws, hs), P = g.attributes.position, cuts = []; for (let i = 0; i < 9; i++) { const a = hash2(i, seed, 401) * TAU, y = hash2(i, seed, 402) * 1.7 - 0.7, r = Math.sqrt(Math.max(0, 1 - y * y)); cuts.push([Math.cos(a) * r, y, Math.sin(a) * r, 0.62 + hash2(i, seed, 403) * 0.24]); }
  const n3 = (x, y, z) => vnoise(x + 7, y + z * 1.7 + 3, seed) + vnoise(z + 11, x * 0.8 + y + 5, seed + 9) - 1;
  for (let i = 0; i < P.count; i++) {
    let x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = 1 + 0.26 * n3(x * 1.4, y * 1.4, z * 1.4) + 0.1 * n3(x * 3.4, y * 3.4, z * 3.4);
    for (const c of cuts) { const d = x * c[0] + y * c[1] + z * c[2]; if (d * r > c[3]) r += (c[3] / d - r) * 0.86; }
    P.setXYZ(i, x * r, y * r * (flat || 0.8), z * r);
  }
  g.deleteAttribute('uv'); g.computeVertexNormals(); { const N = g.attributes.normal, w = ws + 1; for (let j = 0; j <= hs; j++) { const a = j * w, b = a + ws, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } }
  const C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const k = 0.42 + 0.58 * smooth((P.getY(i) + 0.7) / 1.1); C[i * 3] = C[i * 3 + 1] = C[i * 3 + 2] = k; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g;
}

/* ---------- fire ----------
   Flames that turn to whoever looks at them, drawn by the card out of the same noise the ground is made of: any number of them in one
   piece. F: [x, y, z, how high, its own start] of each. */
function fireMesh(F) {
  const n = F.length, c = new Float32Array(n * 12), u = new Float32Array(n * 16), ix = []; F.forEach(([x, y, z, h, sd], i) => { [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(([a, b], j) => { c.set([x, y, z], (i * 4 + j) * 3); u.set([a, b, h, sd], (i * 4 + j) * 4); }); const o = i * 4; ix.push(o, o + 1, o + 2, o, o + 2, o + 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(c, 3)); g.setAttribute('aF', new THREE.BufferAttribute(u, 4)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
  const m = GX.mat.fire || (GX.mat.fire = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: TIME, tN: { value: SURF.tex.dirt } },
    vertexShader: 'attribute vec4 aF; varying vec3 vU; void main(){ vU = vec3(aF.xy, aF.w); vec4 v = viewMatrix * modelMatrix * vec4(position, 1.0); vec3 up = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz * vec3(1.0, 1.0, 0.35)); v.xyz += vec3(aF.x * aF.z * 0.46, 0.0, 0.0) + up * aF.y * aF.z * 1.12 + vec3(0.0, 0.0, 0.1); gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform float uT; uniform sampler2D tN; varying vec3 vU; void main(){ float y = vU.y, t = uT + vU.z * 7.0; vec2 q = vec2(vU.x * 0.16 + vU.z, y * 0.20 - t * 0.34); float a = texture2D(tN, q).w, b = texture2D(tN, q * 2.3 + vec2(0.3, -t * 0.22)).w, n = a * 0.62 + b * 0.38;
      float x = vU.x + (n - 0.5) * (0.5 + 1.5 * y), w = 0.62 * pow(max(0.0, 1.0 - y), 0.62) * smoothstep(-0.12, 0.16, y); float d = 1.0 - abs(x) / max(w, 0.001); d = clamp(d + (n - 0.52) * 1.3 * y, 0.0, 1.0); float f = smoothstep(0.0, 0.42, d) * smoothstep(1.0, 0.62, y);
      vec3 c = mix(vec3(0.75, 0.10, 0.02), vec3(1.0, 0.42, 0.07), smoothstep(0.1, 0.5, d)); c = mix(c, vec3(1.0, 0.86, 0.42), smoothstep(0.42, 0.95, d * (1.1 - 0.5 * y))); gl_FragColor = vec4(c * f * 1.25, 1.0); }` }));
  const o = new THREE.Mesh(g, m); o.renderOrder = 3; o.matrixAutoUpdate = false; return o;
}
/* Tongues of flame with a course of their own (the wings Halvar spreads): each a ribbon along a bent line, always broad side on to whoever looks,
   its edge eaten away by the same noise as it runs toward the tip, deep in colour there and all but white at its heart.
   L: of each { p: the points of its line, w: half its width at each, c: its colour at each, u: how far along the flame its two ends are }. */
function flameMesh(L) {
  const P = [], T = [], F = [], C = [], ix = [], col = new THREE.Color(); let nv = 0;
  L.forEach(({ p, w, c, u }, k) => { const n = p.length, [u0, u1] = u || [0, 1], sd = ((k * 0.61803) % 1) * 5;
    p.forEach((a, i) => { const q = p[Math.min(n - 1, i + 1)], r = p[Math.max(0, i - 1)]; col.set(c[i]);
      for (const e of [-1, 1]) { P.push(a[0], a[1], a[2]); T.push(q[0] - r[0], q[1] - r[1], q[2] - r[2]); F.push(e, u0 + (u1 - u0) * i / (n - 1), w[i], sd); C.push(col.r, col.g, col.b); }
      if (i) { const o = nv + i * 2; ix.push(o - 2, o - 1, o, o - 1, o + 1, o); } }); nv += n * 2; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 4)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(ix); g.computeBoundingSphere(); g.boundingSphere.radius += 0.3;
  const m = GX.mat.flame || (GX.mat.flame = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, premultipliedAlpha: true, uniforms: { uT: TIME, tN: { value: SURF.tex.dirt } },
    vertexShader: `attribute vec3 aT, aC; attribute vec4 aF; varying vec4 vF; varying vec4 vC; void main(){ vF = aF; vec4 v = modelViewMatrix * vec4(position, 1.0); vec3 tv = (modelViewMatrix * vec4(aT, 0.0)).xyz, s = cross(tv, v.xyz); float l = length(s); vC = vec4(aC, smoothstep(0.12, 0.55, l / max(1e-6, length(tv) * length(v.xyz))));       // (seen end on, it goes)
      v.xyz += (l > 1e-6 ? s / l : vec3(1.0, 0.0, 0.0)) * aF.x * aF.z * length(modelViewMatrix[0].xyz); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform float uT; uniform sampler2D tN; varying vec4 vF; varying vec4 vC; void main(){ float u = vF.y, t = uT * 0.9 + vF.w * 7.0; vec2 q = vec2(vF.x * 0.075 + vF.w, u * 0.20 - t * 0.26); float a = texture2D(tN, q).w, b = texture2D(tN, q * 2.3 + vec2(0.3, -t * 0.17)).w, n = a * 0.62 + b * 0.38;
      float x = vF.x + (n - 0.5) * (0.5 + 1.3 * u), d = clamp(1.0 - abs(x) + (n - 0.54) * 1.5 * u, 0.0, 1.0), f = smoothstep(0.05, 0.22, d) * smoothstep(1.0, 0.80, u + (n - 0.5) * 0.7) * smoothstep(-0.01, 0.10, u) * vC.a;
      vec3 k = vC.rgb, c = mix(k * k * k * 0.85, k * k, smoothstep(0.08, 0.30, d)); c = mix(c, k, smoothstep(0.34, 0.60, d)); c = mix(c, mix(k, vec3(1.0, 0.93, 0.66), 0.62), smoothstep(0.70, 0.98, d * (1.14 - 0.55 * u))); gl_FragColor = vec4(c * f, f * 0.80); }` }));
  const o = new THREE.Mesh(g, m); o.renderOrder = 3; return o;
}
