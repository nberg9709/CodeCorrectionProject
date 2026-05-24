const path = require('path');
const fs = require('fs');
const sqlite3 = require('sqlite3').verbose();
const DB_PATH = path.join(__dirname, '..', 'data', 'app.sqlite');

if (!fs.existsSync(path.dirname(DB_PATH))) {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
}

const db = new sqlite3.Database(DB_PATH);

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS folders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE,
      position INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.all(`PRAGMA table_info(folders)`, (err, rows) => {
    if (err) throw err;

    const hasPosition = rows.some(column => column.name === 'position');
    if (!hasPosition) {
      db.run(`ALTER TABLE folders ADD COLUMN position INTEGER DEFAULT 0`, alterErr => {
        if (alterErr) throw alterErr;
        db.run(`UPDATE folders SET position = id WHERE position IS NULL`);
      });
    } else {
      db.run(`UPDATE folders SET position = id WHERE position IS NULL`);
    }
  });

  db.run(`
    CREATE TABLE IF NOT EXISTS uploaded_files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      original_name TEXT,
      saved_name TEXT,
      type TEXT,
      size INTEGER,
      uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      folder TEXT,
      description TEXT
    )
  `);

  db.run(`
    INSERT OR IGNORE INTO folders (name) VALUES ('Unsorted')
  `);
});

function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve(this);
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) return reject(err);
      resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) return reject(err);
      resolve(rows);
    });
  });
}

module.exports = { run, get, all };
