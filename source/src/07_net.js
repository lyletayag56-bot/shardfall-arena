/* ============================================================
   Playing together, part two: the room, the table, the screens.

   The page's "room" reaches whoever has this page open right now: inside Claude it is the platform's (window.claude.use('room')),
   anywhere else on the web the page keeps one itself (linkOpen(), part three), and from here on the two are the same thing. Each page keeps one object there that
   the others see (its presence), and that is all this uses: nothing is sent as a message, so nothing needs a sender's rights.
   In the room itself a page says only that it is here and which table it is at (L). A table is a room within the room, joined by its
   code ('t-' + code); where the platform has no such rooms the table shares the lobby and is told apart by its code (and a table
   one of whose pages must share is shared by all of them). At the table a page says who it is, its side, hero and whether it is
   ready (T), the host adds the settings and, to start, the seats and the seed (T.go), and during a match everyone adds what the
   turn exchange needs (T.m, see ncOut). What a page may keep there is small and plain (4 KiB of JSON, names for keys, short
   strings), which is why the turn exchange bounds what it says and says it in lists.

   What the others say is never trusted, only read: names are stripped to letters and digits, heroes and levels are looked up, and a
   frame that cannot be read is no frame.

   A quick match is a table nobody had to send a link for. A page that asks for one says so in the room (L.q: the kind of match,
   L.qt: since when), and so everyone who waits for the same kind sees everyone else. Whoever has waited longest calls the match:
   at once when there are enough for every seat (ten; two for a 1v1), and otherwise, in a 5v5 or a Brawl, when it has waited
   NET_Q_FILL and at least one other is there, the empty places going to bots. Calling it is hosting a table and naming in the
   room those it is for (L.qg): each of them sits down at it, on the side its place in that list gives it. Nothing else is new
   about such a table except that it starts itself: NET_Q_PICK seconds after it was opened (the host says how many are left,
   T.ql), or NET_Q_QUICK after everyone there has said they are ready; a hero two players of a side both chose goes to whoever
   sat down first; and whoever finds itself alone at it when it should start goes back to waiting. When its match is over the
   table is left. Should whoever has waited longest not call the match when it is time (its page asleep in a pocket, say), the
   next in line does, NET_Q_NEXT later for each place down the line; a table that does not start when it should is left for
   the queue again, and a table once left this way or by hand is not sat down at a second time (qNo). (NET.q: waiting, for what and since when · qm: the table this page is at was called this way · qg: those it
   was called for, at the host · qe: when it starts, by the host's clock · ql: seconds left, as the host says · qQ: those
   waiting for the same as this page · qc: how many others wait for each kind · qCall: a table this page has been called to.)

   NET.ok: 0 not asked yet, 1 connected, -1 this view cannot connect. chan: the table (null: not at one). P: the pages at the table,
   as read. hs: this page hosts. go: what the host started. M: the match in progress, as the turn exchange holds it (ncNew).
   ============================================================ */
const NETV = 17;       // (what the pages say to one another, as a number: pages of different numbers do not sit at one table)
const NET_AWAY = 6000;        // ms the page of a seat may be missing from the table during a match before the seat counts as gone (connections are refreshed now and then, and that is no leaving)
const NET_GO_MS = 15000;      // ms the host keeps saying how a match started
const NET_BYTES = 3900;       // the most a page may keep in a room is 4 KiB
const NET_Q_FILL = 30000;     // ms whoever has waited longest for a quick match waits for every seat to be taken, before the match is called with those who are there
const NET_Q_SETTLE = 2500;    // ms a page waits before it may call a match (until then it may not have heard of everyone who waits)
const NET_Q_PICK = 20, NET_Q_QUICK = 3;       // seconds a quick match's table stands before the match starts · and once everyone at it is ready
const NET_Q_NEXT = 4000;      // ms after a match should have been called that the next in line calls it instead, and so on down the line
const NET_Q_LATE = 15000;     // ms past the time a quick match's table should have started that those at it wait before they leave it for the queue again
const NET_Q_CAP = { team: 10, brawl: 10, duel: 2, defense: 3 };
const NET = { ok: 0, busy: false, room: null, chan: null, named: false, code: null, me: null, nick: '', team: 0, ready: false, pt: 0, hs: 0, ht: 0, cfg: { md: 'team', df: [1, 1] },
  go: null, goT: 0, lastN: 0, quitN: 0, P: [], host: null, hostT: 0, tables: [], here: 0, since: 0, M: null, seats: null, abs: [], prev: new Map(), pubT: 0, note: '', off: [], sig: '', lsig: '',
  waitShown: false, auto: false, hereN: -1, offT: 0, warned: false, timer: 0, say: null, look: true, web: false, want: null, down: false, dnT: 0, pingT: 0, via: null, last: null, fdSum: 0, fdN: 0, fdRelay: 0, mch: null, moff: null, mprev: null, min: null, mT: 0, mSayT: 0, tsig: '', tT: 0,
  q: null, qm: false, qg: null, qe: 0, ql: -1, qAt: 0, qQ: [], qc: { team: 0, brawl: 0, duel: 0, defense: 0 }, qCall: null, qWas: null, qNo: '' };
