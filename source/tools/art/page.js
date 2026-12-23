// page.js: opens a built page of the game (test/local.html) in a browser without a window, for the tools beside it. Needs Playwright.
// The page is served with models/ and art/ from the folder OUT (the root of the repository unless told otherwise).
// (first: node build.js, in source/, which makes test/local.html. THREE_JS: a three.min.js of its own, release 128, where the network is not to be had)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../../..'), OUT = process.env.OUT || ROOT, PAGE = process.env.PAGE || path.join(ROOT, 'source/test/local.html');
exports.open = async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u === '/' ? PAGE : path.join(OUT, u); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'Content-Type': u === '/' ? 'text/html' : 'application/octet-stream' }); r.end(d); }); }); await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 700, height: 500 } })).newPage();
  if (process.env.THREE_JS) await p.route('**/three.min.js', r => r.fulfill({ path: process.env.THREE_JS, contentType: 'text/javascript' }));
  p.on('pageerror', e => console.log('page:', String(e).slice(0, 400))); await p.goto(`http://127.0.0.1:${srv.address().port}/`); await p.waitForFunction(() => typeof UI !== 'undefined' && UI.state === 'menu' && G && !document.getElementById('menu').hidden, null, { timeout: 120000 });
  return { p, close: async () => { await b.close(); srv.close(); } };
};
