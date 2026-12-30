// Uso: node tools/render/render.cjs chars|env [--preview carpeta] [ids...]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..'), OUT = path.join(ROOT, 'src/assets');
const KAYKIT = path.resolve(process.env.KAYKIT_DIR || path.join(ROOT, '../kaykit-game-assets'));
if (!fs.existsSync(KAYKIT)) { console.error('No encuentro los modelos KayKit en ' + KAYKIT + ' (define KAYKIT_DIR; ver README)'); process.exit(1); }
const TYPES = { '.js': 'text/javascript', '.html': 'text/html', '.glb': 'model/gltf-binary', '.gltf': 'model/gltf+json', '.png': 'image/png', '.bin': 'application/octet-stream' };
const server = http.createServer((q, r) => {
  const url = decodeURIComponent(q.url.split('?')[0]), kk = url.startsWith('/kaykit/');
  const base = kk ? KAYKIT : ROOT, f = path.join(base, kk ? url.slice(8) : url);
  if (!f.startsWith(base + path.sep) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const save = (dir, name, url) => fs.writeFileSync(path.join(dir, name + '.' + url.slice(11, url.indexOf(';')).replace('jpeg', 'jpg')), Buffer.from(url.split(',')[1], 'base64'));
server.listen(0, async () => {
  const args = process.argv.slice(2), kind = args.shift();
  const pi = args.indexOf('--preview'), preview = pi >= 0 ? args.splice(pi, 2)[1] : null;
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage();
  p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
  await p.goto(`http://127.0.0.1:${server.address().port}/tools/render/${kind === 'env' ? 'env.html' : 'index.html'}`);
  await p.waitForFunction(() => window.ready, null, { timeout: 60000 });
  const ids = args.length ? args : await p.evaluate(() => window.IDS);
  const metaFile = path.join(OUT, kind + '.json');
  const meta = fs.existsSync(metaFile) ? JSON.parse(fs.readFileSync(metaFile)) : {};
  for (const id of ids) {
    const t = Date.now();
    if (preview) {
      const r = await p.evaluate(([id]) => window.renderChar ? window.renderChar(id, [['walk', 0.1], ['atk', 0.55], ['die', 0.9]]) : window.renderEnv(id), [id]);
      save(preview, id, r.url);
    } else {
      const r = await p.evaluate(([id]) => window.renderChar ? window.renderChar(id) : window.renderEnv(id), [id]);
      save(OUT, id, r.url); meta[id] = r.meta;
      fs.writeFileSync(metaFile, JSON.stringify(meta, null, 1));
    }
    console.log(id, ((Date.now() - t) / 1000).toFixed(1) + 's');
  }
  await b.close(); server.close();
});
