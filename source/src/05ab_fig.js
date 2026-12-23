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
  const q = [r16(n), r16(n), r16(n)], pos = new Float32Array(n * 3); for (let j = 0; j < 3; j++) { const lo = H.lo[j], s = (H.hi[j] - lo) / 65535; for (let i = 0; i < n; i++) pos[i * 3 + j] = lo + q[j][i] * s; }
  const nr = weave([r8(n, 1), r8(n, 1), r8(n, 1)], 4, Int8Array), uv = weave([r16(n), r16(n)], 2, Uint16Array), wi = weave([r8(n), r8(n), r8(n), r8(n)], 4, Uint8Array), ww = weave([r8(n), r8(n), r8(n), r8(n)], 4, Uint8Array), sl = weave([r8(n), r8(n), r8(n)], 4, Uint8Array), ix = r16(f * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('skinIndex', new THREE.BufferAttribute(wi, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(ww, 4, true)); g.setAttribute('slot', new THREE.BufferAttribute(sl, 4)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 2.6); g.boundingBox = new THREE.Box3(new THREE.Vector3(...H.lo), new THREE.Vector3(...H.hi)); return g;
}
async function figPaint(H, bytes) {       // three grey sheets one under another in the picture: light, second colour, glow
  const im = await new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' })); i.onload = () => { URL.revokeObjectURL(u); ok(i); }; i.onerror = no; i.src = u; });
  const S = Math.min(H.tex, FIG.max || 1024), c = document.createElement('canvas'); c.width = S; c.height = S * 3; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, S, S * 3); const d = x.getImageData(0, 0, S, S * 3).data, o = new Uint8Array(S * S * 4), m = S * S; for (let i = 0; i < m; i++) { o[i * 4] = d[i * 4]; o[i * 4 + 1] = d[(i + m) * 4]; o[i * 4 + 2] = d[(i + 2 * m) * 4]; o[i * 4 + 3] = 255; }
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
const FIG_WEAR = { cloth: [0.86, 0], silk: [0.5, 0.04], leather: [0.6, 0], metal: [0.36, 0.62], gold: [0.32, 0.7], skin: [0.6, 0], hair: [0.52, 0], fur: [0.95, 0], wood: [0.8, 0], bone: [0.6, 0], eye: [0.14, 0], crystal: [0.12, 0.1], glow: [0.6, 0], plain: [0.8, 0] };
const FIG_MAXS = 48;
function figMat(H, L) {
  const pal = [], wr = []; for (let i = 0; i < FIG_MAXS; i++) { const s = H.slots[i]; if (!s) { pal.push(new THREE.Vector3()); wr.push(new THREE.Vector3(0.8, 0, 0)); continue; } const c = lin(figCol(L, s[0])), w = FIG_WEAR[s[1]] || FIG_WEAR.cloth; pal.push(new THREE.Vector3(c.r, c.g, c.b)); wr.push(new THREE.Vector3(w[0], w[1], s[1] === 'skin' ? 1 : 0)); }
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 1, skinning: true }); if (SURF.env) { m.envMap = SURF.env; m.envMapIntensity = 0.9; }
  m.userData.U = { uPal: { value: pal }, uWr: { value: wr }, tPaint: { value: H.t }, uFT: TIME, uBlow: { value: new THREE.Vector4(0, 0, 0, 0) }, uRim: { value: new THREE.Vector3(0.62, 0.72, 0.9) } };
  m.onBeforeCompile = figInject; m.customProgramCacheKey = () => 'fig'; return m;
}
function figInject(sh) {
  Object.assign(sh.uniforms, this.userData ? this.userData.U : {});
  sh.vertexShader = `attribute vec4 slot; uniform vec3 uPal[${FIG_MAXS}]; uniform vec3 uWr[${FIG_MAXS}]; uniform float uFT; uniform vec4 uBlow; varying vec3 vCa; varying vec3 vCb; varying vec3 vWa; varying vec3 vWb; varying vec2 vFuv;\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vFuv = uv; int ia = int(slot.x + 0.5), ib = int(slot.y + 0.5); vCa = uPal[ia]; vCb = uPal[ib]; vWa = uWr[ia]; vWb = uWr[ib];
      float fl = slot.z / 255.0; if (fl > 0.002) { fl *= fl; float ph = uFT * (2.0 + uBlow.w * 4.0) + position.y * 5.0; transformed += fl * (vec3(sin(ph + position.x * 6.0), 0.35 * sin(ph * 1.3), cos(ph * 0.8 + position.x * 4.0 + position.z * 5.0)) * (0.022 + 0.05 * uBlow.w) + uBlow.xyz); }`);
  sh.fragmentShader = 'uniform sampler2D tPaint; uniform vec3 uRim; varying vec3 vCa; varying vec3 vCb; varying vec3 vWa; varying vec3 vWb; varying vec2 vFuv;\n' + sh.fragmentShader
    .replace('#include <color_fragment>', 'vec4 pt = texture2D(tPaint, vFuv); vec3 fc = mix(vCa, vCb, pt.g), fw = mix(vWa, vWb, pt.g); float fk = pt.r * 2.0; fk *= fk; fc = mix(fc, vec3(dot(fc, vec3(0.3, 0.6, 0.1))), -0.12 * (1.0 - min(fk, 1.0))); diffuseColor.rgb *= fc * fk * mix(vec3(0.86, 0.90, 1.12), vec3(1.0), min(1.0, fk * 1.1));')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(fw.x + (0.5 - pt.r) * 0.3, 0.08, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fw.y;')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += fc * pt.b * 1.6 + diffuseColor.rgb * vec3(0.17, 0.06, 0.035) * fw.z;')
    .replace('#include <lights_fragment_maps>', THREE.ShaderChunk.lights_fragment_maps.replace(/iblIrradiance \+= getLight[^;]*;/, ''))
    .replace('#include <tonemapping_fragment>', 'vec3 rv = normalize(vViewPosition); float rk = 1.0 - clamp(dot(rv, normal), 0.0, 1.0); vec3 upv = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz; gl_FragColor.rgb += uRim * pow(rk, 3.2) * (0.16 + 0.55 * clamp(dot(normal, upv) * 0.5 + 0.35, 0.0, 1.0)) * (0.25 + 0.75 * min(1.0, fk));\n' + SURF_SHOULDER + '#include <tonemapping_fragment>');
}
/* the bones, where this hero has them (mkRig's names) */
function figRig(H) {
  const R = { pb: {}, b: 1, B: {}, H }, r = H.rig, nb = (n, x, y, z, p) => (R.B[n] = bone(n, x, y, z, p)); R.root = new THREE.Group();
  nb('body', 0, 0, 0, R.root); nb('hips', 0, r.hip, 0, R.B.body); nb('spine', 0, 0.05, 0, R.B.hips); nb('head', 0, r.head[0], r.head[1], R.B.spine);
  for (const [s, k] of [['L', 1], ['R', -1]]) { nb('arm' + s, k * r.arm[0], r.arm[1], r.arm[2], R.B.spine); nb('fore' + s, 0, -r.ua, 0, R.B['arm' + s]); nb('hand' + s, 0, -r.fa, 0, R.B['fore' + s]); nb('wpn' + s, 0, 0, 0, R.B['hand' + s]).rotation.x = HP2; nb('leg' + s, k * r.leg[0], r.leg[1], r.leg[2], R.B.hips); nb('shin' + s, 0, -r.th, 0, R.B['leg' + s]); }
  for (const [n, p, at] of H.extra) nb(n, at[0], at[1], at[2], R.B[p]); if (!R.B.cape) nb('cape', 0, r.arm[1], -0.13, R.B.spine);
  R.nb = nb; R.P = n => { let q = R.pb[n]; if (!q) { q = R.pb[n] = new PB(); q.arms = /^wpn/.test(n); } return q; }; return R;
}
function figSkin(R) { const H = R.H, m = new THREE.SkinnedMesh(H.g, GX.mat.vc); m.name = 'skinned'; m.frustumCulled = false; m.userData.cm = 1; m.userData.fig = 1; m.userData.ownGeo = 0; m.castShadow = m.receiveShadow = true; R.root.add(m); m.bind(new THREE.Skeleton(H.bones.map(n => R.B[n]), H.inv), new THREE.Matrix4()); return m; }
/* a hero's figure, copied: the copy's skin is tied to the copy's own bones */
function figClone(o) {
  const c = o.clone(true); let sk = null; c.traverse(x => { if (x.isSkinnedMesh) (sk || (sk = [])).push(x); }); if (!sk) return c;
  const B = {}; c.traverse(x => { if (x.name && !x.isMesh) B[x.name] = x; }); for (const x of sk) { const s = x.skeleton; x.bind(new THREE.Skeleton(s.bones.map(b => B[b.name]), s.boneInverses), x.bindMatrix); } return c;
}
