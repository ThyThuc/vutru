const assert = require('node:assert/strict');
const { before, after, test } = require('node:test');
const { createServer } = require('./server');

let server;
let baseUrl;

before(async () => {
  server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
});

test('Render health check responds to GET and HEAD', async () => {
  const response = await fetch(`${baseUrl}/healthz`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'ok' });
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const head = await fetch(`${baseUrl}/healthz`, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
});

test('serves the game and every linked local stylesheet and script', async () => {
  const response = await fetch(baseUrl);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /^text\/html/);
  const html = await response.text();
  assert.ok(html.includes('id="gameCanvas"'));
  const assets = [...html.matchAll(/(?:href|src)="\.\/([^"]+)"/g)]
    .map(match => match[1]);
  assert.ok(assets.length >= 5);
  for (const asset of assets) {
    const resource = await fetch(`${baseUrl}/${asset}`);
    assert.equal(resource.status, 200, asset);
    assert.match(resource.headers.get('content-type'), asset.endsWith('.css') ? /^text\/css/ : /^text\/javascript/);
    assert.ok((await resource.text()).length > 0, asset);
  }
  assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(response.headers.get('cache-control'), 'no-cache');
});

test('HEAD returns metadata without sending the page body', async () => {
  const response = await fetch(baseUrl, { method: 'HEAD' });
  assert.equal(response.status, 200);
  assert.ok(Number(response.headers.get('content-length')) > 0);
  assert.equal(await response.text(), '');
});

test('serves images loaded by the renderer after the game starts', async () => {
  const response = await fetch(`${baseUrl}/renderer.js`);
  assert.equal(response.status, 200);
  const renderer = await response.text();
  const images = [...renderer.matchAll(/\.src\s*=\s*['"]\.\/([^'"]+)['"]/g)]
    .map(match => match[1]);
  assert.ok(images.length > 0, 'renderer should include the local space background');
  for (const image of images) {
    const resource = await fetch(`${baseUrl}/${image}`);
    assert.equal(resource.status, 200, image);
    assert.match(resource.headers.get('content-type'), /^image\//, image);
    const data = await resource.arrayBuffer();
    assert.ok(data.byteLength > 0, image);
    assert.equal(Number(resource.headers.get('content-length')), data.byteLength, image);
  }
});

test('unknown files and unsupported methods return useful status codes', async () => {
  assert.equal((await fetch(`${baseUrl}/does-not-exist.js`)).status, 404);
  const response = await fetch(baseUrl, { method: 'POST' });
  assert.equal(response.status, 405);
  assert.equal(response.headers.get('allow'), 'GET, HEAD');
});

test('malformed paths do not crash the service or expose files outside frontend', async () => {
  for (const route of ['/%00', '/%E0%A4%A', '/..%5cpackage.json', '/..%2fpackage.json', '/package.json', '/server.js']) {
    const response = await fetch(`${baseUrl}${route}`);
    assert.ok([400, 403, 404].includes(response.status), `${route}: ${response.status}`);
  }
  assert.equal((await fetch(`${baseUrl}/healthz`)).status, 200);
});
