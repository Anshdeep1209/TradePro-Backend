const Database = require('better-sqlite3');
const path     = require('path');
const db       = new Database(path.join(__dirname, '../tradepro.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    balance REAL DEFAULT 100000,
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT,
    symbol TEXT NOT NULL,
    market TEXT NOT NULL,
    type TEXT NOT NULL,
    side TEXT NOT NULL,
    quantity REAL NOT NULL,
    price REAL NOT NULL,
    total REAL NOT NULL,
    status TEXT DEFAULT 'completed',
    created_at TEXT DEFAULT (datetime('now'))
  );
  CREATE TABLE IF NOT EXISTS portfolio (
    id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
    user_id TEXT,
    symbol TEXT NOT NULL,
    market TEXT NOT NULL,
    quantity REAL NOT NULL,
    avg_buy_price REAL NOT NULL,
    updated_at TEXT DEFAULT (datetime('now')),
    UNIQUE(user_id, symbol)
  );
`);

console.log('SQLite database ready');

const query = async (sql, params = []) => {
  try {
    const clean = sql.trim().toUpperCase();
    if (clean.startsWith('SELECT')) {
      const rows = db.prepare(sql).all(...params);
      return { rows, rowCount: rows.length };
    } else if (clean.startsWith('INSERT') && sql.toLowerCase().includes('returning')) {
      const cleanSql = sql.replace(/RETURNING\s+\*/i, '').trim().replace(/,\s*$/, '');
      db.prepare(cleanSql).run(...params);
      const table  = sql.match(/INTO\s+(\w+)/i)?.[1];
      const email  = params[1] || params[0];
      let row;
      if (table === 'users') {
        row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
      } else {
        row = db.prepare(`SELECT * FROM ${table} ORDER BY rowid DESC LIMIT 1`).get();
      }
      return { rows: row ? [row] : [], rowCount: 1 };
    } else {
      const result = db.prepare(sql).run(...params);
      return { rows: [], rowCount: result.changes };
    }
  } catch (e) {
    console.error('DB Error:', e.message, '\nSQL:', sql);
    throw e;
  }
};

const connect = async () => ({
  query,
  release: () => {},
});

module.exports = { query, connect };
