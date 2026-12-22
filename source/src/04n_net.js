/* ============================================================
   Playing together, part one: the turns.
   No screen and no connection here: what the other machines publish is handed in (ncIn), what this one should publish is handed
   out (ncOut), and the match is stepped as far as the frames in hand allow (ncTick).

   Every machine runs the whole match and they stay together by giving every seat the same frame at the same turn (see the sim's
   netApply). A player's doings are not done at once: they are put in a frame D turns ahead of the turn the machine is playing, and
   the frames not yet known to have arrived are published again and again until every other machine says it has them (the channel
   keeps only the latest thing each machine said, so each says everything that still matters). A turn begins when the frames of
   every seat for it are in hand; a machine that lacks one waits. Frames are never changed once published.

   A machine's frames go by the table's clock, not by its own place in the match: they are made for the turn the foremost machine
   is at, and D beyond it. One that has been held up (its connection, or a slow moment of its own) therefore goes on scheduling for
   the turns the others are coming to while it plays its way back to them, and nobody has waited for it. Only frames that really
   arrive late hold a table up.

   How late a machine's frames arrive at the others is that machine's own business: D. Every two seconds each machine says, for
   each other seat, how long it waited for that seat's frames and how long they had been in hand when their turn came (in turns), both as the foremost
   machine would have found them (the second lowest count of the two seconds: one bad moment is not the road). A sender goes by the
   middle one of those reports (of two, the better): frames that are late at most of the table are the sender's road, and it
   schedules further ahead; frames late at one machine only are that machine's road, which is its own affair (below). From each
   round of reports a sender works out the D at which that middle machine would have had them some ms before their turn (NC_SAFE) for all but a moment;
   and, if there was a hold-up (it waited for the sender's frames, or at its worst moment came much nearer to waiting than on an
   ordinary day), the D that would have left it as much to spare then too. It keeps the last half minute of both. The middle of
   the first is what the road needs on an ordinary day. The second highest of the second is what its hold-ups ask for: one hold-up
   in half a minute is better sat out than paid for in every press, but one that keeps coming is covered, up to half a turn (of two
   steps) for each player at the table, the more there are to be held up the more it being worth (at a table of five or more, where
   one hold-up each would already be one every few seconds, the worst is covered too). Because a hold-up that was covered still
   shows in what was least to spare, covering it does not make it be forgotten. A machine that waits for want of everyone's frames
   at once (its own way in was held up) says so of every seat, and each sender keeps that by machine: what ALL the others keep
   needing of its frames, each on its own account, it covers as well. Where one connection at a table is poor that is nothing (the
   others never need it); where they all are, everyone schedules a little further ahead and everyone is spared the others'
   hold-ups too, which costs each no more than covering its own. D is these together. It goes further ahead at once, and comes
   back a turn at a time. Frames that are too late for the foremost machine two reports running, hold-up or none, are the road
   itself, and D follows that without waiting for the half minute; and so it does, three reports running, a road that has
   plainly grown shorter. The turns skipped when D grows repeat what was held.

   How late the others' frames arrive at a machine is that machine's own business too: it plays as far behind the foremost as the
   frames reaching it need (taken second by second: the second worst of the last eight, and no more than a few turns beyond a calm
   second), instead of every sender scheduling further ahead for its sake. So what a player waits for a press to be done is made of
   that player's own connection, there and back, and one poor connection at a table is one player's delay, not everyone's.

   The machines keep in time with one another. Each knows roughly how long the road to every other is (from how soon its own
   frames are said to have arrived), and so about which turn the others are at this instant, not just which they were at when they
   last spoke. Each says how far ahead of itself it reckons every other to be, and half the difference between what two machines
   reckon of each other is how far apart they really are, whatever both got wrong about the road. One that finds itself further
   behind the foremost than it means to be runs fast until it is there: a little when it is close (what it knows of the others is
   a moment old, and it must not run past them), a lot when it is far.

   A turn is two steps of the match, a fifteenth of a second, unless the match was begun with quick turns (one step, a thirtieth):
   those are for machines joined by short direct lines, where a press can then be scheduled in thirtieths, and lands sooner. They
   cost twice the talk, so a match that goes through relays keeps the longer turn. What is counted in turns below (the idle
   start, the window of frames kept, how often fingerprints are compared, the most a press may be scheduled ahead) is meant in the
   longer turns, and is doubled for a match of quick ones (M.k).

   A seat goes (its page closed, or silent too long, or its player left): every machine that notices says so, with the last turn it
   has that seat's frames for, and republishes that seat's last frames for whoever has fewer. When all who remain name the same
   last turn, the seat is a bot from the turn after it, on every machine alike.
   ============================================================ */
