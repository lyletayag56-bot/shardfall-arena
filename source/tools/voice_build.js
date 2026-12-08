/* The voices of the heroes that have lines: for each, one file with every line in it, and where each line lies in that file.

     KOKORO_DIR=<folder with the model's two files> [PYTHON=<a python that has kokoro-onnx>] node tools/voice_build.js [hero …]

   With heroes named, only theirs are made again and the others' files and tables are left as they are; with none, all of them.

   The lines are read out of src/06v_voice.js (SAY_LINES, between its two marks), spoken by voice_tts.py, and then each is
   made the hero's own with ffmpeg: set lower or higher (pitch), given some weight (warm, dB at 180 Hz), some breath (air, dB
   above 6.5 kHz) and a small room, and, for the kinds named in `under`, said again underneath itself by a second voice: underBy times as high (0.75 unless given,
   a fourth lower, and then dulled: the thing in Halvar's lantern) and underLate seconds after (Odile's reflection). They are
   brought to one loudness and laid end to end with a silence between, as ../voice/<hero>.mp3, and the table of where each
   begins and how long it is goes back into src/06v_voice.js (SAY_AT, between its marks). After it: node build.js.

   A hero whose lines were spoken elsewhere has `takes`: a folder (from source/) with one recording for each line, named as
   the line is (pick0.mp3, atk3.mp3 …). Those are not spoken again here, only made the hero's own and laid end to end.

   A voice may be a blend of Kokoro's ('af_nicole*0.6+af_sky*0.4'), and a kind of line may be said in its own way
   (how: { kind: { speed, pitch } }, each times the hero's own): a blow quicker, a word to herself slower. */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const SRC = path.join(__dirname, '..', 'src', '06v_voice.js'), OUT = path.join(__dirname, '..', '..', 'voice'), SR = 24000, GAP = 0.3;
