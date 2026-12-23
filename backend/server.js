const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');

const frontendDir = path.resolve(__dirname, '..', 'frontend');
const publicFiles = new Map([
  ['/index.html', 'text/html; charset=utf-8'],
  ['/style.css', 'text/css; charset=utf-8'],
  ['/responsive.css', 'text/css; charset=utf-8'],
  ['/device.js', 'text/javascript; charset=utf-8'],
  ['/aliens.js', 'text/javascript; charset=utf-8'],
  ['/renderer.js', 'text/javascript; charset=utf-8'],
  ['/app.js', 'text/javascript; charset=utf-8'],
  ['/offline.js', 'text/javascript; charset=utf-8'],
  ['/sw.js', 'text/javascript; charset=utf-8'],
  ['/assets/orion-nebula.jpg', 'image/jpeg'],
]);

function loadPublicFiles() {
  const root = fs.realpathSync(frontendDir);
  const files = new Map();
  for (const [route, contentType] of publicFiles) {
    const filePath = path.join(frontendDir, route.slice(1));
    const realPath = fs.realpathSync(filePath);
    if (fs.lstatSync(filePath).isSymbolicLink() ||
        !realPath.startsWith(root + path.sep)) {
      throw new Error(`Invalid public file: ${route}`);
    }
    const body = fs.readFileSync(realPath);
    files.set(route, {
      body,
      contentType,
      etag: `"${createHash('sha256').update(body).digest('hex')}"`,
    });
  }
  return files;
}

function createServer() {
  const files = loadPublicFiles();

  return http.createServer({
    maxHeaderSize: 8192,
    // Keep idle proxy connections open longer than Render's edge expects.
    keepAliveTimeout: 120_000,
    headersTimeout: 30_000,
    requestTimeout: 60_000,
  }, (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('X-Frame-Options', 'DENY');
    response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    response.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    response.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
    response.setHeader('Content-Security-Policy',
      "default-src 'none'; script-src 'self'; worker-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; require-trusted-types-for 'script'; trusted-types sw-url");
    if (process.env.RENDER === 'true') {
      response.setHeader('Strict-Transport-Security', 'max-age=31536000');
    }

    const reply = (status, body) => {
      response.writeHead(status, {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      response.end(request.method === 'HEAD' ? undefined : body);
    };

    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.setHeader('Allow', 'GET, HEAD');
      reply(405, 'Method Not Allowed');
      return;
    }

    if (typeof request.url !== 'string' || request.url.length > 2048 ||
        !request.url.startsWith('/') || request.url.startsWith('//') ||
        request.headers['transfer-encoding'] || Number(request.headers['content-length'] || 0) > 0) {
      reply(400, 'Bad Request');
      return;
    }

    let pathname;
    try {
      pathname = decodeURIComponent(request.url.split(/[?#]/, 1)[0]);
    } catch {
      reply(400, 'Bad Request');
      return;
    }
    if (pathname.includes('\0') || pathname.includes('\\')) {
      reply(400, 'Bad Request');
      return;
    }

    if (pathname === '/healthz') {
      const body = Buffer.from('{"status":"ok"}');
      response.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': body.length,
        'Cache-Control': 'no-store',
      });
      response.end(request.method === 'HEAD' ? undefined : body);
      return;
    }

    const file = files.get(pathname === '/' ? '/index.html' : pathname);
    if (!file) {
      reply(404, 'Not Found');
      return;
    }

    response.setHeader('Content-Type', file.contentType);
    response.setHeader('Cache-Control', pathname.startsWith('/assets/') ? 'public, max-age=86400' : 'no-cache');
    response.setHeader('ETag', file.etag);
    if (request.headers['if-none-match']?.split(',').some(value => value.trim() === file.etag)) {
      response.writeHead(304);
      response.end();
      return;
    }
    response.setHeader('Content-Length', file.body.length);
    response.writeHead(200);
    response.end(request.method === 'HEAD' ? undefined : file.body);
  }).setTimeout(30_000, socket => socket.destroy());
}

if (require.main === module) {
  const port = process.env.PORT === undefined ? 3000 : Number(process.env.PORT);
  if (!Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error('PORT phải là số nguyên từ 0 đến 65535.');
  }
  const server = createServer();
  server.on('error', error => {
    console.error(`Không khởi động được server: ${error.code}`);
    process.exitCode = 1;
  });
  server.listen(port, '0.0.0.0', () => {
    console.log(`Website đang chạy tại http://localhost:${server.address().port}`);
  });
  const shutdown = () => {
    server.close(() => process.exit(0));
    setTimeout(() => { server.closeAllConnections(); process.exit(1); }, 10000).unref();
  };
  process.once('SIGTERM', shutdown);
  process.once('SIGINT', shutdown);
}

module.exports = { createServer };
