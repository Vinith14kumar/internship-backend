const { createDatabase } = require('./db');
const { createApp } = require('./app');
const { seedDatabase } = require('../db/seed');

const PORT = Number(process.env.PORT) || 3000;
const db = createDatabase();

if (process.env.AUTO_SEED === 'true') {
  seedDatabase(db);
}

const app = createApp(db);

const server = app.listen(PORT, () => {
  console.log(`Internship API listening on http://localhost:${PORT}`);
});

function shutdown() {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
