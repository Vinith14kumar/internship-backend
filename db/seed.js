const fs = require('node:fs');
const path = require('node:path');
const { createDatabase } = require('../src/db');

function loadSeedRecords() {
  const seedPath = path.join(__dirname, 'seed.json');
  return JSON.parse(fs.readFileSync(seedPath, 'utf8'));
}

async function seedDatabase(db, { reset = false } = {}) {
  const records = loadSeedRecords();

  if (reset) {
    await db.query('DELETE FROM applications');
    await db.query('DELETE FROM internships');
  }

  const sql =
    db.driver === 'postgres'
      ? `INSERT INTO internships (
          id, title, domain, mode, duration_weeks, applications_open,
          location, skills, openings, apply_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (id) DO NOTHING`
      : `INSERT OR IGNORE INTO internships (
          id, title, domain, mode, duration_weeks, applications_open,
          location, skills, openings, apply_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

  for (const item of records) {
    await db.query(sql, [
      item.id,
      item.title,
      item.domain,
      item.mode,
      item.duration_weeks ?? null,
      item.applications_open ?? 1,
      item.location ?? null,
      JSON.stringify(Array.isArray(item.skills) ? item.skills : []),
      item.openings ?? null,
      item.apply_url ?? null,
    ]);
  }

  return records.length;
}

if (require.main === module) {
  (async () => {
    const reset = process.argv.includes('--reset');
    const db = await createDatabase();
    const count = await seedDatabase(db, { reset });
    console.log(`Seeded ${count} internship records (driver=${db.driver}, reset=${reset}).`);
    await db.close();
  })().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
}

module.exports = { seedDatabase, loadSeedRecords };
