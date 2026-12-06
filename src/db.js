const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const DEFAULT_DB_PATH = path.join(__dirname, '..', 'data', 'internships.db');

function convertPlaceholders(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

async function createDatabase(dbPath = process.env.DB_PATH || DEFAULT_DB_PATH) {
  if (process.env.DATABASE_URL && dbPath === (process.env.DB_PATH || DEFAULT_DB_PATH)) {
    const { Pool } = require('pg');
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false },
    });

    const schemaSql = fs.readFileSync(
      path.join(__dirname, '..', 'db', 'schema.pg.sql'),
      'utf8'
    );
    await pool.query(schemaSql);

    return {
      driver: 'postgres',
      async query(sql, params = []) {
        const pgSql = convertPlaceholders(sql);
        const result = await pool.query(pgSql, params);
        return {
          rows: result.rows,
          rowCount: result.rowCount,
        };
      },
      async close() {
        await pool.end();
      },
    };
  }

  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const sqlite = new Database(dbPath);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');

  const schemaSql = fs.readFileSync(
    path.join(__dirname, '..', 'db', 'schema.sql'),
    'utf8'
  );
  sqlite.exec(schemaSql);

  return {
    driver: 'sqlite',
    async query(sql, params = []) {
      const trimmed = sql.trim().toUpperCase();
      const stmt = sqlite.prepare(sql);
      if (trimmed.startsWith('SELECT') || trimmed.includes('RETURNING')) {
        const rows = stmt.all(...params);
        return { rows, rowCount: rows.length };
      }
      const info = stmt.run(...params);
      return {
        rows: [],
        rowCount: info.changes,
        lastInsertRowid: info.lastInsertRowid,
      };
    },
    async close() {
      sqlite.close();
    },
  };
}

module.exports = { createDatabase, DEFAULT_DB_PATH };
