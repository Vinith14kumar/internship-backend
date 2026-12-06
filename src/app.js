const express = require('express');
const {
  WORK_MODES,
  STATUSES,
  validateInternshipPayload,
  parseId,
  parsePagination,
} = require('./validation');

const ALLOWED_SORT_FIELDS = new Set(['id', 'created_at', 'stipend_usd', 'deadline', 'title']);

function sendError(res, status, code, message, details = undefined) {
  const error = { code, message };
  if (details !== undefined) {
    error.details = details;
  }
  return res.status(status).json({ error });
}

function createApp(db) {
  const app = express();
  app.use(express.json());

  app.get('/', (_req, res) => {
    res.json({
      name: 'Internship Records API',
      status: 'ok',
      endpoints: {
        health: 'GET /health',
        list: 'GET /api/internships',
        detail: 'GET /api/internships/:id',
        create: 'POST /api/internships',
        update: 'PATCH /api/internships/:id',
        delete: 'DELETE /api/internships/:id',
      },
    });
  });

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/api/internships', (req, res) => {
    const pagination = parsePagination(req.query);
    if (pagination.error) {
      return sendError(res, 400, 'INVALID_QUERY', pagination.error);
    }

    const conditions = [];
    const params = [];

    if (req.query.status !== undefined) {
      if (!STATUSES.includes(req.query.status)) {
        return sendError(
          res,
          400,
          'INVALID_QUERY',
          `status must be one of: ${STATUSES.join(', ')}.`
        );
      }
      conditions.push('status = ?');
      params.push(req.query.status);
    }

    if (req.query.work_mode !== undefined) {
      if (!WORK_MODES.includes(req.query.work_mode)) {
        return sendError(
          res,
          400,
          'INVALID_QUERY',
          `work_mode must be one of: ${WORK_MODES.join(', ')}.`
        );
      }
      conditions.push('work_mode = ?');
      params.push(req.query.work_mode);
    }

    if (req.query.search !== undefined && String(req.query.search).trim() !== '') {
      const term = `%${String(req.query.search).trim()}%`;
      conditions.push('(title LIKE ? OR company LIKE ? OR location LIKE ?)');
      params.push(term, term, term);
    }

    const sortField = req.query.sort ?? 'id';
    if (!ALLOWED_SORT_FIELDS.has(sortField)) {
      return sendError(
        res,
        400,
        'INVALID_QUERY',
        `sort must be one of: ${Array.from(ALLOWED_SORT_FIELDS).join(', ')}.`
      );
    }

    const sortOrder = String(req.query.order ?? 'desc').toUpperCase();
    if (sortOrder !== 'ASC' && sortOrder !== 'DESC') {
      return sendError(res, 400, 'INVALID_QUERY', 'order must be asc or desc.');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRow = db
      .prepare(`SELECT COUNT(*) AS total FROM internships ${whereClause}`)
      .get(...params);

    const total = countRow.total;
    const totalPages = Math.max(1, Math.ceil(total / pagination.limit));

    const rows = db
      .prepare(
        `SELECT * FROM internships ${whereClause}
         ORDER BY ${sortField} ${sortOrder}, id ${sortOrder}
         LIMIT ? OFFSET ?`
      )
      .all(...params, pagination.limit, pagination.offset);

    return res.json({
      data: rows,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total,
        total_pages: totalPages,
        has_next: pagination.page < totalPages,
        has_prev: pagination.page > 1,
      },
    });
  });

  app.get('/api/internships/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) {
      return sendError(res, 400, 'INVALID_ID', 'Internship id must be a positive integer.');
    }

    const record = db.prepare('SELECT * FROM internships WHERE id = ?').get(id);
    if (!record) {
      return sendError(res, 404, 'NOT_FOUND', `Internship with id ${id} was not found.`);
    }

    return res.json({ data: record });
  });

  app.post('/api/internships', (req, res) => {
    const result = validateInternshipPayload(req.body, { partial: false });
    if (!result.valid) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Request validation failed.', result.errors);
    }

    const info = db
      .prepare(
        `INSERT INTO internships (
          title, company, location, work_mode, stipend_usd,
          status, application_url, deadline, description
        ) VALUES (
          @title, @company, @location, @work_mode, @stipend_usd,
          @status, @application_url, @deadline, @description
        )`
      )
      .run(result.data);

    const created = db
      .prepare('SELECT * FROM internships WHERE id = ?')
      .get(info.lastInsertRowid);

    return res.status(201).json({ data: created });
  });

  function handleUpdate(req, res, partial) {
    const id = parseId(req.params.id);
    if (!id) {
      return sendError(res, 400, 'INVALID_ID', 'Internship id must be a positive integer.');
    }

    const existing = db.prepare('SELECT * FROM internships WHERE id = ?').get(id);
    if (!existing) {
      return sendError(res, 404, 'NOT_FOUND', `Internship with id ${id} was not found.`);
    }

    const result = validateInternshipPayload(req.body, { partial });
    if (!result.valid) {
      return sendError(res, 400, 'VALIDATION_ERROR', 'Request validation failed.', result.errors);
    }

    const fields = Object.keys(result.data);
    const setClause = fields.map((field) => `${field} = @${field}`).join(', ');

    db.prepare(
      `UPDATE internships
       SET ${setClause}, updated_at = datetime('now')
       WHERE id = @id`
    ).run({ ...result.data, id });

    const updated = db.prepare('SELECT * FROM internships WHERE id = ?').get(id);
    return res.json({ data: updated });
  }

  app.patch('/api/internships/:id', (req, res) => handleUpdate(req, res, true));
  app.put('/api/internships/:id', (req, res) => handleUpdate(req, res, false));

  app.delete('/api/internships/:id', (req, res) => {
    const id = parseId(req.params.id);
    if (!id) {
      return sendError(res, 400, 'INVALID_ID', 'Internship id must be a positive integer.');
    }

    const info = db.prepare('DELETE FROM internships WHERE id = ?').run(id);
    if (info.changes === 0) {
      return sendError(res, 404, 'NOT_FOUND', `Internship with id ${id} was not found.`);
    }

    return res.json({ data: { deleted: true, id } });
  });

  app.use((_req, res) => {
    sendError(res, 404, 'ROUTE_NOT_FOUND', 'The requested endpoint does not exist.');
  });

  app.use((err, _req, res, _next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return sendError(res, 400, 'INVALID_JSON', 'Malformed JSON in request body.');
    }
    console.error(err);
    return sendError(res, 500, 'INTERNAL_ERROR', 'An unexpected error occurred.');
  });

  return app;
}

module.exports = { createApp };