const NC_INIT = 2;                                 // the first turns of a match are idle for every seat
const NC_D0 = 3, NC_DMIN = 1, NC_DMAX = 14;       // turns ahead a player's doings are scheduled: to begin with, at least, at most (15 turns a second)
const NC_SAFE = [20, 13];                                // ms a frame should be in hand before its turn, at the machine it is late for, on all but the worst moment of two seconds: what a machine schedules ahead for beyond the road itself: [in a match of long turns, where a frame that is late is late by more; of quick ones]
const NC_EDGE = [3, 2];                                 // reports in half a minute of having been kept waiting, by all the others together, that make a machine schedule a turn further ahead than that · and at most so many turns
const NC_WARM = 4000;                              // ms at the start of a match in which waiting says nothing about the road (every machine is still getting the match on its feet): D is set from the road as measured instead
const NC_WIN = 96;                                 // the most of its own frames a machine keeps publishing
const NC_SILENT = 9000;                            // ms without a sign of life from a seat that is being waited for: it has gone
const NC_HASH = 30;                                // the match's fingerprint is compared every so many turns
const NC_STEP = NET_DU / DT_Q;                     // seconds to a step
const NC_ACTS = 12;                                // presses to a frame, at most
const NC_FMAX = 1000, NC_RMAX = 280, NC_RELAYS = 3; // characters of its own frames a machine publishes at once, at most; of a gone seat's; and for how many gone seats at once (what a machine may publish is bounded: see the room's presence)
const NC_OFFLINE = 8000;                           // ms a machine that knows it has no connection goes on hoping: after that it gives the match up itself (the others will have, or soon will)
const NC_STUCK = 3000;                             // ms a machine may be offered only frames of a gone seat that do not follow on from its own before it gives the match up
const NC_SPIKE = 0.5, NC_MEM = 15;                 // turns (of two steps) a machine schedules further ahead than its road needs on an ordinary day, at most, for hold-ups that keep coming: so many for each player at the table, whom its late frames hold up (and one turn at the least) · and how many reports back (of two seconds each) it goes by
const NC_LATE = 100;                               // ms of waiting in two seconds that count as having been kept waiting
const NC_BACK = 2;                                 // turns (of two steps) a machine plays further behind the foremost than a calm second needs, at most, for hold-ups on its own way in
const NC_BLIND = 300;                              // ms for which a machine that hears nothing from anybody goes on scheduling its frames as if the others were playing on (they are, if it is only its own way in that is held up; if it is they who have stopped, its next presses are scheduled that much too far ahead for a moment)
const NC_FAR = 6000, NC_FARFOR = 4000;             // ms behind the foremost, and for how long, at which a machine gives the match up: it cannot keep up, and is playing blind

/* ---- frames as text ---- */
const _ncF = new Float32Array(1), _ncU = new Uint32Array(_ncF.buffer), _ncRe = /^[0-9a-z]{1,7}$/;
function ncNum(s, max) { if (typeof s !== 'string' || !_ncRe.test(s)) return -1; const n = parseInt(s, 36); return n <= max ? n : -1; }
function ncF2s(v) { _ncF[0] = v; return _ncU[0].toString(36); }
function ncS2f(s) { const n = ncNum(s, 4294967295); if (n < 0) return NaN; _ncU[0] = n; return _ncF[0]; }
function ncEncAct(a) {
  switch (a[0]) {
    case A_CAST: return 'c' + a[1] + ncF2s(a[2]) + ',' + ncF2s(a[3]);
    case A_LEVEL: return 'l' + a[1]; case A_SELL: return 's' + a[1]; case A_BUY: return 'b' + ITEM_KEYS.indexOf(a[1]).toString(36);
    case A_MEND: return 'm'; case A_ITEM: return 'i'; case A_RECALL: return 'r'; case A_MOOD: return 't';
  }
  return '';
}
function ncDecAct(s) {       // null: not a press this build knows (it is left out, on every machine alike)
  const k = s[0], r = s.slice(1);
  if (k === 'c') { const i = r.charCodeAt(0) - 48, p = r.slice(1).split(','); if (!(i >= 0 && i <= 3) || p.length !== 2) return null; const x = ncS2f(p[0]), y = ncS2f(p[1]); return x - x === 0 && y - y === 0 ? [A_CAST, i, x, y] : null; }
  if (k === 'l') { const i = ncNum(r, 2); return i < 0 ? null : [A_LEVEL, i]; }
  if (k === 's') { const i = ncNum(r, 5); return i < 0 ? null : [A_SELL, i]; }
  if (k === 'b') { const i = ncNum(r, ITEM_KEYS.length - 1); return i < 0 ? null : [A_BUY, ITEM_KEYS[i]]; }
  if (r === '') { if (k === 'm') return [A_MEND]; if (k === 'i') return [A_ITEM]; if (k === 'r') return [A_RECALL]; if (k === 't') return [A_MOOD]; }
  return null;
}
function ncEnc1(f) { let s = (f.mc === MOVE_NONE ? '' : f.mc.toString(36)) + '.' + f.bits.toString(36) + (f.bits & 16 ? '.' + f.hint.toString(36) : ''); for (const a of f.acts) s += '!' + ncEncAct(a); return s; }
function ncDec1(s) {       // null: a frame that says nothing new (also what a frame that cannot be read counts as)
  const q = s.split('!'), h = q[0].split('.'); if (h.length < 2 || h.length > 3) return null;
  const mc = h[0] === '' ? MOVE_NONE : ncNum(h[0], 65534), bits = ncNum(h[1], 31); if (mc < 0 || bits < 0) return null;
  let hint = 0; if (bits & 16) { hint = h.length === 3 ? ncNum(h[2], 2147483647) : -1; if (hint < 0) return null; } else if (h.length === 3) return null;
  const acts = []; for (let i = 1; i < q.length && acts.length < NC_ACTS; i++) { const a = ncDecAct(q[i]); if (a) acts.push(a); }
  return { mc, bits, hint, acts };
}
/* a run of frames (null: the same as before, nothing pressed) as one string, and back. A string that cannot be read gives null. */
function ncEnc(frames, max) {       // max: the most characters, if any (frames from the first on, as many as fit: what is left out follows once these are known to have arrived)
  const parts = []; let run = 0; const flush = () => { if (run) { parts.push(run > 1 ? '=' + run.toString(36) : '='); run = 0; } };
  for (const f of frames) { if (!f) { run++; continue; } flush(); parts.push(ncEnc1(f)); }
  flush();
  if (max) { let len = 0, k = 0; while (k < parts.length && (k === 0 || len + parts[k].length + 1 <= max)) len += parts[k++].length + 1; parts.length = k; }
  return parts.join(';');
}
function ncDec(str, max) {
  if (typeof str !== 'string' || str.length > 6000) return null; const out = []; if (str === '') return out;
  for (const p of str.split(';')) {
    if (p[0] === '=') { const n = p.length === 1 ? 1 : ncNum(p.slice(1), max); if (n < 1) return null; for (let i = 0; i < n; i++) out.push(null); }
    else out.push(ncDec1(p));
    if (out.length > max) return null;
  }
  return out;
}

