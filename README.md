# EdVyro – REST API and Persistent Data (Internship Board)

## 1. Project Overview
Backend-only REST API for the Internship Board, built with Node.js, Express 5, PostgreSQL (`pg`) when `DATABASE_URL` is configured, and SQLite (`better-sqlite3`) as a local fallback. The frontend is a separate project.

## 2. Assignment Objective
Provide persistent data storage, input validation, pagination, search/filtering, complete CRUD operations, duplicate-safe internship applications, and consistent JSON response envelopes.

## 3. Features
- **Internship CRUD**: List, view, create, update, and delete internship records.
- **Search & Filtering**: Search by keyword and filter by `domain` and `mode` (`Remote`, `Hybrid`, `On-site`).
- **Pagination**: Validated `page` and `limit` parameters with `totalRecords` and `totalPages`.
- **Applications**: Submit applications with email validation, closed-internship protection (`INT-004`), and database-enforced duplicate prevention (`409 Conflict`).
- **Secure Logging & Validation**: Parameterized SQL queries, safe `http`/`https` URL validation, malformed JSON handling, and request-ID operational logging without leaking applicant data.

## 4. Technology Stack
- **Backend**: Node.js, Express 5 (`express`)
- **Database**: PostgreSQL via `DATABASE_URL` (preferred); SQLite for local fallback
- **Frontend**: Maintained separately in `C:\Users\Marin\Downloads\internship-frontend`
- **Testing**: Node.js built-in test runner (`node --test`)

## 5. Project Structure
```text
internship-backend/
├── api/index.js          # Vercel serverless entry point
├── db/
│   ├── schema.sql        # SQLite schema (internships & applications)
│   ├── seed.js           # Idempotent database seeder
│   └── seed.json         # 9 supplied internship records (INT-001..004, INT-101..105)
├── src/
│   ├── app.js            # Express app, routes, middleware, error handling
│   ├── db.js             # Database connection & schema initialization
│   ├── server.js         # Local HTTP server
│   └── validation.js     # Payload & query validators
├── tests/
│   └── api.test.js       # Automated API & security test suite
├── .env.example
├── package.json
└── vercel.json
```

## 6. Database Schema
- **`internships`**: `id` (TEXT PK), `title`, `domain`, `mode` (`Remote` | `Hybrid` | `On-site`), `duration_weeks` (nullable INTEGER), `applications_open` (INTEGER default 1), `location`, `skills` (JSON TEXT), `openings`, `apply_url`, `created_at`, `updated_at`.
- **`applications`**: `id` (INTEGER PK AUTOINCREMENT), `internship_id` (TEXT FK -> `internships(id)` ON DELETE CASCADE), `applicant_name`, `applicant_email`, `created_at`, with `UNIQUE (internship_id, applicant_email)`.

## 7. Supplied Seed Records
All 9 supplied records are preserved with exact IDs:
- `INT-001` through `INT-004` (`INT-004` has `applications_open = 0`)
- `INT-101` through `INT-105`

## 8. Installation Steps
```bash
npm install
```

## 9. Environment Variable Configuration
Copy `.env.example` to `.env` and set your values:
```bash
cp .env.example .env
```
Set `DATABASE_URL` to your PostgreSQL connection string for local development and Vercel. The example uses the database name `vinithDB`; replace the placeholders with your own connection details. `.env` is loaded automatically by the database module. Never commit `.env` or expose its values in frontend code.

Set `ADMIN_API_KEY` to protect `GET /api/internships/:id/applications`.

## 10. Database Setup & 11. Seed Commands
```bash
# Seed (idempotent - safe to run multiple times)
npm run seed

# Reset and re-seed
npm run seed:reset
```

## 12. Local Execution Commands
```bash
npm start
# or with watch mode:
npm run dev
```
The backend runs only the API at `http://localhost:3000`. To use the separate frontend, start it in a second terminal from
`C:\Users\Marin\Downloads\internship-frontend` and open `http://127.0.0.1:5173`. Set `CORS_ORIGIN` in `.env` to the frontend origin (`http://127.0.0.1:5173`).

