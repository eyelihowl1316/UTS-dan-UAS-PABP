const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

const configuredPath = process.env.SQLITE_DB_PATH;
const dbPath = configuredPath
  ? path.resolve(process.cwd(), configuredPath)
  : path.resolve(__dirname, '../../database.sqlite');
const initSqlPath = path.resolve(__dirname, '../sql_scripts/init.sql');

if (!fs.existsSync(initSqlPath)) {
  throw new Error(`File inisialisasi SQLite tidak ditemukan: ${initSqlPath}`);
}

const initSQL = fs.readFileSync(initSqlPath, 'utf8');
const db = new sqlite3.Database(dbPath, (error) => {
  if (error) {
    console.error('Gagal membuka SQLite:', error.message);
    process.exit(1);
  }
  console.log('Terhubung ke SQLite:', dbPath);
});

const ensureColumn = (table, column, definition) => new Promise((resolve, reject) => {
  db.all(`PRAGMA table_info(${table})`, [], (error, rows) => {
    if (error) return reject(error);
    if (rows.some(row => row.name === column)) return resolve();
    db.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`, err => err ? reject(err) : resolve());
  });
});
const initializeDatabase = async () => {
  await new Promise((resolve, reject) => db.exec(`PRAGMA foreign_keys = ON;\n${initSQL}`, error => error ? reject(error) : resolve()));
  await ensureColumn('users', 'phone', "TEXT NOT NULL DEFAULT ''");
  await ensureColumn('bookings', 'payment_method', "TEXT NOT NULL DEFAULT 'Transfer Bank'");
  await ensureColumn('bookings', 'expires_at', "TEXT");
  await ensureColumn('bookings', 'refund_status', "TEXT");
  await ensureColumn('bookings', 'refund_amount', "INTEGER NOT NULL DEFAULT 0");
  await ensureColumn('bookings', 'payment_expired', "INTEGER NOT NULL DEFAULT 0");
  await ensureColumn('bookings', 'refund_requested_at', "TEXT");
  await ensureColumn('bookings', 'refund_completed_at', "TEXT");
  await ensureColumn('payments', 'proof_uri', "TEXT");
  await ensureColumn('payments', 'expires_at', "TEXT");
  await ensureColumn('payments', 'rejection_reason', "TEXT");
  await ensureColumn('payments', 'bank_account_id', "INTEGER");
  await new Promise((resolve, reject) => db.run(`CREATE TABLE IF NOT EXISTS bank_accounts (id INTEGER PRIMARY KEY AUTOINCREMENT, bank_name TEXT NOT NULL, account_number TEXT NOT NULL, account_holder TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1)`, err => err ? reject(err) : resolve()));
};

module.exports = { db, dbPath, initializeDatabase };

