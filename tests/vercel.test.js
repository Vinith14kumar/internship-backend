const test = require('node:test');
const assert = require('node:assert/strict');

process.env.DATABASE_URL = '';
const handler = require('../api');

test('Vercel handler returns a clear response when persistent database is not configured', async () => {
  const responses = [];
  const res = {
    status(statusCode) {
      this.statusCode = statusCode;
      return this;
    },
    json(body) {
      responses.push({ statusCode: this.statusCode, body });
      return body;
    },
  };
  const originalError = console.error;
  console.error = () => {};

  try {
    await handler({}, res);
  } finally {
    console.error = originalError;
  }

  assert.equal(responses[0].statusCode, 503);
  assert.equal(responses[0].body.status, 'error');
  assert.match(responses[0].body.errors[0].message, /DATABASE_URL/);
});