/* ---- a match in progress, as this machine holds it ----
   n: which match of the table this is; seats, me; D: turns ahead my doings go; T: the turn being played (stepIn steps of it done);
   fr[s]: seat s's frames from turn lo[s] on, have[s]: the last turn there is one for (for my own seat that is hi, the last I have
   published a frame for); ack[s]: the last turn of MY frames that seat s says it has; pT[s]: the turn s is at; seen[s]: when it last
   showed life (ms); here[s]: still at the table; gone[s] and the rest: see ncGone. */
function ncNew(n, seats, me, now, steps) {       // steps: 1 for a match of quick turns
  const st = steps === 1 ? 1 : NET_STEPS, k = NET_STEPS / st, init = NC_INIT * k;
  const M = { n, seats, me, steps: st, k, safe: NC_SAFE[k - 1], edge: 0, edges: [], edgeN: 0, edgeW: NC_MEM, turn: NC_STEP * st * 1000, init, win: NC_WIN * k, hashN: NC_HASH * k, dmax: NC_DMAX * k,       // steps to a turn · k: how many of these turns to a turn of two steps · turn: ms to a turn · and what is counted in turns, in these turns
    D: NC_D0 * k, T: 0, stepIn: 0, acc: 0, fr: [], lo: [], have: [], hi: init - 1, ack: [], pT: [], seen: [], here: [], wf: [],
    gone: [], bel: [], dropAt: [], out: false, lost: false, left: false, bad: null, hashes: [], their: [], hh: null,       // out: the match goes on without this machine (lost: because it fell too far behind)
    waitSeat: -1, waitMs: 0, wAcc: [], waited: [], sAcc: [], slack: [], late: [], spare: [], winT: now, lastF: null,
    hb: 0, hbT: now, dirty: true, fresh: true, pubT: 0, turns: 0, stalls: 0, stuck: [], offline: false, offT: 0, cut: false,
    wn: 1, wnOf: [], rep: [], sA2: [], sN: [], at: [],
    clock: now, sent: [], sentHi: init - 1, rA: [], rB: [], rT: now, lat: [], xs: [], xo: [], dx: [], born: now, warm: 0,
    ic: NC_D0 * k, lead: 0, back: 0, nq: [], nCur: -99, nT: now, base: 0, needs: [], holds: [], tops: [], shortN: 0, longN: 0, smin: [], least: [], repT: 0, farT: 0, sureT: now, fd: 0, fdAcc: 0, fdN: 0, fdOf: [], off: [], sure: true };       // ic: the clock this machine's frames go by (a turn, and how far into it) · lead: turns the foremost machine is ahead of this one · back: turns this machine means to play behind the foremost (nq: what each of the last seconds needed, nCur: this second so far) · base: the D the road needs on a calm day · fd: ms from a press to its being done here, as last said (fdOf[s]: as seat s last said of itself)       // xs[s]: turns seat s is reckoned to be ahead of this machine · xo[s]: turns s reckons this machine to be ahead of it (null: it has not said) · dx[s]: how far ahead s really is, by the two together, evened out over half a second       // sent: when each of this machine's frames was first said ([turn, ms]) · rA, rB[s]: the quickest it has been said to have arrived at seat s and the word come back, in the last few seconds and the few before · lat[s]: ms the road to s takes, one way (0: not known)       // wn: which two seconds this machine's report is of · wnOf[s]: the last report read from seat s, rep[s]: and not acted on yet       // offline: this machine knows it has no connection just now (cut: and gave the match up over it)       // fresh: there is a frame of its own that has not been published yet
  for (let s = 0; s < seats; s++) { M.fr.push([]); M.at.push(new Float64Array(256)); M.lo.push(init); M.have.push(init - 1); M.ack.push(init - 1); M.pT.push(0); M.seen.push(now); M.here.push(true); M.wf.push(-1);
    M.gone.push(false); M.bel.push({}); M.dropAt.push(-1); M.their.push(null); M.wAcc.push(0); M.waited.push(0); M.sAcc.push(99); M.slack.push(99); M.late.push(0); M.spare.push(99); M.stuck.push(0); M.wnOf.push(0); M.rep.push(false); M.sA2.push(99); M.sN.push(0); M.rA.push(1e9); M.rB.push(1e9); M.lat.push(0); M.xs.push(0); M.xo.push(null); M.dx.push(0); M.fdOf.push(0); M.off.push(0); M.tops.push([]); M.smin.push(99); M.least.push(99); }
  return M;
}
function ncGet(M, s, t) { const i = t - M.lo[s]; return i >= 0 && i < M.fr[s].length ? M.fr[s][i] : null; }
function ncActive(M, s) { return !M.gone[s]; }
/* the turns ahead that a road of `ms` one way needs: the road, a drawn frame or so at either end, and a little to spare */
function ncAhead(M, ms) { return Math.max(NC_DMIN, Math.min(M.dmax, Math.ceil((ms + 16 + M.safe) / M.turn))); }
/* frames of seat s from turn `lo` on, as another machine has them: those that follow on from what is in hand are taken, the rest are known already */
function ncTake(M, s, lo, arr, now) {
  let got = 0; if (!arr || !(lo >= M.init)) return 0;
  for (let i = 0; i < arr.length; i++) { const t = lo + i; if (t <= M.have[s]) continue; if (t !== M.have[s] + 1) break; M.fr[s].push(arr[i]); M.at[s][t & 255] = now; M.have[s] = t; got++; }       // (at: when each came)
  return got;
}
/* ---- what another machine published: d is its match object (as ncOut makes them); who knows what is not trusted, only read ---- */
function ncIn(M, s, d, now) {
  if (!d || typeof d !== 'object' || d.n !== M.n || s === M.me || !(s >= 0 && s < M.seats)) return;
  M.seen[s] = now; M.clock = now; const S = M.seats, int = v => typeof v === 'number' && v === (v | 0), old = int(d.t) && d.t < M.pT[s];       // (old: said before something of that seat's which has been read already: it came by another road, or was overtaken on the way. The frames it carries are as good as ever; what it says of the moment is not taken)
  if (int(d.t) && d.t > M.pT[s]) M.pT[s] = d.t;
  if (!old) M.wf[s] = int(d.wf) && d.wf >= 0 && d.wf < S ? d.wf : -1;
  if (d.q === 1) ncGone(M, s);
  if (Array.isArray(d.g)) for (let g = 0; g < S; g++) {       // the seats it holds to have gone, and the last turn it has each one's frames for (-1: not gone)
    const b = d.g[g]; if (!int(b) || b < 0) continue;
    if (g === M.me) { if (!M.out && !M.gone[s]) { M.out = true; M.bad = null; M.dirty = true; M.fresh = true; } continue; }       // the others have gone on without this machine (and from there its match is no longer theirs: no alarm about that)
    ncGone(M, g); M.bel[s][g] = b;
    let r = null; if (Array.isArray(d.rl)) for (const q of d.rl) if (Array.isArray(q) && q[0] === g) { r = q; break; }       // (its last frames of that seat, for whoever has fewer: [seat, from which turn, the frames])
    if (r && int(r[1]) && M.dropAt[g] < 0) {
      if (ncTake(M, g, r[1], ncDec(r[2], 64 * M.k), now)) { M.dirty = true; M.stuck[g] = 0; }
      else if (r[1] > M.have[g] + 1 && !M.stuck[g]) M.stuck[g] = now;       // what it offers does not follow on from what this machine has
    }
  }
  if (M.gone[s]) return;       // (a seat that has gone says nothing more that counts: not its frames, not what it has, and above all not its fingerprints, which are of a match of its own from the turn it was dropped)
  if (int(d.lo)) {
    if (d.lo > M.have[s] + 1) { if (!M.out) { M.out = true; M.lost = true; M.dirty = true; M.fresh = true; } return; }       // it has stopped repeating frames this machine never got: there is no catching up from here
    if (ncTake(M, s, d.lo, ncDec(d.f, M.win + 8), now)) M.dirty = true;
  }
  if (Array.isArray(d.a) && int(d.a[M.me]) && d.a[M.me] > M.ack[s] && d.a[M.me] <= M.hi) {
    M.ack[s] = d.a[M.me];
    for (let i = M.sent.length - 1; i >= 0; i--) { const q = M.sent[i]; if (q[0] > M.ack[s]) continue; if (q[0] === M.ack[s]) { const r = now - q[1]; if (r >= 0 && r < M.rA[s]) { M.rA[s] = r; M.lat[s] = Math.max(0, (Math.min(r, M.rB[s]) - 10) / 2); } } break; }       // (there and back, the word of its arrival waiting at most a moment at the far end: the quickest of many is close to twice the road)
  }
  if (old) return;
  if (Array.isArray(d.ld)) M.xo[s] = int(d.ld[M.me]) ? d.ld[M.me] / 10 : null;
  if (int(d.fd) && d.fd >= 0 && d.fd < 100000) M.fdOf[s] = d.fd;
  if (int(d.wn) && d.wn !== M.wnOf[s]) {       // a report of two seconds this machine has not read yet: read once
    M.wnOf[s] = d.wn; M.rep[s] = true; M.late[s] = Array.isArray(d.w) && d.w[M.me] >= 0 ? +d.w[M.me] || 0 : 0; M.spare[s] = Array.isArray(d.sl) && int(d.sl[M.me]) ? d.sl[M.me] / 10 : 99; M.least[s] = Array.isArray(d.sm) && int(d.sm[M.me]) ? d.sm[M.me] / 10 : 99;
  }
  if (!M.out && Array.isArray(d.hh) && int(d.hh[0]) && int(d.hh[1])) { M.their[s] = d.hh; ncHashCheck(M, s); }
}
/* whether this machine has a connection, as far as it can tell. Without one, the others' silence means nothing (it is this machine
   that is missing, not they), so nobody is given up for it; and their clocks start afresh when it is back. */
