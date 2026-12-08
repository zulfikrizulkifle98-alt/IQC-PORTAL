
import crypto from 'node:crypto';
import { loadConfig } from './src/config.js';
import { openDb, makeRepo } from './src/db.js';
import { hashPassword } from './src/auth.js';

const config = loadConfig();
const db = openDb(config.dbPath);
const repo = makeRepo(db);

try {
  const admin = repo.users.byName(config.adminUser);

  if (!admin || admin.role !== 'admin') {
    throw new Error(`Admin account "${config.adminUser}" was not found.`);
  }

  const password = crypto.randomBytes(12).toString('base64url');

  repo.users.update(admin.id, {
    pass_hash: hashPassword(password)
  });

  console.log('\n================================');
  console.log(' IQC PORTAL - ADMIN PASSWORD RESET');
  console.log('================================');
  console.log(`Username: ${admin.username}`);
  console.log(`New password: ${password}`);
  console.log('================================');
  console.log('Please save your new password securely.\n');

} catch (error) {
  console.error('Password reset failed:', error.message);
  process.exitCode = 1;
} finally {
  db.close();
}
