const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const zlib = require('node:zlib');

const root = path.resolve(__dirname, '..');
const archivePath = path.resolve(root, '..', 'STARFALL-source.enc');
const keyPath = path.join(os.homedir(), '.starfall-source.key');
const magic = Buffer.from('SFVAULT1');
const maxSourceSize = 50 * 1024 * 1024;
const excludedDirectories = new Set(['.git', 'node_modules', 'coverage']);

function validRelativePath(name) {
  return typeof name === 'string' && name.length > 0 &&
    !name.startsWith('/') && !name.includes('\\') && !name.includes('\0') &&
    name.split('/').every(part => part !== '' && part !== '.' && part !== '..');
}

function collectFiles(directory) {
  const files = [];
  let totalSize = 0;
  function visit(folder, relative) {
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      const name = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isSymbolicLink()) throw new Error(`Refusing symbolic link: ${name}`);
      if (entry.isDirectory()) {
        if (!excludedDirectories.has(entry.name)) visit(path.join(folder, entry.name), name);
        continue;
      }
      if (!entry.isFile() || entry.name === '.env' || entry.name.startsWith('.env.') ||
          /\.(?:enc|key|log)$/i.test(entry.name)) continue;
      if (!validRelativePath(name)) throw new Error(`Invalid source path: ${name}`);
      const data = fs.readFileSync(path.join(folder, entry.name));
      totalSize += data.length;
      if (totalSize > maxSourceSize) throw new Error('Source is too large to archive');
      files.push({ path: name, data: data.toString('base64') });
    }
  }
  visit(directory, '');
  files.sort((a, b) => a.path.localeCompare(b.path));
  return files;
}

function seal(files, key) {
  if (!Buffer.isBuffer(key) || key.length !== 32) throw new Error('Expected a 256-bit key');
  const plaintext = Buffer.from(JSON.stringify({ format: 'starfall-source-v1', files }));
  if (plaintext.length > maxSourceSize * 2) throw new Error('Source is too large to archive');
  const nonce = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, nonce);
  cipher.setAAD(magic);
  const body = Buffer.concat([cipher.update(zlib.gzipSync(plaintext)), cipher.final()]);
  return Buffer.concat([magic, nonce, cipher.getAuthTag(), body]);
}

function open(archive, key) {
  if (!Buffer.isBuffer(key) || key.length !== 32) throw new Error('Expected a 256-bit key');
  if (!Buffer.isBuffer(archive) || archive.length < 37 ||
      !archive.subarray(0, 8).equals(magic)) throw new Error('Invalid encrypted archive');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, archive.subarray(8, 20));
  decipher.setAAD(magic);
  decipher.setAuthTag(archive.subarray(20, 36));
  const compressed = Buffer.concat([decipher.update(archive.subarray(36)), decipher.final()]);
  const payload = zlib.gunzipSync(compressed, { maxOutputLength: maxSourceSize * 2 });
  const manifest = JSON.parse(payload.toString('utf8'));
  if (manifest?.format !== 'starfall-source-v1' || !Array.isArray(manifest.files) ||
      manifest.files.length > 1000) throw new Error('Invalid archive manifest');
  const names = new Set();
  for (const file of manifest.files) {
    if (!validRelativePath(file?.path) || names.has(file.path) || typeof file.data !== 'string') {
      throw new Error('Invalid archive entry');
    }
    names.add(file.path);
  }
  return manifest.files;
}

function readKey() {
  const value = fs.readFileSync(keyPath, 'utf8').trim();
  if (!/^[0-9a-f]{64}$/i.test(value)) throw new Error('Invalid key file');
  return Buffer.from(value, 'hex');
}

function main() {
  const command = process.argv[2];
  if (command === 'encrypt') {
    if (fs.existsSync(archivePath) || fs.existsSync(keyPath)) {
      throw new Error('Encrypted archive or key already exists; move the old pair before creating a new one');
    }
    const files = collectFiles(root);
    const key = crypto.randomBytes(32);
    const archive = seal(files, key);
    fs.writeFileSync(keyPath, `${key.toString('hex')}\n`, { flag: 'wx', mode: 0o600 });
    try {
      fs.writeFileSync(archivePath, archive, { flag: 'wx', mode: 0o600 });
    } catch (error) {
      fs.unlinkSync(keyPath);
      throw error;
    }
    console.log(`Encrypted ${files.length} files: ${archivePath}`);
    console.log(`Keep the key separate and private: ${keyPath}`);
  } else if (command === 'verify') {
    const saved = open(fs.readFileSync(archivePath), readKey());
    const current = collectFiles(root);
    if (saved.length !== current.length || saved.some((file, i) =>
      file.path !== current[i].path || file.data !== current[i].data)) {
      throw new Error('Archive decrypts correctly but differs from the current project');
    }
    console.log(`Verified ${saved.length} encrypted source files`);
  } else if (command === 'restore') {
    const target = process.argv[3];
    if (!target) throw new Error('Usage: node tools/source-vault.js restore <new-folder>');
    const destination = path.resolve(target);
    if (fs.existsSync(destination)) throw new Error('Restore folder must not exist');
    const files = open(fs.readFileSync(archivePath), readKey());
    fs.mkdirSync(destination);
    for (const file of files) {
      const fullPath = path.resolve(destination, ...file.path.split('/'));
      if (!fullPath.startsWith(destination + path.sep)) throw new Error('Invalid restore path');
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, Buffer.from(file.data, 'base64'), { flag: 'wx' });
    }
    console.log(`Restored ${files.length} files: ${destination}`);
  } else {
    throw new Error('Usage: node tools/source-vault.js <encrypt|verify|restore> [new-folder]');
  }
}

if (require.main === module) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}

module.exports = { seal, open, collectFiles };
