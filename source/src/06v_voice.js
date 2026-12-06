/* ============================================================
   What a hero says.

   A hero with lines (SAY_LINES: Halvar and Odile) talks: as a match begins, at his casts, at some of his blows, over a
   kill, as he falls and when he is back, when he is nearly spent, when he goes home, when the match is won or lost, and now
   and then to himself (or to what he carries) when nothing else is going on. A line is his voice and nothing else: nothing
   is written on the screen in a match. Under his name in the menu stands the line he greets the player with.

   Whoever plays him, he speaks, and whoever can see him hears it: a line belongs to the screen and not to the game. The sim
   knows nothing of any of this. Lines are found in what the sim already tells the view (the effect of a cast, or another
   effect of the hero's own, as Odile's reflection striking; the events of a kill: sayFx, sayEv) and in what can be read off
   the hero each frame (sayWatch). One line at a time for each hero: a
   weightier one (SAY_PRI) cuts in on a lighter, and some kinds are left out now and then (SAY_CH), so that a blow struck
   twice a second is not a word twice a second.

   The voice is one file for each hero, every line in it one after another with a silence between (made by
   tools/voice_build.js, which also writes where each line lies in it: SAY_AT). It is fetched when the hero is first met and
   is not waited for: until it is here, and wherever it cannot be had, he is silent.
   ============================================================ */