function ncConn(M, up, now) {
  if (up) { if (M.offline) { M.offline = false; for (let s = 0; s < M.seats; s++) M.seen[s] = now; } }
  else if (!M.offline) { M.offline = true; M.offT = now; }
}
function ncGone(M, s) { if (M.gone[s] || s === M.me) return; M.gone[s] = true; M.dirty = true; M.fresh = true; }
/* a seat that has gone becomes a bot once everyone who remains names the same last turn of its frames */
function ncSettle(M) {
  for (let g = 0; g < M.seats; g++) {
    if (!M.gone[g] || M.dropAt[g] >= 0) continue; let all = true;
    for (let s = 0; s < M.seats && all; s++) if (s !== M.me && s !== g && !M.gone[s] && M.bel[s][g] !== M.have[g]) all = false;
    if (all) { M.dropAt[g] = M.have[g] + 1; M.dirty = true; }
  }
}
function ncHashCheck(M, s) { const h = M.their[s]; if (!h || M.bad || M.out || M.gone[s]) return; for (const q of M.hashes) if (q[0] === h[0]) { if (q[1] !== h[1]) { M.bad = { turn: h[0], seat: s }; M.dirty = true; } return; } }
/* ---- what this machine publishes ---- */
const ncTen = x => Math.round(Math.max(-99, Math.min(99, x)) * 10);       // (tenths of a turn, as a whole number)
function ncOut(M) {
  let lo = M.hi + 1; for (let s = 0; s < M.seats; s++) if (s !== M.me && !M.gone[s] && M.ack[s] + 1 < lo) lo = M.ack[s] + 1;
  if (lo < M.hi + 1 - M.win) lo = M.hi + 1 - M.win; if (lo < M.lo[M.me]) lo = M.lo[M.me];
  if (M.hi > M.sentHi) { M.sentHi = M.hi; M.sent.push([M.hi, M.clock]); if (M.sent.length > 64) M.sent.shift(); }
  const mine = M.fr[M.me], o = { n: M.n, t: M.T, hb: M.hb, lo, f: ncEnc(mine.slice(lo - M.lo[M.me]), NC_FMAX), a: M.have.slice(), w: M.waited.slice(), sl: M.slack.map(ncTen), sm: M.smin.map(ncTen), wn: M.wn, ld: M.xs.map(x => Math.round(Math.max(-99, Math.min(99, x)) * 10)), wf: M.waitSeat, fd: M.fd };
  if (M.hh) o.hh = M.hh; if (M.left || M.out) o.q = 1;       // (q: this machine is no longer playing this match, whether it chose to go or lost touch)
  let g = null, rl = null, nr = 0;
  for (let s = 0; s < M.seats; s++) if (M.gone[s]) {
    if (!g) { g = []; for (let q = 0; q < M.seats; q++) g.push(-1); } g[s] = M.have[s];
    if (M.dropAt[s] < 0 && nr < NC_RELAYS) {       // its last frames, from the first that someone who remains still lacks
      let need = M.have[s]; for (let q = 0; q < M.seats; q++) if (q !== M.me && q !== s && !M.gone[q]) { const b = M.bel[q][s]; need = Math.min(need, b == null ? M.have[s] - 48 * M.k : b); }
      const from = Math.max(M.lo[s], need + 1, M.have[s] - 48 * M.k + 1);
      if (from <= M.have[s]) { (rl || (rl = [])).push([s, from, ncEnc(M.fr[s].slice(from - M.lo[s]), NC_RMAX)]); nr++; }
    }
  }
  if (g) o.g = g; if (rl) o.rl = rl;
  M.dirty = false; M.fresh = false; return o;
}
/* ---- my own frames ---- */
function ncPush(M, f) { M.fr[M.me].push(f); M.hi++; M.have[M.me] = M.hi; M.dirty = true; M.fresh = true; }
/* a frame of this machine's own for turn `want`, made of what its player is doing this instant */
function ncSample(M, want) {
  if (want <= M.hi || M.out || M.left) return;                                        // there is one for that turn already: what is being done now goes with the next
  const I = G.input, N = G.net;
  while (M.hi + 1 < want) ncPush(M, null);                                            // turns passed over (the clock went further ahead, or this machine was held up): they repeat what was held
  const f = { mc: moveCode(I), bits: inputBits(I), hint: I.tgtHint ? I.tgtHint.id : 0, acts: N.out.splice(0) }, L = M.lastF;
  if (I.mx || I.my) I.fresh = false; else if (I.atk || I.fresh) { I.fresh = false; I.tgtHint = null; }       // (what the hero's own control would have used up, had it been done at once)
  ncPush(M, L && !f.acts.length && !(f.bits & 2) && L.mc === f.mc && L.bits === f.bits && L.hint === f.hint ? null : f); M.lastF = f;
}
/* The clock this machine's frames go by: the turn the foremost machine is at (front), and D beyond it. It runs with the time, is
   eased towards where it should be, and is put there at once when that is a turn or more further on; it never runs back, it only
   waits. A frame is made each time it comes to a new turn. */