## 13. API Endpoints
| Method | Endpoint | Description |
|---|---|---|
| GET | `/` or `/api` | API information and endpoint list |
| GET | `/api/health` | API & database health check |
| GET | `/api/internships` | List internships (paginated, searchable, filterable) |
| GET | `/api/internships/:id` | Get single internship by ID |
| POST | `/api/internships` | Create a new internship |
| PATCH | `/api/internships/:id` | Update an existing internship |
| PUT | `/api/internships/:id` | Replace an internship |
| DELETE | `/api/internships/:id` | Delete an internship |
| POST | `/api/internships/:id/applications` | Submit an application |
| GET | `/api/internships/:id/applications` | List applications (requires `x-admin-key` header) |

The current frontend lists internships and submits applications; it does not include an internship-creation form. Creating an internship is available through the `POST /api/internships` API. Application submissions are stored in the separate `applications` table.

## 14–18. Example Requests & Responses
**List / Pagination**: `GET /api/internships?page=1&limit=5&search=Intern&mode=Remote`
```json
{
  "status": "success",
  "data": [ ... ],
  "pagination": {
    "currentPage": 1,
    "limit": 5,
    "totalRecords": 9,
    "totalPages": 2
  }
}
```

**Submit Application**: `POST /api/internships/INT-001/applications`
```json
{
  "applicant_name": "Asha Rao",
  "applicant_email": "asha@example.com"
}
```

**Error Envelope (409 Duplicate / 400 Validation)**:
```json
{
  "status": "error",
  "data": null,
  "pagination": null,
  "errors": [
    {
      "field": "applicant_email",
      "message": "An application with this email has already been submitted for this internship."
    }
  ]
}
```

## 19. Test Commands & 20. Actual Test Results
```bash
npm test
```
Latest local run: **10 tests passed** (`node --test tests/*.test.js`), covering API health/root, configured CORS, all 9 seeded IDs, CRUD, pagination, search/filters, applications, duplicate prevention (`409`), closed internship (`403`), and security/validation (`400`).

## 21. Deployment URL & 22. Database Persistence on Vercel
- **Deployment URL**: `https://internship-back.vercel.app/`
- Vercel deployments require `DATABASE_URL`; writes are stored in that hosted PostgreSQL database, not in the local SQLite file.
- In Vercel Project Settings → Environment Variables, set `DATABASE_URL` to the PostgreSQL connection string for `vinithDB`, then redeploy. The API initializes the PostgreSQL schema from `db/schema.pg.sql`.
- After redeploying, verify `https://internship-back.vercel.app/api/health` returns `database: connected` and `driver: postgres`. Startup/database failures return HTTP 503; check Vercel Runtime Logs for the failure code.
- `DATABASE_URL` takes precedence over any legacy Turso setting.
- Keep database credentials only in server-side environment variables; never place them in frontend code.

## Two-Minute Walkthrough Script
1. **Open the Internship Board** (`http://127.0.0.1:5173`) and show the 9 seeded internships. The backend at `http://localhost:3000` serves JSON API responses only.
2. **Search & Filter**: Type `Frontend` in Search, then filter by Domain (`UI/UX`) and Mode (`Remote`), then click **Clear**.
3. **View Details & Closed State**: Click `INT-004` (C++ Utility Internship) to show that applications are closed.
4. **Submit Application & Duplicate Prevention**: Open `INT-001`, submit a name and email (shows `201` success), then submit the same email again to show the `409 Conflict` duplicate prevention message.
5. **API & Pagination**: Open `/api/internships?page=1&limit=5` in the browser to show the consistent JSON envelope and pagination metadata, and explain SQLite persistence locally vs. hosted PostgreSQL for Vercel production.
