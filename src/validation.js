const MODES = ['Remote', 'Hybrid', 'On-site'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ID_REGEX = /^[A-Za-z0-9_-]{2,40}$/;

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

function isValidId(id) {
  return typeof id === 'string' && ID_REGEX.test(id.trim());
}

function parsePagination(query) {
  const rawPage = query.page ?? '1';
  const rawLimit = query.limit ?? '10';

  const page = Number(rawPage);
  const limit = Number(rawLimit);

  if (!Number.isInteger(page) || page < 1) {
    return { error: { field: 'page', message: 'page must be a positive integer.' } };
  }

  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    return { error: { field: 'limit', message: 'limit must be an integer between 1 and 50.' } };
  }

  return {
    page,
    limit,
    offset: (page - 1) * limit,
  };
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

  if (payload.id !== undefined) {
    if (!isValidId(payload.id)) {
      errors.push({
        field: 'id',
        message: 'id must be 2-40 characters of letters, numbers, hyphens, or underscores.',
      });
    } else {
      data.id = payload.id.trim();
    }
  }

  if (!partial || payload.title !== undefined) {
    if (!isNonEmptyString(payload.title)) {
      errors.push({ field: 'title', message: 'title is required and must be a non-empty string.' });
    } else if (payload.title.trim().length > 120) {
      errors.push({ field: 'title', message: 'title must be at most 120 characters.' });
    } else {
      data.title = payload.title.trim();
    }
  }

  if (!partial || payload.domain !== undefined) {
    if (!isNonEmptyString(payload.domain)) {
      errors.push({ field: 'domain', message: 'domain is required and must be a non-empty string.' });
    } else if (payload.domain.trim().length > 80) {
      errors.push({ field: 'domain', message: 'domain must be at most 80 characters.' });
    } else {
      data.domain = payload.domain.trim();
    }
  }

  if (!partial || payload.mode !== undefined) {
    if (!MODES.includes(payload.mode)) {
      errors.push({
        field: 'mode',
        message: `mode must be one of: ${MODES.join(', ')}.`,
      });
    } else {
      data.mode = payload.mode;
    }
  }

  if (payload.duration_weeks !== undefined) {
    if (payload.duration_weeks === null) {
      data.duration_weeks = null;
    } else if (!Number.isInteger(payload.duration_weeks) || payload.duration_weeks <= 0) {
      errors.push({
        field: 'duration_weeks',
        message: 'duration_weeks must be a positive integer or null.',
      });
    } else {
      data.duration_weeks = payload.duration_weeks;
    }
  } else if (!partial) {
    data.duration_weeks = null;
  }

  if (payload.applications_open !== undefined) {
    if (payload.applications_open === true || payload.applications_open === 1) {
      data.applications_open = 1;
    } else if (payload.applications_open === false || payload.applications_open === 0) {
      data.applications_open = 0;
    } else {
      errors.push({
        field: 'applications_open',
        message: 'applications_open must be 0, 1, or a boolean.',
      });
    }
  } else if (!partial) {
    data.applications_open = 1;
  }

  if (payload.location !== undefined) {
    if (payload.location === null || payload.location === '') {
      data.location = null;
    } else if (!isNonEmptyString(payload.location)) {
      errors.push({ field: 'location', message: 'location must be a non-empty string or null.' });
    } else if (payload.location.trim().length > 120) {
      errors.push({ field: 'location', message: 'location must be at most 120 characters.' });
    } else {
      data.location = payload.location.trim();
    }
  } else if (!partial) {
    data.location = null;
  }

  if (payload.skills !== undefined) {
    if (!Array.isArray(payload.skills) || !payload.skills.every((s) => isNonEmptyString(s))) {
      errors.push({
        field: 'skills',
        message: 'skills must be an array of non-empty strings.',
      });
    } else {
      data.skills = payload.skills.map((s) => s.trim());
    }
  } else if (!partial) {
    data.skills = [];
  }

  if (payload.openings !== undefined) {
    if (payload.openings === null) {
      data.openings = null;
    } else if (!Number.isInteger(payload.openings) || payload.openings < 0) {
      errors.push({
        field: 'openings',
        message: 'openings must be a non-negative integer or null.',
      });
    } else {
      data.openings = payload.openings;
    }
  } else if (!partial) {
    data.openings = null;
  }

  if (payload.apply_url !== undefined) {
    if (payload.apply_url === null || payload.apply_url === '') {
      data.apply_url = null;
    } else if (typeof payload.apply_url !== 'string' || !isValidHttpUrl(payload.apply_url)) {
      errors.push({
        field: 'apply_url',
        message: 'apply_url must be a valid http or https URL.',
      });
    } else {
      data.apply_url = payload.apply_url.trim();
    }
  } else if (!partial) {
    data.apply_url = null;
  }

  if (partial && Object.keys(data).length === 0 && errors.length === 0) {
    errors.push({ field: 'body', message: 'At least one valid field must be provided for update.' });
  }

  return {
    valid: errors.length === 0,
    errors,
    data,
  };
}

function validateApplicationPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      valid: false,
      errors: [{ field: 'body', message: 'Request body must be a JSON object.' }],
      data: null,
    };
  }

  const errors = [];
  const data = {};

  if (!isNonEmptyString(payload.applicant_name)) {
    errors.push({ field: 'applicant_name', message: 'Applicant name is required.' });
  } else if (payload.applicant_name.trim().length > 120) {
    errors.push({ field: 'applicant_name', message: 'Applicant name must be at most 120 characters.' });
  } else {
    data.applicant_name = payload.applicant_name.trim();
  }

  if (!isNonEmptyString(payload.applicant_email)) {
    errors.push({ field: 'applicant_email', message: 'Applicant email is required.' });
  } else {
    const email = payload.applicant_email.trim().toLowerCase();
    if (!EMAIL_REGEX.test(email) || email.length > 254) {
      errors.push({ field: 'applicant_email', message: 'Enter a valid email address.' });
    } else {
      data.applicant_email = email;
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    data,
  };
}

module.exports = {
  MODES,
  isValidId,
  parsePagination,
  validateInternshipPayload,
  validateApplicationPayload,
};