function ncClock(M, dt, front) {
  const want = front + M.D, was = M.ic;
  M.ic += Math.min(dt, 0.1) * 1000 / M.turn;
  if (want - M.ic >= 1) M.ic = want; else { M.ic += (want - M.ic) * (1 - Math.exp(-dt / 0.25)); if (M.ic < was) M.ic = was; }
  ncSample(M, Math.floor(M.ic));
}
/* which seat's frame for turn t is not in hand yet (-1: none, the turn can be played) */
function ncMissing(M, t) {
  for (let s = 0; s < M.seats; s++) { if (M.dropAt[s] >= 0 && t >= M.dropAt[s]) continue; if (M.have[s] < t) return s; }
  return -1;
}
function ncBegin(M, sure, held) {       // sure: this machine is where it means to be, not on its way back there · held: and has not been for a second or two
  const t = M.T, frames = [], left = (s) => (M.clock - M.at[s][t & 255]) / M.turn; let depth = 99;       // (left: how long seat s's frame for this turn has been in hand, in turns)
  for (let s = 0; s < M.seats; s++) { if (M.dropAt[s] === t) netGone(s); frames.push(M.dropAt[s] >= 0 && t >= M.dropAt[s] ? null : t < M.init ? null : ncGet(M, s, t)); }
  for (let s = 0; s < M.seats; s++) if (s !== M.me && !M.gone[s]) depth = Math.min(depth, left(s));       // of the seat whose frame came last
  if (sure || (held && depth <= 1)) {       // where it means to be, or kept from it for some time by the frames that reach it: either way what it finds says something about the road (on its way back after a hold-up, it does not)
    for (let s = 0; s < M.seats; s++) if (s !== M.me && !M.gone[s]) { const rel = left(s) - M.lead; M.sN[s]++; if (rel < M.sAcc[s]) { M.sA2[s] = M.sAcc[s]; M.sAcc[s] = rel; } else if (rel < M.sA2[s]) M.sA2[s] = rel; }       // each seat's, as the foremost machine would find them: what is said of that seat
    if (depth < 99 && M.lead - depth > M.nCur) M.nCur = M.lead - depth;       // how far behind the foremost this machine would have to play to have had this turn just in hand (turns to spare are the senders' business, not its own)
  }
  M.fdAcc += M.hi - t; M.fdN++;
  netApply(frames);
}
function ncEnd(M) {
  M.T++; M.turns++; const t = M.T;
  if (t % M.hashN === 0) { const h = simHash() | 0; M.hashes.push([t, h]); if (M.hashes.length > 8) M.hashes.shift(); M.hh = [t, h]; M.dirty = true; for (let s = 0; s < M.seats; s++) if (s !== M.me) ncHashCheck(M, s); }
  for (let s = 0; s < M.seats; s++) {       // frames that are done with: all but my own that are not known to have arrived, and anybody else's last ones, played or not, for as long as that seat
    // may yet prove to have gone and they be asked for. (Kept only once a seat was known to have gone, they could already be thrown away: a machine that had played turns with frames another
    // never got, from a seat that then vanished, had nothing left to hand on, and the two that remained waited for each other for good.)
    let keep = t; if (s === M.me) { for (let q = 0; q < M.seats; q++) if (q !== s && !M.gone[q] && M.ack[q] + 1 < keep) keep = M.ack[q] + 1; if (keep < M.hi + 1 - M.win) keep = M.hi + 1 - M.win; }
    else if (M.dropAt[s] < 0) keep = Math.min(keep, M.have[s] - 48 * M.k + 1);
    const cut = keep - M.lo[s]; if (cut > 0) { M.fr[s].splice(0, cut); M.lo[s] += cut; }
  }
}
/* The schedule leaves a frame only a few ms in hand (NC_SAFE), which a road that is rough all the time is too much for: short waits,
   none of them a hold-up by itself, but one after the other. When the others have been kept waiting more than now and then (the one
   that waited most left out, if there are several: that is its own road), this machine schedules a turn further ahead. After half
   a minute with hardly any of it, it tries a turn less again; if that brings the waits back, it leaves it alone for twice as long. */
