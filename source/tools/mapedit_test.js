// The map editor against the game: does the editor's picture of the classic map match the game's, and does a layout it writes
// make the game build what the editor showed?   node tools/mapedit_test.js [file]   (SRC=dir: another tree of the game's sources)
const A = require('./maplib.js')(), E = require('./mapedit_model.js')(process.argv[2] || __dirname + '/mapedit.html'), { MAP, W } = A;
A.MAPS.plain = true; A.mapSet('SFM1'); A.mapSet('');       // (the editor draws the ground a layout is written in: the roads, the clearings and the walls. The yards the game opens round the turrets afterwards (mapYards) are not its to draw, so the game leaves them out here: the classic layout is set again without them.)
let bad = 0; const ok = (c, s) => { if (!c) { bad++; console.log('FAIL', s); } }, near = (a, b, e) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= (e || 0.01);
const haus = (P, Q) => { let m = 0; for (const p of P) { let d = 1e9; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; d = Math.min(d, A.segDist(p[0], p[1], a[0], a[1], b[0], b[1])); } m = Math.max(m, d); } return m; };
const same = (label, edits) => {       // the editor's state (E.S) beside the game standing by `edits`
  A.mapSet(edits); ok(A.MAPS.bad === 0, label + ': the game could not read ' + A.MAPS.bad + ' of the edits: ' + edits);
  const S = E.S;
  for (let i = 0; i < 2; i++) { ok(near(E.cry(i), [MAP.crystal[i].x, MAP.crystal[i].y], 1.5), label + ': crystal ' + i + ' ' + E.cry(i) + ' / ' + JSON.stringify(MAP.crystal[i])); ok(near(E.spn(i), [MAP.spawn[i].x, MAP.spawn[i].y], 1.5), label + ': fountain ' + i); ok(near([S.b[i].x, S.b[i].y], [MAP.circles[i].x, MAP.circles[i].y], 1), label + ': base ground ' + i); }
  for (let i = 0; i < 18; i++) { ok((MAP.turrets[i].range || A.TURRET_RANGE) === S.t[i].r, label + ': turret ' + i + ' shoots ' + MAP.turrets[i].range + ' / ' + S.t[i].r); ok(near(E.tp(i), [MAP.turrets[i].x, MAP.turrets[i].y], 1.5), label + ': turret ' + i + ' ' + E.tp(i).map(Math.round) + ' / ' + Math.round(MAP.turrets[i].x) + ',' + Math.round(MAP.turrets[i].y)); ok(near([S.c[i].x, S.c[i].y], [MAP.camps[i].x, MAP.camps[i].y], 1), label + ': camp ' + i); }
  ok(near([S.p[0].x, S.p[0].y], [MAP.turtle.x, MAP.turtle.y], 1) && near([S.p[1].x, S.p[1].y], [MAP.lord.x, MAP.lord.y], 1), label + ': pits');
  ok(S.g.length === MAP.bushes.length, label + ': ' + S.g.length + ' grass / ' + MAP.bushes.length);
  const gs = S.g.filter(b => b.i >= 0).sort((a, b) => a.i - b.i).concat(S.g.filter(b => b.i < 0));
  gs.forEach((b, i) => { const q = MAP.bushes[i]; ok(q && near([b.x, b.y], [q.x, q.y], 1) && Math.abs(b.r - q.r) <= 1, label + ': grass ' + i); });
  for (const n of ['top', 'mid', 'bot']) { const p = E.lp(n[0]), q = MAP.lanes[n]; ok(p.length === q.length && p.every((v, i) => near(v, q[i], 1.5)), label + ': the ' + n + ' lane ' + JSON.stringify(p.map(v => v.map(Math.round))) + ' / ' + JSON.stringify(q.map(v => v.map(Math.round)))); }
  if (A.MAPS.remade) {
    const ws = S.w.filter(w => w.i >= 0).sort((a, b) => a.i - b.i).concat(S.w.filter(w => w.i < 0));
    ok(ws.length === MAP.walls.length, label + ': ' + ws.length + ' walls / ' + MAP.walls.length);
    ws.forEach((w, i) => { const h = Math.max(haus(E.ol(w), MAP.walls[i]), haus(MAP.walls[i], E.ol(w))); ok(h < 16 * Math.max(1, w.z / 100 * (w.k > 9 ? 1 : 0)), label + ': wall ' + i + ' is ' + h.toFixed(1) + ' off'); });
    ok(S.o.length === MAP.holes.length, label + ': openings'); S.o.forEach((w, i) => ok(haus(E.ol(w), MAP.holes[i]) < 2, label + ': opening ' + i));
  }
  // the ground: the editor's coarse grid beside the game's field
  const c = E.check(); let diff = 0, n = 0, far = 0;
  for (let j = 0; j < E.GN; j++) for (let i = 0; i < E.GN; i++) { const x = i * E.GC + E.GC / 2, y = j * E.GC + E.GC / 2, d = A.sdAt(x, y); n++; if ((d > 0) !== !!c.A[j * E.GN + i]) { diff++; if (Math.abs(d) > 26) far++; } }
  ok(far === 0, label + ': ' + far + ' cells of the editor\'s ground are wrong by more than 26 units');
  return { c, diff, n, far };
};
// 1. the classic map
E.load(''); ok(E.CK === E.CKN, 'checksum ' + E.CK + ' / ' + E.CKN); ok(E.code() === 'SFM1', 'the classic layout is written as ' + E.code());
let r = same('classic', ''); ok(r.c.msg.length === 0, 'classic: ' + r.c.msg.join('; ')); console.log('classic: ground cells that differ at the edges', r.diff, 'of', r.n);
const W0 = A.mapWalls0(); W0.walls.forEach((w, i) => { ok(near(E.WP[i], [w.x, w.y], 1), 'wall ' + i + ' middle'); const h = Math.max(haus(E.WO[i], w.pts), haus(w.pts, E.WO[i])); ok(h < 15, 'wall ' + i + ' outline off by ' + h.toFixed(1)); });
ok(Math.max(haus(E.RIMF, W0.rim), haus(W0.rim, E.RIMF)) < 15, 'rim outline off by ' + haus(W0.rim, E.RIMF).toFixed(1));
// 2. layouts made by hand in the editor's state, written out, read by the game
const S = E.S;
S.w[3].x += 140; S.w[3].y -= 90; S.w[3].a = 30; S.w[3].z = 120; S.w.splice(7, 1); S.w.push({ i: -1, k: 1, x: 3456, y: 3456, a: 45, z: 200, u: S.n++ }, { i: -1, k: 12, x: 3000, y: 5200, a: 90, z: 80, u: S.n++ }, { i: -1, k: 2, x: 4000, y: 1500, a: 15, z: 400, u: S.n++ }, { i: -1, k: 0, x: 1500, y: 3300, a: 0, z: 150, u: S.n++ });
S.o.push({ i: -1, k: 0, x: 2360, y: 1670, a: 0, z: 240, u: S.n++ }, { i: -1, k: 2, x: 500, y: 500, a: 45, z: 420, u: S.n++ });
S.g.splice(5, 1); S.g[0].x = 700; S.g[0].y = 3100; S.g[0].r = 180; S.g.push({ i: -1, x: 3300, y: 3300, r: 125, u: S.n++ });
S.c[3].x = 2600; S.c[3].y = 3300; S.c[16].x = 3100; S.c[16].y = 3000; S.p[0].x = 2000; S.p[0].y = 2400;
let code = E.code(); console.log('walls and pieces:', code); r = same('pieces', code); console.log('  cells that differ', r.diff, 'problems the editor sees:', r.c.msg.join('; ') || 'none');
E.load(code); ok(E.code() === code, 'read back: ' + E.code()); same('pieces read back', code);
E.load(''); const T = E.S; T.b[0].x += 300; T.b[0].y -= 500; T.b[0].a = 45; T.b[1].x -= 300; T.b[1].y += 500; T.b[1].a = 45; T.l.t[0] = [1200, 4600]; T.l.t.splice(2, 0, [1500, 1500]); T.l.m = [[2600, 4000], [4312, 2912]]; T.l.b = [];
T.t[0] = { s: 0.4, o: -60, r: 540 }; T.t[7] = { s: 0.6, o: 100, r: 660 };
code = E.code(); console.log('bases and lanes:', code); r = same('bases', code); console.log('  cells that differ', r.diff, 'problems the editor sees:', r.c.msg.join('; ') || 'none');
E.load(code); ok(E.code() === code, 'read back: ' + E.code() + '\n   was ' + code); same('bases read back', code);
// 3. a crystal moved on its own, towers off their lanes, towers that shoot further or less far
E.load(''); { const U = E.S; U.b[0].cx = 260; U.b[0].cy = -180; U.b[1].cx = -260; U.b[1].cy = 180; const a = E.tp(6), b = E.tp(7); U.t[6] = Object.assign(E.proj(E.lp('m'), 2303, 4072), { x: 2303, y: 4072, f: 1, r: 720 }); U.t[7] = Object.assign(E.proj(E.lp('m'), 4609, 2840), { x: 4609, y: 2840, f: 1, r: 720 }); U.t[0].r = 300; U.t[1].r = 300; U.t[16].r = 900;
  code = E.code(); console.log('crystals and towers:', code); r = same('towers', code); console.log('  problems the editor sees:', r.c.msg.join('; ') || 'none'); ok(r.c.msg.length === 0, 'the editor sees problems in a layout the game can play');
  ok(/x0:260,-180/.test(code) && /x1:-260,180/.test(code) && /r6:720/.test(code) && /r0:300/.test(code) && /r16:900/.test(code) && !/k0|l[tmb]:/.test(code), 'written: ' + code);
  ok(near(E.lp('m')[0], [A.MAP.lanes.mid[0][0], A.MAP.lanes.mid[0][1]], 0.01) && A.MAPS.remade === false && Math.hypot(A.MAP.crystal[0].x - A.MAP.lanes.mid[0][0], A.MAP.crystal[0].y - A.MAP.lanes.mid[0][1]) > 300, 'the lanes end where they ended and the ground is the classic ground');
  E.load(code); ok(E.code() === code && E.S.t[6].f === 1 && !E.S.t[0].f, 'read back: ' + E.code()); same('towers read back', code);
  const V = E.S, w = E.WP[11]; V.t[6].x = w[0]; V.t[6].y = w[1]; ok(E.check().msg.some(m => /rock/.test(m)), 'a tower in a wall is not seen: ' + E.check().msg.join('; ')); V.t[6].x = 2000; V.t[6].y = 2300; V.t[6].r = 300; ok(E.check().msg.some(m => /too far/.test(m)), 'a tower far from its lane is not seen: ' + E.check().msg.join('; ')); }
if (process.env.DAY) {       // a layout the game stands by (the layout of the day): the editor reads it, shows what the game has, and writes it back as it was
  const DAY = process.env.DAY; E.load(DAY); ok(E.code() === DAY, 'the layout of the day read and written back: ' + E.code() + '\n   was ' + DAY); r = same('the layout of the day', DAY); ok(r.c.msg.length === 0, 'the editor sees problems in the layout of the day: ' + r.c.msg.join('; ')); console.log('the layout of the day: cells that differ', r.diff);
}
A.mapSet('');
console.log(bad ? bad + ' FAILED' : 'ok   the editor and the game agree');
process.exit(bad ? 1 : 0);
