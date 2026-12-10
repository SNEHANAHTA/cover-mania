// One-off CLI to promote a user to admin. Usage: node make-admin.js user@example.com
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

dotenv.config();

const email = process.argv[2];
if (!email) {
  console.error('Usage: node make-admin.js <email>');
  process.exit(1);
}

const conn = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  database: process.env.DB_NAME || 'covermania',
});

const [result] = await conn.query('UPDATE users SET is_admin = 1 WHERE email = ?', [email]);
if (result.affectedRows === 0) {
  console.error(`No user found with email ${email}`);
} else {
  console.log(`${email} is now an admin. They'll need to log in again for it to take effect.`);
}

await conn.end();
