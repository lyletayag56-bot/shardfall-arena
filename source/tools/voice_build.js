/* The voices of the heroes that have lines: for each, one file with every line in it, and where each line lies in that file.

     KOKORO_DIR=<folder with the model's two files> [PYTHON=<a python that has kokoro-onnx>] node tools/voice_build.js

   The lines are read out of src/06v_voice.js (SAY_LINES, between its two marks), spoken by voice_tts.py, and then each is
   made the hero's own with ffmpeg: set a little lower (pitch), given some weight and a small room, and, for the kinds named
   in `under`, said again a fourth lower underneath itself (the thing in the lantern says it with him). They are brought to one
   loudness and laid end to end with a silence between, as ../voice/<hero>.mp3, and the table of where each begins and how long
   it is goes back into src/06v_voice.js (SAY_AT, between its marks). After it: node build.js. */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const SRC = path.join(__dirname, '..', 'src', '06v_voice.js'), OUT = path.join(__dirname, '..', '..', 'voice'), SR = 24000, GAP = 0.3;
const KINDS = ['pick', 'start', 'gyre', 'palm', 'disc', 'echoes', 'vault', 'sov', 'collapse', 'atk', 'kill', 'multi', 'death', 'respawn', 'low', 'recall', 'roam', 'win', 'lose'];
let src = fs.readFileSync(SRC, 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b); if (i < 0 || j < i) throw new Error('mark not found: ' + a); return [i + a.length, j]; };
const [l0, l1] = cut('/*LINES<*/', '/*>LINES*/'), LINES = new Function('return ' + src.slice(l0, l1))();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voice-')), jobs = [];
for (const k of Object.keys(LINES)) for (const kind of Object.keys(LINES[k])) { const L = LINES[k][kind]; if (Array.isArray(L)) L.forEach((text, n) => jobs.push({ id: k + '.' + kind + n, hero: k, key: kind + n, kind, text, voice: LINES[k].voice, speed: LINES[k].speed || 1 })); }
for (const j of jobs) if (!KINDS.includes(j.kind)) console.warn('a kind the game does not know: ' + j.kind);
fs.writeFileSync(path.join(tmp, 'jobs.json'), JSON.stringify(jobs));
execFileSync(process.env.PYTHON || 'python3', [path.join(__dirname, 'voice_tts.py'), path.join(tmp, 'jobs.json'), tmp], { stdio: 'inherit' });
const pcm = (file, filter) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-af', filter, '-ac', '1', '-ar', String(SR), '-f', 's16le', '-'], { maxBuffer: 1 << 28 }); return new Int16Array(b.buffer, b.byteOffset, b.length >> 1); };
const AT = {}; fs.mkdirSync(OUT, { recursive: true });
for (const k of Object.keys(LINES)) {
  const H = LINES[k], p = H.pitch || 1, under = H.under || ['sov', 'collapse'], parts = [], at = {}; let pos = Math.round(GAP * SR);
  parts.push(new Int16Array(pos));
  for (const j of jobs.filter(j => j.hero === k)) {
    const low = r => `asetrate=${SR}*${r},aresample=${SR},atempo=${(1 / r).toFixed(4)}`;
    const trim = 'silenceremove=start_periods=1:start_threshold=-48dB,areverse,silenceremove=start_periods=1:start_threshold=-48dB,areverse';
    const body = 'highpass=f=75,equalizer=f=180:t=q:w=1:g=2.5,equalizer=f=3200:t=q:w=1.2:g=2,acompressor=threshold=-20dB:ratio=3:attack=5:release=90:makeup=3,apad=pad_dur=0.25,aecho=0.85:0.5:41|67:0.2|0.12';
    const f = under.includes(j.kind) ? `${trim},asplit[a][b];[a]${low(p)}[a1];[b]${low(p * 0.75)},lowpass=f=1800,volume=0.7[b1];[a1][b1]amix=inputs=2:normalize=0:duration=longest,${body}` : `${trim},${low(p)},${body}`;
    const x = pcm(path.join(tmp, j.id + '.wav'), f); let ss = 0, pk = 1; for (const v of x) { ss += v * v; if (Math.abs(v) > pk) pk = Math.abs(v); }
    const rms = Math.sqrt(ss / x.length) / 32768, g = Math.min(0.16 / rms, 0.89 * 32768 / pk), y = new Int16Array(x.length); for (let i = 0; i < x.length; i++) y[i] = Math.round(x[i] * g);       // every line as loud as the next (−16 dB), none of them clipped
    at[j.key] = [+(pos / SR).toFixed(2), +(x.length / SR).toFixed(2)]; parts.push(y, new Int16Array(Math.round(GAP * SR))); pos += x.length + Math.round(GAP * SR);
  }
  const all = new Int16Array(pos); let o = 0; for (const q of parts) { all.set(q, o); o += q.length; }
  const raw = path.join(tmp, k + '.raw'), file = 'voice/' + k + '.mp3'; fs.writeFileSync(raw, Buffer.from(all.buffer));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', String(SR), '-ac', '1', '-i', raw, '-c:a', 'libmp3lame', '-b:a', '40k', path.join(OUT, k + '.mp3')]);
  AT[k] = { file, at }; console.log(k + ': ' + Object.keys(at).length + ' lines, ' + (pos / SR).toFixed(1) + 's, ' + Math.round(fs.statSync(path.join(OUT, k + '.mp3')).size / 1024) + 'KB');
}
const [a0, a1] = cut('/*AT<*/', '/*>AT*/'); src = src.slice(0, a0) + JSON.stringify(AT).replace(/"(\w+)":/g, '$1: ').replace(/,(?=\w+: )/g, ', ').replace(/"/g, "'") + src.slice(a1); fs.writeFileSync(SRC, src);
fs.rmSync(tmp, { recursive: true, force: true });
