const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const DEFAULT_DB_PATH = path.join(__dirname, '..', 'data', 'internships.db');

function convertPlaceholders(sql) {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

function logQuery(sql, startedAt, result, error) {
  if (process.env.NODE_ENV === 'test' || process.env.NODE_ENV === 'production') return;

  const operation = sql.trim().match(/^(SELECT|INSERT|UPDATE|DELETE)\b/i);
  const table = sql.match(/\b(?:FROM|INTO|UPDATE)\s+([A-Za-z_][A-Za-z0-9_]*)/i);
  const label = [operation ? operation[1].toUpperCase() : 'QUERY', table && table[1]]
    .filter(Boolean)
    .join(' ');
  const duration = Date.now() - startedAt;

  if (error) {
    console.error(`[db] ${label} failed (${duration}ms, code=${error.code || error.name || 'unknown'})`);
  } else {
    console.info(`[db] ${label} succeeded (${duration}ms, rows=${result.rowCount})`);
  }
}

async function createDatabase(dbPath = process.env.DB_PATH || DEFAULT_DB_PATH) {
  if (process.env.DATABASE_URL && dbPath === (process.env.DB_PATH || DEFAULT_DB_PATH)) {
    const { Pool } = require('pg');
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false },
    });

    try {
      const schemaSql = fs.readFileSync(
        path.join(__dirname, '..', 'db', 'schema.pg.sql'),
        'utf8'
      );
      await pool.query(schemaSql);
      const { rows } = await pool.query('SELECT current_database() AS database_name');
      if (process.env.NODE_ENV !== 'test') {
        console.info(`[db] connected driver=postgres database=${rows[0].database_name}`);
      }
    } catch (error) {
      await pool.end();
      throw error;
    }

    return {
      driver: 'postgres',
      async query(sql, params = []) {
        const startedAt = Date.now();
        try {
          const result = await pool.query(convertPlaceholders(sql), params);
          const queryResult = { rows: result.rows, rowCount: result.rowCount };
          logQuery(sql, startedAt, queryResult);
          return queryResult;
        } catch (error) {
          logQuery(sql, startedAt, null, error);
          throw error;
        }
      },
      async close() {
        await pool.end();
      },
    };
  }

  if (process.env.TURSO_DATABASE_URL) {
    const { createClient } = require('@libsql/client');
    const client = createClient({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });

    const schemaSql = fs.readFileSync(
      path.join(__dirname, '..', 'db', 'schema.sql'),
      'utf8'
    );
    await client.executeMultiple(schemaSql);
    if (process.env.NODE_ENV !== 'test') {
      console.info('[db] connected driver=turso');
    }

    return {
      driver: 'turso',
      async query(sql, params = []) {
        const startedAt = Date.now();
        try {
          const result = await client.execute({ sql, args: params });
          const queryResult = {
            rows: result.rows,
            rowCount: result.rowsAffected,
            lastInsertRowid: result.lastInsertRowid,
          };
          logQuery(sql, startedAt, queryResult);
          return queryResult;
        } catch (error) {
          logQuery(sql, startedAt, null, error);
          throw error;
        }
      },
      async close() {
        client.close();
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
  if (process.env.NODE_ENV !== 'test') {
    console.info(`[db] connected driver=sqlite path=${dbPath}`);
  }

  return {
    driver: 'sqlite',
    async query(sql, params = []) {
      const startedAt = Date.now();
      try {
        const trimmed = sql.trim().toUpperCase();
        const stmt = sqlite.prepare(sql);
        let queryResult;
        if (trimmed.startsWith('SELECT') || trimmed.includes('RETURNING')) {
          const rows = stmt.all(...params);
          queryResult = { rows, rowCount: rows.length };
        } else {
          const info = stmt.run(...params);
          queryResult = {
            rows: [],
            rowCount: info.changes,
            lastInsertRowid: info.lastInsertRowid,
          };
        }
        logQuery(sql, startedAt, queryResult);
        return queryResult;
      } catch (error) {
        logQuery(sql, startedAt, null, error);
        throw error;
      }
    },
    async close() {
      sqlite.close();
    },
  };
}

module.exports = { createDatabase, DEFAULT_DB_PATH };
