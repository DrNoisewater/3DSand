// npm run web: opens the web folder at http://localhost:8080 for trying it in a browser.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const web = path.resolve(import.meta.dirname, '../web');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const port = +process.env.PORT || 8080;
http
  .createServer((q, r) => {
    const p = path.join(web, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    if (!p.startsWith(web + path.sep) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) {
      r.writeHead(404).end('Not found');
      return;
    }
    r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(p).pipe(r);
  })
  .listen(port, '127.0.0.1', () => console.log('http://localhost:' + port));
