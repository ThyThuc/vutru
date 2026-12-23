const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'frontend', 'sw.js'), 'utf8');

function worker(network) {
  const handlers = new Map();
  const stored = new Map();
  const cache = {
    async match(key) { return stored.get(key)?.clone(); },
    async put(key, response) { stored.set(key, response.clone()); },
  };
  vm.runInNewContext(source, {
    self: {
      location: { origin: 'https://game.example' },
      registration: { scope: 'https://game.example/' },
      addEventListener(name, handler) { handlers.set(name, handler); },
      skipWaiting() { return Promise.resolve(); },
    },
    caches: { async open() { return cache; } },
    fetch: network,
    URL,
    AbortController,
    Response,
    setTimeout,
    clearTimeout,
  });
  return {
    stored,
    install() {
      let complete;
      handlers.get('install')({ waitUntil(promise) { complete = promise; } });
      return complete;
    },
    async request(url) {
      let response;
      handlers.get('fetch')({
        request: { method: 'GET', url },
        respondWith(promise) { response = promise; },
      });
      return response && await response;
    },
  };
}

test('offline cache stores one canonical copy despite different URL parameters', async () => {
  const game = worker(async () => new Response('game code', {
    status: 200,
    headers: { 'content-type': 'text/javascript; charset=utf-8' },
  }));
  await game.request('https://game.example/app.js?ref=one');
  await game.request('https://game.example/app.js?ref=two');
  assert.deepEqual([...game.stored.keys()], ['https://game.example/app.js']);
  assert.equal(await game.request('https://other.example/app.js'), undefined);
  assert.equal(await game.request('https://game.example/private.js'), undefined);
});

test('offline cache rejects an invalid asset during installation', async () => {
  const game = worker(async url => new Response('wrong page', {
    status: 200,
    headers: { 'content-type': String(url).endsWith('/app.js') ? 'text/html' :
      String(url).endsWith('.css') ? 'text/css' :
      String(url).endsWith('.jpg') ? 'image/jpeg' :
      String(url).endsWith('.js') ? 'text/javascript' : 'text/html' },
  }));
  await assert.rejects(game.install(), /Invalid offline asset/);
  assert.equal(game.stored.size, 0);
});

test('offline cache keeps valid game code when a response has the wrong content type', async () => {
  let wrongResponse = false;
  const game = worker(async () => new Response(wrongResponse ? '<html>error</html>' : 'game code', {
    status: 200,
    headers: { 'content-type': wrongResponse ? 'text/html' : 'text/javascript' },
  }));
  await game.request('https://game.example/app.js');
  wrongResponse = true;
  const served = await game.request('https://game.example/app.js?retry=1');
  assert.equal(await served.text(), 'game code');
  assert.equal(await game.stored.get('https://game.example/app.js').text(), 'game code');
});

test('offline cache serves a saved asset when the network fails', async () => {
  let failed = false;
  const game = worker(async () => {
    if (failed) throw new Error('offline');
    return new Response('game code', {
      status: 200,
      headers: { 'content-type': 'application/javascript' },
    });
  });
  await game.request('https://game.example/app.js');
  failed = true;
  assert.equal(await (await game.request('https://game.example/app.js')).text(), 'game code');
});
