# EdVyro – REST API and Persistent Data (Internship Board)

## 1. Project Overview
Full-stack Internship Board application built with Node.js, Express 5, SQLite (`better-sqlite3`), and an accessible, responsive HTML5/CSS3/Vanilla JavaScript frontend.

## 2. Assignment Objective
Implement a production-ready REST API with persistent data storage, input validation, pagination, search/filtering, complete CRUD operations, duplicate-safe internship applications, consistent JSON response envelopes, and an accessible frontend.

## 3. Features
- **Internship CRUD**: List, view, create, update, and delete internship records.
- **Search & Filtering**: Search by keyword and filter by `domain` and `mode` (`Remote`, `Hybrid`, `On-site`).
- **Pagination**: Validated `page` and `limit` parameters with `totalRecords` and `totalPages`.
- **Applications**: Submit applications with email validation, closed-internship protection (`INT-004`), and database-enforced duplicate prevention (`409 Conflict`).
- **Accessible Frontend**: Keyboard-navigable UI, ARIA live regions, Escape-to-close modal, loading/empty/error/retry states, and 360px–1440px responsive layout.
- **Secure Logging & Validation**: Parameterized SQL queries, safe `http`/`https` URL validation, malformed JSON handling, and request-ID operational logging without leaking applicant data.

## 4. Technology Stack
- **Backend**: Node.js, Express 5 (`express`)
- **Database**: SQLite (`better-sqlite3`) with foreign keys & unique constraints
- **Frontend**: HTML5, CSS3, Vanilla JavaScript (served statically by Express)
- **Testing**: Node.js built-in test runner (`node --test`)

## 5. Project Structure
```text
internship-backend/
├── api/index.js          # Vercel serverless entry point
├── db/
│   ├── schema.sql        # SQLite schema (internships & applications)
│   ├── seed.js           # Idempotent database seeder
│   └── seed.json         # 9 supplied internship records (INT-001..004, INT-101..105)
├── frontend/
│   ├── index.html        # Accessible Internship Board UI
│   ├── styles.css        # Responsive 360px-1440px styles
│   └── app.js            # Frontend API integration & modal logic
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
Open `http://localhost:3000` in your browser.

## 13. API Endpoints
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | API & database health check |
| GET | `/api/internships` | List internships (paginated, searchable, filterable) |
| GET | `/api/internships/:id` | Get single internship by ID |
| POST | `/api/internships` | Create a new internship |
| PATCH | `/api/internships/:id` | Update an existing internship |
| DELETE | `/api/internships/:id` | Delete an internship |
| POST | `/api/internships/:id/applications` | Submit an application |
| GET | `/api/internships/:id/applications` | List applications (requires `x-admin-key` header) |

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
Latest local run: **8/8 test groups passed** (`node --test tests/*.test.js`), covering health, all 9 seeded IDs, CRUD, pagination, search/filters, applications, duplicate prevention (`409`), closed internship (`403`), and security/validation (`400`).

## 21. Deployment URL & 22. Known Limitations
- **Deployment URL**: `https://internship-back.vercel.app/`
- **Important Persistence Limitation**: On Vercel serverless (`api/index.js`), SQLite in `/tmp/internships.db` is ephemeral across cold starts. For permanent production persistence on Vercel, connect a hosted PostgreSQL database (e.g., Neon or Supabase) and set `DATABASE_URL` in Vercel Environment Variables.

## Two-Minute Walkthrough Script
1. **Open the Internship Board** (`http://localhost:3000` or deployed URL) and show the 9 seeded internships.
2. **Search & Filter**: Type `Frontend` in Search, then filter by Domain (`UI/UX`) and Mode (`Remote`), then click **Clear**.
3. **View Details & Closed State**: Click `INT-004` (C++ Utility Internship) to show that applications are closed.
4. **Submit Application & Duplicate Prevention**: Open `INT-001`, submit a name and email (shows `201` success), then submit the same email again to show the `409 Conflict` duplicate prevention message.
5. **API & Pagination**: Open `/api/internships?page=1&limit=5` in the browser to show the consistent JSON envelope and pagination metadata, and explain SQLite persistence locally vs. hosted PostgreSQL for Vercel production.
