// Servidor local minúsculo: serve o jogo que vem dentro da app, para funcionar sem internet.
const http = require('http'), fs = require('fs'), path = require('path');
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.bin': 'application/octet-stream',
  '.gz': 'application/octet-stream', '.col': 'application/octet-stream', '.glb': 'model/gltf-binary', '.ttf': 'font/ttf', '.woff2': 'font/woff2',
};
function start(root) {
  return new Promise(resolve => {
    const server = http.createServer((req, res) => {
      try {
        let p = decodeURIComponent(req.url.split('?')[0]);
        if (p === '/' || p === '') p = '/index.html';
        const file = path.join(root, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
        if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
        fs.stat(file, (err, st) => {
          if (err || !st.isFile()) { res.writeHead(404); return res.end('404'); }
          const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
          const range = req.headers.range && /bytes=(\d+)-(\d*)/.exec(req.headers.range);
          if (range) {   // suporte a Range: o jogo usa-o para retomar downloads
            const s = +range[1], e = range[2] ? +range[2] : st.size - 1;
            res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${s}-${e}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': e - s + 1 });
            fs.createReadStream(file, { start: s, end: e }).pipe(res);
          } else {
            res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes' });
            fs.createReadStream(file).pipe(res);
          }
        });
      } catch (e) { res.writeHead(500); res.end(); }
    });
    server.listen(0, '127.0.0.1', () => resolve('http://127.0.0.1:' + server.address().port));
  });
}
module.exports = { start };
