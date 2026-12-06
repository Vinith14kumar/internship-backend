PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS internships (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  domain TEXT NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('Remote', 'Hybrid', 'On-site')),
  duration_weeks INTEGER CHECK (duration_weeks IS NULL OR duration_weeks > 0),
  applications_open INTEGER NOT NULL DEFAULT 1 CHECK (applications_open IN (0, 1)),
  location TEXT,
  skills TEXT NOT NULL DEFAULT '[]',
  openings INTEGER CHECK (openings IS NULL OR openings >= 0),
  apply_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  internship_id TEXT NOT NULL,
  applicant_name TEXT NOT NULL,
  applicant_email TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (internship_id) REFERENCES internships(id) ON DELETE CASCADE,
  UNIQUE (internship_id, applicant_email)
);

CREATE INDEX IF NOT EXISTS idx_internships_domain ON internships (domain);
CREATE INDEX IF NOT EXISTS idx_internships_mode ON internships (mode);
CREATE INDEX IF NOT EXISTS idx_internships_open ON internships (applications_open);
CREATE INDEX IF NOT EXISTS idx_internships_title ON internships (title);
CREATE INDEX IF NOT EXISTS idx_applications_internship_id ON applications (internship_id);
