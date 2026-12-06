const WORK_MODES = ['remote', 'hybrid', 'onsite'];
const STATUSES = ['open', 'closed', 'draft'];

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

function validateInternshipPayload(payload, { partial = false } = {}) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      valid: false,
      errors: [{ field: 'body', message: 'Request body must be a JSON object.' }],
      data: null,
    };
  }

  const errors = [];
  const data = {};

  if (!partial || payload.title !== undefined) {
    if (!isNonEmptyString(payload.title)) {
      errors.push({ field: 'title', message: 'title is required and must be a non-empty string.' });
    } else if (payload.title.trim().length > 120) {
      errors.push({ field: 'title', message: 'title must be at most 120 characters.' });
    } else {
      data.title = payload.title.trim();
    }
  }

  if (!partial || payload.company !== undefined) {
    if (!isNonEmptyString(payload.company)) {
      errors.push({ field: 'company', message: 'company is required and must be a non-empty string.' });
    } else if (payload.company.trim().length > 120) {
      errors.push({ field: 'company', message: 'company must be at most 120 characters.' });
    } else {
      data.company = payload.company.trim();
    }
  }

  if (!partial || payload.location !== undefined) {
    if (!isNonEmptyString(payload.location)) {
      errors.push({ field: 'location', message: 'location is required and must be a non-empty string.' });
    } else if (payload.location.trim().length > 120) {
      errors.push({ field: 'location', message: 'location must be at most 120 characters.' });
    } else {
      data.location = payload.location.trim();
    }
  }

  if (!partial || payload.work_mode !== undefined) {
    if (!WORK_MODES.includes(payload.work_mode)) {
      errors.push({
        field: 'work_mode',
        message: `work_mode must be one of: ${WORK_MODES.join(', ')}.`,
      });
    } else {
      data.work_mode = payload.work_mode;
    }
  }

  if (payload.stipend_usd !== undefined) {
    if (payload.stipend_usd === null) {
      data.stipend_usd = null;
    } else if (!Number.isInteger(payload.stipend_usd) || payload.stipend_usd < 0) {
      errors.push({
        field: 'stipend_usd',
        message: 'stipend_usd must be a non-negative integer or null.',
      });
    } else {
      data.stipend_usd = payload.stipend_usd;
    }
  } else if (!partial) {
    data.stipend_usd = null;
  }

  if (payload.status !== undefined) {
    if (!STATUSES.includes(payload.status)) {
      errors.push({
        field: 'status',
        message: `status must be one of: ${STATUSES.join(', ')}.`,
      });
    } else {
      data.status = payload.status;
    }
  } else if (!partial) {
    data.status = 'open';
  }

  if (payload.application_url !== undefined) {
    if (payload.application_url === null || payload.application_url === '') {
      data.application_url = null;
    } else if (typeof payload.application_url !== 'string' || !isValidHttpUrl(payload.application_url)) {
      errors.push({
        field: 'application_url',
        message: 'application_url must be a valid http or https URL.',
      });
    } else {
      data.application_url = payload.application_url;
    }
  } else if (!partial) {
    data.application_url = null;
  }

  if (payload.deadline !== undefined) {
    if (payload.deadline === null || payload.deadline === '') {
      data.deadline = null;
    } else if (!isValidIsoDate(payload.deadline)) {
      errors.push({
        field: 'deadline',
        message: 'deadline must be a valid YYYY-MM-DD date.',
      });
    } else {
      data.deadline = payload.deadline;
    }
  } else if (!partial) {
    data.deadline = null;
  }

  if (payload.description !== undefined) {
    if (payload.description === null) {
      data.description = null;
    } else if (typeof payload.description !== 'string') {
      errors.push({ field: 'description', message: 'description must be a string or null.' });
    } else {
      data.description = payload.description.trim();
    }
  } else if (!partial) {
    data.description = null;
  }

  if (partial && errors.length === 0 && Object.keys(data).length === 0) {
    errors.push({
      field: 'body',
      message: 'At least one updatable field must be provided.',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    data: errors.length === 0 ? data : null,
  };
}

function parseId(rawId) {
  if (!/^\d+$/.test(String(rawId))) {
    return null;
  }
  const id = Number(rawId);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function parsePagination(query) {
  const rawPage = query.page ?? '1';
  const rawLimit = query.limit ?? '10';

  const page = Number(rawPage);
  const limit = Number(rawLimit);

  if (!Number.isInteger(page) || page < 1) {
    return { error: 'page must be a positive integer.' };
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    return { error: 'limit must be an integer between 1 and 100.' };
  }

  return { page, limit, offset: (page - 1) * limit };
}

module.exports = {
  WORK_MODES,
  STATUSES,
  validateInternshipPayload,
  parseId,
  parsePagination,
};
