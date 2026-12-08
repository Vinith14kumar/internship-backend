const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');

const { createDatabase } = require('../src/db');
const { createApp } = require('../src/app');
const { seedDatabase } = require('../db/seed');

process.env.NODE_ENV = 'test';
process.env.ADMIN_API_KEY = 'test-admin-secret';

let server;
let baseUrl;
let db;
let tempDir;

async function request(method, urlPath, { body, headers = {}, rawBody } = {}) {
  const url = new URL(urlPath, baseUrl);
  const init = {
    method,
    headers: { ...headers },
  };
  if (rawBody !== undefined) {
    init.body = rawBody;
    init.headers['Content-Type'] = init.headers['Content-Type'] || 'application/json';
  } else if (body !== undefined) {
    init.body = JSON.stringify(body);
    init.headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(url, init);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, body: json };
}

test.before(async () => {
  tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'edvyro-test-'));
  const dbPath = path.join(tempDir, 'test.db');
  db = await createDatabase(dbPath);
  await seedDatabase(db);
  // Idempotent seed check: running twice should not duplicate
  await seedDatabase(db);

  const app = createApp(db);
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  if (db) await db.close();
  if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
});

test('1-2. Health endpoint and database connectivity', async () => {
  const root = await request('GET', '/');
  assert.equal(root.status, 200);
  assert.equal(root.body.status, 'success');
  assert.equal(root.body.data.endpoints.health, 'GET /api/health');

  const res = await request('GET', '/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'success');
  assert.equal(res.body.data.status, 'ok');
  assert.equal(res.body.data.database, 'connected');
  assert.equal(res.body.pagination, null);
});

test('CORS allows configured frontend origins only', async () => {
  const previousOrigin = process.env.CORS_ORIGIN;
  process.env.CORS_ORIGIN = 'http://127.0.0.1:5173,http://localhost:5173';

  try {
    const allowed = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'http://127.0.0.1:5173' },
    });
    assert.equal(allowed.headers.get('access-control-allow-origin'), 'http://127.0.0.1:5173');

    const blocked = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'http://untrusted.example' },
    });
    assert.equal(blocked.headers.get('access-control-allow-origin'), null);
  } finally {
    if (previousOrigin === undefined) delete process.env.CORS_ORIGIN;
    else process.env.CORS_ORIGIN = previousOrigin;
  }
});

test('3-4. List internships and confirm all 9 supplied IDs exist', async () => {
  const res = await request('GET', '/api/internships?limit=20');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'success');
  assert.equal(res.body.pagination.totalRecords, 9);

  const ids = res.body.data.map((i) => i.id).sort();
  assert.deepEqual(ids, [
    'INT-001', 'INT-002', 'INT-003', 'INT-004',
    'INT-101', 'INT-102', 'INT-103', 'INT-104', 'INT-105',
  ]);
});

test('5-7. Get INT-001, INT-105, and unknown internship', async () => {
  const r1 = await request('GET', '/api/internships/INT-001');
  assert.equal(r1.status, 200);
  assert.equal(r1.body.data.title, 'Frontend Practice Internship');
  assert.equal(r1.body.data.applications_open, true);

  const r2 = await request('GET', '/api/internships/INT-105');
  assert.equal(r2.status, 200);
  assert.equal(r2.body.data.title, 'Security Operations Intern');
  assert.deepEqual(r2.body.data.skills, ['Linux', 'Logs', 'Networking']);

  const r404 = await request('GET', '/api/internships/INT-999');
  assert.equal(r404.status, 404);
  assert.equal(r404.body.status, 'error');
});

