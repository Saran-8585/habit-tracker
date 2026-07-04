const initSqlJs = require('sql.js');
const path = require('path');
const fs = require('fs');

let db = null;
let dbPath = null;

async function connectDB() {
  const SQL = await initSqlJs();
  dbPath = process.env.DATABASE_PATH || path.join(__dirname, '..', 'data', 'habit_tracker.db');
  const dbDir = path.dirname(dbPath);

  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run('PRAGMA journal_mode = WAL');
  db.run('PRAGMA foreign_keys = ON');

  createTables();
  saveDatabase();

  console.log(`SQLite connected: ${dbPath}`);
  return db;
}

function createTables() {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      has_onboarded INTEGER DEFAULT 0,
      week_starts_on TEXT DEFAULT 'Monday',
      theme_preference TEXT DEFAULT 'light',
      default_reminder_time TEXT DEFAULT '09:00',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS habits (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      icon TEXT DEFAULT 'Dumbbell',
      category TEXT DEFAULT 'Health',
      description TEXT DEFAULT '',
      frequency_type TEXT DEFAULT 'daily',
      frequency_days TEXT DEFAULT '[]',
      frequency_count INTEGER,
      custom_interval INTEGER,
      time_of_day TEXT DEFAULT 'Anytime',
      target_value REAL,
      target_unit TEXT DEFAULT '',
      color_theme TEXT DEFAULT '#0d9488',
      start_date TEXT NOT NULL,
      reminder_enabled INTEGER DEFAULT 0,
      reminder_time TEXT DEFAULT '09:00',
      is_archived INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS habit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      habit_id INTEGER NOT NULL,
      log_date TEXT NOT NULL,
      is_completed INTEGER DEFAULT 1,
      progress_value REAL,
      note TEXT DEFAULT '',
      logged_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE,
      UNIQUE(habit_id, log_date)
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS streaks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      habit_id INTEGER NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      length INTEGER NOT NULL,
      is_current INTEGER DEFAULT 0,
      FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS reminders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      habit_id INTEGER NOT NULL,
      reminder_time TEXT NOT NULL,
      is_active INTEGER DEFAULT 1,
      days_active TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (habit_id) REFERENCES habits(id) ON DELETE CASCADE
    )
  `);
}

function saveDatabase() {
  if (db && dbPath) {
    try {
      const data = db.export();
      fs.writeFileSync(dbPath, Buffer.from(data));
    } catch (e) {
      console.error('Failed to save database:', e.message);
    }
  }
}

function getDb() {
  if (!db) throw new Error('Database not initialized');
  return db;
}

function queryAll(sql, params = []) {
  const d = getDb();
  if (params.length === 0) {
    const result = d.exec(sql);
    if (result.length === 0) return [];
    return result[0].values.map(row => {
      const obj = {};
      result[0].columns.forEach((col, i) => { obj[col] = row[i]; });
      return obj;
    });
  }
  const stmt = d.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function run(sql, params = []) {
  const d = getDb();
  d.run(sql, params);
  return { changes: d.getRowsModified() };
}

function lastInsertId() {
  return getDb().exec('SELECT last_insert_rowid() as id')[0].values[0][0];
}

module.exports = { connectDB, saveDatabase, getDb, queryAll, queryOne, run, lastInsertId };
