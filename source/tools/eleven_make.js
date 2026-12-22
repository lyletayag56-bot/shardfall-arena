/* The recordings of the heroes' lines and sounds, made with ElevenLabs.

     node tools/eleven_make.js [--dry] [--voice | --sfx] [--again=<name,…>] [--model=<id>] [hero …]

   For each hero in tools/eleven_cast.js: one recording for each of his lines (SAY_LINES, src/06v_voice.js) into
   voice_src/<hero>/, and one for each sound of his there into sfx_src/<hero>/. What is there already is not made again, so a run
   that was cut short (or ran out of credits) is taken up where it stopped; --again makes the named ones anew. --dry says what
   would be made, and about what it would cost, and asks for nothing.

   A hero whose recordings are all there is then packed (voice_build.js, sfx_build.js); one with some missing is left as he was.
   After it: node build.js.

   The key is the ELEVENLABS_API_KEY of the environment. Where the network puts the key on by itself, there is none here and none
   is needed. It is never written anywhere. */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), API = 'https://api.elevenlabs.io/v1/', { HEROES, END } = require('./eleven_cast.js');
const args = process.argv.slice(2), has = f => args.includes(f), opt = f => { const a = args.find(a => a.startsWith(f + '=')); return a ? a.slice(f.length + 1) : null; };
const DRY = has('--dry'), VOICE = !has('--sfx'), SOUND = !has('--voice'), MODEL = opt('--model') || 'eleven_v3', AGAIN = (opt('--again') || '').split(',').filter(Boolean);
const WHO = args.filter(a => a[0] !== '-').length ? args.filter(a => a[0] !== '-') : Object.keys(HEROES); for (const k of WHO) if (!HEROES[k]) throw new Error('no such hero in eleven_cast.js: ' + k);
const src = fs.readFileSync(path.join(ROOT, 'src', '06v_voice.js'), 'utf8'), LINES = new Function('return ' + src.slice(src.indexOf('/*LINES<*/') + 10, src.indexOf('/*>LINES*/')))();

/* what each hero needs */
const jobs = [];
for (const k of WHO) {
  const C = HEROES[k], L = LINES[k];
  if (VOICE && C.voice) for (const kind of Object.keys(L)) if (Array.isArray(L[kind]) && kind !== 'under') L[kind].forEach((text, n) => {
    const T = C.tag || {}, tag = T[kind] != null ? T[kind] : T.all || '';
    jobs.push({ k, t: 'voice', name: kind + n, file: path.join(ROOT, 'voice_src', k, kind + n + '.mp3'), text: MODEL === 'eleven_v3' && tag ? tag + ' ' + text : text });
  });
  if (SOUND && C.sfx) for (const n in C.sfx) jobs.push({ k, t: 'sfx', name: n, file: path.join(ROOT, 'sfx_src', k, n + '.mp3'), text: C.sfx[n][0] + END, sec: C.sfx[n][1] });
}
const todo = jobs.filter(j => !fs.existsSync(j.file) || AGAIN.includes(j.name)), cost = j => j.t === 'voice' ? j.text.length : Math.ceil(j.sec * 40);
const sum = L => L.reduce((s, j) => s + cost(j), 0), V = todo.filter(j => j.t === 'voice'), S = todo.filter(j => j.t === 'sfx');
console.log(`${V.length} lines (about ${sum(V)} credits), ${S.length} sounds (about ${sum(S)} credits), ${jobs.length - todo.length} here already`);
if (DRY) process.exit(0);

/* asking. Node's own fetch takes no notice of a proxy, so curl is what asks; the key goes in on its standard input and not on its command line */
const KEY = process.env.ELEVENLABS_API_KEY || '';
function ask(what, body, out) {
  const cfg = [`url = "${API + what}"`, 'silent', 'show-error', 'max-time = 120', 'write-out = "%{http_code}"', `output = "${out}"`];
  if (KEY) cfg.push(`header = "xi-api-key: ${KEY}"`);
  if (body) { const f = out + '.json'; fs.writeFileSync(f, JSON.stringify(body)); cfg.push('header = "Content-Type: application/json"', `data-binary = "@${f}"`); }
  for (let n = 0; ; n++) {
    let code = 0; try { code = +execFileSync('curl', ['--config', '-'], { input: cfg.join('\n'), stdio: ['pipe', 'pipe', 'inherit'] }).toString(); } catch (e) { code = 0; }
    if (code === 200) { if (body) fs.rmSync(out + '.json', { force: true }); return; }
    if ((code === 429 || code >= 500 || !code) && n < 4) { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000 << n); continue; }
    const said = fs.existsSync(out) ? fs.readFileSync(out, 'utf8').slice(0, 400) : ''; fs.rmSync(out, { force: true }); fs.rmSync(out + '.json', { force: true });
    const e = new Error(`${what.split('?')[0]}: ${code || 'no answer'} ${said}`); e.code = code; e.said = said; throw e;
  }
}
const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'eleven-')); process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
const json = what => { const f = path.join(tmp, 'a'); ask(what, null, f); return JSON.parse(fs.readFileSync(f, 'utf8')); };

