const crypto = require('node:crypto');
const express = require('express');
const {
  MODES,
  isValidId,
  parsePagination,
  validateInternshipPayload,
  validateApplicationPayload,
} = require('./validation');

function sendSuccess(res, status, data, pagination = null) {
  return res.status(status).json({
    status: 'success',
    data,
    pagination,
  });
}

function sendError(res, status, errors) {
  return res.status(status).json({
    status: 'error',
    data: null,
    pagination: null,
    errors: Array.isArray(errors) ? errors : [errors],
  });
}

function formatInternship(row) {
  if (!row) return null;
  let skills = [];
  try {
    skills = typeof row.skills === 'string' ? JSON.parse(row.skills) : row.skills || [];
  } catch {
    skills = [];
  }
  return {
    ...row,
    applications_open: Boolean(row.applications_open),
    skills,
  };
}

async function generateInternshipId(db) {
  const { rows } = await db.query("SELECT id FROM internships WHERE id LIKE 'INT-%'");
  let maxNum = 105;
  for (const row of rows) {
    const match = /^INT-(\d+)$/.exec(row.id);
    if (match) {
      const num = Number(match[1]);
      if (num > maxNum) maxNum = num;
    }
  }
  return `INT-${maxNum + 1}`;
}

function createApp(db) {
  const app = express();

  app.use((req, res, next) => {
    const requestId = crypto.randomUUID().slice(0, 8);
    const start = Date.now();
    req.requestId = requestId;

    if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
      console.info(`[${requestId}] incoming ${req.method} ${req.path}`);
    }

    const allowedOrigins = (process.env.CORS_ORIGIN || '*')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
    const requestOrigin = req.headers.origin;
    if (allowedOrigins.includes('*')) {
      res.setHeader('Access-Control-Allow-Origin', '*');
    } else if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
      res.setHeader('Access-Control-Allow-Origin', requestOrigin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-admin-key');

    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }

    res.on('finish', () => {
      if (process.env.NODE_ENV !== 'test') {
        const durationMs = Date.now() - start;
        console.log(`[${requestId}] ${req.method} ${req.path} -> ${res.statusCode} (${durationMs}ms)`);
      }
    });

    next();
  });

  app.use(express.json({ limit: '100kb' }));

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return sendError(res, 400, [{ field: 'body', message: 'Malformed JSON request body.' }]);
    }
    return next(err);
  });

  app.use((req, _res, next) => {
    if (
      process.env.NODE_ENV !== 'production' &&
      process.env.NODE_ENV !== 'test' &&
      req.body &&
      typeof req.body === 'object' &&
      !Array.isArray(req.body)
    ) {
      console.info(`[${req.requestId}] payload keys: ${Object.keys(req.body).join(', ')}`);
    }
    next();
  });

  function apiInfoHandler(_req, res) {
    return sendSuccess(res, 200, {
      name: 'EdVyro Internship Board API',
      version: '1.0.0',
      databaseDriver: db.driver,
      endpoints: {
        health: 'GET /api/health',
        list: 'GET /api/internships',
        detail: 'GET /api/internships/:id',
        create: 'POST /api/internships',
        update: 'PATCH /api/internships/:id',
        replace: 'PUT /api/internships/:id',
        delete: 'DELETE /api/internships/:id',
        apply: 'POST /api/internships/:id/applications',
        listApplications: 'GET /api/internships/:id/applications',
      },
    });
  }

  app.get('/', apiInfoHandler);
  app.get('/api', apiInfoHandler);

  async function healthHandler(_req, res) {
    try {
      await db.query('SELECT 1');
      return sendSuccess(res, 200, { status: 'ok', database: 'connected', driver: db.driver });
    } catch {
      return sendError(res, 503, [{ field: 'database', message: 'Database connection failed.' }]);
    }
  }

  app.get('/api/health', healthHandler);
  app.get('/health', healthHandler);

  app.get('/api/internships', async (req, res, next) => {
    try {
      const pagination = parsePagination(req.query);
      if (pagination.error) {
        return sendError(res, 400, [pagination.error]);
      }

      const conditions = [];
      const params = [];

      if (req.query.domain !== undefined && String(req.query.domain).trim() !== '') {
        conditions.push('LOWER(domain) = LOWER(?)');
        params.push(String(req.query.domain).trim());
      }

      if (req.query.mode !== undefined && String(req.query.mode).trim() !== '') {
        const modeVal = String(req.query.mode).trim();
        if (!MODES.includes(modeVal)) {
          return sendError(res, 400, [
            { field: 'mode', message: `mode must be one of: ${MODES.join(', ')}.` },
          ]);
        }
        conditions.push('mode = ?');
        params.push(modeVal);
      }

      if (req.query.search !== undefined && String(req.query.search).trim() !== '') {
        const term = `%${String(req.query.search).trim()}%`;
        conditions.push(
          "(LOWER(title) LIKE LOWER(?) OR LOWER(domain) LIKE LOWER(?) OR LOWER(COALESCE(location, '')) LIKE LOWER(?) OR LOWER(skills) LIKE LOWER(?))"
        );
        params.push(term, term, term, term);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

      const countRes = await db.query(
        `SELECT COUNT(*) AS total FROM internships ${whereClause}`,
        params
      );

      const totalRecords = Number(countRes.rows[0].total);
      const totalPages = totalRecords === 0 ? 0 : Math.ceil(totalRecords / pagination.limit);

      const { rows } = await db.query(
        `SELECT * FROM internships ${whereClause}
         ORDER BY id ASC
         LIMIT ? OFFSET ?`,
        [...params, pagination.limit, pagination.offset]
      );

      return sendSuccess(res, 200, rows.map(formatInternship), {
        currentPage: pagination.page,
        limit: pagination.limit,
        totalRecords,
        totalPages,
      });
    } catch (err) {
      return next(err);
    }
  });

  app.get('/api/internships/:id', async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        return sendError(res, 400, [{ field: 'id', message: 'Invalid internship ID format.' }]);
      }

      const { rows } = await db.query('SELECT * FROM internships WHERE id = ?', [id.trim()]);
      if (rows.length === 0) {
        return sendError(res, 404, [{ field: 'id', message: `Internship '${id}' not found.` }]);
      }

      return sendSuccess(res, 200, formatInternship(rows[0]));
    } catch (err) {
      return next(err);
    }
  });

  app.post('/api/internships', async (req, res, next) => {
    try {
      const validation = validateInternshipPayload(req.body, { partial: false });
      if (!validation.valid) {
        return sendError(res, 400, validation.errors);
      }

      const payload = validation.data;
      const id = payload.id || (await generateInternshipId(db));

      const existing = await db.query('SELECT id FROM internships WHERE id = ?', [id]);
      if (existing.rows.length > 0) {
        return sendError(res, 409, [{ field: 'id', message: `Internship '${id}' already exists.` }]);
      }

      const { rows } = await db.query(
        `INSERT INTO internships (
          id, title, domain, mode, duration_weeks, applications_open,
          location, skills, openings, apply_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        RETURNING *`,
        [
          id,
          payload.title,
          payload.domain,
          payload.mode,
          payload.duration_weeks,
          payload.applications_open,
          payload.location,
          JSON.stringify(payload.skills),
          payload.openings,
          payload.apply_url,
        ]
      );

      if (!rows[0]) {
        throw new Error('Internship insert returned no record.');
      }
      if (process.env.NODE_ENV !== 'production' && process.env.NODE_ENV !== 'test') {
        console.info(`[${req.requestId}] inserted internship id=${rows[0].id}`);
      }
      return sendSuccess(res, 201, formatInternship(rows[0]));
    } catch (err) {
      return next(err);
    }
  });

  async function updateInternship(req, res, next, partial) {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        return sendError(res, 400, [{ field: 'id', message: 'Invalid internship ID format.' }]);
      }

      const existing = await db.query('SELECT * FROM internships WHERE id = ?', [id.trim()]);
      if (existing.rows.length === 0) {
        return sendError(res, 404, [{ field: 'id', message: `Internship '${id}' not found.` }]);
      }

      const validation = validateInternshipPayload(req.body, { partial });
      if (!validation.valid) {
        return sendError(res, 400, validation.errors);
      }

      const updates = [];
      const params = [];
      for (const [key, value] of Object.entries(validation.data)) {
        if (key === 'id') continue;
        updates.push(`${key} = ?`);
        params.push(key === 'skills' ? JSON.stringify(value) : value);
      }
      updates.push(db.driver === 'postgres' ? 'updated_at = NOW()' : "updated_at = datetime('now')");

      await db.query(`UPDATE internships SET ${updates.join(', ')} WHERE id = ?`, [
        ...params,
        id.trim(),
      ]);

      const { rows } = await db.query('SELECT * FROM internships WHERE id = ?', [id.trim()]);
      return sendSuccess(res, 200, formatInternship(rows[0]));
    } catch (err) {
      return next(err);
    }
  }

  app.patch('/api/internships/:id', (req, res, next) => updateInternship(req, res, next, true));
  app.put('/api/internships/:id', (req, res, next) => updateInternship(req, res, next, false));

  app.delete('/api/internships/:id', async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        return sendError(res, 400, [{ field: 'id', message: 'Invalid internship ID format.' }]);
      }

      const result = await db.query('DELETE FROM internships WHERE id = ?', [id.trim()]);
      if (result.rowCount === 0) {
        return sendError(res, 404, [{ field: 'id', message: `Internship '${id}' not found.` }]);
      }

      return sendSuccess(res, 200, { deleted: true, id: id.trim() });
    } catch (err) {
      return next(err);
    }
  });

  app.post('/api/internships/:id/applications', async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!isValidId(id)) {
        return sendError(res, 400, [{ field: 'id', message: 'Invalid internship ID format.' }]);
      }

      const { rows: internshipRows } = await db.query('SELECT * FROM internships WHERE id = ?', [
        id.trim(),
      ]);
      if (internshipRows.length === 0) {
        return sendError(res, 404, [{ field: 'id', message: `Internship '${id}' not found.` }]);
      }

      const internship = internshipRows[0];
      if (Number(internship.applications_open) !== 1) {
        return sendError(res, 403, [
          {
            field: 'applications_open',
            message: 'Applications are currently closed for this internship.',
          },
        ]);
      }

      const validation = validateApplicationPayload(req.body);
      if (!validation.valid) {
        return sendError(res, 400, validation.errors);
      }

      const { applicant_name, applicant_email } = validation.data;

      try {
        if (db.driver === 'postgres') {
          const { rows } = await db.query(
            `INSERT INTO applications (internship_id, applicant_name, applicant_email)
             VALUES (?, ?, ?)
             RETURNING id, internship_id, applicant_name, applicant_email, created_at`,
            [internship.id, applicant_name, applicant_email]
          );
          return sendSuccess(res, 201, rows[0]);
        }

        const result = await db.query(
          `INSERT INTO applications (internship_id, applicant_name, applicant_email)
           VALUES (?, ?, ?)`,
          [internship.id, applicant_name, applicant_email]
        );
        const { rows } = await db.query(
          'SELECT id, internship_id, applicant_name, applicant_email, created_at FROM applications WHERE id = ?',
          [result.lastInsertRowid]
        );
        return sendSuccess(res, 201, rows[0]);
      } catch (err) {
        if (err && (err.code === 'SQLITE_CONSTRAINT_UNIQUE' || err.code === '23505')) {
          return sendError(res, 409, [
            {
              field: 'applicant_email',
              message:
                'An application with this email has already been submitted for this internship.',
            },
          ]);
        }
        throw err;
      }
    } catch (err) {
      return next(err);
    }
  });

  app.get('/api/internships/:id/applications', async (req, res, next) => {
    try {
      const configuredKey = process.env.ADMIN_API_KEY;
      const providedKey = req.headers['x-admin-key'];
      if (!configuredKey || providedKey !== configuredKey) {
        return sendError(res, 403, [
          { field: 'authorization', message: 'Valid admin key is required to view applications.' },
        ]);
      }

      const id = req.params.id;
      if (!isValidId(id)) {
        return sendError(res, 400, [{ field: 'id', message: 'Invalid internship ID format.' }]);
      }

      const { rows: internshipRows } = await db.query('SELECT id FROM internships WHERE id = ?', [
        id.trim(),
      ]);
      if (internshipRows.length === 0) {
        return sendError(res, 404, [{ field: 'id', message: `Internship '${id}' not found.` }]);
      }

      const { rows } = await db.query(
        'SELECT id, internship_id, applicant_name, applicant_email, created_at FROM applications WHERE internship_id = ? ORDER BY created_at DESC',
        [internshipRows[0].id]
      );

      return sendSuccess(res, 200, rows);
    } catch (err) {
      return next(err);
    }
  });

  app.use((_req, res) => {
    return sendError(res, 404, [{ field: 'route', message: 'Endpoint not found.' }]);
  });

  app.use((err, req, res, _next) => {
    if (process.env.NODE_ENV !== 'test') {
      console.error(
        `[${req.requestId}] request failed (code=${err.code || err.name || 'unknown'})`
      );
    }
    return sendError(res, 500, [{ field: 'server', message: 'Internal server error.' }]);
  });

  return app;
}

module.exports = { createApp };
