/* The recorded sounds of the heroes that have them: for each, one file with every sound in it, and where each lies in that file.

     node tools/sfx_build.js [hero …]

   The recordings are in sfx_src/<hero>/, one for each sound, named as src/06s_sfx.js names it (SFX_MAP). Each is cut to the
   sound itself (the silence before it, and everything from the first silence after it: a silence of 0.12 s, or as long as cut.json in the hero's folder gives for that sound, where the sound has a pause in it), made one channel, brought to one
   loudness at its loudest and given a short fade at its end. A sound whose name ends in _loop is made to go round: its end is
   faded into its beginning, and it is written twice over so that the page can turn inside it. They are laid end to end as
   ../sfx/<hero>.mp3, and the table of where each begins and how long it is goes into src/06s_sfx.js (SFX_AT, between its marks):
   [start, length], and for a loop [start, length, the length of one turn]. After it: node build.js. */
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync } = require('child_process');
const SRC = path.join(__dirname, '..', 'src', '06s_sfx.js'), IN = path.join(__dirname, '..', 'sfx_src'), OUT = path.join(__dirname, '..', '..', 'sfx'), SR = 44100, GAP = 0.25, XF = 0.25;
let src = fs.readFileSync(SRC, 'utf8');
const a0 = src.indexOf('/*AT<*/') + 7, a1 = src.indexOf('/*>AT*/'); if (a0 < 7 || a1 < a0) throw new Error('marks not found');
const AT = new Function('return ' + src.slice(a0, a1))(), WHO = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(IN);
const pcm = (file, filter) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', file, '-af', filter, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sfx-')); fs.mkdirSync(OUT, { recursive: true });
for (const k of WHO) {
  const cutF = path.join(IN, k, 'cut.json'), CUT = fs.existsSync(cutF) ? JSON.parse(fs.readFileSync(cutF, 'utf8')) : {}, parts = [new Float32Array(Math.round(GAP * SR))], at = {}; let pos = parts[0].length;
  for (const f of fs.readdirSync(path.join(IN, k)).filter(f => /\.(mp3|wav)$/.test(f)).sort()) {
    const name = f.replace(/\.\w+$/, ''), loop = /_loop$/.test(name); let x, turn = 0;
    if (loop) {       // the end faded into the beginning: what is left goes round without a seam
      const y = pcm(path.join(IN, k, f), 'anull'), c = Math.round(XF * SR), n = y.length - c, one = new Float32Array(n);
      for (let i = 0; i < n; i++) one[i] = i < c ? y[i] * Math.sin(i / c * Math.PI / 2) + y[n + i] * Math.cos(i / c * Math.PI / 2) : y[i];
      x = new Float32Array(n * 2); x.set(one, 0); x.set(one, n); turn = n / SR;
    } else {
      x = pcm(path.join(IN, k, f), 'silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=1:stop_duration=' + (CUT[name] || 0.12) + ':stop_threshold=-45dB');
      const c = Math.min(x.length, Math.round(0.03 * SR)); for (let i = 0; i < c; i++) x[x.length - 1 - i] *= i / c;
    }
    let pk = 1e-6; for (const v of x) if (Math.abs(v) > pk) pk = Math.abs(v); for (let i = 0; i < x.length; i++) x[i] *= 0.8 / pk;
    at[name] = turn ? [+(pos / SR).toFixed(3), +(x.length / SR).toFixed(3), +turn.toFixed(4)] : [+(pos / SR).toFixed(3), +(x.length / SR).toFixed(3)];
    parts.push(x, new Float32Array(Math.round(GAP * SR))); pos += x.length + Math.round(GAP * SR);
  }
  const all = new Float32Array(pos); let o = 0; for (const q of parts) { all.set(q, o); o += q.length; }
  const raw = path.join(tmp, k + '.raw'); fs.writeFileSync(raw, Buffer.from(all.buffer));
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', raw, '-c:a', 'libmp3lame', '-b:a', '96k', path.join(OUT, k + '.mp3')]);
  AT[k] = { file: 'sfx/' + k + '.mp3', at }; console.log(k + ': ' + Object.keys(at).map(n => n + ' ' + at[n][1] + 's').join(', ') + ' · ' + Math.round(fs.statSync(path.join(OUT, k + '.mp3')).size / 1024) + 'KB');
}
src = src.slice(0, a0) + JSON.stringify(AT).replace(/"(\w+)":/g, '$1: ').replace(/,(?=\w+: )/g, ', ').replace(/"/g, "'") + src.slice(a1); fs.writeFileSync(SRC, src);
fs.rmSync(tmp, { recursive: true, force: true });
