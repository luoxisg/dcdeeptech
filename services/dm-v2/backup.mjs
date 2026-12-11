import { chmod, lstat } from 'node:fs/promises';
import { isAbsolute, resolve, sep } from 'node:path';
import { backup, DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const [source, output] = process.argv.slice(2);
for (const path of [source, output]) {
  if (!path || !isAbsolute(path) || resolve(path).startsWith(root) || resolve(path) === root.slice(0,-1)) {
    throw new Error('Supply absolute database and backup paths outside the checkout.');
  }
}
if (resolve(source) === resolve(output)) throw new Error('Backup path must differ from source.');
await lstat(output).then(() => { throw new Error('Backup target already exists.'); }, error => {
  if (error.code !== 'ENOENT') throw error;
});
process.umask(0o077);
const database = new DatabaseSync(source, { readOnly:true });
try {
  await backup(database, output);
  await chmod(output, 0o600);
} finally {
  database.close();
}
const snapshot = new DatabaseSync(output, { readOnly:true });
try {
  if (snapshot.prepare('PRAGMA quick_check').get().quick_check !== 'ok') throw new Error('Backup integrity check failed.');
  console.log('SQLite backup integrity verified.');
} finally {
  snapshot.close();
}
