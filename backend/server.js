const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const frontendDir = path.resolve(__dirname, '..', 'frontend');

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function handleRequest(request, response) {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.setHeader('Cache-Control', 'no-cache');
  response.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'");

  const reply = (status, text) => {
    response.writeHead(status, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end(request.method === 'HEAD' ? undefined : text);
  };

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.setHeader('Allow', 'GET, HEAD');
    reply(405, 'Method Not Allowed');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch {
    reply(400, 'Bad Request');
    return;
  }

  if (pathname.includes('\0') || pathname.includes('\\')) {
    reply(400, 'Bad Request');
    return;
  }

  if (pathname === '/healthz') {
    const body = JSON.stringify({ status: 'ok' });
    response.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': Buffer.byteLength(body),
      'Cache-Control': 'no-store',
    });
    response.end(request.method === 'HEAD' ? undefined : body);
    return;
  }

  const filePath = path.resolve(frontendDir, `.${pathname === '/' ? '/index.html' : pathname}`);
  const relativePath = path.relative(frontendDir, filePath);
  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    reply(403, 'Forbidden');
    return;
  }

  fs.stat(filePath, (error, stat) => {
    if (error) {
      reply(error.code === 'ENOENT' || error.code === 'ENOTDIR' ? 404 : 500, 'File unavailable');
      return;
    }
    if (!stat.isFile()) {
      reply(404, 'Not Found');
      return;
    }

    response.setHeader('Content-Type', contentTypes[path.extname(filePath)] || 'application/octet-stream');
    response.setHeader('Content-Length', stat.size);
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (response.headersSent) response.destroy();
      else {
        response.removeHeader('Content-Length');
        reply(500, 'File unavailable');
      }
    });
    response.on('close', () => stream.destroy());
    stream.pipe(response);
  });
}

function createServer() {
  return http.createServer(handleRequest);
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
