const { createDatabase } = require('./db');
const { createApp } = require('./app');
const { seedDatabase } = require('../db/seed');

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  const db = await createDatabase();

  if (process.env.AUTO_SEED === 'true') {
    await seedDatabase(db);
  }

  const app = createApp(db);

  const server = app.listen(PORT, () => {
    console.log(`Internship API listening on http://localhost:${PORT} (driver=${db.driver})`);
  });

  async function shutdown() {
    server.close(async () => {
      await db.close();
      process.exit(0);
    });
  }

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
