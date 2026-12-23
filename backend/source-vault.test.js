const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { test } = require('node:test');
const { seal, open } = require('../tools/source-vault');

test('encrypted source can be opened only with the correct key', () => {
  const files = [{ path: 'frontend/app.js', data: Buffer.from('game code').toString('base64') }];
  const key = crypto.randomBytes(32);
  const archive = seal(files, key);
  assert.deepEqual(open(archive, key), files);
  assert.throws(() => open(archive, crypto.randomBytes(32)));

  const altered = Buffer.from(archive);
  altered[altered.length - 1] ^= 1;
  assert.throws(() => open(altered, key));
});