const SAY_LINES = /*LINES<*/{
  halvar: {
    voice: 'bm_george', speed: 0.9, pitch: 0.94, warm: 2.5, under: ['sov', 'collapse'],       // (for tools/voice_build.js: whose voice it is made with, how fast, how much lower, how much weight it is given, and which kinds the thing in the lantern says with him)
    cast: { 0: 'gyre', 7: 'disc', 4: 'palm', 1: 'echoes', 5: 'vault', 2: 'sov', 6: 'collapse' },       // which line goes with which cast (h.castI)
    pick: ['The road goes on. So do I.', 'A lantern and two hands. It is enough.'],
    start: ['Easy now. We only just got here.', 'Another road. Another fight.'],
    gyre: ['Turn with me.', 'Mind the fist.', 'Here it comes.'],
    palm: ['Breathe out.', 'Up you go.'],
    disc: ['Catch.', 'Sunfire.'],
    echoes: ['Stand up, old friends.', 'Smoke remembers.', 'With me, all of you.'],
    vault: ['Lend me your shoulder.', 'Over we go.'],
    sov: ['The lantern is open.', 'Come out, then. Stretch.', 'Enough. Let it burn.'],
    collapse: ['All of it. At once.', 'Back into the dark with you.'],
    atk: ['Again.', 'Stay down.', 'Too slow.', 'Feel that?', 'Stand still.', 'Not done yet.', 'And another.'],
    kill: ['You fought well. Rest now.', 'It was hungry. I am sorry.', 'One less on the road.', 'The lantern is fed.'],
    multi: ['Slow down. Leave some for me.'],
    death: ['Keep the light... burning.', 'So this is where the road ends.'],
    respawn: ['Not yet, it seems.', 'The wick still holds.'],
    low: ['Hold, heart. Hold.'],
    recall: ['A moment. Only a moment.'],
    roam: ['Patience. We will eat soon.', 'Quiet in there.', 'The road is long. Good.', 'I hear you. Not yet.', 'One step, then the next.', 'Somewhere ahead, a fight.', 'Still warm, old friend?', 'Keep walking.'],
    win: ['A good road. Let us walk another.'],
    lose: ['A long road. No shame in it.'],
  },
  odile: {
    voice: 'af_kore*0.45+af_sky*0.4+af_nicole*0.15', lang: 'en-gb', speed: 0.94, pitch: 0.97, warm: 1.5, air: 2.5,       // (a low voice that moves, with some breath in it, held close)
    how: { pick: { speed: 0.92 }, atk: { speed: 1.08 }, quick: { speed: 1.05 }, anneal: { speed: 0.9 }, kill: { speed: 0.95 }, death: { speed: 0.86 }, roam: { speed: 0.92 }, lose: { speed: 0.88 } },       // (how a kind of line is said: a blow quicker, a word to herself or a last one slower)
    under: ['twin'], underBy: 1.06, underLate: 0.11,       // (her reflection says its own lines with her: a little higher, a moment later)
    ph: [['ɡlˈas', 'ɡlˈɑːs'], ['dˈans', 'dˈɑːns'], ['ˈansə', 'ˈɑːnsə'], ['fˈastə', 'fˈɑːstə'], ['tʌʃˈeɪ', 'tuːʃˈeɪ']],       // (sounds put right before they are spoken: a long a in glass and dance, and touché as it is said)
    cast: { 0: 'walk', 1: 'anneal', 5: 'rise', 2: 'quick' },
    fx: { twin: 'twin' },       // which line goes with which other effect of hers (its k)
    pick: ['Like what you see? Look closer.', 'Oh, you chose well, darling.'],
    start: ['Shall we dance?', 'Well, well... who breaks first?'],
    walk: ['Catch me!', 'Behind you!', 'Now you see me...', 'Ooh, so many of you!'],
    anneal: ['Patience, darling... patience.', 'Hush now. Let the glass set.'],
    rise: ['Now... where were we?', 'Sharp again!'],
    quick: ['Try to keep up!', 'Faster... faster!', 'Oh, now it gets fun!'],
    twin: ['The two of us!', 'She wants a turn, too.', 'Say hello to my reflection.'],
    atk: ['Touché!', 'Ha! Too slow!', 'Sloppy!', 'Oh, hold still.', 'Again?', 'Did that hurt?', 'Is that all?', 'Mind the edge!'],
    kill: ['Shattered. What a pity.', 'Oh... you cracked first.', 'A clean break. How lovely!', 'Do sweep up the pieces.'],
    multi: ['Oh! Look how they all fall to pieces!'],
    death: ['Oh... I cracked.', 'Seven years of bad luck, darling... all yours.'],
    respawn: ['Miss me?', 'Good as new. Better, even!'],
    low: ['Careful! I chip easily.'],
    recall: ["Don't go anywhere, darling."],
    roam: ['Oh, I do like my reflection today.', "Who is the fairest? Don't answer that.", 'Stand closer together, do. It saves me walking.', 'A blade should be seen through... never seen coming.', 'Hush... I hear footsteps.', 'Is nobody going to ask me to dance?', 'So quiet. Come out and play!', 'The light loves me. It always has.'],
    win: ['Flawless! But you knew that.'],
    lose: ['Even the prettiest glass breaks...'],
  },
}/*>LINES*/;
const SAY_AT = /*AT<*/{halvar: {file: 'voice/halvar.mp3', at: {pick0: [0.3,2.73], pick1: [3.33,3.23], start0: [6.87,2.73], start1: [9.9,2.44], gyre0: [12.63,1.38], gyre1: [14.32,1.5], gyre2: [16.12,1.46], palm0: [17.88,1.36], palm1: [19.54,1.38], disc0: [21.22,0.98], disc1: [22.5,1.34], echoes0: [24.13,2.06], echoes1: [26.49,1.72], echoes2: [28.51,1.93], vault0: [30.73,1.79], vault1: [32.82,1.52], sov0: [34.64,2.24], sov1: [37.18,2.14], sov2: [39.62,1.91], collapse0: [41.83,1.89], collapse1: [44.03,2.09], atk0: [46.41,1.1], atk1: [47.82,1.4], atk2: [49.52,1.36], atk3: [51.18,1.3], atk4: [52.78,1.53], atk5: [54.6,1.5], atk6: [56.4,1.25], kill0: [57.95,2.41], kill1: [60.66,2.6], kill2: [63.56,2.13], kill3: [65.98,2.13], multi0: [68.41,2.51], death0: [71.22,2.1], death1: [73.62,2.86], respawn0: [76.77,1.98], respawn1: [79.06,1.84], low0: [81.2,2.11], recall0: [83.61,2.3], roam0: [86.22,2.31], roam1: [88.82,1.57], roam2: [90.69,2.4], roam3: [93.39,2.18], roam4: [95.87,2.24], roam5: [98.41,2.21], roam6: [100.92,2.23], roam7: [103.45,1.5], win0: [105.25,2.69], lose0: [108.25,2.71]}}, odile: {file: 'voice/odile.mp3', at: {pick0: [0.3,2.27], pick1: [2.87,1.84], start0: [5.01,1.19], start1: [6.5,1.85], walk0: [8.65,1.03], walk1: [9.98,1.16], walk2: [11.44,1.29], walk3: [13.03,1.46], anneal0: [14.79,2.23], anneal1: [17.32,2.02], rise0: [19.64,1.54], rise1: [21.48,1.14], quick0: [22.92,1.26], quick1: [24.48,1.4], quick2: [26.19,1.39], twin0: [27.88,1.33], twin1: [29.51,1.61], twin2: [31.42,2.04], atk0: [33.76,0.93], atk1: [34.99,1.24], atk2: [36.53,0.91], atk3: [37.74,1.25], atk4: [39.29,0.87], atk5: [40.47,1.12], atk6: [41.89,1.01], atk7: [43.2,1.16], kill0: [44.65,1.59], kill1: [46.55,1.7], kill2: [48.55,1.8], kill3: [50.65,1.83], multi0: [52.79,2.43], death0: [55.51,1.55], death1: [57.36,3.56], respawn0: [61.22,1.03], respawn1: [62.55,1.78], low0: [64.63,1.83], recall0: [66.76,1.69], roam0: [68.75,2.61], roam1: [71.67,2.53], roam2: [74.5,3.24], roam3: [78.04,3.28], roam4: [81.62,1.89], roam5: [83.81,2.65], roam6: [86.76,2.1], roam7: [89.16,2.49], win0: [91.95,1.74], lose0: [93.99,2.29]}}}/*>AT*/;       // hero: { file, at: { 'kind' + n: [where it starts, how long it is], … } }, in seconds
const SAY_CH = { atk: 0.45, gyre: 0.7, palm: 0.7, disc: 0.8, echoes: 0.85, vault: 0.8, walk: 0.75, anneal: 0.85, rise: 0.7, twin: 0.4 };       // how often a line of a kind is said when it could be (not here: always)
const SAY_PRI = { twin: 0.5, start: 1, gyre: 1, palm: 1, disc: 1, echoes: 1, vault: 1, walk: 1, anneal: 1, rise: 1, respawn: 1, recall: 1, low: 2, sov: 3, collapse: 3, quick: 3, kill: 3, multi: 4, death: 5, win: 5, lose: 5 };       // what cuts in on what (not here: 0, which is a blow, or a word to himself; her reflection's blow comes right behind one of her own, and is heard over the word for that)
const SAY_GAP = 1500, SAY_VOL = 0.75, SAY_ROAM = [8000, 14000];       // ms of quiet after a line before a light one may follow · how loud a voice is · ms of quiet before he says something to himself: his own hero, somebody else's (and up to 6 seconds more)
const SAY = { by: new Map(), G: null, vox: {}, quote: {}, pend: null, endSaid: false, begun: false, menu: { src: null }, out: null, ctx: null };
const sayHas = k => !!SAY_LINES[k];
const SAY_FXK = {}; for (const k in SAY_LINES) for (const e in SAY_LINES[k].fx || {}) SAY_FXK[e] = 1;       // the effects, other than a cast, that some hero has a line for
/* ---- the voice ---- */
function voxLoad(k) {       // fetch a hero's voice, once: from beside the page, or (a copy of the page that lives elsewhere) from where the game itself lives
  const A = SAY_AT[k], c = AU.ctx; if (!A || !c || SAY.vox[k] || typeof fetch !== 'function') return; const X = SAY.vox[k] = { buf: null };
  const get = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }), far = SITE_URL && location.href.indexOf(SITE_URL) !== 0 ? SITE_URL + A.file : null;
  get(A.file).catch(e => { if (!far) throw e; return get(far); }).then(ab => new Promise((ok, no) => c.decodeAudioData(ab, ok, no))).then(b => { X.buf = b; const P = SAY.pend; SAY.pend = null; if (P && P.k === k && performance.now() < P.until) voxPlay(k, P.id, P.v, P.S); }).catch(() => { /* no voice here */ });
}
function voxCut(S) { const q = S && S.src; if (!q) return; S.src = null; try { const t = AU.ctx.currentTime; q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, 0.02); q.s.stop(t + 0.12); } catch (e) { /* done already */ } }       // what he was saying, broken off (quickly, not at a stroke)
function voxPlay(k, id, v, S) {
  const c = AU.ctx, A = SAY_AT[k], at = A && A.at[id]; if (!at || !c || c.state !== 'running' || UI.mute || !(v > 0.02)) return;
  const X = SAY.vox[k]; if (!X || !X.buf) { voxLoad(k); SAY.pend = { k, id, v, S, until: performance.now() + 1500 }; return; }
  if (!SAY.out || SAY.ctx !== c) { SAY.ctx = c; SAY.out = c.createGain(); SAY.out.gain.value = SAY_VOL; SAY.out.connect(c.destination); }
  const s = c.createBufferSource(), g = c.createGain(), t = c.currentTime, t0 = Math.max(0, at[0] - 0.06), d = at[1] + 0.2;
  s.buffer = X.buf; g.gain.setValueAtTime(v, t); g.gain.setValueAtTime(v, t + d - 0.05); g.gain.linearRampToValueAtTime(0.0001, t + d); s.connect(g); g.connect(SAY.out); s.start(t, t0, d);
  if (S) { voxCut(S); S.src = { s, g }; }
}
/* ---- saying ---- */
function sayRec(h) { let S = SAY.by.get(h.id); if (!S) SAY.by.set(h.id, S = { u: h, until: 0, pri: 0, last: {}, dead: h.dead, low: false, rc: false, lowT: -1e9, atk: h.atkAnim || 0, roamT: 0, src: null }); return S; }       // what is kept about one hero: until when he is speaking, and how he was a frame ago
function sayHears(h) {       // how well this screen hears him: nothing if he is not to be seen on it
  if (h === V.me) return 1; if (!seen(h) || !nearCam(h.x, h.y, 0)) return 0;
  const d = hyp(h.x - V.cam.x, h.y - V.cam.y); return d > 1300 ? 0 : (1 - d / 1500) * 0.85;
}
function sayLine(h, kind, sure) {
  const k = h.key; if (!sayHas(k) || h.kind !== 'hero') return false;
  const L = SAY_LINES[k][kind], A = SAY_AT[k], now = performance.now(), pri = SAY_PRI[kind] || 0, S = sayRec(h); if (!L || !L.length || !A) return false;
  if (now < S.until ? pri <= S.pri : !pri && now < S.until + SAY_GAP) return false;
  if (!sure && SAY_CH[kind] != null && Math.random() > SAY_CH[kind] * (h === V.me ? 1 : 0.6)) return false;       // (a hero somebody else plays says less)
  const v = sayHears(h); if (!(v > 0) || (UI.state === 'watch' && UI.w && UI.w.speed >= 4)) return false;
  let n = (Math.random() * L.length) | 0; if (L.length > 1 && S.last[kind] === n) n = (n + 1 + ((Math.random() * (L.length - 1)) | 0)) % L.length; const at = A.at[kind + n]; if (!at) return false;       // (one of the lines of its kind, not the one said last)
  S.last[kind] = n; S.until = now + at[1] * 1000; S.pri = pri; S.roamT = S.until + SAY_ROAM[h === V.me ? 0 : 1] + Math.random() * 6000; voxPlay(k, kind + n, v, S);
  return true;
}
function sayReset() { for (const S of SAY.by.values()) voxCut(S); SAY.by.clear(); SAY.G = G; SAY.endSaid = false; SAY.begun = false; }
const sayOn = () => (UI.state === 'play' || UI.state === 'watch') && !RP.on;
function sayFx() {       // the effects the sim has just reported: a cast of his, or another effect he has a line for
  if (!sayOn() || !G.fx.length) return; if (SAY.G !== G) sayReset();
  for (const e of G.fx) { if (e.k !== 'cast' && !SAY_FXK[e.k]) continue; const h = heroById(e.id), L = h && SAY_LINES[h.key]; if (!L) continue; const kind = e.k === 'cast' ? L.cast[h.castI] : L.fx && L.fx[e.k]; if (kind) sayLine(h, kind); }
}
function sayEv() {       // the events: a kill of his, or his death
  if (!sayOn() || !G.events.length) return; if (SAY.G !== G) sayReset();
  for (const e of G.events) { if (e.t !== 'kill') continue; const v = heroById(e.victim), k = e.killer != null ? heroById(e.killer) : null; if (v && sayHas(v.key)) sayLine(v, 'death'); if (k && sayHas(k.key)) sayLine(k, e.multi >= 2 ? 'multi' : 'kill'); }
}
function sayWatch() {       // each frame, off the heroes themselves: the match beginning, a blow, back from the dead, nearly spent, going home, a word to himself, and the end of it
  if (!sayOn() || !G || !G.heroes || (UI.paused && !NET.M)) return; if (SAY.G !== G) sayReset();
  const now = performance.now(), begin = !SAY.begun && G.t > 1.5 && G.t < 12 && !loading(), live = !UI.ended && !loading();
  for (const h of G.heroes) {
    if (!sayHas(h.key)) continue; if (!SAY.vox[h.key]) voxLoad(h.key);
    const S = sayRec(h);
    if (begin) sayLine(h, 'start');
    if (S.dead && !h.dead && G.t > 5) sayLine(h, 'respawn'); S.dead = h.dead;
    const low = !h.dead && h.hp < h.maxHp * 0.25; if (low && !S.low && now - S.lowT > 40000 && sayLine(h, 'low')) S.lowT = now; S.low = low;
    const rc = h.recallT > 0; if (rc && !S.rc) sayLine(h, 'recall'); S.rc = rc;
    if (h.atkAnim > S.atk + 0.25 && live) sayLine(h, 'atk'); S.atk = h.atkAnim || 0;       // (a blow begun: the view starts its swing at the same sign)
    if (!S.roamT) S.roamT = now + 7000 + Math.random() * 6000; else if (now > S.roamT && live && !h.dead && G.t > 12 && !sayLine(h, 'roam')) S.roamT = now + 2500;       // nothing said for a while: a word to himself, wherever he is
  }
  if (begin) SAY.begun = true;
  if (UI.ended && !SAY.endSaid) { SAY.endSaid = true; const me = G.player; if (me && sayHas(me.key) && UI.state === 'play') { const S = sayRec(me); S.pri = 0; S.until = 0; sayLine(me, G.winner === me.team ? 'win' : 'lose', true); } }
}
/* ---- in the menu: the line under his name, and his voice when he is chosen ---- */
function sayQuote(k) { if (!sayHas(k)) return ''; if (SAY.quote[k] == null) SAY.quote[k] = 0; return SAY_LINES[k].pick[SAY.quote[k]] || ''; }
function sayPick(k) {       // he has been chosen: his next line of greeting, aloud if the page may sound
  if (!sayHas(k)) return; const L = SAY_LINES[k].pick; SAY.quote[k] = SAY.quote[k] == null ? 0 : (SAY.quote[k] + 1) % L.length;
  if (UI.state === 'menu' && AU.ctx) { voxLoad(k); voxPlay(k, 'pick' + SAY.quote[k], 1, SAY.menu); }
}
