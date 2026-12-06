const path = require('node:path');
const { createDatabase } = require('../src/db');
const { createApp } = require('../src/app');
const { seedDatabase } = require('../db/seed');

let cachedAppPromise = null;

async function getApp() {
  if (!cachedAppPromise) {
    cachedAppPromise = (async () => {
      const dbPath = process.env.DATABASE_URL ? undefined : path.join('/tmp', 'internships.db');
      const db = await createDatabase(dbPath);
      await seedDatabase(db);
      return createApp(db);
    })();
  }
  return cachedAppPromise;
}

module.exports = async (req, res) => {
  const app = await getApp();
  return app(req, res);
};
