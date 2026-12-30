// Serves public/ the way a website would. folder: where on the website it is, such as '/learn-and-play'.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../public', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };

// before(request, response) may answer first, by returning true. change(path, body) may change a file. wait() is how many ms each file takes.
export function serve(port, { folder = '', before = () => false, change = (path, body) => body, wait = () => 0 } = {}) {
  const server = createServer(async (request, response) => {
    if (before(request, response)) return;
    let path = normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname));
    if (!path.startsWith(`${folder}/`)) return response.writeHead(404).end('Not found');
    path = path.slice(folder.length);
    if (path === '/') path = '/index.html';
    try {
      const body = change(path, await readFile(root + path));
      if (wait()) await new Promise((r) => { setTimeout(r, wait()); });
      response.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' }).end(body);
    } catch { response.writeHead(404).end('Not found'); }
  });
  return new Promise((resolve) => { server.listen(port, '127.0.0.1', () => resolve(server)); });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await serve(8082);
  console.log('http://localhost:8082');
}