function ncEdge(M, others) {
  const n = M.edges.length; if (n > NC_MEM) M.edges.shift(); M.edgeN++;
  let sum = 0, most = 0; for (let s = 0; s < M.seats; s++) { let c = 0; for (const e of M.edges) c += e[s] || 0; sum += c; if (c > most) most = c; }
  const c = others > 1 ? (sum - most) * others / (others - 1) : sum;
  if (c >= NC_EDGE[0] && M.edge < NC_EDGE[1]) { if (M.edgeDn) { M.edgeDn = false; M.edgeW = Math.min(M.edgeW * 2, NC_MEM * 8); } M.edge++; M.edges = []; M.edgeN = 0; }
  else if (M.edge > 0 && c <= 1 && M.edgeN >= M.edgeW) { M.edge--; M.edgeDn = true; M.edges = []; M.edgeN = 0; }
}
/* ---- time passes: dt seconds of it, at `now` ms. The match is stepped as far as it may be; returns the number of steps taken ---- */
function ncTick(M, dt, now) {
  let n = 0; M.clock = now; if (M.out || M.bad || G.over) return 0;
  if (now - M.rT > 3000) { M.rT = now; for (let s = 0; s < M.seats; s++) { const r = Math.min(M.rA[s], M.rB[s]); if (r < 1e8) M.lat[s] = Math.max(0, (r - 10) / 2); M.rB[s] = M.rA[s]; M.rA[s] = 1e9; } }
  if (M.offline && now - M.offT > NC_OFFLINE) { M.out = true; M.cut = true; M.dirty = true; M.fresh = true; return 0; }
  if (now - M.hbT >= 400) { M.hbT = now; M.hb = (M.hb + 1) % 100000; M.dirty = true; }
  for (let s = 0; s < M.seats; s++) { if (!M.here[s]) ncGone(M, s); if (M.stuck[s] && M.dropAt[s] < 0 && now - M.stuck[s] > NC_STUCK) { M.out = true; M.lost = true; M.dirty = true; M.fresh = true; return 0; } }
  ncSettle(M);
  let lead = 0, near = 0; const here = M.T + M.stepIn / M.steps;       // how many turns the furthest of the others is ahead of this machine right now: where it said it was, and the road and the time since
  const ek = 1 - Math.exp(-dt / 0.5), eo = M.sure ? 1 - Math.exp(-dt / 2) : 0; let deaf = true; for (let s = 0; s < M.seats; s++) if (s !== M.me && !M.gone[s] && (now - M.seen[s] <= 120 || M.wf[s] >= 0)) deaf = false;       // (deaf: every one of the others was playing when last heard, and none has been heard since: it is this machine that hears nothing)
  const on = deaf ? NC_BLIND : 100;       // how long a seat that has gone quiet is taken to be playing on: longer if it is this machine that hears nothing (the others are playing, and need its frames); if some are heard and one is not, that one has stopped, or will be heard of through the others
  for (let s = 0; s < M.seats; s++) if (s !== M.me && !M.gone[s]) {
    const x = M.pT[s] + (M.wf[s] >= 0 ? 0 : (M.lat[s] + Math.min(Math.max(now - M.seen[s], 0), on)) / M.turn) - here,       // (one that said it was waiting is where it was)
      d = M.xo[s] === null ? x : (x - M.xo[s]) / 2, e = d - M.dx[s], own = x - M.off[s] - M.dx[s]; M.xs[s] = x; M.dx[s] += e * (Math.abs(e) > 2 * M.k && e * own > 0 && Math.abs(own) > M.k ? 1 : ek); if (M.dx[s] > lead) lead = M.dx[s];       // (a jump of turns is taken at once: that is no wobble of the road. But only one this machine reckons itself (own): the other's word alone can jump for a moment when it has read that this machine was waiting, or heard it late, and frames made at once for a jump that was not there are a step the player's hero is drawn too far)
    M.off[s] += (x - M.dx[s] - M.off[s]) * eo; if (x - M.off[s] > near) near = x - M.off[s];       // (what this machine reckons alone, less what that has been found to be out by while nothing was happening: it knows of its own running at once, where the other's word of it is a moment old)
  }
  M.lead = lead;
  ncClock(M, dt, here + lead);       // this machine's own frames: by the table's clock, whether or not it can play just now
  if (lead * M.turn > NC_FAR) { if (!M.farT) M.farT = now; else if (now - M.farT > NC_FARFOR) { M.out = true; M.lost = true; M.dirty = true; M.fresh = true; return 0; } } else M.farT = 0;
  const b = (lead - M.back) / M.k, sure = b < 2, bm = (near - M.back) * M.turn;       // turns (of two steps) it is further behind the foremost than it means to be · sure: not by much · bm: and how many ms that is by its own reckoning
  M.acc = Math.min(M.acc + dt * (sure ? (b >= 0.05 ? 1 + 0.06 * b : 1) : bm >= 2700 ? 3 : bm >= 200 ? 2 : bm >= 50 ? 1 + bm / 200 : 1), 0.35);       // behind: faster than the clock until it is back. A little, when it is close (what it knows of the others is a moment old, and it must not run past them); when it is far, by its own reckoning, which knows at once how far it has come: twice the clock, and three times after a long stop
  const most = sure ? 3 : 6; let waiting = -1; M.sure = sure; if (b < 0.5) M.sureT = now;
  while (M.acc >= NC_STEP && n < most && !G.over) {
    if (M.stepIn === 0) { ncSample(M, M.T + NC_DMIN); waiting = ncMissing(M, M.T); if (waiting >= 0) break; ncBegin(M, b < 0.5, now - M.sureT > 1500); }       // (a turn is never begun without a frame of its own for the turns just ahead, whatever the clock made of them)
    step(NC_STEP); n++; M.acc -= NC_STEP;
    if (++M.stepIn >= M.steps) { M.stepIn = 0; ncEnd(M); }
  }
  if (waiting >= 0) {
    if (M.acc > NC_STEP * 1.5) M.acc = NC_STEP * 1.5;
    if (M.waitSeat !== waiting) { M.waitSeat = waiting; M.dirty = true; } M.waitMs += dt * 1000; if (n === 0) M.stalls++;
    if (sure) for (let s = 0; s < M.seats; s++) if (s !== M.me && M.have[s] < M.T && !(M.dropAt[s] >= 0 && M.T >= M.dropAt[s])) M.wAcc[s] += dt * 1000;       // every seat whose frame is missing has kept this machine waiting, not only the first of them (a machine running to catch up has only come to the end of what there is: nobody kept it)
    if (lead > M.nCur) M.nCur = lead;       // (and to have had this turn in hand it would have had to play that far behind)
    if (!M.gone[waiting] && !M.offline && now - M.seen[waiting] > NC_SILENT) ncGone(M, waiting);
  } else if (M.waitSeat >= 0 && n > 0) { M.waitSeat = -1; M.waitMs = 0; M.dirty = true; }
  if (now - M.winT >= 2000) {       // what the last two seconds were like, for the others to read
    M.winT = now; M.wn = M.wn % 99999 + 1; for (let s = 0; s < M.seats; s++) { M.waited[s] = Math.round(M.wAcc[s]); M.wAcc[s] = 0; M.slack[s] = M.sN[s] >= 8 ? M.sA2[s] : M.sAcc[s]; M.smin[s] = M.sAcc[s]; M.sAcc[s] = M.sA2[s] = 99; M.sN[s] = 0; }
    if (M.fdN) { M.fd = Math.round(M.fdAcc / M.fdN * M.turn / 10) * 10; M.fdAcc = 0; M.fdN = 0; } M.dirty = true;
  }
  if (now - M.nT >= 1000) {       // how far behind the foremost this machine means to play: what the frames reaching it have needed, a second at a time
    M.nT = now; M.nq.push(M.nCur); if (M.nq.length > 8) M.nq.shift(); M.nCur = -99;
    let a = -99, c = -99, lo = 99; for (const v of M.nq) { if (v > a) { c = a; a = v; } else if (v > c) c = v; if (v < lo) lo = v; }
    M.back = M.nq.length > 1 ? Math.max(0, Math.min(c, Math.max(0, lo) + NC_BACK * M.k)) : 0;       // (the second worst of the seconds kept: one bad second is not the road; and not much more than a calm second needs)
  }
  if (!M.out && now - M.born < NC_WARM) {       // the first seconds: as far ahead as the road, as measured so far, needs (and what the others report of these seconds is not acted on)
    if (now - M.born > 1200 + 1300 * M.warm) { M.warm++; const ls = []; for (let s = 0; s < M.seats; s++) if (s !== M.me && !M.gone[s] && M.lat[s] > 0) ls.push(M.lat[s]); if (ls.length) { ls.sort((p, q) => p - q); const need = ncAhead(M, ls[(ls.length - 1) >> 1]); if (need > M.D) M.D = need; } }
    for (let s = 0; s < M.seats; s++) M.rep[s] = false; M.repT = 0;
  } else if (!M.out) {       // how far ahead to schedule, from what the others have just reported
    let fresh = 0, others = 0;
    for (let s = 0; s < M.seats; s++) { if (s === M.me || M.gone[s]) continue; others++; if (M.rep[s]) fresh++; }
    if (!others && M.D > NC_DMIN) M.D = NC_DMIN;       // (nobody else is playing any more: nothing to be ahead of)
    if (fresh && !M.repT) M.repT = now;
    if (fresh && (fresh === others || now - M.repT > 2500)) {       // everyone has said how the last two seconds were (or will not be waited for)
      const dip = Math.ceil(NC_LATE / M.turn), want = sp => Math.ceil(M.D - sp + M.safe / M.turn), cs = [], ts = [], ws = [], eg = []; let all = 99;
      for (let s = 0; s < M.seats; s++) {
        if (s === M.me || M.gone[s]) continue; let top = 0;
        if (M.rep[s]) {       // this machine's frames as seat s found them: the D at which it would have had a turn to spare for all but a moment; and, if there was a hold-up (it waited, or at its worst moment came much nearer to waiting than on an ordinary day), the D that would have left it one then too
          const sp = M.spare[s], lo = M.least[s], late = M.late[s]; if (sp <= 90) cs.push(want(sp));
          if (late > NC_LATE) top = M.D + Math.ceil(late / M.turn); else if (lo <= 90 && M.base > 0 && want(lo) >= M.base + dip) top = want(lo);
          ts.push(top); ws.push(late); eg[s] = late > 0 ? 1 : 0; M.rep[s] = false;
        }
        const q = M.tops[s]; q.push(top); if (q.length > NC_MEM) q.shift();
        let a = 0, c = 0; for (const v of q) { if (v > a) { c = a; a = v; } else if (v > c) c = v; } if (c < all) all = c;       // (the second worst of that seat's half minute · all: the least of those over the seats, which is what every one of them keeps needing)
      }
      M.edges.push(eg); M.repT = 0; cs.sort((p, q) => p - q); ts.sort((p, q) => p - q); ws.sort((p, q) => p - q);
      const known = cs.length > 0, need = known ? cs[(cs.length - 1) >> 1] : M.D;       // the middle one of them (of two, the better off): what is late at one machine only is that machine's road
      M.needs.push(need); M.holds.push(ts.length ? ts[(ts.length - 1) >> 1] : 0); if (M.needs.length > NC_MEM) { M.needs.shift(); M.holds.shift(); }
      if (known && M.base > 0 && need <= M.base - 2 * M.k && !M.holds[M.holds.length - 1]) {       // the road has grown shorter: three reports running, none with a hold-up, each asking for two turns (of two steps) less than the ordinary of the half minute. That half minute was of another road: it is forgotten, and D comes down to these at once
        if (++M.longN >= 3) { M.longN = 0; M.needs = M.needs.slice(-3); M.holds = [0, 0, 0]; for (let s = 0; s < M.seats; s++) M.tops[s].length = 0; const top = Math.max(M.needs[0], M.needs[1], M.needs[2]) + M.k; if (M.D > top) M.D = Math.max(NC_DMIN, top); }
      } else M.longN = 0;
      const srt = M.needs.slice().sort((p, q) => p - q), hs = M.holds.slice().sort((p, q) => p - q), nn = srt.length, calm = srt[(nn - 1) >> 1];       // calm: what the road needs on an ordinary day (the middle of the half minute)
      const hold = nn >= 4 ? Math.max(hs[nn - (others >= 4 ? 1 : 2)], all < 99 ? all : 0) : 0;       // hold: what its second worst hold-up asked for (one in half a minute is sat out; so is any before there is enough to go by), or at a table of five or more its worst: there, even one from each player would be one every few seconds. And what ALL the others keep needing on their own account
      ncEdge(M, others);
      let to = M.edge + Math.max(calm, Math.min(hold, calm + Math.max(M.k, Math.round((others + 1) * M.k * NC_SPIKE))));       // hold-ups that keep coming are covered, up to so much for each player at the table (its late frames hold up them all), and a turn of two steps at the least
      if (known && (need > M.D + 1 || (need > M.D && ws[(ws.length - 1) >> 1] > NC_LATE))) {       // too late for the foremost machine on the whole; or nothing to spare, and waited for
        if (++M.shortN >= 2) {       // two reports running, hold-up or none: that is the road, and D follows it without waiting for the half minute (as far as the road is known to be, or by what is short; and report by report while it still is)
          const ls = []; for (let s = 0; s < M.seats; s++) if (s !== M.me && !M.gone[s] && M.lat[s] > 0) ls.push(M.lat[s]); ls.sort((p, q) => p - q);
          const road = ls.length ? ncAhead(M, ls[(ls.length - 1) >> 1]) : 0; to = Math.max(to, Math.min(M.D + 8 * M.k, Math.max(need, M.D + M.k, road)));
          M.needs.length = 0; M.holds.length = 0; for (let s = 0; s < M.seats; s++) M.tops[s].length = 0;       // (what the half minute before it held was of another road)
        }
      } else M.shortN = 0;
      to = Math.max(NC_DMIN, Math.min(M.dmax, to));
      if (to > M.D) M.D = to; else if (to < M.D && known) M.D--;       // further ahead at once; less far a turn at a time
      M.base = calm;
    }
  }
  return n;
}
/* whom the match is really waiting for: the seat this machine lacks a frame from may itself be waiting for another */
function ncWaitingFor(M) { let s = M.waitSeat, k = 0; while (s >= 0 && s !== M.me && !M.gone[s] && M.wf[s] >= 0 && M.wf[s] !== s && k++ < M.seats) s = M.wf[s]; return s; }
