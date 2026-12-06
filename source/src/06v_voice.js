/* ============================================================
   What a hero says.

   A hero with lines (SAY_LINES: so far Halvar alone) says one now and then: as a match begins, at some of his casts, over a
   kill, as he falls and when he is back, when he is nearly spent, when he goes home, and when the match is won or lost. A
   line is words in a bubble over his head, and his voice if the page has it.

   Whoever plays him, he speaks, and whoever can see him hears it: a line belongs to the screen and not to the game. The sim
   knows nothing of any of this. Lines are found in what the sim already tells the view (the effects of a cast, the events of
   a kill: sayFx, sayEv) and in what can be read off the hero each frame (sayWatch). One line at a time for each hero: a
   weightier one (SAY_PRI) cuts in on a lighter, and the light ones are left out more often than not (SAY_CH), so that a button
   pressed often does not make a chatterbox of him.

   The voice is one file for each hero, every line in it one after another with a silence between (made by
   tools/voice_build.js, which also writes where each line lies in it: SAY_AT). It is fetched when the hero is first met and
   is not waited for: until it is here, and wherever it cannot be had, there are the words alone.
   ============================================================ */
const SAY_LINES = /*LINES<*/{
  halvar: {
    voice: 'bm_george', speed: 0.9, pitch: 0.94,       // (for tools/voice_build.js: whose voice it is made with, how fast, and how much lower)
    cast: { 0: 'gyre', 7: 'disc', 4: 'palm', 1: 'echoes', 5: 'vault', 2: 'sov', 6: 'collapse' },       // which line goes with which cast (h.castI)
    pick: ['The road goes on. So do I.', 'A lantern and two hands. It is enough.'],
    start: ['Easy now. We only just got here.', 'Another road. Another fight.'],
    gyre: ['Turn with me.', 'Mind the fist.'],
    palm: ['Breathe out.', 'Up you go.'],
    disc: ['Catch.'],
    echoes: ['Stand up, old friends.', 'Smoke remembers.'],
    vault: ['Lend me your shoulder.'],
    sov: ['The lantern is open.', 'Come out, then. Stretch.', 'Enough. Let it burn.'],
    collapse: ['All of it. At once.', 'Back into the dark with you.'],
    kill: ['You fought well. Rest now.', 'It was hungry. I am sorry.', 'One less on the road.'],
    multi: ['Slow down. Leave some for me.'],
    death: ['Keep the light... burning.', 'So this is where the road ends.'],
    respawn: ['Not yet, it seems.', 'The wick still holds.'],
    low: ['Hold, heart. Hold.'],
    recall: ['A moment. Only a moment.'],
    win: ['A good road. Let us walk another.'],
    lose: ['A long road. No shame in it.'],
  },
}/*>LINES*/;
const SAY_AT = /*AT<*/{halvar: {file: 'voice/halvar.mp3', at: {pick0: [0.3,2.73], pick1: [3.33,3.23], start0: [6.87,2.73], start1: [9.9,2.44], gyre0: [12.63,1.38], gyre1: [14.32,1.5], palm0: [16.12,1.36], palm1: [17.78,1.38], disc0: [19.46,0.98], echoes0: [20.73,2.06], echoes1: [23.09,1.72], vault0: [25.11,1.79], sov0: [27.19,2.24], sov1: [29.73,2.14], sov2: [32.17,1.91], collapse0: [34.38,1.89], collapse1: [36.57,2.09], kill0: [38.96,2.41], kill1: [41.67,2.6], kill2: [44.57,2.13], multi0: [47,2.51], death0: [49.81,2.1], death1: [52.2,2.86], respawn0: [55.36,1.98], respawn1: [57.65,1.84], low0: [59.78,2.11], recall0: [62.2,2.3], win0: [64.8,2.69], lose0: [67.8,2.71]}}}/*>AT*/;       // hero: { file, at: { 'kind' + n: [where it starts, how long it is], … } }, in seconds
const SAY_CH = { gyre: 0.22, palm: 0.25, disc: 0.3, echoes: 0.4, vault: 0.35, collapse: 0.8, respawn: 0.8, recall: 0.5 };       // how often a line of a kind is said when it could be (not here: always)
const SAY_PRI = { low: 1, sov: 2, collapse: 2, kill: 2, multi: 3, death: 4, win: 4, lose: 4 };       // what cuts in on what (not here: 0)
const SAY_GAP = 6500, SAY_VOL = 0.75;       // ms between two light lines of one hero · how loud a voice is
const SAY = { by: new Map(), G: null, vox: {}, quote: {}, pend: null, endSaid: false, begun: false, menu: { src: null }, out: null, ctx: null };
const sayHas = k => !!SAY_LINES[k];
/* ---- the voice ---- */
function voxLoad(k) {       // fetch a hero's voice, once: from beside the page, or (a copy of the page that lives elsewhere) from where the game itself lives
  const A = SAY_AT[k], c = AU.ctx; if (!A || !c || SAY.vox[k] || typeof fetch !== 'function') return; const X = SAY.vox[k] = { buf: null };
  const get = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }), far = SITE_URL && location.href.indexOf(SITE_URL) !== 0 ? SITE_URL + A.file : null;
  get(A.file).catch(e => { if (!far) throw e; return get(far); }).then(ab => new Promise((ok, no) => c.decodeAudioData(ab, ok, no))).then(b => { X.buf = b; const P = SAY.pend; SAY.pend = null; if (P && P.k === k && performance.now() < P.until) voxPlay(k, P.id, P.v, P.S); }).catch(() => { /* no voice: the words alone */ });
}
function voxPlay(k, id, v, S) {
  const c = AU.ctx, A = SAY_AT[k], at = A && A.at[id]; if (!at || !c || c.state !== 'running' || UI.mute || !(v > 0.02)) return;
  const X = SAY.vox[k]; if (!X || !X.buf) { voxLoad(k); SAY.pend = { k, id, v, S, until: performance.now() + 1500 }; return; }
  if (!SAY.out || SAY.ctx !== c) { SAY.ctx = c; SAY.out = c.createGain(); SAY.out.gain.value = SAY_VOL; SAY.out.connect(c.destination); }
  const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime, t0 = Math.max(0, at[0] - 0.06), d = at[1] + 0.2;
  s.buffer = X.buf; g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + d - 0.05); g.gain.linearRampToValueAtTime(0.0001, t + d); s.connect(g); g.connect(SAY.out); s.start(t, t0, d);
  if (S) { if (S.src) try { S.src.stop(); } catch (e) { /* done already */ } S.src = s; }
}
/* ---- saying ---- */
function sayPickLine(k, kind, S) {       // one of the lines of a kind, not the one said last
  const L = SAY_LINES[k][kind]; if (!L || !L.length) return -1; let n = (Math.random() * L.length) | 0; if (L.length > 1 && S && S.last === kind + n) n = (n + 1) % L.length; return n;
}
function sayHears(h) {       // how well this screen hears him: nothing if he is not to be seen on it
  if (h === V.me) return 1; if (!seen(h) || !nearCam(h.x, h.y, 0)) return 0;
  const d = hyp(h.x - V.cam.x, h.y - V.cam.y); return d > 1300 ? 0 : (1 - d / 1500) * 0.85;
}
function sayRec(h) { let S = SAY.by.get(h.id); if (!S) SAY.by.set(h.id, S = { u: h, txt: '', t0: -1e9, ms: 0, pri: 0, last: '', dead: h.dead, low: false, rc: false, lowT: -1e9, src: null }); return S; }       // what is kept about one hero: the line he is saying, and how he was a frame ago
function sayLine(h, kind, sure) {
  const k = h.key; if (!sayHas(k) || h.kind !== 'hero') return false;
  const now = performance.now(), pri = SAY_PRI[kind] || 0, S = sayRec(h);
  const busy = now < S.t0 + S.ms; if (busy ? pri <= S.pri : !pri && now < S.t0 + SAY_GAP) return false;
  if (!sure && SAY_CH[kind] != null && Math.random() > SAY_CH[kind] * (h === V.me ? 1 : 0.6)) return false;       // (somebody else's Halvar says less)
  const v = sayHears(h); if (!(v > 0)) return false;
  const n = sayPickLine(k, kind, S); if (n < 0) return false; const txt = SAY_LINES[k][kind][n], id = kind + n, at = SAY_AT[k] && SAY_AT[k].at[id];
  S.txt = txt; S.rows = null; S.t0 = now; S.ms = Math.max(1900, 900 + txt.length * 62, at ? at[1] * 1000 + 700 : 0); S.pri = pri; S.last = id; S.c = skinColor(k, h.skin, 0);
  S.fix = kind === 'death' ? { x: h.x * S3, z: h.y * S3 } : null;       // (the dead have no bar to hang it on: it stays where he fell)
  if (!(UI.state === 'watch' && UI.w && UI.w.speed >= 4)) voxPlay(k, id, v, S);
  return true;
}
function sayReset() { for (const S of SAY.by.values()) if (S.src) try { S.src.stop(); } catch (e) { /* done already */ } SAY.by.clear(); SAY.G = G; SAY.endSaid = false; SAY.begun = false; }
const sayOn = () => (UI.state === 'play' || UI.state === 'watch') && !RP.on;
function sayFx() {       // the effects the sim has just reported: a cast of his
  if (!sayOn() || !G.fx.length) return; if (SAY.G !== G) sayReset();
  for (const e of G.fx) { if (e.k !== 'cast') continue; const h = heroById(e.id); if (!h || !sayHas(h.key)) continue; const kind = SAY_LINES[h.key].cast[h.castI]; if (kind) sayLine(h, kind); }
}
function sayEv() {       // the events: a kill of his, or his death
  if (!sayOn() || !G.events.length) return; if (SAY.G !== G) sayReset();
  for (const e of G.events) { if (e.t !== 'kill') continue; const v = heroById(e.victim), k = e.killer != null ? heroById(e.killer) : null; if (v && sayHas(v.key)) sayLine(v, 'death'); if (k && sayHas(k.key)) sayLine(k, e.multi >= 2 ? 'multi' : 'kill'); }
}
function sayWatch() {       // each frame, off the heroes themselves: the match beginning, back from the dead, nearly spent, going home, and the end of it
  if (!sayOn() || !G || !G.heroes) return; if (SAY.G !== G) sayReset();
  const begin = !SAY.begun && G.t > 1.5 && G.t < 12 && !loading();
  for (const h of G.heroes) {
    if (!sayHas(h.key)) continue; if (!SAY.vox[h.key]) voxLoad(h.key);
    const S = sayRec(h);
    if (begin) sayLine(h, 'start');
    if (S.dead && !h.dead && G.t > 5) sayLine(h, 'respawn'); S.dead = h.dead;
    const low = !h.dead && h.hp < h.maxHp * 0.25; if (low && !S.low && performance.now() - S.lowT > 40000 && sayLine(h, 'low')) S.lowT = performance.now(); S.low = low;
    const rc = h.recallT > 0; if (rc && !S.rc) sayLine(h, 'recall'); S.rc = rc;
  }
  if (begin) SAY.begun = true;
  if (UI.ended && !SAY.endSaid) { SAY.endSaid = true; const me = G.player; if (me && sayHas(me.key) && UI.state === 'play') { sayRec(me).pri = 0; sayLine(me, G.winner === me.team ? 'win' : 'lose', true); } }
}
/* ---- on the screen: the bubble over his head (drawOverlay tells where each hero's bar is: sayAt; then all of them are drawn over the bars: sayDraw) ---- */
function sayAt(u, x, y) { const S = SAY.by.get(u.id); if (S) { S.sx = x; S.sy = y; S.tick = V.tick; } }
function sayDraw(g, us) {
  if (!SAY.by.size) return; const now = performance.now(), p = _sp;
  for (const S of SAY.by.values()) {
    if (!S.txt || now >= S.t0 + S.ms) continue; let x, y;
    if (S.fix) { if (!w2s(S.fix.x, 2.4, S.fix.z, p)) continue; x = p.x; y = p.y; } else if (S.tick === V.tick) { x = S.sx; y = S.sy; } else continue;
    const k = (now - S.t0) / S.ms, a = k < 0.05 ? k / 0.05 : k > 0.88 ? (1 - k) / 0.12 : 1, fs = 12.5 * us, lh = fs * 1.22, pad = 7 * us;
    g.font = `500 ${fs}px 'Barlow Semi Condensed', 'Arial Narrow', sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    if (!S.rows || S.us !== us) { S.us = us; const rows = [], maxW = 176 * us; let row = ''; for (const w of S.txt.split(' ')) { const t = row ? row + ' ' + w : w; if (row && g.measureText(t).width > maxW) { rows.push(row); row = w; } else row = t; } rows.push(row); S.rows = rows; S.w = Math.max(...rows.map(r => g.measureText(r).width)) + pad * 2; }
    const w = S.w, h = S.rows.length * lh + pad * 1.2, tip = 6 * us, bx = clamp(x - w / 2, 6, Math.max(6, V.vw - w - 6)), by = y - tip - h - (1 - a) * 5 * us;
    g.globalAlpha = a; g.fillStyle = 'rgba(9,14,18,0.9)'; g.strokeStyle = S.c; g.lineWidth = 1.3;
    rr(g, bx, by, w, h, 6 * us); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(x - 5 * us, by + h - 0.5); g.lineTo(x, by + h + tip); g.lineTo(x + 5 * us, by + h - 0.5); g.fill(); g.beginPath(); g.moveTo(x - 5 * us, by + h); g.lineTo(x, by + h + tip); g.lineTo(x + 5 * us, by + h); g.stroke();
    g.fillStyle = '#f4f7f6'; for (let i = 0; i < S.rows.length; i++) g.fillText(S.rows[i], bx + w / 2, by + pad * 0.6 + lh * (i + 0.5) + 0.5);
    g.globalAlpha = 1;
  }
}
/* ---- in the menu: the line under his name, and his voice when he is chosen ---- */
function sayQuote(k) { if (!sayHas(k)) return ''; if (SAY.quote[k] == null) SAY.quote[k] = 0; return SAY_LINES[k].pick[SAY.quote[k]] || ''; }
function sayPick(k) {       // he has been chosen: his next line of greeting, aloud if the page may sound
  if (!sayHas(k)) return; const L = SAY_LINES[k].pick; SAY.quote[k] = SAY.quote[k] == null ? 0 : (SAY.quote[k] + 1) % L.length;
  if (UI.state === 'menu' && AU.ctx) { voxLoad(k); voxPlay(k, 'pick' + SAY.quote[k], 1, SAY.menu); }
}