test('8-11. Create, update, delete, and verify deleted internship', async () => {
  const created = await request('POST', '/api/internships', {
    body: {
      id: 'INT-201',
      title: 'Cloud Intern',
      domain: 'Cloud Computing',
      mode: 'Remote',
      duration_weeks: 8,
      openings: 2,
      skills: ['AWS', 'Docker'],
      apply_url: 'https://example.com/apply',
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.id, 'INT-201');
  assert.equal(created.body.data.title, 'Cloud Intern');
  assert.deepEqual(created.body.data.skills, ['AWS', 'Docker']);

  const updated = await request('PATCH', '/api/internships/INT-201', {
    body: { openings: 4, mode: 'Hybrid' },
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.data.openings, 4);
  assert.equal(updated.body.data.mode, 'Hybrid');

  const replaced = await request('PUT', '/api/internships/INT-201', {
    body: { title: 'Cloud Platform Intern', domain: 'Cloud Computing', mode: 'Remote' },
  });
  assert.equal(replaced.status, 200);
  assert.equal(replaced.body.data.title, 'Cloud Platform Intern');

  const deleted = await request('DELETE', '/api/internships/INT-201');
  assert.equal(deleted.status, 200);
  assert.equal(deleted.body.data.deleted, true);

  const afterDelete = await request('GET', '/api/internships/INT-201');
  assert.equal(afterDelete.status, 404);
});

test('12-15. Pagination: page 1, page 2, invalid page, invalid limit', async () => {
  const p1 = await request('GET', '/api/internships?page=1&limit=5');
  assert.equal(p1.status, 200);
  assert.equal(p1.body.data.length, 5);
  assert.equal(p1.body.pagination.currentPage, 1);
  assert.equal(p1.body.pagination.totalRecords, 9);
  assert.equal(p1.body.pagination.totalPages, 2);

  const p2 = await request('GET', '/api/internships?page=2&limit=5');
  assert.equal(p2.status, 200);
  assert.equal(p2.body.data.length, 4);
  assert.equal(p2.body.pagination.currentPage, 2);

  const badPage = await request('GET', '/api/internships?page=-1');
  assert.equal(badPage.status, 400);

  const badLimit = await request('GET', '/api/internships?limit=0');
  assert.equal(badLimit.status, 400);
});

test('16-21. Search and filtering by domain and mode', async () => {
  const byTitle = await request('GET', '/api/internships?search=Frontend');
  assert.equal(byTitle.status, 200);
  assert.ok(byTitle.body.data.length >= 2);

  const byDomain = await request('GET', '/api/internships?domain=UI%2FUX');
  assert.equal(byDomain.status, 200);
  assert.equal(byDomain.body.data.length, 2);

  const remote = await request('GET', '/api/internships?mode=Remote');
  assert.equal(remote.status, 200);
  assert.ok(remote.body.data.every((i) => i.mode === 'Remote'));

  const hybrid = await request('GET', '/api/internships?mode=Hybrid');
  assert.equal(hybrid.status, 200);
  assert.ok(hybrid.body.data.every((i) => i.mode === 'Hybrid'));

  const onsite = await request('GET', '/api/internships?mode=On-site');
  assert.equal(onsite.status, 200);
  assert.equal(onsite.body.data.length, 1);
  assert.equal(onsite.body.data[0].id, 'INT-104');

  const combined = await request('GET', '/api/internships?search=Intern&mode=Remote');
  assert.equal(combined.status, 200);
  assert.ok(combined.body.data.every((i) => i.mode === 'Remote'));
});

test('22-31. Applications workflow, validation, closed INT-004, duplicate prevention, and persistence', async () => {
  const valid = await request('POST', '/api/internships/INT-001/applications', {
    body: { applicant_name: 'Asha Rao', applicant_email: 'asha@example.com' },
  });
  assert.equal(valid.status, 201);
  assert.equal(valid.body.data.internship_id, 'INT-001');

  const missingName = await request('POST', '/api/internships/INT-001/applications', {
    body: { applicant_email: 'test@example.com' },
  });
  assert.equal(missingName.status, 400);

  const invalidEmail = await request('POST', '/api/internships/INT-001/applications', {
    body: { applicant_name: 'Asha', applicant_email: 'not-an-email' },
  });
  assert.equal(invalidEmail.status, 400);

  const missingEmail = await request('POST', '/api/internships/INT-001/applications', {
    body: { applicant_name: 'Asha' },
  });
  assert.equal(missingEmail.status, 400);

  const duplicate = await request('POST', '/api/internships/INT-001/applications', {
    body: { applicant_name: 'Asha Rao', applicant_email: 'asha@example.com' },
  });
  assert.equal(duplicate.status, 409);

  const diffInternship = await request('POST', '/api/internships/INT-101/applications', {
    body: { applicant_name: 'Asha Rao', applicant_email: 'asha@example.com' },
  });
  assert.equal(diffInternship.status, 201);

  const closed = await request('POST', '/api/internships/INT-004/applications', {
    body: { applicant_name: 'Asha Rao', applicant_email: 'asha@example.com' },
  });
  assert.equal(closed.status, 403);

  const unknown = await request('POST', '/api/internships/INT-999/applications', {
    body: { applicant_name: 'Asha Rao', applicant_email: 'asha@example.com' },
  });
  assert.equal(unknown.status, 404);

  // Admin endpoint protection
  const unauth = await request('GET', '/api/internships/INT-001/applications');
  assert.equal(unauth.status, 403);

  const auth = await request('GET', '/api/internships/INT-001/applications', {
    headers: { 'x-admin-key': 'test-admin-secret' },
  });
  assert.equal(auth.status, 200);
  assert.equal(auth.body.data.length, 1);
  assert.equal(auth.body.data[0].applicant_email, 'asha@example.com');
});

test('32-36. Security: invalid URL, unsafe URL scheme, malformed JSON, invalid body', async () => {
  const badUrl = await request('POST', '/api/internships', {
    body: { title: 'Test', domain: 'Web', mode: 'Remote', apply_url: 'not-a-url' },
  });
  assert.equal(badUrl.status, 400);

  const unsafeUrl = await request('POST', '/api/internships', {
    body: { title: 'Test', domain: 'Web', mode: 'Remote', apply_url: 'javascript:alert(1)' },
  });
  assert.equal(unsafeUrl.status, 400);

  const malformed = await request('POST', '/api/internships', {
    rawBody: '{"title": "Broken"',
  });
  assert.equal(malformed.status, 400);

  const invalidBody = await request('POST', '/api/internships', {
    body: ['not', 'an', 'object'],
  });
  assert.equal(invalidBody.status, 400);
});
