const path = require('node:path');
const { createDatabase } = require('../src/db');
const { createApp } = require('../src/app');
const { seedDatabase } = require('../db/seed');

// Vercel's deployed filesystem is read-only. /tmp is writable and survives
// warm invocations, so the function can initialize SQLite safely.
const dbPath = path.join('/tmp', 'internships.db');
const db = createDatabase(dbPath);
seedDatabase(db);

module.exports = createApp(db);
