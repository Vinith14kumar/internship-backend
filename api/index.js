const { createDatabase } = require('../src/db');
const { createApp } = require('../src/app');
const { seedDatabase } = require('../db/seed');

let cachedAppPromise = null;

async function getApp() {
  if (!cachedAppPromise) {
    cachedAppPromise = (async () => {
      if (!process.env.DATABASE_URL) {
        throw new Error('DATABASE_URL must be configured for the Vercel deployment.');
      }

      const db = await createDatabase();
      await seedDatabase(db);
      return createApp(db);
    })();
  }

  try {
    return await cachedAppPromise;
  } catch (error) {
    cachedAppPromise = null;
    throw error;
  }
}

module.exports = async (req, res) => {
  let app;
  try {
    app = await getApp();
  } catch (error) {
    const errorName = error && typeof error.name === 'string' ? error.name : 'Error';
    const errorCode = error && typeof error.code === 'string' ? error.code : 'unknown';
    console.error(`[api] initialization failed (${errorName}, code=${errorCode})`);
    return res.status(503).json({
      status: 'error',
      data: null,
      pagination: null,
      errors: [
        {
          field: 'database',
          message: 'Persistent database unavailable. Verify DATABASE_URL and database connectivity.',
        },
      ],
    });
  }

  return app(req, res);
};
