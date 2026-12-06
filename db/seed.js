const fs = require('node:fs');
const path = require('node:path');
const { createDatabase } = require('../src/db');

function seedDatabase(db, { reset = false } = {}) {
  const seedPath = path.join(__dirname, 'seed.json');
  const records = JSON.parse(fs.readFileSync(seedPath, 'utf8'));

  if (reset) {
    db.exec('DELETE FROM internships; DELETE FROM sqlite_sequence WHERE name = "internships";');
  } else {
    const { count } = db.prepare('SELECT COUNT(*) AS count FROM internships').get();
    if (count > 0) {
      return { inserted: 0, skipped: true };
    }
  }

  const insert = db.prepare(`
    INSERT INTO internships (
      title, company, location, work_mode, stipend_usd,
      status, application_url, deadline, description
    ) VALUES (
      @title, @company, @location, @work_mode, @stipend_usd,
      @status, @application_url, @deadline, @description
    )
  `);

  const insertMany = db.transaction((items) => {
    for (const item of items) {
      insert.run(item);
    }
  });

  insertMany(records);
  return { inserted: records.length, skipped: false };
}

if (require.main === module) {
  const reset = process.argv.includes('--reset');
  const db = createDatabase();
  const result = seedDatabase(db, { reset });
  db.close();

  if (result.skipped) {
    console.log('Database already contains records. Use --reset to re-seed.');
  } else {
    console.log(`Seeded ${result.inserted} internship records.`);
  }
}

module.exports = { seedDatabase };
