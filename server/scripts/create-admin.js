// Bootstrap the platform owner (super_admin). Run once on the server:
//   npm run create-admin -- owner@example.com "Display Name"
// The password is read from the ADMIN_PASSWORD env var (never from argv, to keep it out of shell history).
import { openDb } from '../db.js';
import { hashPassword, passwordProblems } from '../auth.js';

const [email, name = 'Platform Owner'] = process.argv.slice(2);
const pw = process.env.ADMIN_PASSWORD;
if (!email || !pw) {
  console.error('Usage: ADMIN_PASSWORD=... npm run create-admin -- <email> "<name>"');
  process.exit(1);
}
const probs = passwordProblems(pw);
if (probs.length) { console.error('Weak password:', probs.join(', ')); process.exit(1); }
const db = openDb();
if (db.prepare("SELECT 1 FROM users WHERE role='super_admin'").get()) {
  console.error('A super_admin already exists. Ownership transfers must be done deliberately in the database.');
  process.exit(1);
}
db.prepare("INSERT INTO users(email,password_hash,display_name,role) VALUES (?,?,?,'super_admin')").run(email.toLowerCase(), hashPassword(pw), name);
console.log(`Created super_admin ${email}. Sign in and enrol MFA (required for admin access).`);