const KINDS = ['pick', 'start', 'atk', 'kill', 'multi', 'death', 'respawn', 'low', 'recall', 'roam', 'win', 'lose'];       // the kinds every hero may have; the others are his own, and must be named in his `cast` or `fx`
let src = fs.readFileSync(SRC, 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b); if (i < 0 || j < i) throw new Error('mark not found: ' + a); return [i + a.length, j]; };
const [l0, l1] = cut('/*LINES<*/', '/*>LINES*/'), LINES = new Function('return ' + src.slice(l0, l1))();
const [a0, a1] = cut('/*AT<*/', '/*>AT*/'), AT = new Function('return ' + src.slice(a0, a1))();
const WHO = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(LINES); for (const k of WHO) if (!LINES[k]) throw new Error('no lines for ' + k);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-')), jobs = [];
for (const k of WHO) {
  const H = LINES[k], own = Object.values(H.cast || {}).concat(Object.values(H.fx || {}));
  for (const kind of Object.keys(H)) { const L = H[kind]; if (!Array.isArray(L) || typeof L[0] !== 'string' || kind === 'under' || kind === 'ph') continue;
    if (!H.any && !KINDS.includes(kind) && !own.includes(kind)) console.warn(k + ': a kind the game does not know: ' + kind);
    L.forEach((text, n) => jobs.push({ id: k + '.' + kind + n, hero: k, key: kind + n, kind, text, voice: H.voice, speed: +((H.speed || 1) * ((H.how && H.how[kind] && H.how[kind].speed) || 1)).toFixed(3), lang: H.lang, ph: H.ph })); }
  for (const kind of own) if (!Array.isArray(H[kind])) console.warn(k + ': no lines of the kind ' + kind);
  if (H.takes) for (const j of jobs) if (j.hero === k) { j.file = path.join(__dirname, '..', H.takes, j.key + '.mp3'); if (!fs.existsSync(j.file)) throw new Error('no recording: ' + j.file); }
}
const speak = jobs.filter(j => !j.file); fs.writeFileSync(path.join(tmp, 'jobs.json'), JSON.stringify(speak));
if (speak.length) execFileSync(process.env.PYTHON || 'python3', [path.join(__dirname, 'voice_tts.py'), path.join(tmp, 'jobs.json'), tmp], { stdio: 'inherit' });
const pcm = (file, filter) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-af', filter, '-ac', '1', '-ar', String(SR), '-f', 's16le', '-'], { maxBuffer: 1 << 28 }); return new Int16Array(b.buffer, b.byteOffset, b.length >> 1); };
fs.mkdirSync(OUT, { recursive: true });
for (const k of WHO) {
  const H = LINES[k], p0 = H.pitch || 1, air = H.air || 0, under = H.under || [], by = H.underBy || 0.75, late = Math.round((H.underLate || 0) * 1000), warm = H.warm || 0, parts = [], at = {}; let pos = Math.round(GAP * SR);
  parts.push(new Int16Array(pos));
  for (const j of jobs.filter(j => j.hero === k)) {
    const p = p0 * ((H.how && H.how[j.kind] && H.how[j.kind].pitch) || 1);
    const low = r => r === 1 ? `aresample=${SR}` : `aresample=${SR},asetrate=${SR}*${r},aresample=${SR},atempo=${(1 / r).toFixed(4)}`;
    const trim = 'silenceremove=start_periods=1:start_threshold=-48dB,areverse,silenceremove=start_periods=1:start_threshold=-48dB,areverse';
    const body = `highpass=f=75,${warm ? `equalizer=f=180:t=q:w=1:g=${warm},` : ''}equalizer=f=3200:t=q:w=1.2:g=2,${air ? `highshelf=f=6500:g=${air},` : ''}acompressor=threshold=-20dB:ratio=3:attack=5:release=90:makeup=3,apad=pad_dur=${H.room === 'hall' ? 0.45 : 0.25},aecho=${H.room === 'hall' ? '0.85:0.6:70|130|210:0.26|0.16|0.08' : '0.85:0.5:41|67:0.2|0.12'}`;
    const two = `${low(p * by)}${by < 1 ? ',lowpass=f=1800,volume=0.7' : ',volume=0.4'}${late ? `,adelay=${late}` : ''}`;
    const f = under.includes(j.kind) ? `${trim},asplit[a][b];[a]${low(p)}[a1];[b]${two}[b1];[a1][b1]amix=inputs=2:normalize=0:duration=longest,${body}` : `${trim},${low(p)},${body}`;
    const x = pcm(j.file || path.join(tmp, j.id + '.wav'), f); let ss = 0, pk = 1; for (const v of x) { ss += v * v; if (Math.abs(v) > pk) pk = Math.abs(v); }
    const rms = Math.sqrt(ss / x.length) / 32768, g = Math.min(0.16 / rms, 0.89 * 32768 / pk), y = new Int16Array(x.length); for (let i = 0; i < x.length; i++) y[i] = Math.round(x[i] * g);       // every line as loud as the next (−16 dB), none of them clipped
    at[j.key] = [+(pos / SR).toFixed(2), +(x.length / SR).toFixed(2)]; parts.push(y, new Int16Array(Math.round(GAP * SR))); pos += x.length + Math.round(GAP * SR);
  }
  const all = new Int16Array(pos); let o = 0; for (const q of parts) { all.set(q, o); o += q.length; }
  const raw = path.join(tmp, k + '.raw'), file = 'voice/' + k + '.mp3'; fs.writeFileSync(raw, Buffer.from(all.buffer));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', String(SR), '-ac', '1', '-i', raw, '-c:a', 'libmp3lame', '-b:a', '40k', path.join(OUT, k + '.mp3')]);
  AT[k] = { file, at }; console.log(k + ': ' + Object.keys(at).length + ' lines, ' + (pos / SR).toFixed(1) + 's, ' + Math.round(fs.statSync(path.join(OUT, k + '.mp3')).size / 1024) + 'KB');
}
const ord = {}; for (const k of Object.keys(LINES)) if (AT[k]) ord[k] = AT[k];       // (in the order the heroes are written in)
src = src.slice(0, a0) + JSON.stringify(ord).replace(/"(\w+)":/g, '$1: ').replace(/,(?=\w+: )/g, ', ').replace(/"/g, "'") + src.slice(a1); fs.writeFileSync(SRC, src);
fs.rmSync(tmp, { recursive: true, force: true });
