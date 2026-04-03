/**
 * Database Layer - SQLite via better-sqlite3
 *
 * Using SQLite for simplicity and zero-config setup.
 * Schema is created on first run; the DB file lives at ./data/finance.db
 * In-memory mode is used when NODE_ENV=test.
 */

const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

const DATA_DIR = path.join(__dirname, "../../data");
const DB_PATH =
  process.env.NODE_ENV === "test"
    ? ":memory:"
    : path.join(DATA_DIR, "finance.db");

if (process.env.NODE_ENV !== "test" && !fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent read performance
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

/**
 * Initialize schema
 */
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    email       TEXT UNIQUE NOT NULL,
    password    TEXT NOT NULL,
    role        TEXT NOT NULL CHECK(role IN ('viewer','analyst','admin')),
    status      TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','inactive')),
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS transactions (
    id          TEXT PRIMARY KEY,
    user_id     TEXT NOT NULL,
    amount      REAL NOT NULL CHECK(amount > 0),
    type        TEXT NOT NULL CHECK(type IN ('income','expense')),
    category    TEXT NOT NULL,
    date        TEXT NOT NULL,
    notes       TEXT,
    deleted_at  TEXT,                          -- soft delete
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id)
  );

  CREATE INDEX IF NOT EXISTS idx_tx_user      ON transactions(user_id);
  CREATE INDEX IF NOT EXISTS idx_tx_type      ON transactions(type);
  CREATE INDEX IF NOT EXISTS idx_tx_category  ON transactions(category);
  CREATE INDEX IF NOT EXISTS idx_tx_date      ON transactions(date);
  CREATE INDEX IF NOT EXISTS idx_tx_deleted   ON transactions(deleted_at);
`);

module.exports = db;
