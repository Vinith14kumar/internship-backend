# Internship Records REST API

A Node.js, Express, and SQLite REST API for managing internship records with input validation, pagination, filtering, and consistent error responses.

## Project Structure

```text
├── db/
│   ├── schema.sql      # SQLite table and index definitions
│   ├── seed.json       # Sample internship records
│   └── seed.js         # CLI script to seed the SQLite database
├── src/
│   ├── app.js          # Express app, routes, and error handling
│   ├── db.js           # SQLite connection and schema initialization
│   ├── server.js       # HTTP server entrypoint
│   └── validation.js   # Request payload, ID, and query validation
├── tests/
│   └── api.test.js     # Integration tests using node:test
└── package.json
```

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Seed the SQLite database (`data/internships.db`):

   ```bash
   npm run seed
   ```

   To wipe and re-seed:

   ```bash
   npm run seed:reset
   ```

3. Start the server:

   ```bash
   npm start
   ```

   The API listens on `http://localhost:3000` by default (override with `PORT`).

4. Run tests:

   ```bash
   npm test
   ```

## Deploy to Vercel

The project includes a Vercel serverless entrypoint in `api/index.js`.
Import the repository into Vercel and deploy with the default settings.
The API is available at the deployment URL, including `/health` and
`/api/internships`.

Vercel's filesystem is read-only, so the deployed function uses SQLite in
`/tmp`. Data is therefore temporary and can be reset when a new serverless
instance starts. Use a hosted database for persistent production data.

## Data Model (`internships`)

| Column            | Type    | Constraints                                         |
| ----------------- | ------- | --------------------------------------------------- |
| `id`              | INTEGER | Primary key, auto-increment                         |
| `title`           | TEXT    | Required, max 120 chars                             |
| `company`         | TEXT    | Required, max 120 chars                             |
| `location`        | TEXT    | Required, max 120 chars                             |
| `work_mode`       | TEXT    | Required: `remote`, `hybrid`, or `onsite`           |
| `stipend_usd`     | INTEGER | Optional, non-negative integer or `null`            |
| `status`          | TEXT    | Default `open`: `open`, `closed`, or `draft`        |
| `application_url` | TEXT    | Optional, valid `http`/`https` URL or `null`        |
| `deadline`        | TEXT    | Optional, `YYYY-MM-DD` or `null`                    |
| `description`     | TEXT    | Optional, text or `null`                            |
| `created_at`      | TEXT    | Auto-populated UTC timestamp                        |
| `updated_at`      | TEXT    | Auto-populated UTC timestamp                        |

## API Endpoints

### Health Check
- `GET /health` → `200 OK` `{ "status": "ok" }`

### List Internships
- `GET /api/internships?page=1&limit=10&status=open&work_mode=remote&search=backend&sort=stipend_usd&order=desc`

```bash
curl "http://localhost:3000/api/internships?page=1&limit=5&status=open"
```

### Get Internship by ID
- `GET /api/internships/:id`

```bash
curl "http://localhost:3000/api/internships/1"
```

### Create Internship
- `POST /api/internships`

```bash
curl -X POST "http://localhost:3000/api/internships" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Backend Engineering Intern",
    "company": "Northstar Labs",
    "location": "Remote",
    "work_mode": "remote",
    "stipend_usd": 2500,
    "status": "open",
    "application_url": "https://example.com/jobs/backend-intern",
    "deadline": "2026-06-30",
    "description": "Build REST APIs with Node.js and SQLite."
  }'
```

### Update Internship
- `PATCH /api/internships/:id` (partial update) or `PUT /api/internships/:id` (full update)

```bash
curl -X PATCH "http://localhost:3000/api/internships/1" \
  -H "Content-Type: application/json" \
  -d '{ "status": "closed" }'
```

### Delete Internship
- `DELETE /api/internships/:id`

```bash
curl -X DELETE "http://localhost:3000/api/internships/1"
```

## Error Format

All `4xx` and `5xx` responses return a consistent JSON structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": [
      { "field": "work_mode", "message": "work_mode must be one of: remote, hybrid, onsite." }
    ]
  }
}
```
