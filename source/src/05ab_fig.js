/* ---------- figures: the heroes' bodies ----------
   A hero's body, its clothes and its hair are made ahead of time (figures/*.py) and come as one file each, models/<key>.fig: a skin of
   triangles tied to the bones the game moves, and one sheet of paint. The paint has no colours in it, only light and shade, where the
   second colour of a thing shows and where it is alight; the colours are the look's (heroLook), so every skin of a hero wears the same
   file. What a hero carries, and what floats or burns about it, is still built here on its bones (HERO_KIT, 05c_models.js).
   Files come in as they are wanted; until one is here the hero is drawn as it was before there were any (HERO_BUILD). */
const FIG = { got: {}, want: {}, on: true, at: null, seen: 0, cb: [] };
function figUrl(k) { return (FIG.at != null ? FIG.at : typeof FIG_AT === 'string' ? FIG_AT : 'models/') + k + '.fig'; }
function inflateRaw(src) {       // for browsers that cannot do it themselves
  const out = []; let p = 0, bit = 0, buf = 0; const bits = n => { while (bit < n) { buf |= src[p++] << bit; bit += 8; } const v = buf & ((1 << n) - 1); buf >>>= n; bit -= n; return v; };
  const mk = L => { const c = new Uint16Array(16), o = new Uint16Array(16), s = new Uint16Array(L.length); for (const l of L) c[l]++; c[0] = 0; for (let i = 1; i < 16; i++) o[i] = o[i - 1] + c[i - 1]; L.forEach((l, i) => { if (l) s[o[l]++] = i; }); return { c, s }; };
  const sym = h => { let code = 0, first = 0, idx = 0; for (let l = 1; l < 16; l++) { code |= bits(1); const n = h.c[l]; if (code - n < first) return h.s[idx + (code - first)]; idx += n; first = (first + n) << 1; code <<= 1; } return -1; };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DE = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13], OR = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
  for (let end = 0; !end;) {
    end = bits(1); const ty = bits(2); if (ty === 0) { bit = buf = 0; let n = src[p] | src[p + 1] << 8; p += 4; while (n--) out.push(src[p++]); continue; }
    let lh, dh; if (ty === 1) { const L = []; for (let i = 0; i < 288; i++) L.push(i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8); lh = mk(L); dh = mk(new Array(30).fill(5)); }
    else { const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, C = new Array(19).fill(0); for (let i = 0; i < nc; i++) C[OR[i]] = bits(3); const ch = mk(C), L = []; while (L.length < nl + nd) { const s = sym(ch); if (s < 16) L.push(s); else { let v = 0, n; if (s === 16) { v = L[L.length - 1]; n = 3 + bits(2); } else n = s === 17 ? 3 + bits(3) : 11 + bits(7); while (n--) L.push(v); } } lh = mk(L.slice(0, nl)); dh = mk(L.slice(nl)); }
    for (;;) { const s = sym(lh); if (s === 256) break; if (s < 256) out.push(s); else { const n = LB[s - 257] + bits(LE[s - 257]), d = sym(dh), o = DB[d] + bits(DE[d]); for (let i = 0, b = out.length - o; i < n; i++) out.push(out[b + i]); } }
  }
  return Uint8Array.from(out);
}
async function figBytes(z) { if (typeof DecompressionStream === 'function') { try { return new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { /* (a browser that has it, but not of this kind) */ } } return inflateRaw(z); }
function figRead(H, b) {       // the shape out of its bytes: each row of numbers was written as the steps from one to the next
  const n = H.n, f = H.f; let p = 0; const r8 = (m, sg) => { const a = sg ? new Int8Array(m) : new Uint8Array(m); let v = 0; for (let i = 0; i < m; i++) { v = (v + b[p + i]) & 255; a[i] = v; } p += m; return a; }, r16 = m => { const a = new Uint16Array(m); let v = 0; for (let i = 0; i < m; i++) { v = (v + (b[p + i] | b[p + m + i] << 8)) & 65535; a[i] = v; } p += 2 * m; return a; };
  const weave = (rows, k, C) => { const a = new C(n * k); rows.forEach((r, j) => { for (let i = 0; i < n; i++) a[i * k + j] = r[i]; }); return a; };
  const q = [r16(n), r16(n), r16(n)], pos = new Float32Array(n * 3); for (let j = 0; j < 3; j++) { const lo = H.lo[j], s = (H.hi[j] - lo) / 8191; for (let i = 0; i < n; i++) pos[i * 3 + j] = lo + q[j][i] * s; }
  const nr = weave([r8(n, 1), r8(n, 1), r8(n, 1)], 4, Int8Array), uv = weave([r16(n), r16(n)].map(a => a.map(v => v * 16)), 2, Uint16Array), wi = weave([r8(n), r8(n), r8(n), r8(n)], 4, Uint8Array), ww = weave([r8(n), r8(n), r8(n), r8(n)], 4, Uint8Array), sl = weave([r8(n), r8(n), r8(n)], 4, Uint8Array), ix = r16(f * 3), ix1 = H.f1 ? r16(H.f1 * 3) : null;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(wi, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(ww, 4, true)); g.setAttribute('slot', new THREE.BufferAttribute(sl, 4)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  { const M = new Map(), id = new Int32Array(n), sx = [], on = new Int8Array(n * 4); for (let i = 0; i < n; i++) { const k = q[0][i] + q[1][i] * 65536 + q[2][i] * 4294967296; let j = M.get(k); if (j === undefined) { j = sx.length / 3; M.set(k, j); sx.push(0, 0, 0); } id[i] = j; for (let e = 0; e < 3; e++) sx[j * 3 + e] += nr[i * 4 + e]; }
    for (let i = 0; i < n; i++) { const j = id[i] * 3, l = Math.hypot(sx[j], sx[j + 1], sx[j + 2]) || 1; for (let e = 0; e < 3; e++) on[i * 4 + e] = Math.round(sx[j + e] / l * 127); } g.setAttribute('aOut', new THREE.BufferAttribute(on, 4, true)); }
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 2.6); g.boundingBox = new THREE.Box3(new THREE.Vector3(...H.lo), new THREE.Vector3(...H.hi));
  H.gl = g; if (ix1) { const l = H.gl = new THREE.BufferGeometry(); for (const k in g.attributes) l.setAttribute(k, g.attributes[k]); l.setIndex(new THREE.BufferAttribute(ix1, 1)); l.boundingSphere = g.boundingSphere; l.boundingBox = g.boundingBox; } return g;       // (gl: as it is seen from the height of a match)
}
async function figPaint(H, bytes) {       // four grey sheets one under another in the picture: line and tone, second colour, how readily it falls into shade, glow
  const im = await new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' })); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = no; i.src = u; });
  const S = Math.min(H.tex, FIG.max || 1024), c = document.createElement('canvas'); c.width = S; c.height = S * 4; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, S, S * 4); const d = x.getImageData(0, 0, S, S * 4).data, o = new Uint8Array(S * S * 4), m = S * S; for (let i = 0; i < m; i++) { o[i * 4] = d[i * 4]; o[i * 4 + 1] = d[(i + m) * 4]; o[i * 4 + 2] = d[(i + 2 * m) * 4]; o[i * 4 + 3] = d[(i + 3 * m) * 4]; }
  const t = new THREE.DataTexture(o, S, S, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = Math.min(4, GX.maxAniso || 1); t.needsUpdate = true; return t;
}
/* asks for a hero's file; what is waiting for it (FIG.cb: called with the key) is told when it is here */
function figWant(key) {
  if (!FIG.on || !FIG_KEYS.has(key)) return null; if (FIG.got[key]) return Promise.resolve(FIG.got[key]); if (FIG.want[key]) return FIG.want[key];
  return FIG.want[key] = (async () => {
    const r = await fetch(figUrl(key) + (typeof FIG_V === 'string' ? '?' + FIG_V : '')); if (!r.ok) throw new Error('no figure: ' + key); const a = await r.arrayBuffer(), u = new Uint8Array(a), hl = new DataView(a).getUint32(4, true), H = JSON.parse(new TextDecoder().decode(u.subarray(8, 8 + hl))), z = u.subarray(8 + hl, 8 + hl + H.geo);
    const [b, tex] = await Promise.all([figBytes(z), figPaint(H, u.subarray(8 + hl + H.geo, 8 + hl + H.geo + H.img))]); H.g = figRead(H, b); H.t = tex; H.inv = H.bind.map(q => new THREE.Matrix4().set(q[0], q[1], q[2], -(q[0] * q[9] + q[1] * q[10] + q[2] * q[11]), q[3], q[4], q[5], -(q[3] * q[9] + q[4] * q[10] + q[5] * q[11]), q[6], q[7], q[8], -(q[6] * q[9] + q[7] * q[10] + q[8] * q[11]), 0, 0, 0, 1));
    H.legK = (H.rig.th + H.rig.sh) / 0.78; FIG.got[key] = H; for (const f of FIG.cb) { try { f(key); } catch (e) { console.error(e); } } return H;
  })().catch(e => { delete FIG.want[key]; if (!FIG.told) { FIG.told = 1; console.warn(String(e)); } return null; });
}
/* the colour a slot is in: a name out of the look (with what stands in for it when the look has none), lighter or darker by what is after it */
const FIG_ELSE = { hair: '#2a2320', pants: 'body-0.35', boot: '#2b2622', cape: 'body-0.2', metal: '#aab2bb', eye: '#6b4526', glow: 'trim', acc: 'trim', under: 'body-0.4', sash: 'trim', leather: '#5a4030', brow: 'hair', lip: 'skin-0.22', lining: 'body-0.45', beard: 'hair', dark: '#26222b' };
function figCol(L, s) { let n = 0; for (;;) { const m = /^(.*?)([+-]\d*\.?\d+)?$/.exec(s), b = m[1], k = m[2] ? +m[2] : 0, c = b[0] === '#' ? b : typeof L[b] === 'string' ? L[b] : null; if (c) return k ? shade(c, k) : c; const e = FIG_ELSE[b]; if (!e || ++n > 4) return '#888888'; s = k ? (e[0] === '#' || !/[+-]/.test(e.slice(1)) ? e + m[2] : e) : e; } }
/* Drawn, not modelled: a figure is in flat colours with one clean edge between what is in the light and what is not (cel), its shade not a
   darker colour but another one, its metal and hair with hard-cut lights on them, and a line of ink round it (figLine).
   FIG_WEAR: what kind of light a stuff takes: 0 cloth, 1 skin, 2 metal, 3 hair, 4 crystal and glass, 5 leather, 6 flat (eyes, faces' drawing) */
const FIG_WEAR = { cloth: 0, silk: 0, leather: 5, metal: 2, gold: 2, skin: 1, hair: 3, fur: 0, wood: 5, bone: 0, eye: 6, crystal: 4, glow: 6, plain: 6 };
const FIG_MAXS = 48;
/* the tones of a drawing, for any material that has the sun in it: put in place of three's own toon ramp. cel(l): l from -1 (away from the light) to 1 */
const CEL_K = 'vec3 kL = vec3(0.0); \n#if NUM_HEMI_LIGHTS > 0\n kL += (hemisphereLights[0].skyColor + hemisphereLights[0].groundColor) * 0.5;\n#endif\n#if NUM_DIR_LIGHTS > 0\n kL += directionalLights[0].color;\n#endif\n material.diffuseColor *= 1.04 / max(0.05, dot(kL, vec3(0.33333)));\n';       // (a drawing's colours are what they are whatever the lamp: only its tint, and where it falls, come from the light)
const CEL = `vec3 celTone = vec3(0.60, 0.56, 0.74); float celBias = 0.0, celEdge = 0.035;
vec3 getGradientIrradiance(vec3 normal, vec3 lightDirection) { float l = dot(normal, lightDirection) + celBias; return mix(celTone, vec3(1.0), smoothstep(0.06 - celEdge, 0.06 + celEdge, l)); }
`;
function celInto(fs) { return fs.replace(/#include <gradientmap_pars_fragment>/, CEL); }
function figMat(H, L) {
  const pal = [], wr = []; for (let i = 0; i < FIG_MAXS; i++) { const s = H.slots[i]; if (!s) { pal.push(new THREE.Vector3()); wr.push(0); continue; } const c = lin(figCol(L, s[0])); pal.push(new THREE.Vector3(c.r, c.g, c.b)); wr.push(FIG_WEAR[s[1]] || 0); }
  const m = new THREE.MeshToonMaterial({ skinning: true });
  m.userData.U = { uPal: { value: pal }, uWr: { value: wr }, tPaint: { value: H.t }, uFT: TIME, uBlow: { value: new THREE.Vector4(0, 0, 0, 0) } };
  m.onBeforeCompile = figInject; m.customProgramCacheKey = () => 'fig'; return m;
}
const FIG_VS = `attribute vec4 slot; uniform vec3 uPal[${FIG_MAXS}]; uniform float uWr[${FIG_MAXS}]; uniform float uFT; uniform vec4 uBlow; varying vec3 vCa; varying vec3 vCb; varying vec2 vWr; varying vec2 vFuv;\n`, FIG_SWAY = `vFuv = uv; int ia = int(slot.x + 0.5), ib = int(slot.y + 0.5); vCa = uPal[ia]; vCb = uPal[ib]; vWr = vec2(uWr[ia], uWr[ib]);
      float fl = slot.z / 255.0; if (fl > 0.002) { fl *= fl; float ph = uFT * (2.0 + uBlow.w * 4.0) + position.y * 5.0; transformed += fl * (vec3(sin(ph + position.x * 6.0), 0.35 * sin(ph * 1.3), cos(ph * 0.8 + position.x * 4.0 + position.z * 5.0)) * (0.022 + 0.05 * uBlow.w) + uBlow.xyz); }`;
function figInject(sh) {
  Object.assign(sh.uniforms, this.userData.U); sh.vertexShader = FIG_VS + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n ' + FIG_SWAY);
  sh.fragmentShader = 'uniform sampler2D tPaint; varying vec3 vCa; varying vec3 vCb; varying vec2 vWr; varying vec2 vFuv;\n' + celInto(sh.fragmentShader)
    .replace('#include <color_fragment>', `vec4 pt = texture2D(tPaint, vFuv); float fm = smoothstep(0.35, 0.65, pt.g) * step(0.08, abs(vWr.x - vWr.y) + 1.0); fm = mix(pt.g, fm, 0.7); vec3 fc = mix(vCa, vCb, fm); float fw = floor((pt.g > 0.5 ? vWr.y : vWr.x) + 0.5), fk = pt.r * 2.0; fk *= fk; diffuseColor.rgb *= fc * fk;`)
    .replace('#include <lights_toon_fragment>', `#include <lights_toon_fragment>
      vec3 fV = normalize(vViewPosition), fU = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); float fs = (pt.b - 0.5) * 2.0; celBias = fs * 1.15; bool isSkin = fw == 1.0, isMet = fw == 2.0, isHair = fw == 3.0, isCry = fw == 4.0, isFlat = fw == 6.0;
      celTone = isSkin ? vec3(0.86, 0.60, 0.60) : isHair ? vec3(0.62, 0.55, 0.72) : isMet ? vec3(0.58, 0.48, 0.62) : isFlat ? vec3(0.94, 0.90, 0.94) : isCry ? vec3(0.74, 0.76, 0.96) : vec3(0.56, 0.52, 0.72); if (isFlat) celBias += 0.6;
      float gR = dot(normal, fU), gF = dot(normal, fV); ${CEL_K}
      if (isMet) { float q = gR * 0.62 + normal.x * -0.38 + fs * 0.22; float hi = smoothstep(0.60, 0.63, q) * smoothstep(0.84, 0.81, q) + smoothstep(0.90, 0.92, q), lo = smoothstep(-0.10, -0.13, q) * smoothstep(-0.52, -0.49, q); material.diffuseColor = mix(material.diffuseColor, material.diffuseColor * 1.35 + vec3(0.34, 0.31, 0.26), hi * 0.8) * (1.0 - 0.42 * lo); }
      if (isHair) { float q = gR + (pt.r - 0.5) * 0.9; float hi = smoothstep(0.50, 0.54, q) * smoothstep(0.76, 0.72, q); material.diffuseColor += (material.diffuseColor * 0.55 + vec3(0.045, 0.045, 0.06)) * hi; }
      if (isCry) { float q = gF + 0.5 * gR + fs * 0.6; material.diffuseColor = material.diffuseColor * (0.72 + 0.5 * step(0.55, q)) + vec3(0.30) * step(1.02, q); }
      if (fw == 5.0) { float q = gR * 0.7 + normal.x * -0.3; material.diffuseColor += (material.diffuseColor * 0.30 + 0.015) * smoothstep(0.62, 0.65, q) * smoothstep(0.80, 0.77, q); }`)
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += fc * pt.a * 1.25;')
    .replace('#include <tonemapping_fragment>', `float rk = 1.0 - clamp(gF, 0.0, 1.0); gl_FragColor.rgb += (isFlat ? 0.0 : 1.0) * smoothstep(0.60, 0.64, rk) * smoothstep(0.05, 0.35, gR + 0.35) * step(0.42, pt.b) * (diffuseColor.rgb * 0.40 + vec3(0.035, 0.04, 0.055));\n` + '#include <tonemapping_fragment>');
}
/* the line round a figure: its own skin again, turned inside out and a little larger, in ink that has a breath of the colour it goes round */
const FIG_LINE = { w: { value: 1.0 } };
function figLine(H, L, mat) {
  const m = new THREE.MeshBasicMaterial({ skinning: true, side: THREE.BackSide }); m.userData.U = Object.assign({ uLw: FIG_LINE.w }, mat.userData.U);
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, m.userData.U); sh.vertexShader = 'attribute vec4 aOut; uniform float uLw;\n' + FIG_VS + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n ' + FIG_SWAY).replace('#include <project_vertex>', `#include <project_vertex>
      vec3 oN = aOut.xyz;
      #ifdef USE_SKINNING
        oN = (bindMatrixInverse * (skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW) * bindMatrix * vec4(oN, 0.0)).xyz;
      #endif
      vec3 oE = normalize(normalMatrix * oN); float oD = -mvPosition.z; mvPosition.xyz += oE * uLw * clamp(oD * 0.00115, 0.0020, 0.016) * (vWr.x == 6.0 ? 0.0 : 1.0); mvPosition.z -= 0.004; gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = 'varying vec3 vCa; varying vec2 vWr;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'if (vWr.x == 6.0) discard; diffuseColor.rgb *= vCa * vec3(0.20, 0.13, 0.17) + vec3(0.010, 0.006, 0.012);'); };
  m.customProgramCacheKey = () => 'figline'; m.color = mat.color; for (const p of ['opacity', 'transparent']) Object.defineProperty(m, p, { get: () => mat[p], set() {} }); return m;
}
/* the bones, where this hero has them (mkRig's names) */
function figRig(H) {
  const R = { pb: {}, b: 1, B: {}, H }, r = H.rig, nb = (n, x, y, z, p) => (R.B[n] = bone(n, x, y, z, p)); R.root = new THREE.Group();
  nb('body', 0, 0, 0, R.root); nb('hips', 0, r.hip, 0, R.B.body); nb('spine', 0, 0.05, 0, R.B.hips); nb('head', 0, r.head[0], r.head[1], R.B.spine);
  for (const [s, k] of [['L', 1], ['R', -1]]) { nb('arm' + s, k * r.arm[0], r.arm[1], r.arm[2], R.B.spine); nb('fore' + s, 0, -r.ua, 0, R.B['arm' + s]); nb('hand' + s, 0, -r.fa, 0, R.B['fore' + s]); nb('wpn' + s, 0, 0, 0, R.B['hand' + s]).rotation.x = HP2; nb('leg' + s, k * r.leg[0], r.leg[1], r.leg[2], R.B.hips); nb('shin' + s, 0, -r.th, 0, R.B['leg' + s]); }
  for (const [n, p, at] of H.extra) nb(n, at[0], at[1], at[2], R.B[p]); if (!R.B.cape) nb('cape', 0, r.arm[1], -0.13, R.B.spine);
  R.nb = nb; R.P = n => { let q = R.pb[n]; if (!q) { q = R.pb[n] = new PB(); q.arms = /^wpn/.test(n); } return q; }; return R;
}
function figSkin(R, far) { const H = R.H, g = far ? H.gl : H.g, m = new THREE.SkinnedMesh(g, GX.mat.vc); m.name = 'skinned'; m.frustumCulled = false; m.userData.cm = 1; m.userData.fig = 1; m.userData.ownGeo = 0; m.castShadow = m.receiveShadow = true; R.root.add(m); const sk = new THREE.Skeleton(H.bones.map(n => R.B[n]), H.inv); m.bind(sk, new THREE.Matrix4()); const o = new THREE.SkinnedMesh(g, GX.mat.vc); o.name = 'outline'; o.frustumCulled = false; o.userData.line = 1; o.castShadow = false; R.root.add(o); o.bind(sk, new THREE.Matrix4()); return m; }
/* a hero's figure, copied: the copy's skin is tied to the copy's own bones */
function figClone(o) {
  const c = o.clone(true); let sk = null; c.traverse(x => { if (x.isSkinnedMesh) (sk || (sk = [])).push(x); }); if (!sk) return c;
  const B = {}; c.traverse(x => { if (x.name && !x.isMesh) B[x.name] = x; }); const K = new Map(); for (const x of sk) { const s = x.skeleton; if (!K.has(s)) K.set(s, new THREE.Skeleton(s.bones.map(b => B[b.name]), s.boneInverses)); x.bind(K.get(s), x.bindMatrix); } return c;
}

/* The same drawing for what is built here (PB): flat colours, the kinds of light told from what a corner is made of (sf), brush marks in stone and wood. */
function celWear(rim, as) {       // as: for what has no such corners: what all of it is made of
  return sh => {
    sh.uniforms.tRock = { value: SURF.tex.rock || null }; sh.vertexShader = (as ? '' : 'attribute vec4 sf; ') + 'varying vec4 vSf; varying vec3 vOp; varying vec3 vOn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSf = ' + (as || 'sf.x < 0.01 ? vec4(0.7, 0.0, 0.0, 0.0) : sf') + '; vOp = position; vOn = normal;');
    sh.fragmentShader = 'uniform sampler2D tRock; varying vec4 vSf; varying vec3 vOp; varying vec3 vOn;\n' + celInto(sh.fragmentShader)
      .replace('#include <lights_toon_fragment>', `#include <lights_toon_fragment>
        vec3 fV = normalize(vViewPosition), fU = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); float gR = dot(normal, fU), gF = dot(normal, fV); ${CEL_K}
        bool isMet = vSf.y > 0.5, isSt = vSf.z > 0.7; celTone = isMet ? vec3(0.58, 0.48, 0.62) : isSt ? vec3(0.52, 0.52, 0.70) : vec3(0.56, 0.52, 0.72);
        if (isMet) { float q = gR * 0.62 + normal.x * -0.38; float hi = smoothstep(0.60, 0.63, q) * smoothstep(0.84, 0.81, q) + smoothstep(0.90, 0.92, q), lo = smoothstep(-0.10, -0.13, q) * smoothstep(-0.52, -0.49, q); material.diffuseColor = mix(material.diffuseColor, material.diffuseColor * 1.35 + vec3(0.30, 0.28, 0.24), hi * 0.8) * (1.0 - 0.42 * lo); }
        if (isSt) { vec3 wn = abs(vOn); vec2 wuv = wn.y > max(wn.x, wn.z) ? vOp.xz : wn.x > wn.z ? vOp.zy : vOp.xy; vec4 rt = texture2D(tRock, wuv * 0.42 + 0.31); material.diffuseColor *= (rt.x > 0.62 ? 1.12 : rt.x < 0.30 ? 0.84 : 1.0); }`)
      .replace('#include <tonemapping_fragment>', (rim ? 'float rk = 1.0 - clamp(gF, 0.0, 1.0); gl_FragColor.rgb += smoothstep(0.60, 0.64, rk) * smoothstep(0.05, 0.35, gR + 0.35) * (diffuseColor.rgb * 0.40 + vec3(0.03, 0.035, 0.05));\n' : '') + '#include <tonemapping_fragment>');
  };
}
/* a line of ink round a thing that does not bend */
function lineMat() {
  if (GX.mat.line) return GX.mat.line; const m = GX.mat.line = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide });
  m.onBeforeCompile = sh => { sh.uniforms.uLw = FIG_LINE.w; sh.vertexShader = 'attribute vec3 aOut; uniform float uLw;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      vec3 oL = aOut;
      #ifdef USE_INSTANCING
        oL = mat3(instanceMatrix) * oL;
      #endif
      vec3 oE = normalize(normalMatrix * oL); mvPosition.xyz += oE * uLw * clamp(-mvPosition.z * 0.00115, 0.0020, 0.018); gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = diffuseColor.rgb * vec3(0.20, 0.14, 0.17) + vec3(0.010, 0.007, 0.012);'); }; m.customProgramCacheKey = () => 'line'; return m;
}
function outAttr(g) {       // which way the line goes at each corner: one way for all the corners at a place
  if (g.attributes.aOut) return g; const P = g.attributes.position, N = g.attributes.normal, n = P.count, M = new Map(), id = new Int32Array(n), S = [], o = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * 2000) + ',' + Math.round(P.getY(i) * 2000) + ',' + Math.round(P.getZ(i) * 2000); let j = M.get(k); if (j === undefined) { j = S.length / 3; M.set(k, j); S.push(0, 0, 0); } id[i] = j; S[j * 3] += N.getX(i); S[j * 3 + 1] += N.getY(i); S[j * 3 + 2] += N.getZ(i); }
  for (let i = 0; i < n; i++) { const j = id[i] * 3, l = Math.hypot(S[j], S[j + 1], S[j + 2]) || 1; o[i * 3] = S[j] / l; o[i * 3 + 1] = S[j + 1] / l; o[i * 3 + 2] = S[j + 2] / l; } g.setAttribute('aOut', new THREE.BufferAttribute(o, 3)); return g;
}
function lineOf(m, mat) { outAttr(m.geometry); const o = new THREE.Mesh(m.geometry, mat || lineMat()); o.userData.line = 1; o.castShadow = false; o.name = ''; o.frustumCulled = m.frustumCulled; m.add(o); return m; }