const NET_SITE = typeof SITE_URL === 'string' && /^https:\/\//.test(SITE_URL) ? SITE_URL : '';       // where the page lives on the open web, if it does (said to those whom Claude's room does not take)
const netNick = s => (typeof s === 'string' ? s : '').replace(/[^\p{L}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
const netCode = () => { const A = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; for (let i = 0; i < 5; i++) s += A[(Math.random() * A.length) | 0]; return s; };
const netName = p => p.me ? p.nm + ' (you)' : p.nm;
const netBytes = s => { if (s.length * 3 <= NET_BYTES) return 0; try { return new TextEncoder().encode(s).length; } catch (e) { return s.length * 3; } };       // (0: surely small enough)
function netPut(ch, patch) { try { const p = ch.presence(patch); if (p && p.catch) p.catch(e => { if (e && e.code === 'invalid_argument' && !NET.warned) { NET.warned = true; console.warn('Shardfall: the room refused what this page said:', e.message); } }); } catch (e) { /* not now */ } }

/* ---------------- the room ---------------- */
function netConnect() {
  if (NET.ok !== 0 || NET.busy) return; NET.busy = true;
  const C = window.claude; let pr = null; NET.web = !(C && typeof C.use === 'function');       // (inside Claude: the platform's room. Anywhere else: the page's own)
  try { pr = NET.web ? linkOpen() : C.use('room'); } catch (e) { pr = null; }
  Promise.resolve(pr).then(r => {
    NET.busy = false;
    if (!r || typeof r.presence !== 'function' || typeof r.onPeers !== 'function') { NET.ok = -1; NET.want = null; netRender(true); netAgain(); return; }
    NET.room = r; NET.ok = 1; NET.since = performance.now(); NET.look = true; NET.down = false; NET.dnT = 0;
    if (NET.web) { LK.onNote = () => { if (NET.chan && !NET.M) { netSay(); netRender(); } }; linkDirect(UI.direct !== false); }       // (a line opened or lost: the table hears how many this page has, and shows it)
    try { r.onPeers(c => netLobbyPeers(c && c.peers || []), () => netLost()); } catch (e) { NET.ok = -1; }
    if (!NET.timer) NET.timer = setInterval(netTick, 1000);
    setTimeout(() => { NET.look = false; netRender(); netHereShow(); }, 2600);       // (the others in the room answer over a second or two: nobody is "alone" before that)
    netLobbySay(); netRender(true);
    if (NET.want) { const c = NET.want; NET.want = null; netSit(c, false); }       // (the page was opened by a table's invite link)
  }, () => { NET.busy = false; NET.ok = -1; NET.want = null; netRender(true); netAgain(); });
}
/* How many are online. On the open web the page takes up its room by itself a moment after it opens (netBoot), and for as long as it
   is on the screen it says there that it is here ({ o: 1 }, and nothing else unless the sheet is open or a table held: see
   netLobbySay); a page put away behind another says nothing, and is not counted. What is counted is pages, by everyone the same
   way, and shown in the lobby's top bar (#mOn) once those there have had a moment to answer; where the room cannot be reached
   nothing is shown, and the page tries again by itself every minute until the sheet is opened, which then says what is wrong. */
function netBoot() { const C = window.claude; if (NET.ok !== 0 || NET.busy || (C && typeof C.use === 'function')) return; NET.auto = true; netConnect(); }
function netAgain() { netHereShow(); if (NET.auto) setTimeout(() => { if (NET.auto && NET.ok === -1 && !NET.busy && $('mp').hidden) { NET.ok = 0; netConnect(); } }, 60000); }
function netHereShow() {
  const el = $('mOn'); if (!el) return; const n = NET.ok === 1 && !NET.look && !NET.down ? Math.max(1, NET.here) : 0; if (n === NET.hereN) return; NET.hereN = n;
  el.hidden = !n; if (!n) return; el.querySelector('b').textContent = n > 999 ? '999+' : n; el.setAttribute('aria-label', (n === 1 ? '1 player' : n + ' players') + ' online now. Find a match.');
}
function netLost() {       // this view has been cut off for good (until the page is opened again)
  if (NET.ok === -1) return; NET.ok = -1; NET.q = null; NET.qCall = null; netHereShow();
  if (NET.M) netStop('The connection was lost, and the match goes on without this device.', 2); else { netOff(true); netRender(true); }
}
function netLobbySay() {       // what everyone with the page open sees of this one: that it is here (o), and the rest (L) only while the sheet is open or a table is held
  if (!NET.room || NET.ok !== 1) return; const on = NET.chan || !$('mp').hidden;
  const L = on ? { v: NETV, sim: SIM_NAME, nm: NET.nick, tb: NET.code || '', sh: NET.chan && !NET.named ? 1 : 0, hs: NET.chan && NET.hs ? 1 : 0, md: NET.cfg.md, st: NET.M ? 1 : 0 } : null;
  if (L && NET.q && !NET.chan) { L.q = NET.q.md; L.qt = NET.q.t; }       // waiting for a quick match
  if (L && NET.chan && NET.qm) { L.qm = 1; if (NET.hs && !NET.M && NET.qg) L.qg = NET.qg; }       // at a quick match's table (the host: and whom it is for)
  const o = L || !document.hidden ? 1 : null, sig = JSON.stringify(L) + o;
  if (sig === NET.lsig) return; NET.lsig = sig; if (typeof NET.room.slow === 'function') NET.room.slow(!L); netPut(NET.room, { L, o });
}
function netLobbyPeers(peers) {
  let here = 0, share = false, call = null; const T = new Map(), Q = [], qc = { team: 0, brawl: 0, duel: 0, defense: 0 }, code = /^[a-z0-9]{3,8}$/;
  for (const p of peers) if (p && p.sameTab) NET.me = p.peer;
  const alone = NET.qm && NET.hs && NET.chan && !NET.M && !NET.busy && NET.P.filter(p => p.ok).length <= 1;       // (this page has called a match and nobody has come yet)
  for (const p of peers) {
    if (!p || p.kind === 'agent') continue; here++;
    const L = p.presence && p.presence.L; if (!L || typeof L !== 'object') continue;
    if (L.v === NETV && L.sim === SIM_NAME && typeof p.peer === 'string' && p.peer.length <= 80 && !p.sameTab) {
      if (qc[L.q] >= 0 && typeof L.qt === 'number' && L.qt > 0) { qc[L.q]++; if (NET.q && L.q === NET.q.md) Q.push({ peer: p.peer, t: L.qt, me: false }); }
      if ((NET.q || (alone && p.peer < NET.me)) && L.hs === 1 && L.st !== 1 && L.qm === 1 && typeof L.tb === 'string' && code.test(L.tb) && L.tb !== NET.qNo && (!NET.q || netMd(L.md) === NET.q.md) && Array.isArray(L.qg) && L.qg.length <= 10 && L.qg.includes(NET.me) && (!call || p.peer < call.by))
        call = { by: p.peer, code: L.tb, md: netMd(L.md), ix: L.qg.indexOf(NET.me) };       // called to a match (by two at once: the lower name's)
    }
    if (typeof L.tb !== 'string' || !code.test(L.tb)) continue;
    if (L.tb === NET.code && L.sh === 1 && !p.sameTab) share = true;
    let t = T.get(L.tb); if (!t) T.set(L.tb, t = { code: L.tb, n: 0, host: '', md: 'team', st: 0, ok: true, qm: false }); t.n++; if (L.st === 1) t.st = 1; if (L.qm === 1) t.qm = true;
    if (L.hs === 1) { t.host = netNick(L.nm) || 'Someone'; t.md = netMd(L.md); t.ok = L.v === NETV && L.sim === SIM_NAME; }
  }
  NET.here = here; netHereShow(); NET.tables = [...T.values()].filter(t => t.host && !t.qm).sort((a, b) => a.code < b.code ? -1 : 1);       // (a quick match's table is for those it was called for: it is not on the list)
  NET.qQ = Q; NET.qc = qc; NET.qCall = call;
  if (share && NET.chan && NET.named && !NET.M && !NET.busy) netShareNow();       // someone at this table cannot use a room of its own: the whole table moves to the lobby
  netQueueStep();
  if (!NET.chan) netRender();
}
/* ---------------- a quick match ---------------- */
function netQueue(md) {       // this page waits for a match of this kind (null: no longer)
  if (md && (NET.ok !== 1 || NET.chan || NET.busy || NET.M)) return;
  NET.q = md ? { md: netMd(md), t: Date.now(), at: performance.now() } : null; NET.qCall = null; NET.qWas = null; NET.note = '';
  netLobbySay(); netRender(true);
}
function netQueueStep() {       // a table this page has been called to is sat down at; and whoever has waited longest calls the match, when there is one to call
  const q = NET.q, now = performance.now(), c = NET.qCall;
  if (NET.ok !== 1 || NET.busy || NET.M || !NET.me) return;
  if (c && (q || (NET.qm && NET.hs && NET.chan && NET.P.filter(p => p.ok).length <= 1))) {
    NET.qCall = null; const was = q || NET.qWas; if (NET.chan) netOff();       // (a table of its own that nobody came to is given up for the one it has been called to)
    netQueueSit(c.code, false, c.md, c.ix, null, was); return;
  }
  if (!q || NET.chan || now - q.at < NET_Q_SETTLE) return;
  const Q = NET.qQ.concat([{ peer: NET.me, t: q.t, me: true }]).sort((a, b) => a.t - b.t || (a.peer < b.peer ? -1 : 1)), cap = NET_Q_CAP[q.md], full = Q.length >= cap, place = Q.findIndex(x => x.me);
  if (!full) q.full = 0; else if (!q.full) q.full = now;       // (since when there have been enough for every seat)
  if (Q.length < 2 || (!full && q.md === 'duel')) return;
  if (now < (full ? q.full : q.at + NET_Q_FILL) + place * NET_Q_NEXT) return;       // (the first in line calls it when it is time; the others only if those before them have not)
  const g = Q.slice(0, cap); if (place >= cap) g[cap - 1] = Q[place];       // (those who have waited longest, and whoever calls it among them)
  netQueueSit(netCode(), true, q.md, g.findIndex(x => x.me), g.map(x => x.peer), q);
}
async function netQueueSit(code, host, md, ix, group, was) {
  NET.q = null; NET.qm = true; NET.qg = group; NET.qWas = was; NET.team = netMd(md) === 'defense' ? 0 : ix % 2 ? 1 : 0; NET.ql = NET_Q_PICK; NET.qAt = performance.now(); NET.qe = NET.qAt + NET_Q_PICK * 1000;
  if (!host) NET.cfg = { md: netMd(md), df: [1, 1] };
  await netSit(code, host, md);
  if (!NET.chan) { NET.qm = false; NET.qg = null; if (NET.ok === 1 && !NET.q) netQueueBack(''); return; }       // (the table could not be had: waiting goes on)
  if (host) { NET.cfg = { md: NET.cfg.md, df: [1, 1] }; netSay(); }
  NET.note = ''; snd('horn'); netRender(true);
}
function netQueueBack(note) {       // from a table that came to nothing, back to waiting (since when it waited is kept)
  const was = NET.qWas, md = was ? was.md : NET.cfg.md; if (NET.chan) { NET.qNo = NET.code || ''; netOff(); } NET.qm = false; NET.qg = null;
  NET.q = { md: netMd(md), t: was ? was.t : Date.now(), at: was ? was.at : performance.now() }; NET.qWas = null; NET.qCall = null; NET.note = note || '';
  netLobbySay(); netRender(true);
}
function netQueueHero() {       // at a quick match's table: this page's hero has been taken on its side by someone who sat down first, and another is taken
  netMine(); const { S } = netSeats(), me = NET.P.find(p => p.me); if (!me || !me.clash) return;       // (its own row as it stands now, not as the room last sent it back)
  const tk = {}; for (const p of S[netSide()]) if (!p.me) tk[p.h] = 1;
  const pool = (NET.cfg.md === 'brawl' ? brawlHand().offer : HERO_KEYS).filter(k => !tk[k]), same = pool.filter(k => HEROES[k].cls === HEROES[UI.hero].cls), from = same.length ? same : pool;
  if (!from.length) return;       // (a brawl's three all taken: the host deals another when the match starts)
  const was = HEROES[UI.hero].name; heroSet(from[(Math.random() * from.length) | 0]); NET.note = `${was} was taken on your side first, so you have ${HEROES[UI.hero].name}. Pick another if you like.`;
  syncMenu(); netSay(); netRender(true);
}
function netQueueTable(now) {       // once a second at a quick match's table: the host counts down and starts the match
  if (!NET.hs) { if (now - NET.qAt > NET_Q_PICK * 1000 + NET_Q_LATE) netQueueBack('That match did not start. Looking again…'); return; }       // (the host is there and does not start it)
  const { S } = netSeats(), all = S[0].concat(S[1]), want = NET.qg ? NET.qg.length : 0;
  if (all.length >= 2 && all.every(p => p.rd) && (all.length >= want || now - NET.qAt > 6000) && NET.qe - now > NET_Q_QUICK * 1000) NET.qe = now + NET_Q_QUICK * 1000;
  const left = Math.max(0, Math.ceil((NET.qe - now) / 1000)); if (left !== NET.ql) { NET.ql = left; netSay(); netRender(); }
  if (left > 0) return;
  if (all.length < 2) { netQueueBack('The others did not come to the match. Looking again…'); return; }
  if (NET.P.some(p => p.st)) return;       // (cannot be at a table that has had no match; if it is, the start waits for it)
  netHostStart(true);
}
function netTick() {       // once a second: what depends on time passing
  const now = performance.now();
  if (NET.web && NET.ok === 1 && NET.room) {       // the page's own room: out of reach for a while is said, and how each player at the table is heard is kept up to date
    const dn = !NET.room.connected(); if (!dn) NET.dnT = 0; else if (!NET.dnT) NET.dnT = now; const show = dn && now - NET.dnT > 2500;
    if (show !== NET.down) { NET.down = show; netRender(true); netHereShow(); } else if (NET.chan && !NET.M) { if (netLines() !== NET.dlSaid) netSay(); netRender(); }       // (and the table hears how many direct lines this page has, whenever that changes)
  }
  if (NET.chan && !NET.M && !NET.hs && !NET.busy && now - NET.hostT > 3000) {       // the host has gone: the first of those left takes the table over
    const ok = NET.P.filter(p => p.ok);
    if (ok.some(p => p.me) && !ok.some(p => p.hs)) { const first = ok.reduce((a, b) => a.peer < b.peer ? a : b); if (first.me) { NET.hs = 1; NET.ht = Date.now(); NET.go = null; if (NET.qm) { NET.qg = null; NET.qe = now + Math.max(NET.ql, 5) * 1000; } netSay(); netLobbySay(); netRender(true); } }       // (a quick match's table: the count goes on from where the host that left had it)
  }
  if (NET.qm && NET.chan && !NET.M && !NET.busy) netQueueTable(now);
  if (NET.q) { netQueueStep(); netRender(); }       // (waiting: whether it is time to call the match, and how long it has been)
}
/* ---------------- a table ---------------- */
/* On the open web a table has a link of its own (the page's address and '#t-' and the table's code): whoever opens it sits down at
   that table, and whoever is first there keeps it. The address bar shows it while this page is at a table. */
const netHash = () => { const m = /^#t-([a-z0-9]{3,8})$/.exec(location.hash || ''); return m ? m[1] : ''; };
const netLink = code => location.href.split('#')[0] + '#t-' + code;
function netHashSet(code) { if (!NET.web || netHash() === (code || '')) return; try { history.replaceState(null, '', code ? '#t-' + code : location.href.split('#')[0]); } catch (e) { /* the address stays as it is */ } }
function netFromLink() {
  const c = netHash(); if (!c || window.claude || NET.M || NET.busy || NET.code === c || UI.state !== 'menu') return;
  if (NET.chan) netOff();
  if (NET.ok === 1) { netOpen(true); netSit(c, false); } else if (NET.ok === 0) { NET.want = c; netOpen(true); }
}
function netShare(room) { return { shared: true, presence: p => room.presence(p), peers: () => room.peers(), onPeers: (f, e) => room.onPeers(f, e), connected: () => room.connected(), leave: () => room.presence({ T: null }) }; }
function netListen(ch) { try { NET.off.push(ch.onPeers(c => netTablePeers(c && c.peers || []), () => { if (NET.chan === ch && !ch.shared) netTableLost(); })); } catch (e) { /* the lobby says so, if it is that */ } }
async function netSit(code, host, md) {
  if (NET.chan || NET.busy || NET.ok !== 1) return; NET.busy = true; NET.note = ''; NET.q = null; NET.qCall = null; netRender(true);       // (whoever sits down at a table no longer waits for a quick match)
  let ch = null, err = '';
  if (typeof NET.room.join === 'function') for (let k = 0; k < 2 && !ch; k++) {       // (a join that fails for now is tried once more; one that is not allowed, never)
    try { ch = await NET.room.join('t-' + code); } catch (e) { ch = null; err = e && e.code || 'upstream_error'; if (err !== 'upstream_error' && err !== 'limit_reached') break; if (k === 0) await new Promise(r => setTimeout(r, 700)); }
  }
  NET.busy = false; if (NET.ok !== 1) { netRender(true); return; }
  if (ch && (typeof ch.presence !== 'function' || typeof ch.onPeers !== 'function')) { ch = null; err = ''; }
  if (!ch && err && err !== 'not_permitted') { NET.note = 'The table could not be opened just now. Try again in a moment.'; netRender(true); return; }
  NET.named = !!ch; if (!ch) ch = netShare(NET.room);
  NET.chan = ch; NET.code = code; NET.hs = host ? 1 : 0; NET.ht = host ? Date.now() : 0; NET.ready = false; NET.pt = Date.now(); NET.prev = new Map(); NET.P = []; NET.go = null; NET.lastN = NET.seen && NET.seen.code === code ? NET.seen.n : 0; NET.quitN = 0; NET.M = null; NET.host = host ? NET.me : null; NET.hostT = performance.now();       // (a table come back to: the matches already seen there are not begun again)
  if (host) NET.cfg = { md: netMd(md), df: [1, DIFFS[UI.diff] ? UI.diff : 1] };
  netListen(ch); netSay(); netLobbySay(); netHashSet(NET.qm ? '' : code); netRender(true);       // (a quick match's table has no link to send)
}
function netShareNow() {
  const ch = NET.chan; for (const f of NET.off.splice(0)) try { f(); } catch (e) { /* gone already */ }
  try { netPut(ch, { T: null }); const p = ch.leave(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* gone already */ }
  NET.chan = netShare(NET.room); NET.named = false; NET.prev = new Map(); NET.hostT = performance.now();
  netListen(NET.chan); netSay(); netLobbySay();
}
function netTableLost() { if (NET.ok !== 1) return; netStop(NET.M ? 'The connection to the table was lost, and the match goes on without this device.' : 'The connection to the table was lost. You can join it again from the list.', 2); }
function netMine() {       // this page's own row at the table, as it stands now (what the room sends back says the same a moment later)
  const p = NET.P.find(q => q.me), h = UI.hero; if (!p) return;
  p.nm = netNick(NET.nick) || 'Player'; p.tm = NET.team; p.h = h; p.k = UI.skins[h] | 0; p.sp = netSp(); p.r = roleIx(h); p.ps = netPs(h); p.rd = NET.ready; p.pt = NET.pt; p.st = !!NET.M; p.hs = !!NET.hs;
  NET.P.sort((a, b) => a.pt - b.pt || (a.peer < b.peer ? -1 : 1));
}
function netSay() {       // this page's place at the table, and during a match its part in the turn exchange
  if (!NET.chan) return; const h = UI.hero, M = NET.M, now = performance.now(); if (!M) netMine();
  const T = { v: NETV, sim: SIM_NAME, c: NET.code, nm: NET.nick, tm: NET.team, h, k: UI.skins[h] | 0, sp: netSp(), r: roleIx(h), ps: netPs(h), rd: NET.ready ? 1 : 0, ms: msLv(h), pt: NET.pt, st: M ? 1 : 0, ln: NET.lastN };
  if (NET.web) T.dl = NET.dlSaid = netLines();
  if (NET.qm) { T.qm = 1; if (NET.hs && !M) T.ql = NET.ql; }
  if (NET.hs) { T.hs = 1; T.ht = NET.ht; T.cfg = NET.cfg; if (NET.go && now - NET.goT < NET_GO_MS) T.go = NET.go; }
  if (M) {
    const m = ncOut(M); let apart = !!NET.mch;       // apart: the turn exchange is said in the match's own room, and need not be said at the table
    if (apart) for (let s = 0; s < M.seats && apart; s++) if (s !== M.me && !M.gone[s] && M.here[s] && !NET.min.has(NET.seats[s])) apart = false;       // (until every other player has been seen there, it is said at the table too)
    if (NET.mch && (apart || now - NET.mSayT > 500)) { NET.mSayT = now; netPut(NET.mch, { m }); }       // (and meanwhile in that room only twice a second, to be seen in it: a page may not say more than some forty things a second in all)
    if (apart) NET.mT = now; else if (NET.mch && now - NET.mT > 12000) netMatchLeave();       // (someone has not been in that room for all this time: it is given up, and everything is said at the table as before)
    if (!apart) T.m = m; const ch = chatOut(now); if (ch) T.ch = ch;
  } else if (NET.quitN) T.m = { n: NET.quitN, q: 1 };
  if (T.go && T.m && netBytes(JSON.stringify(T)) > NET_BYTES) delete T.go;       // (cannot be while a match starts: what a match says only grows with trouble, later)
  if (T.ch && netBytes(JSON.stringify(T)) > NET_BYTES) delete T.ch;       // (the turns come first)
  NET.pubT = now;
  if (NET.mch) { const sig = JSON.stringify(T); if (sig === NET.tsig && now - NET.tT < 2000) return; NET.tsig = sig; NET.tT = now; }       // (nothing new to say at the table: it is said again only now and then)
  netPut(NET.chan, { T });
}
/* The match's own room (inside Claude, at a table that has a room of its own): see the note at the head of the patch that made it.
   NET.mch: that room, once joined · NET.min: the other players seen in it · NET.mprev: what each last said there */
function netMatchRoom(n) {
  if (NET.web || !NET.named || !NET.room || typeof NET.room.join !== 'function' || NET.mch) return;
  const code = NET.code; let pr; try { pr = NET.room.join('m' + n + '-' + code); } catch (e) { return; }
  Promise.resolve(pr).then(ch => {
    if (!ch || typeof ch.presence !== 'function' || typeof ch.onPeers !== 'function' || typeof ch.leave !== 'function') return;
    const M = NET.M; if (!M || M.n !== n || NET.code !== code || NET.mch) { try { const p = ch.leave(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* gone already */ } return; }       // (the match is over, or another, by the time the room was had)
    NET.mch = ch; NET.mprev = new Map(); NET.min = new Set(); NET.mT = performance.now(); NET.tsig = '';
    try { NET.moff = ch.onPeers(c => netMatchPeers(ch, c && c.peers || []), () => { if (NET.mch === ch) netMatchLeave(true); }); } catch (e) { netMatchLeave(true); return; }
    netSay();
  }, () => { /* no such room to be had: the table carries everything */ });
}
function netMatchLeave(dead) {
  const ch = NET.mch; if (!ch) return; NET.mch = null; NET.min = null; NET.mprev = null; NET.tsig = '';
  if (NET.moff) { try { NET.moff(); } catch (e) { /* gone already */ } NET.moff = null; }
  if (!dead) try { netPut(ch, { m: null }); const p = ch.leave(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* gone already */ }
}
function netMatchPeers(ch, peers) {
  const M = NET.M; if (!M || NET.mch !== ch) return; const now = performance.now(), here = new Set();
  for (const p of peers) {
    if (!p || p.kind === 'agent' || p.sameTab || typeof p.peer !== 'string') continue; const m = p.presence && p.presence.m; if (!m || typeof m !== 'object') continue;
    const s = NET.seats.indexOf(p.peer); if (s < 0 || s === M.me) continue; here.add(p.peer);
    if (NET.mprev.get(p.peer) !== m) { NET.mprev.set(p.peer, m); ncIn(M, s, m, now); }
  }
  NET.min = here;
}
function netTablePeers(peers) {
  if (!NET.chan) return; const now = performance.now(), P = [];
  for (const p of peers) {
    if (!p || p.kind === 'agent') continue; if (p.sameTab) NET.me = p.peer;
    const T = p.presence && p.presence.T; if (!T || typeof T !== 'object' || T.c !== NET.code || typeof p.peer !== 'string') continue;
    P.push({ peer: p.peer, me: !!p.sameTab, raw: p.presence, T, nm: netNick(T.nm) || 'Player', tm: T.tm === 1 ? 1 : 0, h: HEROES[T.h] ? T.h : HERO_KEYS[0], k: T.k | 0, sp: SPELLS[T.sp] ? T.sp : null, r: T.r | 0, ps: POS_KEYS[T.ps] ? T.ps | 0 : -1, rd: T.rd === 1, ms: Math.min(Math.max(T.ms | 0, 0), MS_TOP), pt: +T.pt || 0,
      ok: T.v === NETV && T.sim === SIM_NAME, hs: T.hs === 1, ht: +T.ht || 0, st: T.st === 1, ln: Math.min(Math.max(T.ln | 0, 0), 1e9) });
  }
  P.sort((a, b) => a.pt - b.pt || (a.peer < b.peer ? -1 : 1)); NET.P = P;
  let host = null; for (const p of P) if (p.hs && p.ok && (!host || p.ht < host.ht || (p.ht === host.ht && p.peer < host.peer))) host = p;
  if (host) NET.hostT = now;
  if (host && !host.me && NET.hs) { NET.hs = 0; NET.go = null; netSay(); netLobbySay(); }       // two hosts: the earlier keeps the table
  NET.host = host ? host.peer : NET.hs ? NET.me : null;
  if (host && !host.me) { const c = host.T.cfg, df = c && Array.isArray(c.df) ? c.df : []; if (c && typeof c === 'object') { const md = netMd(c.md); if (md !== NET.cfg.md) { NET.cfg = { md, df: NET.cfg.df }; netLobbySay(); netSay(); } NET.cfg = { md, df: [DIFFS[df[0]] ? df[0] : 1, DIFFS[df[1]] ? df[1] : 1] }; } }
  if (NET.qm && host && !host.me && host.T.ql >= 0 && host.T.ql <= NET_Q_PICK) NET.ql = host.T.ql | 0;
  const go = host && host.T.go; if (go && typeof go === 'object' && (go.n | 0) > NET.lastN && !NET.M) netGo(go);
  if (NET.qm && !NET.M) netQueueHero();
  const M = NET.M;
  if (M) { for (let s = 0; s < M.seats; s++) { if (s === M.me) continue; const p = P.find(q => q.peer === NET.seats[s]); if (p && NET.prev.get(p.peer) !== p.raw) { NET.prev.set(p.peer, p.raw); if (p.T.m) ncIn(M, s, p.T.m, now); if (p.T.ch) chatIn(s, p.T.ch); } } }
  else netRender();
}
/* the seats as the table has them: for each side, who sits (in the order they sat down), and whose hero is already taken on that side */
const netDef = () => NET.cfg.md === 'defense';       // a Wave Defense table: three seats, all on the one side, a lane each
const netSide = () => (netDef() ? 0 : NET.team);
const netSp = () => (netDef() ? dfnSpell() : UI.spell);       // the battle spell this page asks for (nobody to Execute in a Wave Defense)
const netPs = h => POS_KEYS.indexOf(netDef() ? dfnLane() : laneOf(h));       // and the place: at a Wave Defense table, a lane of the three
function netSeats() {
  const def = netDef(), cap = NET.cfg.md === 'duel' ? 1 : def ? 3 : 5, S = [[], []], out = [];
  for (const p of NET.P) { const side = S[def ? 0 : p.tm]; p.clash = side.some(q => q.h === p.h); if (side.length < cap && p.ok) side.push(p); else { p.clash = false; out.push(p); } }
  return { S, out, cap };
}
function netMd(x) { return x === 'duel' ? 'duel' : x === 'brawl' ? 'brawl' : x === 'defense' ? 'defense' : 'team'; }       // the kinds of match a table can be set to
/* A Wave Defense table: the lane each of those seated will hold, as the match will have it (newGame): the lane asked for, if nobody
   who sat down sooner has it; else the lane the hero is made for, or the first that is free. */
function netDfnLanes(side) {
  const left = WD.places.slice(), got = new Map();
  for (const p of side) {
    const d = HEROES[p.h], ri = d.roles ? Math.max(0, Math.min(d.roles.length - 1, p.r | 0)) : 0, ask = POS_KEYS[p.ps], want = wdPlace(d.roles ? d.roles[ri].pos : d.pos);
    const pos = left.includes(ask) ? ask : left.includes(want) ? want : left[0]; got.set(p, pos); if (left.includes(pos)) left.splice(left.indexOf(pos), 1);
  }
  return got;
}
function netCanStart() {
  const { S } = netSeats(), all = S[0].concat(S[1]);
  if (!all.length) return 'Nobody is seated.';
  const c = all.find(p => p.clash); if (c) return `${c.me ? 'You' : c.nm} must pick another hero: that one is taken on ${c.me ? 'your' : 'their'} side.`;
  const b = NET.P.find(p => p.st); if (b) return b.me ? 'Your last match is still open.' : `${b.nm} has not come back from the last match yet.`;
  const w = all.find(p => !p.rd && p.peer !== NET.host); if (w) return w.me ? 'Say that you are ready.' : `Waiting for ${w.nm} to be ready.`;
  return '';
}
const netLines = () => { let n = 0; for (const p of NET.P) if (!p.me && linkInfo(p.peer).open) n++; return n; };       // how many of the others at the table this page has a direct line to that is worth the name
/* quick turns (see part one): a press is scheduled in thirtieths of a second and lands sooner, for twice the talk. Inside Claude,
   where the room is made for thirty messages a second from each page, every match has them. On the open web they are for a table
   where everyone seated reaches everyone else by a direct line, which carries them for next to nothing (through the relays
   every message is paid for twice over, on what may be a phone's data): the host knows its own lines, and every page says how
   many it has. */
function netQuick(all) {
  if (!NET.web) return true;
  if (all.length < 2 || NET.P.length !== all.length) return false;       // (with someone at the table who is not seated, the count of lines says too little)
  for (const p of all) { if (p.me) { if (netLines() < all.length - 1) return false; continue; } const v = linkInfo(p.peer); if (!v.open || !(v.rtt > 0 && v.rtt <= 400) || (p.T.dl | 0) < all.length - 1) return false; }
  return true;
}
function netHostStart(quick) {       // quick: a quick match's table starts itself, ready or not; the sides are evened out and a hero taken twice on a side is dealt anew
  if (!NET.hs || NET.M || (quick ? !NET.qm : netCanStart())) return; const { S } = netSeats(), seats = [], def = netDef();
  if (quick && !def) for (let t = 0; t < 2; t++) while (S[t].length - S[1 - t].length >= 2) { const p = S[t].pop(); p.tm = 1 - t; S[1 - t].push(p); }
  for (const side of S) {
    const tk = {};
    for (const p of side) {
      let h = p.h; if (tk[h]) { const pool = HERO_KEYS.filter(k => !tk[k]), same = pool.filter(k => HEROES[k].cls === HEROES[h].cls), from = same.length ? same : pool; h = from[(Math.random() * from.length) | 0]; }
      tk[h] = 1; const tm = def ? 0 : p.tm; seats.push(h === p.h ? [p.peer, tm, h, Math.min(Math.max(p.k, 0), SKINS[h].length - 1), p.sp || HEROES[h].spell, p.r, p.nm, p.ps] : [p.peer, tm, h, 0, p.sp || HEROES[h].spell, 0, p.nm, p.ps]);
    }
  }
  let n = NET.lastN; for (const p of NET.P) if (p.ln > n) n = p.ln;       // (a number no page at the table has seen: whoever hosts)
  const go = NET.go = { n: n + 1, seed: ((Math.random() * 2147483646) | 0) + 1, md: NET.cfg.md, df: NET.cfg.df.slice(), ts: netQuick(S[0].concat(S[1])) ? 1 : 2, seats }; if (NET.qm) go.qm = 1; NET.goT = performance.now();
  setTimeout(() => { if (NET.go === go) { NET.go = null; if (NET.chan && !NET.M) netSay(); } }, NET_GO_MS + 200);
  netSay(); netGo(go);
}
/* ---------------- a match ---------------- */
function netGo(go) {
  const n = go.n | 0, duel = go.md === 'duel', brawl = go.md === 'brawl', def = go.md === 'defense', seats = Array.isArray(go.seats) ? go.seats : [], humans = [], peers = [], cnt = [0, 0], taken = [{}, {}];
  if (n <= NET.lastN) return; NET.lastN = n; NET.seen = { code: NET.code, n };
  if (UI.state !== 'menu') { netSay(); return; }       // (something else is on this screen: the others will play on without this page)
  let ok = seats.length > 0 && seats.length <= (duel ? 2 : def ? 3 : 10);
  for (const q of seats) {       // (what a host says is read like anything else: a start that makes no sense is no start)
    if (!ok) break; if (!Array.isArray(q) || typeof q[0] !== 'string' || q[0].length > 80 || !HEROES[q[2]] || peers.includes(q[0])) { ok = false; break; }
    const tm = q[1] === 1 && !def ? 1 : 0, d = HEROES[q[2]]; if (++cnt[tm] > (duel ? 1 : def ? 3 : 5) || taken[tm][q[2]]) { ok = false; break; } taken[tm][q[2]] = 1;
    peers.push(q[0]); humans.push({ team: tm, hero: q[2], skin: Math.min(Math.max(q[3] | 0, 0), SKINS[q[2]].length - 1), spell: SPELLS[q[4]] ? q[4] : d.spell, role: Math.min(Math.max(q[5] | 0, 0), (d.roles ? d.roles.length : 1) - 1), name: netNick(q[6]) || 'Player', pos: POS_KEYS[q[7]] });       // (pos: the lane asked for)
  }
  if (!ok) { netSay(); return; }
  const me = peers.indexOf(NET.me);
  if (me < 0) { NET.note = 'A match has just started at this table. You can join the next one.'; netSay(); netRender(true); return; }
  const df = [DIFFS[go.df && go.df[0]] ? go.df[0] : 1, DIFFS[go.df && go.df[1]] ? go.df[1] : 1];
  newGame({ seed: (go.seed >>> 0) || 1, fx: true, det: true, mode: duel ? 'duel' : brawl ? 'brawl' : def ? 'defense' : undefined, diff: df[1], diffs: df, humans, me });       // (a Wave Defense: df[1] is how strong the waves are, df[0] how well the bots on the players' side play)
  if (brawl) UI.bw = null;       // (the hand this brawl was begun with is played: the next one is dealt anew)
  if (!G.player) { NET.note = 'This page could not be seated in the match.'; startDemo(); netSay(); netRender(true); return; }
  const mine = humans.filter(h => h.team === humans[me].team).length, foes = humans.length - mine;
  netMatchLeave(); NET.seats = peers; NET.M = ncNew(n, humans.length, me, performance.now(), go.ts === 1 ? 1 : 2); netMatchRoom(n);       // (ts 1: a match of quick turns, the host having found everyone joined by direct lines)
  if (NET.web) { const M = NET.M; let ms = 0, all = peers.length > 1; for (const q of peers) if (q !== NET.me) { const v = linkInfo(q); if (!v.direct) all = false; if (v.ms > ms) ms = v.ms; } if (all && ms > 0) M.D = Math.min(NC_D0 * M.k, ncAhead(M, ms / 2)); }       // (with a direct line to everyone, how short the road is, is known already: no need to begin a turn further ahead than it takes)
  NET.abs = humans.map(() => 0); NET.prev = new Map(); NET.ready = false; NET.quitN = 0; NET.note = ''; NET.fdSum = 0; NET.fdN = 0; NET.fdRelay = 0; NET.via = null; NP.fill(null); NET.waitShown = false; NET.offT = 0; NET.say = { duel, brawl, def, df, n: humans.length, foes, qm: go.qm === 1 };
  UI.mode = 'net'; $('mp').hidden = true; enterPlay(); annSay('welcome', true);
  const head = duel ? '1v1 · Mid lane' : brawl ? 'Brawl' : def ? 'Wave Defense' : go.qm === 1 ? 'Quick match' : foes ? 'Friends against friends' : 'Playing together', many = def ? (humans.length >= 3 ? 'three players, a lane each' : humans.length === 2 ? '2 players · a bot holds the third lane' : '1 player · bots hold the other two lanes') : `${humans.length} ${humans.length === 1 ? 'player' : 'players'} · bots fill the other places`;
  const hold = def ? DFN_LANES[G.player.pos].name : '';       // (a Wave Defense: the lane this player holds)
  loadShow(head, duel ? (foes ? 'Against ' + humans[1 - me].name : 'Against a bot') : brawl ? 'One lane · ' + many : def ? `${G.wd.of} waves · ${DIFFS[G.diff].name} · ${many}` : go.qm === 1 || !foes ? '5v5 · ' + many : many, () => {
  if (def) banner('Hold the line', `${hold} · the first wave comes in ${Math.ceil(G.wd.t)} seconds`, '#f2c14e');
  else banner(head, duel ? (foes ? 'Against ' + humans[1 - me].name : 'Break their turrets, then the crystal') : `${LANES[G.player.pos].name} · ${many}`, '#f2c14e');
  hint((G.player.team === RED ? 'Your side starts at the top right this time: your own team is still the blue one on your screen. ' : '') + (duel ? 'One lane, two turrets and the crystal. ' : def ? `You hold the ${hold.toLowerCase()}: stand by your outer turret and slay what comes out of the rift. ${humans.length >= 3 ? 'Your friends hold the other two lanes. ' : humans.length === 2 ? 'Your friend holds a lane, and a bot the third. ' : 'A bot holds each of the other two. '}` : brawl ? 'Brawl: buy before you step out of the circle. The base shuts behind you, and the shop opens again each time you fall. ' : mine > 1 && go.qm !== 1 ? 'Your friends are on your side. ' : '') + 'Your hero answers the stick at once. Skills and attacks land a moment after the press, on every screen at the same time: that is what keeps everyone in the same match.', 11);
  snd('horn'); });
  chatReset(); netSay(); netLobbySay();
}
function netEndSay() { const s = NET.M && NET.say; return !s ? '' : s.def ? `${s.n} ${s.n === 1 ? 'player' : 'players'}, ${DIFFS[s.df[1]].name} waves` : s.duel ? (s.foes ? (s.qm ? '1v1 quick match' : '1v1 against a friend') : '1v1') : `${s.n} ${s.n === 1 ? 'player' : 'players'}, ${wdSay(s.df)}`; }
/* Where this player's own hero is about to be.
   In a networked match what a player does is done some turns later, on every machine at once, and a hero that only starts to walk a
   third of a second after the stick is pushed feels like wading. So this player's own hero is not drawn where the match has it now
   but where the match will have it once everything already sent has been done: from where it stands, walked through the frames of
   its own that are waiting their turn (the walls and turrets in the way as the sim has them), and then a little further on the
   stick as it is held this instant, which is the part not yet sent. The view, the camera and the aiming all take that place for
   the hero's. Nothing in the match is touched by it: it is a forecast, and where it turns out wrong (a stun, a slow, a wall of
   someone's making) the figure is drawn back to the truth over a few frames.
   It stops at a frame that carries a cast: the hero will stand there to cast, and what the cast does to it is not guessed at.
   The forecast can leap on: the turn exchange makes several frames at once when its delay is raised or it finds itself
   behind the table, and every one is a turn's walk further; so it does when a stun ends or the hero is made faster. The
   figure does not leap with it: it goes after a forecast that is ahead of it, the way it is headed, at no more than AH_FAST
   times the hero's pace, which turns a leap of a few turns into a quarter of a second of brisk walking. Everything else is
   as it was: a forecast that falls back (the truth of a slow, a wall, the stick let go) is taken at once and eased by the
   view, and so is the hero itself being moved faster than it walks (a flicker, a recall, a throw), a forecast further than
   AH_CUT off, and the hero held where it stands.
   AH.on: there is a forecast this frame (x, y: the place the figure is drawn; face: the heading held; moving: it differs from
   where the hero stands; aim: the heading of a cast of its own that waits its turn and will turn it). */
const AH_FAST = 1.6, AH_CUT = 120;
const AH = { on: false, x: 0, y: 0, face: 0, moving: false, aim: null, u: { x: 0, y: 0, r: 0, id: 0 }, sampT: 0, hi: -1, lim: false, dT: 0, gT: 0, px: 0, py: 0 };       // (lim: the figure was drawn from a forecast a moment ago, at dT by the clock and gT by the match, when the hero stood at px, py: it goes on from there)
function netAhead() {
  const M = NET.M, me = G.player; AH.on = false; AH.moving = false; AH.aim = null;
  if (!M || !me || !me.isPlayer || M.out || G.over || me.dead || me.leap || me.disp || me.dash || me.air || me.gw || me.reviveT > 0 || me.tauntT > 0) { AH.lim = false; return AH; }       // (taunted: the stick does nothing, so there is nothing to forecast; nor in the glass, where she is taken from cut to cut)
  const now = performance.now(); if (M.hi !== AH.hi) { AH.hi = M.hi; AH.sampT = now; }       // (when this machine last put a frame of its own on the way)
  const w0 = _wx, w1 = _wy, g0 = _sgx, g1 = _sgy, U = AH.u, sp = me.ms * NC_STEP;       // the sim's own scratch values are put back as they were
  U.x = me.x; U.y = me.y; U.r = me.r; U.id = me.id;
  let lock = me.castLock > 0 ? me.castLock : 0, stun = me.stunT > 0 ? me.stunT : 0, root = me.rootT > 0 ? me.rootT : 0, mx = me.inp.mx, my = me.inp.my, hx = mx, hy = my, cast = false, aim = null;
  const tie = me.tie && me.tie.until > G.t ? me.tie : null;       // (on Senka's tether: the forecast stays inside the ring, as the hero will)
  const anch = !!me.siege && G.kit >= 38;       // (Vance at anchor: the stick points his guns, and he stays where he is)
  const walk = k => {       // k of a step, on the heading held
    if (anch) return;
    if (stun > 0) { stun -= NC_STEP * k; return; } if (lock > 0) { lock -= NC_STEP * k; return; }
    if ((mx || my) && root <= 0 && wallSlide(U.x, U.y, mx * sp * k, my * sp * k, 0.4)) { roundPosts(U, mx, my, sp * k); U.x = _wx; U.y = _wy; if (tie) { const dx = U.x - tie.x, dy = U.y - tie.y, d = hyp(dx, dy); if (d > tie.r) { U.x = tie.x + dx / d * tie.r; U.y = tie.y + dy / d * tie.r; } } }
    if (root > 0) root -= NC_STEP * k;
  };
  let t = M.T; if (M.stepIn > 0) { for (let k = M.stepIn; k < M.steps; k++) walk(1); t++; }       // what is left of the turn being played
  for (; t <= M.hi && !cast; t++) {       // the frames of its own that wait their turn
    const f = t >= M.init ? ncGet(M, M.me, t) : null;
    if (f) { for (const a of f.acts) if (a[0] === A_CAST || a[0] === A_RECALL) { cast = true; if (!aim && a[0] === A_CAST) aim = a; } if (cast) break; if (f.mc === MOVE_NONE) mx = my = 0; else { const a = f.mc * (TAU / 65536); mx = fcos(a); my = fsin(a); } if (mx || my) { hx = mx; hy = my; } }
    for (let k = 0; k < M.steps; k++) walk(1);
  }
  if (!cast && !G.net.out.some(a => a[0] === A_CAST || a[0] === A_RECALL) && !UI.paused && !UI.ended) {       // and the stick as it is held now, for the part of a turn since the last frame went
    const I = G.input, l = hyp(I.mx, I.my);
    if (l > 0) { mx = I.mx / l; my = I.my / l; hx = mx; hy = my; walk(Math.min(M.steps, (now - AH.sampT) / 1000 / NC_STEP)); } else if (mx || my) { /* the stick was let go: nothing further */ }
  }
  if (!aim && !cast) aim = G.net.out.find(a => a[0] === A_CAST) || null;       // (pressed this instant: not in a frame yet)
  if (aim) {       // the hero is turned to it at once, if the cast will turn it when it is done: one cast on itself turns nobody, nor does a choice made (as castSkill has it)
    const i = aim[1], s0 = i === 3 ? SPELLS[me.spell] : skDef(me, i), sd = s0 ? stageDef(s0, i === 3 ? null : recastOf(me, i)) : null, ax = aim[2] - U.x, ay = aim[3] - U.y;
    if (sd && sd.cast !== 'self' && !sd.quiet && ax * ax + ay * ay > 900) AH.aim = fatan2(ay, ax);       // (a cast on the spot aims nowhere)
  }
  _wx = w0; _wy = w1; _sgx = g0; _sgy = g1;
  { const gx = U.x - AH.x, gy = U.y - AH.y, g = hyp(gx, gy), since = now - AH.dT, most = me.ms * AH_FAST * Math.max(0, since) / 1000, sim = Math.min(0.3, Math.max(0, G.t - AH.gT)),       // (most: as far as the figure goes in this frame)
      held = me.stunT > 0 || me.rootT > 0 || me.castLock > 0, thrown = hyp(me.x - AH.px, me.y - AH.py) > me.ms * 2 * Math.max(sim, NC_STEP) + 4;       // (thrown: the hero has been moved further than it walks in that time)
    if (AH.lim && since < 250 && (hx || hy) && gx * hx + gy * hy > 0 && !held && !thrown && g > most && g < AH_CUT) { AH.x += gx / g * most; AH.y += gy / g * most; } else { AH.x = U.x; AH.y = U.y; }       // (a leap on, the way it is headed: walked. Anything else: as the forecast has it)
    AH.lim = true; AH.dT = now; AH.gT = G.t; AH.px = me.x; AH.py = me.y; }
  AH.moving = Math.abs(AH.x - me.x) + Math.abs(AH.y - me.y) > 2; AH.face = hx || hy ? fatan2(hy, hx) : me.face; AH.on = true;
  return AH;
}
/* one frame of a networked match, in place of simulate(): the turns that can be played are played, and this page's part is published */
function netFrame(dt) {
  const M = NET.M, now = performance.now(); if (!M) return;
  for (let s = 0; s < M.seats; s++) { if (s === M.me || !M.here[s]) continue; if (NET.P.some(p => p.peer === NET.seats[s])) NET.abs[s] = 0; else if (!NET.abs[s]) NET.abs[s] = now; else if (now - NET.abs[s] > NET_AWAY) M.here[s] = false; }       // a page that has been gone from the table for some seconds has gone
  const up = !NET.chan || !NET.chan.connected || NET.chan.connected(); if (up) NET.offT = 0; else { if (!NET.offT) NET.offT = now; NET.abs.fill(0); }
  ncConn(M, up, now); ncTick(M, dt, now); recTick(dt);
  if (NET.web && NET.named && M.waitMs > 200 && !M.out) linkAsk('t-' + NET.code);       // (kept waiting by another page: it is asked, by every road, for what it should have said)
  const since = now - NET.pubT; if ((M.fresh && since >= 10) || (M.dirty && since >= 110) || since >= 400) netSay();       // a new frame of its own goes out at once (the room itself sends at most thirty times a second); the rest (what has arrived, a sign of life) can wait a little
  const off = NET.offT > 0 && now - NET.offT > 2000, w = M.waitMs > 700 ? ncWaitingFor(M) : -1, show = (w >= 0 || off) && !G.over && !M.out, key = off ? -2 : w;
  if (show !== NET.waitShown || (show && UI.last.nw !== key)) { NET.waitShown = show; UI.last.nw = key; const el = $('netWait'); el.hidden = !show; if (show) { const h = G.humans[w]; el.textContent = off ? 'Reconnecting…' : w === M.me || !h ? 'Waiting for the others…' : 'Waiting for ' + h.name + '…'; } }
  if (now - NET.pingT > 1000) netPing(now);
  chatTick(now);
  if (M.bad) netStop(`The match went out of step between the players at ${fmtTime(M.bad.turn * M.turn / 1000)} and could not go on. That should not happen: if it does again, everyone reloading the page is the first thing to try.`);
  else if (M.out) netStop(M.cut ? 'This device was without a connection for too long, and a bot has taken your hero.' : M.lost ? 'This device fell too far behind the match, and a bot has taken your hero.' : 'The others lost touch with this device for too long, and a bot has taken your hero.');
}
/* The ping, said small on the HUD: ms to the furthest of the other players and back, by the road in use, as it is measured on it.
   On the open web the plate also says when that goes through the relay. How long a press takes to be done (fd: the frames of this
   device's own that wait their turn, which is about half the ping and a turn or two) is another thing, and is said beside it to
   whoever asks: the plate's title, the pause menu, and the sheet after the match.
   NET.via: both, for the sheet and for whoever looks into it. */
function netPing(now) {
  const M = NET.M, el = $('netPing'); NET.pingT = now; let ms = 0, n = 0, direct = NET.web;
  if (M) for (let s = 0; s < M.seats; s++) {
    if (s === M.me || M.gone[s] || !M.here[s]) continue; n++; let v = M.lat[s] > 0 ? M.lat[s] * 2 + 10 : 0;
    if (NET.web) { const q = linkInfo(NET.seats[s]); if (!q.direct) direct = false; if (q.direct ? q.ms > 0 : !v) v = q.ms; }
    if (v > ms) ms = v;
  }
  const fd = M ? Math.round((M.fd > 0 ? M.fd : (M.D + M.lead) * M.turn) / 10) * 10 : 0, show = n > 0 && fd > 0;
  if (show) { NET.via = { direct, ms: Math.round(ms), fd }; if (M.fd > 0) { NET.fdSum += M.fd; NET.fdN++; if (!direct) NET.fdRelay++; } }
  const pg = Math.max(1, Math.round(ms)), key = show ? (direct ? 'd' : 'r') + pg + '/' + fd : ''; if (key === UI.last.np) return; UI.last.np = key; el.hidden = !show; if (!show) return;
  el.className = 'plate ' + (pg <= 60 ? 'g' : pg <= 140 ? 'y' : 'r'); el.innerHTML = `<i></i>${pg}<small>ms${NET.web && !direct ? ' · relay' : ''}</small>`;
  const say = 'Ping ' + pg + ' ms' + (NET.web ? (direct ? ', by direct lines to the other players' : ', through the relay') : '') + '. A press is done about ' + fd + ' ms after you make it.'; el.title = say; el.setAttribute('aria-label', say);
}
/* what the match that has just ended was like on this device: kept for the sheet, where the next one is set up */
function netFdKeep() { if (NET.fdN >= 5) NET.last = { fd: Math.round(NET.fdSum / NET.fdN / 10) * 10, direct: NET.web && NET.fdRelay * 4 < NET.fdN }; NET.fdSum = 0; NET.fdN = 0; NET.fdRelay = 0; }
function netFdNote(site) {
  const q = NET.last; if (!q || !(q.fd > 0)) return '';
  return `<p class="meta mpfd">Last match: a press took about <b>${(q.fd / 1000).toFixed(2)} s</b> to be done on this device${q.fd <= 200 ? ', which is quick.' : '. '
    + (!NET.web ? 'Inside Claude everything the players do travels by way of Claude’s servers.' + (site ? ' On the open page (' + site + ') their devices connect straight to each other where the networks allow, which is usually a good deal quicker.' : '')
      : q.direct ? 'The devices were connected straight to each other, so what is left is the distance between them and the connections themselves.'
      : 'It went through the relay: the devices could not all connect straight to each other. Some mobile and office networks do not allow it; the same Wi-Fi for everyone, or another network for one of you, often does.')}</p>`;
}
/* what the menu says during a match with friends: that it does not stop for it, and how long a press takes on each player's device
   (each machine says its own in the turn exchange): at a table where one connection is slow, everyone can see whose */
function netPauseNote() {
  const M = NET.M; let s = 'The match does not stop while this is open: the others are still playing, and your hero stands still.'; if (!M) return s;
  const q = []; for (let i = 0; i < M.seats; i++) { const h = G.humans[i], fd = i === M.me ? M.fd : M.fdOf[i]; if (!h || !h.isPlayer || (i !== M.me && M.gone[i]) || !(fd > 0)) continue; q.push((i === M.me ? 'you' : esc(h.name)) + ' <b>' + (fd / 1000).toFixed(2) + ' s</b>'); }
  if (q.length > 1) s += ' From a press to its being done: ' + q.join(' · ') + '. Each player’s is made of that player’s own connection.';
  return s;
}
/* A press in a networked match is done a moment later. Until it is, the pressed skill's button is ringed, so that the press is seen
   to have been taken, and is not made a second time for want of an answer; and it is heard at once. NP[i]: skill i has been
   pressed and not done yet (w: the turn of the frame it went into, once it has). */
const NP = [null, null, null, null, null];
function netPressed(i) { if (!NET.M || !G.net || !(i >= 0 && i < 5)) return; NP[i] = { w: -1, t: performance.now() }; snd('tick', 0.9); }
function netPending(i) {
  const q = NP[i], M = NET.M; if (!q) return false;
  if (!M || M.out || !G.net || G.over || performance.now() - q.t > 2500) { NP[i] = null; return false; }
  if (q.w < 0 && !G.net.out.some(a => a[0] === A_CAST && a[1] === i)) q.w = M.hi;       // (it has left for a frame: the one made last)
  if (q.w >= 0 && (M.T > q.w || (M.T === q.w && M.stepIn > 0))) { NP[i] = null; return false; }
  return true;
}
/* the match is over for this page (it ended, was left, or cannot go on): back to the menu, with the table open if it is still held */
function netStop(msg, gone) {
  const M = NET.M; NET.M = null; netFdKeep(); netMatchLeave(gone === 2); $('netWait').hidden = true; NET.waitShown = false; $('netPing').hidden = true; UI.last.np = ''; chatReset(); if (M && !G.over) NET.quitN = M.n; NET.ready = false; NET.note = msg || ''; const qm = NET.qm;
  if (qm && !gone) gone = 1;       // (a quick match's table is done with when its match is)
  if (gone) netOff(gone === 2); else netSay();       // (2: the table's room has ended by itself, there is nothing left to say in it)
  netLobbySay(); if (UI.state === 'play') toMenu();
  if (msg || (NET.ok === 1 && (NET.chan || qm))) { $('mp').hidden = false; document.querySelectorAll('#mp .x').forEach(b => b.innerHTML = icon('x')); netRender(true); netLobbySay(); }
}
function netLeaveMatch() { const M = NET.M; if (!M) return; if (!G.over) NET.quitN = M.n; NET.M = null; netFdKeep(); netMatchLeave(); $('netWait').hidden = true; NET.waitShown = false; $('netPing').hidden = true; UI.last.np = ''; chatReset(); NET.ready = false; netSay(); netLobbySay(); }       // (what it says from here on: that it has left that match)
function netOff(dead) {
  netMatchLeave(dead); for (const f of NET.off.splice(0)) try { f(); } catch (e) { /* gone already */ }
  const ch = NET.chan; NET.chan = null; NET.code = null; NET.P = []; NET.hs = 0; NET.go = null; NET.ready = false; NET.host = null; NET.M = null; NET.quitN = 0; NET.qm = false; NET.qg = null; NET.ql = -1; netHashSet('');
  if (ch && !(dead && !ch.shared)) try { netPut(ch, { T: null }); if (!ch.shared) { const p = ch.leave(); if (p && p.catch) p.catch(() => {}); } } catch (e) { /* gone already */ }
}
function netAway() { if (NET.q) { NET.q = null; netLobbySay(); } if (NET.chan && !NET.M) { netOff(); NET.note = ''; netLobbySay(); } if (!NET.M) { $('mp').hidden = true; netLobbySay(); } }       // something else is started on this page: its seat at a table is given up
function netLeaveTable() { if (NET.M) netLeaveMatch(); if (NET.qm) NET.qNo = NET.code || ''; netOff(); NET.note = ''; netLobbySay(); netRender(true); }
function netClose() { NET.q = null; NET.qCall = null; if (NET.chan && !NET.M) netOff(); NET.note = ''; $('mp').hidden = true; netLobbySay(); }
function netOpen(quiet) {
  if (!quiet) { auInit(); snd('ui'); } if (!NET.nick) NET.nick = netNick(UI.nick) || 'Player ' + (10 + ((Math.random() * 90) | 0));
  $('duel').hidden = true; $('mp').hidden = false; document.querySelectorAll('#mp .x').forEach(b => b.innerHTML = icon('x'));
  if (NET.ok === -1 && NET.auto && !NET.busy) NET.ok = 0;       // (the page could not reach its room by itself: asked for, it tries again at once)
  NET.auto = false; if (NET.ok === 0) netConnect(); else netLobbySay(); netRender(true);
}
/* ---------------- the sheet ---------------- */
const NET_MD = { team: '5v5', duel: '1v1 · Mid lane', brawl: 'Brawl · one lane, five a side', defense: 'Wave Defense · three lanes' };
const NET_KIND = { team: '5v5', brawl: 'Brawl', duel: '1v1', defense: 'Defense' };       // (the same, short, for a button)
function netRender(force) {
  const el = $('mpBody'); if (!el || $('mp').hidden) return;
  if (NET.chan && NET.cfg && NET.cfg.md === 'brawl' && !NET.M && !brawlHand().offer.includes(UI.hero)) { heroSet(brawlHand().offer[0]); NET.ready = false; syncMenu(); netSay(); }       // a table set to Brawl: the hero is one of the three this player was dealt
  let h = ''; const note = NET.note ? `<p class="mpnote">${esc(NET.note)}</p>` : '';
  const site = NET_SITE ? `<a href="${esc(NET_SITE)}" target="_blank" rel="noopener">${esc(NET_SITE.replace(/^https:\/\//, '').replace(/\/$/, ''))}</a>` : '';
  if (NET.ok === -1) h = note + (NET.web
    ? `<p class="mpbig">The other players could not be reached.</p><p class="meta">Playing together goes through a relay on the internet, and this device could not reach one just now. Check the connection, then try again. Some school and office networks block it: mobile data or another Wi-Fi usually works.</p><div class="row"><button class="btn go" data-retry>Try again</button></div>`
    : `<p class="mpbig">This view could not be connected to other players.</p><p class="meta">Playing together here needs everyone to be signed in to Claude and to have this page shared with them directly, by name or by email. Opening it from a public link does not connect people to one another.${site ? ' On the open page nobody needs to sign in: ' + site + '.' : ' If that is how you opened it, ask whoever owns the page to share it with you by name, then open it again.'}</p>`)
    + `<p class="meta">Everything else works here as always: a match against bots, the 1v1 against a bot, practice, replays.</p>`;
  else if (NET.ok === 0 || NET.busy) h = `<p class="mpbig">Connecting…</p>`;
  else if (!NET.chan) {
    const T = NET.tables, oth = NET.here - 1;
    const down = NET.down ? `<p class="mpnote">The connection has dropped. Trying to get it back…</p>` : '';
    const q = NET.q, qn = q ? NET.qQ.length : 0, me = `<div class="mpme"><label for="mpNick">Your name</label><input id="mpNick" maxlength="14" value="${esc(NET.nick)}" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done"></div>`;
    if (q) h = me + note + down       // waiting for a quick match: nothing else is offered meanwhile
      + `<div class="mpq"><i></i><div><b>Looking for players…</b><span>${NET_MD[q.md]} · <em data-live>${fmtTime(Math.max(0, (performance.now() - q.at) / 1000))}</em> · ${qn === 0 ? 'nobody else is waiting yet' : qn === 1 ? 'one other player is waiting' : qn + ' other players are waiting'}</span></div><button class="btn" data-unq>Cancel</button></div>`
      + `<div class="mpyou"><img src="${portrait(UI.hero, UI.skins[UI.hero] | 0)}" alt=""><div><b>${esc(HEROES[UI.hero].name)}</b><span>${q.md === 'brawl' ? 'In a Brawl you take one of the three heroes you are dealt, once the match is found' : 'Your hero, as chosen on the menu. You can still change it once the match is found'}</span></div></div>`
      + `<p class="meta">${q.md === 'duel' ? 'The match begins as soon as one other player is looking for a 1v1.' : q.md === 'defense' ? 'With three players waiting the match begins at once. With two, it begins after half a minute, and a bot holds the third lane.' : 'With ten players waiting the match begins at once. With fewer, it begins after half a minute with those who are here, shared out over both sides, and bots take the places left.'} Keep this sheet open: closing it stops the search.</p>`;
    else h = me + note + netFdNote(site) + down
      + `<div><p class="eyebrow">Quick match</p><div class="row mpqs">${['team', 'brawl', 'duel', 'defense'].map(k => `<button class="btn${k === 'team' ? ' go' : ''}" data-q="${k}">${NET_KIND[k]}<small>${NET.qc[k] ? NET.qc[k] + ' waiting' : 'find a match'}</small></button>`).join('')}</div><p class="meta">Play with whoever is online: pick a kind of match and wait for the others. Nobody needs a link. A 5v5, a Brawl or a Wave Defense that is not full after half a minute begins with those who are there, and bots take the places left.</p></div>`
      + `<div><p class="eyebrow">Tables open now</p><div class="mptables">${T.length ? T.map(t => `<div class="mpt"><div><b>${esc(t.host)}’s table</b><span>${NET_MD[t.md]} · ${t.n} ${t.n === 1 ? 'player' : 'players'}${t.st ? ' · playing now' : ''}${t.ok ? '' : ' · another version of the page'}</span></div><button class="btn sm go" data-join="${t.code}"${t.ok ? '' : ' disabled'}>Join</button></div>`).join('') : `<p class="meta">${NET.look ? 'Looking for open tables…' : `None yet. Host one, and it shows here for everyone who has this page open and has pressed Friends (${oth <= 0 ? 'nobody else has the page open right now' : oth === 1 ? 'one other person has the page open right now' : oth + ' other people have the page open right now'}).`}</p>`}</div></div>`
      + (NET.web && T.some(t => !t.ok) ? `<p class="mpnote">A table here is on another copy of the page than yours: one of the two is older. <button class="btn sm" data-fresh>Get the newest page</button></p>` : '')
      + `<div class="row"><button class="btn go" data-host="team">Host a 5v5</button><button class="btn" data-host="duel">Host a 1v1</button><button class="btn" data-host="brawl">Host a Brawl</button><button class="btn" data-host="defense">Host a Wave Defense</button></div>`
      + `<p class="meta">In a 5v5 each player picks a side: all on one side is your team against bots, on both sides is friends against friends, and bots fill whatever places are left. A 1v1 is two players on the middle lane. A Wave Defense is up to three players on one side, a lane each, against fifteen waves of foes and the heroes that lead them. ${NET.web ? 'Anyone who opens this page and presses Friends sees the open tables. To bring your friends straight to yours, send them the invite link you get at the table.' : 'Your friends need this page shared with them by name and to be signed in; a public link is not enough.' + (site ? ' On the open page nobody needs to sign in, and the players’ devices connect straight to each other where their networks allow, which makes for the least delay: ' + site + '.' : '')}</p>`
      + (NET.web ? `<div class="mpdir"><button class="chip plain" data-direct aria-pressed="${UI.direct !== false}">Direct lines: ${UI.direct !== false ? 'on' : 'off'}</button><span class="meta">Players at one table connect their devices straight to each other where they can, which is what makes a match quick. It lets those devices see each other’s network address. Off: everything goes through the relay, slower.</span></div>` : '');
  } else {
    const { S, out } = netSeats(), host = NET.P.find(p => p.peer === NET.host), duel = NET.cfg.md === 'duel', brawl = NET.cfg.md === 'brawl', def = netDef(), why = netCanStart(), hs = !!NET.hs, qm = NET.qm, ql = Math.max(0, NET.ql | 0), holds = def ? netDfnLanes(S[0]) : null;
    const lv = t => hs && !qm ? `<div class="mplv" role="group" aria-label="${def ? (t ? 'How strong the waves are' : 'Bots on your side') : (t ? 'Red' : 'Blue') + ' bots'}">${DIFFS.map((d, i) => `<button class="chip plain" data-df="${t}" data-d="${i}" aria-pressed="${NET.cfg.df[t] === i}">${d.name}</button>`).join('')}</div>` : `<small>${DIFFS[NET.cfg.df[t]].name}</small>`;
    const via = p => { if (!NET.web || p.me) return ''; const v = linkInfo(p.peer), ms = v.ms > 0 ? ' ' + Math.max(10, Math.round(v.ms / 10) * 10) + ' ms' : ''; return v.direct ? ' · direct' + ms : ' · relay' + (ms ? ' ~' + ms.trim() : ''); };
    const seat = p => `<div class="mps${p.me ? ' me' : ''}${p.rd ? ' rd' : ''}${p.clash ? ' bad' : ''}"><img src="${portrait(p.h, Math.min(Math.max(p.k, 0), SKINS[p.h].length - 1))}" alt="">${p.ms ? msBadge(p.ms) : ''}<div><b>${esc(netName(p))}${p.peer === NET.host ? '<em>Host</em>' : ''}</b><span>${esc(HEROES[p.h].name)}${HEROES[p.h].roles ? ' · ' + (q => q.as || q.cls)(HEROES[p.h].roles[Math.min(Math.max(p.r, 0), HEROES[p.h].roles.length - 1)]) : ''}${def ? (holds.has(p) ? ' · ' + DFN_LANES[holds.get(p)].name : '') : !duel && POS_KEYS[p.ps] ? ' · ' + LANES[POS_KEYS[p.ps]].name : ''}${p.clash ? ' · taken on this side' : ''}${via(p)}</span></div><i>${p.st ? 'Playing' : p.rd && (qm || p.peer !== NET.host) ? 'Ready' : ''}</i></div>`;
    const bots = t => def ? (t ? '' : `<div class="mps bot"><div><b>${3 - S[0].length} ${3 - S[0].length === 1 ? 'bot' : 'bots'}</b><span>${S[0].length < 2 ? 'for the lanes nobody takes' : S[0].length < 3 ? 'for the lane nobody takes' : 'a player in every lane'}</span></div>${S[0].length < 3 ? lv(0) : ''}</div>`) : duel ? (S[t].length ? '' : S[1 - t].length ? `<div class="mps bot"><div><b>A bot</b><span>plays this side</span></div>${lv(t)}</div>` : `<div class="mps bot"><div><b>Empty</b></div></div>`) : `<div class="mps bot"><div><b>${5 - S[t].length} ${5 - S[t].length === 1 ? 'bot' : 'bots'}</b></div>${S[t].length < 5 ? lv(t) : ''}</div>`;
    const twice = t => {       // two of a side in one lane: which lanes nobody takes then (as the match will have it)
      if (def) { const not = S[0].filter(p => holds.get(p) !== POS_KEYS[p.ps] && WD.places.includes(POS_KEYS[p.ps])); return not.length ? `<p class="meta mpdup">${[...new Set(not.map(p => DFN_LANES[POS_KEYS[p.ps]].name))].join(' and ')} asked for more than once: whoever sat down first holds it, and ${not.map(p => esc(netName(p))).join(' and ')} ${not.length === 1 ? 'has' : 'have'} another.</p>` : ''; }
      if (duel) return ''; const got = S[t].map(p => POS_KEYS[p.ps]).filter(Boolean), left = POS_KEYS.filter(k => !got.includes(k)), dup = POS_KEYS.filter(k => got.filter(g => g === k).length > 1); if (!dup.length) return '';
      const none = []; while (left.length > 5 - S[t].length) none.push(left.splice(left.indexOf(POS_SPARE.find(q => left.includes(q))), 1)[0]);
      return `<p class="meta mpdup">${dup.map(k => LANES[k].name).join(' and ')} taken more than once${none.length ? ': nobody takes the ' + none.map(k => LANES[k].name).join(' or the ') : ''}.</p>`; };
    const side = (t, nm) => `<div class="mptm ${t ? 'e' : 'a'}"><h3>${nm}</h3>${S[t].map(seat).join('')}${bots(t)}${twice(t)}</div>`;
    h = `<div class="mphead"><div><b>${qm ? 'Match found' : host ? esc(host.me ? 'Your table' : host.nm + '’s table') : 'Table'}</b><span>${NET_MD[NET.cfg.md]} · ${qm ? 'pick your hero' : NET.web ? 'send your friends the link below' : 'your friends find it under Friends'}</span></div>${qm ? `<div class="mpcount" role="timer" aria-label="Seconds until the match starts"><b data-live>${ql}</b><span>s</span></div>` : hs ? `<div class="chips" role="group" aria-label="Kind of match">${['team', 'duel', 'brawl', 'defense'].map(k => `<button class="chip plain" data-md="${k}" aria-pressed="${NET.cfg.md === k}">${NET_KIND[k]}</button>`).join('')}</div>` : ''}</div>` + note + netFdNote(site) + (NET.down ? `<p class="mpnote">The connection has dropped. Trying to get it back…</p>` : '')
      + (NET.web && !qm ? `<div class="mplink"><span>Invite link</span><code id="mpLink">${esc(netLink(NET.code))}</code><button class="btn sm" data-copy>${NET.copied ? 'Copied' : 'Copy'}</button>${typeof navigator.share === 'function' ? '<button class="btn sm" data-share>Share</button>' : ''}</div>` : '')
      + (def ? `<div class="mpteams">${side(0, 'Defenders')}<div class="mptm e"><h3>The waves</h3><div class="mps bot"><div><b>${WD_WAVES.length} waves</b><span>stronger each time</span></div>${lv(1)}</div></div></div>` : `<div class="mpteams">${side(0, 'Blue')}${side(1, 'Red')}</div>`)
      + (out.length ? `<p class="meta">Not seated: ${out.map(p => esc(netName(p)) + (p.ok ? '' : ' (another version of the page)')).join(', ')}. ${duel ? 'A 1v1 has one seat a side.' : def ? 'A Wave Defense has three seats.' : 'A side has five seats.'}</p>` : '')
      + (NET.web && NET.P.some(p => !p.ok) ? `<p class="mpnote">Not everyone here has the same copy of the page, and only the same copies can play together. Whoever has the older one should get the newest. <button class="btn sm" data-fresh>Get the newest page</button></p>` : '')
      + (qm ? `<div class="row mpgo"><button class="btn${NET.ready ? ' on' : ' go'}" data-ready aria-pressed="${NET.ready}">${NET.ready ? 'Ready ✓' : 'I am ready'}</button><span class="meta" role="status">${def ? 'You are one of the defenders' : `You are on the ${NET.team ? 'red' : 'blue'} side`}. The match starts when the count runs out, or sooner once everyone is ready.</span></div>` : '')
      + (qm ? '' : `<div class="row mpgo">${def ? '' : `<div class="chips" role="group" aria-label="Your side">${[0, 1].map(t => `<button class="chip plain ${t ? 'e' : 'a'}" data-tm="${t}" aria-pressed="${NET.team === t}">${t ? 'Red' : 'Blue'}</button>`).join('')}</div>`}${hs ? `<button class="btn go" data-start${why ? ' disabled' : ''}>Start the match</button>` : `<button class="btn${NET.ready ? ' on' : ' go'}" data-ready aria-pressed="${NET.ready}">${NET.ready ? 'Ready ✓' : 'I am ready'}</button>`}<span class="meta" role="status">${esc(hs ? (why || (NET.P.length > 1 ? 'Everyone is ready.' : (def ? 'Start with two bots at your side, or wait for your friends.' : 'Start alone against bots, or wait for your friends.'))) : why ? (host ? host.nm : 'The host') + ' starts the match when everyone is ready. ' + why : 'Everyone is ready: ' + (host ? host.nm : 'the host') + ' can start the match.')}</span></div>`)
      + `<div class="mpmine"><p class="eyebrow">${brawl ? 'Your three heroes' : 'Your hero'}</p>${brawl ? `<p class="meta mpbw">Dealt at random: take one of the three.<button class="chip plain" data-reroll${brawlHand().rolls > 0 ? '' : ' disabled'}>${brawlHand().rolls > 0 ? 'Reroll all three' : 'No reroll left'}</button></p>` : ''}<div class="pheroes mph">${(brawl ? brawlHand().offer : HERO_KEYS).map(k => `<button data-hero="${k}" aria-pressed="${k === UI.hero}"${S[netSide()].some(p => !p.me && p.h === k) ? ' class="tk"' : ''}><img src="${portrait(k, UI.skins[k] | 0)}" alt="">${esc(HEROES[k].name)}</button>`).join('')}</div>`
      + (HEROES[UI.hero].roles ? `<div class="roles" role="group" aria-label="Role to play ${HEROES[UI.hero].name} in"><span>Play as</span>${HEROES[UI.hero].roles.map((r, i) => `<button class="chip plain" data-role="${i}" aria-pressed="${i === roleIx(UI.hero)}">${r.as || r.cls}</button>`).join('')}</div>` : '')
      + (def ? `<div class="chips lanes mpln" role="group" aria-label="The lane you hold">${WD.places.map(k => `<button class="chip${k === wdPlace(laneOwn(UI.hero)) ? ' own' : ''}" data-hold="${k}" aria-pressed="${k === dfnLane()}"><span class="ii">${icon(DFN_LANES[k].ic, DFN_LANES[k].c)}</span>${DFN_LANES[k].name}</button>`).join('')}</div>` : duel || brawl ? '' : `<div class="chips lanes mpln" role="group" aria-label="The lane you take">${POS_KEYS.map(k => `<button class="chip${k === laneOwn(UI.hero) ? ' own' : ''}" data-lane="${k}" aria-pressed="${k === laneOf(UI.hero)}"><span class="ii">${icon(LANES[k].ic, LANES[k].c)}</span>${LANES[k].name}</button>`).join('')}</div>`)
      + `<div class="mpopt"><div class="chips" role="group" aria-label="Skin">${SKINS[UI.hero].map((k, i) => `<button class="chip plain" data-skin="${i}" aria-pressed="${i === (UI.skins[UI.hero] | 0)}">${esc(k.name)}</button>`).join('')}</div><div class="chips" role="group" aria-label="Battle spell">${Object.keys(SPELLS).filter(k => !def || k !== 'execute').map(k => `<button class="chip plain" data-spell="${k}" aria-pressed="${k === netSp()}">${esc(SPELLS[k].name)}</button>`).join('')}</div></div></div>`
      + `<div class="row"><button class="btn" data-leave>${qm ? 'Leave the match' : 'Leave the table'}</button><span class="meta">Closing this sheet leaves ${qm ? 'it' : 'the table'} too.</span></div>`;
  }
  if (NET.web && NET.ok === 1) {       // how this page is connected, in a line; and for whoever needs to find out why it misbehaves, the last things that happened
    const q = linkStatus(), up = q.relays.filter(r => r.up), ms = up.filter(r => r.ms > 0).map(r => r.ms + ' ms').join(', ');
    h += `<div class="mpconn"><span class="meta">Relays reached: ${up.length} of ${q.relays.length}${ms ? ' (' + ms + ')' : ''}${NET.chan && q.lines.length ? ' · direct lines: ' + q.lines.filter(l => l.state === 'direct').length + ' of ' + q.lines.length : ''}</span><button class="chip plain" data-diag aria-pressed="${!!NET.diag}">Details</button></div>`
      + (NET.diag ? `<pre class="mplog">${esc(`page ${q.me.slice(1, 5)} · ${SIM_NAME} · v${NETV} · direct lines ${q.direct ? 'on' : 'off'}${q.rtc ? '' : ' (this browser has none)'}\nrelays ${q.relays.map((r, i) => (i + 1) + (r.spare ? ' spare' : '') + ': ' + (r.up ? 'up' + (r.ms ? ' ' + r.ms + ' ms' : '') : 'down')).join(' · ')}\n${q.lines.map(l => 'line to ' + l.peer.slice(1, 5) + ': ' + l.state + (l.ms ? ' ' + l.ms + ' ms' : '') + (l.tries ? ' (tries ' + l.tries + ')' : '')).join('\n')}${q.lines.length ? '\n' : ''}sent ${q.stat.rout} by relay, ${q.stat.dout} direct · got ${q.stat.rin} by relay, ${q.stat.din} direct · dropped ${q.stat.skip}\n${q.log.slice(-22).join('\n')}`)}</pre>` : '');
  }
  const live = h.replace(/( data-live>)[^<]*/, '$1');       // (a count that runs, of seconds waited or seconds left, is written into the sheet as it stands: redrawing it all every second would take a press that was under way with it)
  if (!force && live === NET.sig) { const a = el.querySelector('[data-live]'), m = / data-live>([^<]*)/.exec(h); if (a && m && a.textContent !== m[1]) a.textContent = m[1]; return; }
  NET.sig = live;
  const f = document.activeElement, typing = f && f.id === 'mpNick', pos = typing ? f.selectionStart : 0, sc = el.scrollTop;
  if (typing && !force) return;       // (the list under a name being typed is redrawn when the typing is done)
  el.innerHTML = h; el.scrollTop = sc;
  if (typing) { const n = $('mpNick'); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { /* fine */ } } }
}
function bindNet() {
  $('btnFriends').addEventListener('click', () => netOpen()); $('btnOnline').addEventListener('click', () => netOpen()); $('mOn').addEventListener('click', () => netOpen());
  document.addEventListener('visibilitychange', () => {       // put away, this page is not among those online; back on the screen, it is
    if (!document.hidden && NET.web && NET.ok === 1 && LK.asleep && !NET.look) { NET.look = true; netHereShow(); setTimeout(() => { NET.look = false; netRender(); netHereShow(); }, 2600); }       // (away so long that it stopped listening: those there are asked again, and given a moment to answer before they are counted)
    netLobbySay();
  });
  $('btnDuel').addEventListener('click', () => { auInit(); snd('ui'); duelRender(); $('duel').hidden = false; document.querySelectorAll('#duel .x').forEach(b => b.innerHTML = icon('x')); });
  $('mpX').addEventListener('click', netClose);
  window.addEventListener('hashchange', netFromLink); bindChat();
  const el = $('mpBody');
  el.addEventListener('input', e => { if (e.target.id === 'mpNick') { NET.nick = netNick(e.target.value); UI.nick = NET.nick; prefs(true); netLobbySay(); } });
  el.addEventListener('change', e => { if (e.target.id === 'mpNick') { e.target.value = NET.nick = netNick(e.target.value) || 'Player'; UI.nick = NET.nick; prefs(true); netLobbySay(); NET.sig = ''; } });
  el.addEventListener('focusout', e => { if (e.target.id === 'mpNick') setTimeout(() => netRender(true), 0); });
  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
    if (d.q) { snd('ui'); netQueue(d.q); }
    else if (d.unq != null) { snd('ui'); netQueue(null); }
    else if (d.host) { snd('ui'); netSit(netCode(), true, d.host); }
    else if (d.join) { snd('ui'); netSit(d.join, false); }
    else if (d.leave != null) { snd('ui'); netLeaveTable(); }
    else if (d.tm && !NET.qm) { NET.team = +d.tm ? 1 : 0; NET.pt = Date.now(); NET.ready = false; snd('ui'); netSay(); netRender(true); }
    else if (d.reroll != null) { if (NET.cfg.md === 'brawl' && brawlRoll()) { heroSet(brawlHand().offer[0]); NET.ready = false; snd('ui'); syncMenu(); netSay(); netRender(true); } else snd('deny'); }
    else if (d.hero) { if (NET.qm && netSeats().S[netSide()].some(p => !p.me && p.h === d.hero)) snd('deny'); else if (HEROES[d.hero] && (NET.cfg.md !== 'brawl' || brawlHand().offer.includes(d.hero))) { heroSet(d.hero); NET.ready = false; snd('ui'); syncMenu(); netSay(); netRender(true); } }
    else if (d.role) { roleSet(+d.role); NET.ready = false; snd('ui'); syncMenu(); netSay(); netRender(true); }
    else if (d.lane) { laneSet(d.lane); NET.ready = false; snd('ui'); syncMenu(); netSay(); netRender(true); }
    else if (d.hold) { if (DFN_LANES[d.hold]) { UI.dfnLane = d.hold; NET.ready = false; snd('ui'); netSay(); netRender(true); } }       // (a Wave Defense table: the lane to hold)
    else if (d.skin) { if (SKINS[UI.hero][+d.skin]) { UI.skins[UI.hero] = +d.skin; const im = document.querySelector(`.hc[data-h="${UI.hero}"] img`); if (im) im.src = portrait(UI.hero, UI.skins[UI.hero]); snd('ui'); syncMenu(); netSay(); netRender(true); } }
    else if (d.spell) { if (SPELLS[d.spell]) { UI.spell = d.spell; snd('ui'); syncMenu(); netSay(); netRender(true); } }
    else if (d.ready != null) { netMine(); netSeats(); const me = NET.P.find(p => p.me); if (me && me.clash && !NET.ready) { snd('deny'); return; } NET.ready = !NET.ready; snd('ui'); netSay(); netRender(true); }
    else if (d.md && NET.hs && !NET.qm) { NET.cfg = { md: netMd(d.md), df: NET.cfg.df }; snd('ui'); netSay(); netLobbySay(); netRender(true); }
    else if (d.df && NET.hs && !NET.qm) { const df = NET.cfg.df.slice(); df[+d.df ? 1 : 0] = DIFFS[+d.d] ? +d.d : 1; NET.cfg = { md: NET.cfg.md, df }; snd('ui'); netSay(); netRender(true); }
    else if (d.start != null && NET.hs && !NET.qm) { if (netCanStart()) snd('deny'); else netHostStart(); }
    else if (d.diag != null) { NET.diag = !NET.diag; snd('ui'); netRender(true); }
    else if (d.fresh != null) { try { location.replace(location.href.split('#')[0].split('?')[0] + '?r=' + Date.now().toString(36) + (location.hash || '')); } catch (e1) { location.reload(); } }       // (asked for under a new name, so that no stale copy is handed back; the table's link is kept)
    else if (d.retry != null) { snd('ui'); if (NET.ok === -1) { NET.ok = 0; netConnect(); netRender(true); } }
    else if (d.direct != null) { UI.direct = UI.direct === false; snd('ui'); prefs(true); linkDirect(UI.direct); netRender(true); }
    else if (d.copy != null && NET.code) {       // the invite link, onto the clipboard (where that is refused, it is selected so that it can be copied by hand)
      const u = netLink(NET.code), done = () => { NET.copied = true; netRender(true); setTimeout(() => { NET.copied = false; netRender(true); }, 1600); };
      const pick = () => { try { const r = document.createRange(); r.selectNodeContents($('mpLink')); const g = getSelection(); g.removeAllRanges(); g.addRange(r); } catch (e2) { /* it can still be read */ } };
      snd('ui'); try { navigator.clipboard.writeText(u).then(done, pick); } catch (e1) { pick(); }
    }
    else if (d.share != null && NET.code) { snd('ui'); try { const pr = navigator.share({ title: 'Shardfall Arena', text: 'Join my table in Shardfall Arena', url: netLink(NET.code) }); if (pr && pr.catch) pr.catch(() => {}); } catch (e1) { /* not shared */ } }
  });
  // the 1v1 against a bot
  $('duelFoe').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; UI.duelFoe = b.dataset.foe || null; snd('ui'); duelRender(); });
  $('duelLv').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; UI.diff = +b.dataset.d; snd('ui'); syncMenu(); duelRender(); });
  $('btnDuelGo').addEventListener('click', () => { auInit(); $('duel').hidden = true; startDuel(); });
  $('btnDuelFriend').addEventListener('click', () => netOpen());
}
function duelRender() {
  const d = HEROES[UI.hero];
  $('duelYou').innerHTML = `<img src="${portrait(UI.hero, UI.skins[UI.hero] | 0)}" alt=""><div><b>${esc(d.name)}</b><span>${esc(d.roles ? d.roles[roleIx(UI.hero)].as || d.roles[roleIx(UI.hero)].cls : d.cls)} · ${esc(SPELLS[UI.spell].name)} · chosen on the menu</span></div>`;
  $('duelFoe').innerHTML = `<button data-foe="" aria-pressed="${!UI.duelFoe}"><span class="any">?</span>Any</button>` + HERO_KEYS.map(k => `<button data-foe="${k}" aria-pressed="${k === UI.duelFoe}"><img src="${portrait(k, 0)}" alt="">${esc(HEROES[k].name)}</button>`).join('');
  $('duelLv').innerHTML = DIFFS.map((q, i) => `<button class="chip plain" data-d="${i}" aria-pressed="${i === UI.diff}">${q.name}</button>`).join('');
}
function startDuel() {
  UI.mode = 'duel';
  newGame({ seed: (Math.random() * 1e9) | 0, fx: true, diff: UI.diff, mode: 'duel', rec: true, player: { hero: UI.hero, spell: UI.spell, skin: UI.skins[UI.hero] | 0, role: roleIx(UI.hero) }, foe: UI.duelFoe && HEROES[UI.duelFoe] ? { hero: UI.duelFoe, role: 0 } : undefined });
  enterPlay(); const foe = G.heroes.find(h => h.team !== G.player.team);
  loadShow('1v1 · Mid lane', 'Against ' + foe.name + ' · ' + DIFFS[G.diff].name, () => {
    banner('1v1 · Mid lane', 'Against ' + foe.name + ' · ' + DIFFS[G.diff].name, '#f2c14e');
    hint('One lane, one opponent. Break their two turrets, then the crystal. There is no jungle and there are no great beasts here.', 10); snd('horn');
  });
}
