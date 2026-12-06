const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createDatabase } = require('../src/db');
const { createApp } = require('../src/app');
const { seedDatabase } = require('../db/seed');

describe('Internship REST API', () => {
  let db;
  let server;
  let baseUrl;

  before(async () => {
    db = createDatabase(':memory:');
    seedDatabase(db);
    const app = createApp(db);
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const { port } = server.address();
        baseUrl = `http://127.0.0.1:${port}`;
        resolve();
      });
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });

  it('GET /health returns ok', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body, { status: 'ok' });
  });

  it('GET /api/internships returns paginated records', async () => {
    const res = await fetch(`${baseUrl}/api/internships?page=1&limit=2`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.length, 2);
    assert.deepEqual(body.pagination, {
      page: 1,
      limit: 2,
      total: 6,
      total_pages: 3,
      has_next: true,
      has_prev: false,
    });
  });

  it('GET /api/internships supports filtering by status and work_mode', async () => {
    const res = await fetch(`${baseUrl}/api/internships?status=open&work_mode=remote`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.length, 1);
    assert.equal(body.data[0].title, 'Backend Engineering Intern');
  });

  it('GET /api/internships/:id returns 404 for missing record and 400 for invalid id', async () => {
    const badRes = await fetch(`${baseUrl}/api/internships/abc`);
    assert.equal(badRes.status, 400);
    const badBody = await badRes.json();
    assert.equal(badBody.error.code, 'INVALID_ID');

    const missingRes = await fetch(`${baseUrl}/api/internships/9999`);
    assert.equal(missingRes.status, 404);
    const missingBody = await missingRes.json();
    assert.equal(missingBody.error.code, 'NOT_FOUND');
  });

  it('POST /api/internships validates input and creates a record', async () => {
    const invalidRes = await fetch(`${baseUrl}/api/internships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: '', work_mode: 'invalid' }),
    });
    assert.equal(invalidRes.status, 400);
    const invalidBody = await invalidRes.json();
    assert.equal(invalidBody.error.code, 'VALIDATION_ERROR');
    assert.ok(invalidBody.error.details.length >= 2);

    const createRes = await fetch(`${baseUrl}/api/internships`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'Security Engineering Intern',
        company: 'VaultGuard',
        location: 'Remote',
        work_mode: 'remote',
        stipend_usd: 2700,
        status: 'open',
        application_url: 'https://example.com/jobs/security-intern',
        deadline: '2026-09-01',
        description: 'Assist with threat modeling and API security reviews.',
      }),
    });
    assert.equal(createRes.status, 201);
    const createdBody = await createRes.json();
    assert.equal(createdBody.data.title, 'Security Engineering Intern');
    assert.ok(createdBody.data.id > 0);
  });

  it('PATCH /api/internships/:id updates specific fields', async () => {
    const res = await fetch(`${baseUrl}/api/internships/1`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'closed', stipend_usd: 2600 }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.status, 'closed');
    assert.equal(body.data.stipend_usd, 2600);
  });

  it('DELETE /api/internships/:id removes a record', async () => {
    const res = await fetch(`${baseUrl}/api/internships/2`, {
      method: 'DELETE',
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.deepEqual(body.data, { deleted: true, id: 2 });

    const checkRes = await fetch(`${baseUrl}/api/internships/2`);
    assert.equal(checkRes.status, 404);
  });
});
