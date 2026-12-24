// Grandstreet authoritative server (no dependencies): serves dist/ + /api/rooms + WebSocket at /ws.
// Usage: node server/serve.mjs [port] [--lan]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { acceptWebSocket } from './ws.mjs';
import { Lobby } from '../shared/rooms.js';

const serverDir = resolve(fileURLToPath(new URL('.', import.meta.url)));
const distDir = resolve(serverDir, '..', 'dist');
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

const SECURITY = JSON.parse(readFileSync(new URL('./security-headers.json', import.meta.url), 'utf8'));
// Relax connect-src to allow same-origin ws/wss/http calls for API & WebSocket.
const HEADERS = {
  ...SECURITY,
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; img-src 'self' data: blob:; font-src 'self' data: https://fonts.gstatic.com; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'self'",
};

const MAX_SOCKETS = 1000;
const MAX_PER_IP = 16;

function isAllowedOrigin(origin, hostHeader) {
  if (!origin) return true;
  try {
    const u = new URL(origin);
    if (u.host === hostHeader) return true;
    // Allow local Vite dev server proxy in development
    const isDevLocal =
      (u.hostname === 'localhost' || u.hostname === '127.0.0.1') &&
      (hostHeader?.startsWith('localhost:') || hostHeader?.startsWith('127.0.0.1:'));
    return isDevLocal;
  } catch {
    return false;
  }
}

export function startServer({ port = 3001, host = '127.0.0.1', staticDir = distDir } = {}) {
  const lobby = new Lobby();
  const perIp = new Map();
  let sockets = 0;

  const server = createServer(async (req, res) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD', ...HEADERS }).end();
      return;
    }
    let path;
    try {
      path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    } catch {
      res.writeHead(400, HEADERS).end('Bad request');
      return;
    }
    if (path.includes('\0')) {
      res.writeHead(400, HEADERS).end('Bad request');
      return;
    }

    if (path === '/healthz') {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(req.method === 'HEAD' ? undefined : 'ok');
      return;
    }

    // Real public room listing for AllRoomsModal
    if (path === '/api/rooms') {
      const body = JSON.stringify({ rooms: lobby.listPublicRooms() });
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        ...HEADERS,
      });
      res.end(req.method === 'HEAD' ? undefined : body);
      return;
    }

    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(staticDir, path));
    if (!file.startsWith(staticDir + sep)) {
      res.writeHead(404, HEADERS).end('Not found');
      return;
    }
    try {
      const body = await readFile(file);
      res.writeHead(200, {
        'Content-Type': types[extname(file)] || 'application/octet-stream',
        'Cache-Control': extname(file) === '.html' ? 'no-store' : 'public, max-age=3600',
        ...HEADERS,
      });
      res.end(req.method === 'HEAD' ? undefined : body);
    } catch {
      // SPA fallback to dist/index.html for unknown paths without file extensions
      if (!extname(path)) {
        try {
          const indexHtml = await readFile(join(staticDir, 'index.html'));
          res.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
            ...HEADERS,
          });
          res.end(req.method === 'HEAD' ? undefined : indexHtml);
          return;
        } catch {
          // dist/index.html not built yet
        }
      }
      res.writeHead(404, { 'Content-Type': 'text/plain', ...HEADERS }).end('Not found');
    }
  });

  server.on('upgrade', (req, socket) => {
    let path = '';
    try {
      path = new URL(req.url, 'http://localhost').pathname;
    } catch {
      /* malformed */
    }
    const ip = socket.remoteAddress || '?';
    if (
      path !== '/ws' ||
      !isAllowedOrigin(req.headers.origin, req.headers.host) ||
      sockets >= MAX_SOCKETS ||
      (perIp.get(ip) || 0) >= MAX_PER_IP
    ) {
      socket.end('HTTP/1.1 403 Forbidden\r\n\r\n');
      return;
    }
    const conn = acceptWebSocket(req, socket);
    if (!conn) return;
    sockets += 1;
    perIp.set(ip, (perIp.get(ip) || 0) + 1);
    socket.once('close', () => {
      sockets -= 1;
      const n = (perIp.get(ip) || 1) - 1;
      if (n > 0) perIp.set(ip, n);
      else perIp.delete(ip);
    });
    lobby.connect(conn);
  });

  server.on('close', () => lobby.close());
  return new Promise((ok) => server.listen(port, host, () => ok(server)));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const port = Number(args.find((a) => /^\d+$/.test(a)) || process.env.PORT || 3001);
  const host = args.includes('--lan')
    ? '0.0.0.0'
    : process.env.HOST || (process.env.PORT ? '0.0.0.0' : '127.0.0.1');
  startServer({ port, host }).then(() => {
    console.log(`Grandstreet server running at http://${host === '0.0.0.0' ? 'localhost' : host}:${port}/`);
    console.log(`WebSocket endpoint: ws://${host === '0.0.0.0' ? 'localhost' : host}:${port}/ws`);
    if (host === '0.0.0.0') {
      console.log("Online rooms are reachable from other devices on your network (use this computer's IP address).");
    }
  });
}
