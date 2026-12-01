// The map editor as the chat shows it: the fragment in a page with the host's colours made up, in a real browser.
//   node tools/mapedit_page.js [file] [width] [dark] [look]      OUT=dir for pictures
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const file = process.argv[2] && !/^\d+$/.test(process.argv[2]) && !/^(dark|look)$/.test(process.argv[2]) ? process.argv[2] : path.join(__dirname, 'mapedit.html');
const width = +(process.argv.find(a => /^\d+$/.test(a)) || 380), dark = process.argv.includes('dark'), look = process.argv.includes('look'), OUT = process.env.OUT || '/tmp/map45';
const wrap = frag => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>
:root{--text-primary:${dark ? '#f2f2f2' : '#1b1b1b'};--text-secondary:${dark ? '#b5b5b5' : '#5a5a5a'};--text-danger:${dark ? '#ff7b6e' : '#b3261e'};--radius:10px}
body{margin:0;padding:12px;font:14px/1.4 system-ui,sans-serif;background:${dark ? '#1f1f1e' : '#fff'};color:var(--text-primary)}
button,select{font:inherit;padding:8px 12px;border:1px solid ${dark ? '#555' : '#ccc'};border-radius:8px;background:${dark ? '#2c2c2a' : '#f4f4f2'};color:var(--text-primary)}button:disabled{opacity:.45}
</style><script>window.__sent = []; window.sendPrompt = t => window.__sent.push(t);</script></head><body>${frag}</body></html>`;
(async () => {
  const A = require('./maplib.js')(), M = require('./mapedit_model.js')(file);
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1, hasTouch: width < 600 }), pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.setContent(wrap(fs.readFileSync(file, 'utf8').replace('<script>\n(()=>{\n', '<script>\n').replace('\n})();\n</script>', '\n</script>').replace(/const DAY='[^']*'/, 'const DAY=' + JSON.stringify(process.env.DAY || ''))));       // (the script without its wrapper, so that the test can look inside) await pg.waitForTimeout(300);
  let bad = 0; const ok = (c, s) => { if (!c) { bad++; console.log('FAIL', s); } };
  const shot = async n => { const f = path.join(OUT, 'ed_' + n + '_' + width + (dark ? 'd' : '') + '.png'); await pg.screenshot({ path: f, fullPage: true }); return f; };
  const box = await pg.locator('#sfcv').boundingBox(), W = 6912;
  const toPx = async (x, y) => pg.evaluate(([x, y]) => [(x - ox) * sc(), (y - oy) * sc()], [x, y]).then(p => [box.x + p[0], box.y + p[1]]);
  const dragW = async (x0, y0, x1, y1) => { const a = await toPx(x0, y0), c = await toPx(x1, y1); await pg.mouse.move(a[0], a[1]); await pg.mouse.down(); for (let i = 1; i <= 6; i++) await pg.mouse.move(a[0] + (c[0] - a[0]) * i / 6, a[1] + (c[1] - a[1]) * i / 6); await pg.mouse.up(); };
  const tapW = async (x, y) => { const a = await toPx(x, y); await pg.mouse.move(a[0], a[1]); await pg.mouse.down(); await pg.mouse.up(); };
  const st = () => pg.evaluate(() => ({ code: code(), msg: document.getElementById('sfms').textContent, name: document.getElementById('sfnm').textContent, go: document.getElementById('sfgo').disabled, sel, S: JSON.stringify(S), und: und.length, z, ox, oy,
    vis: ['sm', 'bg', 'tl', 'tr', 'cp', 'de'].filter(k => !document.getElementById('sf' + k).hidden).join(' ') }));
  let s = await st();
  ok(box.width > 300 && Math.abs(box.width - box.height) < 1, 'the canvas is ' + box.width + ' x ' + box.height);
  ok(s.code === 'SFM1' && s.msg === 'Nothing changed yet.' && s.go && s.vis === '', 'at the start: ' + JSON.stringify([s.code, s.msg, s.go, s.vis]));
  ok(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page is wider than the screen');
  if (look) console.log(await shot('start'));
  // a wall dragged, its twin follows
  const w13 = M.WP[13]; await dragW(w13[0], w13[1], w13[0] + 400, w13[1] + 200); s = await st();
  const m13 = /w13:(-?\d+),(-?\d+),0,100/.exec(s.code), m10 = /w10:(-?\d+),(-?\d+),0,100/.exec(s.code);
  ok(m13 && m10 && Math.abs(+m13[1] - 400) < 25 && Math.abs(+m13[2] - 200) < 25 && +m10[1] === -m13[1] && +m10[2] === -m13[2], 'wall 13 dragged: ' + s.code);
  ok(s.name === 'Wall' && s.vis === 'sm bg tl tr cp de' && !s.go && /^Ready/.test(s.msg) && s.und === 1, 'after the drag: ' + JSON.stringify([s.name, s.vis, s.go, s.msg, s.und]));
  await pg.click('#sfbg'); await pg.click('#sftr'); await pg.click('#sftr'); s = await st(); ok(/w13:-?\d+,-?\d+,30,115/.test(s.code) && /w10:-?\d+,-?\d+,30,115/.test(s.code), 'bigger and turned: ' + s.code);
  await pg.click('#sfcp'); s = await st(); ok((s.code.match(/W:/g) || []).length === 2 && /W:\d+,\d+,115,30,23/.test(s.code), 'copied: ' + s.code);
  await pg.click('#sfde'); s = await st(); ok(!/W:/.test(s.code) && s.name.startsWith('Tap'), 'copy deleted: ' + s.code);
  await pg.click('#sfun'); await pg.click('#sfun'); s = await st(); ok(/w13:-?\d+,-?\d+,30,115/.test(s.code) && !/W:/.test(s.code), 'undone twice: ' + s.code);
  // mirror off: one side only
  await pg.uncheck('#sfmi'); const w0 = M.WP[0]; await dragW(w0[0], w0[1], w0[0] - 150, w0[1] + 250); s = await st(); ok(/w0:/.test(s.code) && !/w23:/.test(s.code), 'mirror off: ' + s.code); await pg.check('#sfmi');
  // grass: drag, bigger, delete; add grass, a round wall, an opening
  const g0 = JSON.parse(s.S).g[0]; await dragW(g0.x, g0.y, g0.x + 300, g0.y - 100); await pg.click('#sfbg'); s = await st(); ok(/g0:\d+,\d+,157/.test(s.code) && /g30:\d+,\d+,157/.test(s.code) && s.name === 'Tall grass' && s.vis === 'sm bg cp de', 'grass: ' + s.code + ' ' + s.vis);
  await pg.click('#sfde'); s = await st(); ok(/g0:x/.test(s.code) && /g30:x/.test(s.code), 'grass gone: ' + s.code);
  await pg.selectOption('#sfad', 'g'); s = await st(); ok(/G:3456,3456,125/.test(s.code) && (s.code.match(/G:/g) || []).length === 1, 'grass added at the middle: ' + s.code);
  await pg.click('#sfzi'); await pg.click('#sfzi'); s = await st(); ok(Math.abs(s.z - 2.56) < 0.01, 'zoom ' + s.z);
  // pan with a drag on empty ground (the road at the middle is nobody's handle... the grass just added is: drag from open ground instead)
  await dragW(3706, 3206, 2906, 4006); s = await st(); ok(Math.abs(s.ox - 2906) < 40 && Math.abs(s.oy - 1306) < 40, 'panned: ' + s.ox + ',' + s.oy);
  await pg.selectOption('#sfad', 'w0'); s = await st(); ok((s.code.match(/W:\d+,\d+,200,0,0/g) || []).length === 2, 'round wall and its twin: ' + s.code);
  await pg.selectOption('#sfad', 'o2'); s = await st(); ok((s.code.match(/O:\d+,\d+,420,0,2/g) || []).length === 2, 'long opening and its twin: ' + s.code);
  await pg.click('#sfzo'); await pg.click('#sfzo'); await pg.click('#sfzo');
  // a turret along its lane, kept between its neighbours and on the road
  const t2 = M.tur0(2); await dragW(t2[0], t2[1], t2[0] + 600, t2[1] - 5000); s = await st(); let S = JSON.parse(s.S);
  ok(s.name === 'Blue tower, top lane, inner, reach 540' && s.vis === 'sm bg' && S.t[2].s < S.t[0].s - 0.02 && S.t[2].s > 0.2 && Math.abs(S.t[2].o) <= 210.01 && Math.abs(S.t[3].s - (1 - S.t[2].s)) < 1e-9, 'turret 2: ' + JSON.stringify([s.name, S.t[2], S.t[0], S.t[3]]));
  // a camp, a pit
  const c0 = S.c[0]; await dragW(c0.x, c0.y, c0.x + 250, c0.y + 150); s = await st(); { const m = /c0:(\d+),(\d+)/.exec(s.code), n = /c12:(\d+),(\d+)/.exec(s.code); ok(m && n && Math.abs(m[1] - 2005) < 25 && Math.abs(m[2] - 3606) < 25 && +n[1] === W - m[1] && +n[2] === W - m[2] && s.name === 'Buff camp', 'camp: ' + s.code + ' ' + s.name); }
  // a base by its crystal, turned
  // a tower's reach, and a tower taken off its lane
  { const q = await pg.evaluate(() => tp(2)); await tapW(q[0], q[1]); }
  await pg.click('#sfbg'); await pg.click('#sfbg'); s = await st(); ok(/r2:600/.test(s.code) && /r3:600/.test(s.code) && s.name === 'Blue tower, top lane, inner, reach 600', 'reach: ' + s.code + ' / ' + s.name);
  await pg.click('#sfsm'); await pg.click('#sfsm'); await pg.click('#sfsm'); s = await st(); ok(/r2:510/.test(s.code) && /r3:510/.test(s.code), 'reach smaller: ' + s.code);
  await pg.uncheck('#sfra'); { const t6 = await pg.evaluate(() => tp(6)); await dragW(t6[0], t6[1], 2303, 4072); s = await st(); S = JSON.parse(s.S); const m = /t6:(\d+),(\d+)/.exec(s.code), n = /t7:(\d+),(\d+)/.exec(s.code);
    ok(m && n && Math.abs(m[1] - 2303) < 25 && Math.abs(m[2] - 4072) < 25 && +n[1] === W - m[1] && +n[2] === W - m[2] && S.t[6].f === 1 && S.t[7].f === 1 && !/Fix/.test(s.msg), 'a tower off its lane: ' + s.code + ' | ' + s.msg);
    const w = M.WP[2]; await dragW(+m[1], +m[2], w[0], w[1]); s = await st(); ok(/^Fix before applying: .*a tower stands in rock/.test(s.msg) && s.go, 'a tower in a wall: ' + s.msg); await pg.click('#sfun'); s = await st(); ok(!/Fix/.test(s.msg), 'undone: ' + s.msg); }
  await pg.check('#sfra');
  // a base as a whole by its fountain, turned; and its crystal alone
  S = JSON.parse(s.S); const fo = await pg.evaluate(() => spn(0)); await dragW(fo[0], fo[1], fo[0] + 200, fo[1] - 300); await pg.click('#sftr'); s = await st();
  ok(/k0:\d+,-\d+,15/.test(s.code) && /k1:-\d+,\d+,15/.test(s.code) && s.name === 'Blue base, all of it' && s.vis === 'tl tr', 'base: ' + s.code + ' ' + s.vis);
  { const cr = await pg.evaluate(() => cry(0)), l0 = await pg.evaluate(() => JSON.stringify(lp('m'))); await dragW(cr[0], cr[1], cr[0] + 150, cr[1] - 100); s = await st(); const m = /x0:(-?\d+),(-?\d+)/.exec(s.code), n = /x1:(-?\d+),(-?\d+)/.exec(s.code);
    ok(m && n && Math.abs(m[1] - 150) < 25 && Math.abs(+m[2] + 100) < 25 && Math.abs(+n[1] + +m[1]) <= 1 && Math.abs(+n[2] + +m[2]) <= 1 && s.name === 'Blue crystal alone' && s.vis === '' && (await pg.evaluate(() => JSON.stringify(lp('m')))) === l0, 'crystal alone: ' + s.code + ' ' + s.name);
    const c2 = await pg.evaluate(() => cry(0)); await dragW(c2[0], c2[1], c2[0] + 1500, c2[1] - 1500); const off = await pg.evaluate(() => Math.hypot(S.b[0].cx, S.b[0].cy)); ok(off > 440 && off < 452, 'the crystal stays within 450 of its spot: ' + off); }
  // lane bends: add, drag, delete
  await pg.selectOption('#sfad', 'lm'); s = await st(); ok(/lm:\d+,\d+ \d+,\d+/.test(s.code) && s.name === 'Bend in the middle lane' && s.vis === 'de', 'two bends in the middle lane: ' + s.code + ' / ' + s.name);
  S = JSON.parse(s.S); const bm = S.l.m[0]; await dragW(bm[0], bm[1], bm[0] - 300, bm[1] - 300); s = await st(); S = JSON.parse(s.S); ok(Math.abs(S.l.m[0][0] + S.l.m[1][0] - W) < 1 && Math.abs(S.l.m[0][1] + S.l.m[1][1] - W) < 1 && Math.abs(S.l.m[0][0] - (bm[0] - 300)) < 25, 'bend dragged: ' + JSON.stringify(S.l.m));
  await pg.selectOption('#sfad', 'lt'); s = await st(); S = JSON.parse(s.S); ok(S.l.t.length === 5 && S.l.b.length === 5 && S.l.t.every((p, i) => Math.abs(p[0] + S.l.b[4 - i][0] - W) < 1.5 && Math.abs(p[1] + S.l.b[4 - i][1] - W) < 1.5), 'a bend in the top lane and its twin: ' + JSON.stringify([S.l.t, S.l.b]));
  await pg.click('#sfde'); s = await st(); S = JSON.parse(s.S); ok(S.l.t.length === 4 && S.l.b.length === 4, 'bend deleted');
  if (look) console.log(await shot('edited'));
  // what it sends, and what the game makes of it
  ok(!s.go && !/Fix/.test(s.msg), 'ready to apply? ' + s.msg);
  await pg.click('#sfgo'); const sent = await pg.evaluate(() => window.__sent); ok(sent.length === 1 && sent[0] === 'Apply this map layout to the game: ' + s.code, 'sent: ' + JSON.stringify(sent));
  A.mapSet(s.code); ok(A.MAPS.bad === 0, 'the game could not read ' + A.MAPS.bad + ' edits');
  M.S = JSON.parse(s.S); for (let i = 0; i < 18; i++) { const p = M.tp(i), q = A.MAP.turrets[i]; ok(Math.hypot(p[0] - q.x, p[1] - q.y) < 1.5, 'turret ' + i + ' in the game'); }
  ok(A.MAP.walls.length === M.S.w.length && A.MAP.holes.length === M.S.o.length && A.MAP.bushes.length === M.S.g.length, 'pieces in the game: ' + [A.MAP.walls.length, M.S.w.length, A.MAP.holes.length, M.S.o.length, A.MAP.bushes.length, M.S.g.length]);
  // a layout that cannot be played is not sent: a wall round a camp
  await pg.click('#sfrs'); s = await st(); ok(s.code === 'SFM1' && s.go, 'start over: ' + s.code);
  await pg.uncheck('#sfmi'); const c1 = JSON.parse(s.S).c[1];
  for (const d of [[-330, 0], [330, 0], [0, -330], [0, 330]]) { await pg.selectOption('#sfad', 'w1'); const q = await pg.evaluate(() => { const o = obj(sel); return [o.x, o.y]; }); await dragW(q[0], q[1], c1.x + d[0] * 1.6, c1.y + d[1] * 1.6); await pg.click('#sfbg'); await pg.click('#sfbg'); await pg.click('#sfbg'); }
  s = await st(); if (look) console.log(await shot('walled'));
  console.log('walled in:', s.msg, '| apply off:', s.go);
  // the code shown for copying, and the phone's two fingers
  await pg.click('#sfsc'); ok(await pg.evaluate(() => !document.getElementById('sftx').hidden && document.getElementById('sftx').value.startsWith('Apply this map layout')), 'show code');
  ok(errs.length === 0, 'errors: ' + errs.join(' | '));
  console.log(bad ? bad + ' FAILED' : 'ok   the editor works at ' + width + (dark ? ' dark' : ''));
  await b.close(); process.exit(bad ? 1 : 0);
})();