/* ElevenLabs' stock voices, for a key that may speak but not list the voices (it has no voices_read) */
const STOCK = { Adam: 'pNInz6obpgDQGcFmaJgB', Alice: 'Xb7hH8MSUJpSbSDYk0k2', Bella: 'hpp4J3VqNfWAUOO0d1Us', Bill: 'pqHfZKP75CvOlQylNhV4', Brian: 'nPczCjzI2devNBz1zQrb', Callum: 'N2lVS1w4EtoT3dr4eOWO', Charlie: 'IKne3meq5aSn9XLyUdCD', Chris: 'iP95p4xoKVk53GoZ742B', Daniel: 'onwK4e9ZLuTAKqWW03F9', Eric: 'cjVigY5qzO86Huf0OWal', George: 'JBFqnCBsd6RMkjVDRZzb', Harry: 'SOYHLrjzK2X1ezoPC6cr', Jessica: 'cgSgspJ2msm6clMCkdW9', Laura: 'FGY2WhTYpPnrIDTdsKH5', Liam: 'TX3LPaxmHKxFdv7VOQHJ', Lily: 'pFZP5JQG7iQjIQuC4Bku', Matilda: 'XrExE9yKIg1WjnnlVkGX', River: 'SAz9YHcvj6GT2YYXdXww', Roger: 'CwhRBWXzGAHq8TQ4Fs17', Sarah: 'EXAVITQu4vr4xnSDxMaL', Will: 'bIHbv24MWmeRgasZH58o' };
let voices = null;
function voiceOf(k) {       // the first of his voices that the account has
  if (!voices) try { voices = json('voices').voices; } catch (e) { if (!/missing_permissions/.test(e.said || '')) throw e; voices = Object.keys(STOCK).map(name => ({ name, voice_id: STOCK[name] })); }
  for (const n of HEROES[k].voice) { const v = voices.find(v => v.name === n || v.name.split(/\s+[-–]\s+/)[0] === n); if (v) return v; }
  throw new Error(`${k}: none of his voices (${HEROES[k].voice.join(', ')}) is in the account, which has: ${voices.map(v => v.name).join(', ')}`);
}
let made = 0, stop = null; const said = {};
for (const j of todo) {
  fs.mkdirSync(path.dirname(j.file), { recursive: true }); const part = path.join(tmp, 'b');
  try {
    if (j.t === 'voice') {
      const v = voiceOf(j.k); if (!said[j.k]) { said[j.k] = 1; console.log(`${j.k}: ${v.name}`); }
      ask(`text-to-speech/${v.voice_id}?output_format=mp3_44100_64`, { text: j.text, model_id: MODEL, voice_settings: { stability: HEROES[j.k].stab, similarity_boost: 0.75 } }, part);
    } else ask('sound-generation?output_format=mp3_44100_128', { text: j.text, duration_seconds: j.sec, prompt_influence: 0.5, loop: /_loop$/.test(j.name), model_id: 'eleven_text_to_sound_v2' }, part);
    fs.copyFileSync(part, j.file); made++; if (made % 25 === 0) console.log(`${made} of ${todo.length}`);
  } catch (e) { stop = e; console.error(`stopped at ${j.k} ${j.name}: ${e.message}`); break; }
}
console.log(`made ${made} of ${todo.length}`);

const whole = (k, t) => { const L = jobs.filter(j => j.k === k && j.t === t); return L.length && L.every(j => fs.existsSync(j.file)); };
const vb = WHO.filter(k => whole(k, 'voice')), sb = WHO.filter(k => whole(k, 'sfx'));
if (vb.length) execFileSync('node', [path.join(__dirname, 'voice_build.js'), ...vb], { stdio: 'inherit' });
if (sb.length) execFileSync('node', [path.join(__dirname, 'sfx_build.js'), ...sb], { stdio: 'inherit' });
if (stop) process.exit(1);
