package main

import (
	"database/sql"
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"

	_ "modernc.org/sqlite"
)

var db *sql.DB

const schema = `
CREATE TABLE IF NOT EXISTS engineers (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	name TEXT NOT NULL,
	role TEXT NOT NULL,
	level TEXT NOT NULL,
	team TEXT NOT NULL,
	career_goal TEXT,
	review_cycle TEXT NOT NULL,
	jira_username TEXT,
	archived INTEGER NOT NULL DEFAULT 0,
	departure_date TEXT,
	departure_reason TEXT,
	departure_notes TEXT
);
CREATE TABLE IF NOT EXISTS performance_notes (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	engineer_id INTEGER NOT NULL,
	note_date TEXT NOT NULL,
	category TEXT NOT NULL,
	summary TEXT NOT NULL,
	details TEXT,
	impact TEXT,
	follow_up_needed BOOLEAN DEFAULT FALSE,
	review_cycle TEXT,
	FOREIGN KEY(engineer_id) REFERENCES engineers(id)
);
CREATE TABLE IF NOT EXISTS integration_credentials (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	provider TEXT NOT NULL UNIQUE,
	account_label TEXT,
	base_url TEXT,
	encrypted_secret TEXT NOT NULL,
	enabled BOOLEAN NOT NULL DEFAULT TRUE,
	deployment_type TEXT NOT NULL DEFAULT '',
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS application_settings (
	setting_key TEXT PRIMARY KEY,
	setting_value TEXT NOT NULL,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO application_settings (setting_key, setting_value)
VALUES ('theme', 'light');
CREATE TABLE IF NOT EXISTS attachments (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	original_filename TEXT NOT NULL,
	stored_filename TEXT NOT NULL UNIQUE,
	mime_type TEXT NOT NULL,
	file_size INTEGER NOT NULL,
	sha256_hash TEXT NOT NULL,
	source_system TEXT,
	source_author TEXT,
	source_date TEXT,
	caption TEXT,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS performance_note_attachments (
	note_id INTEGER NOT NULL,
	attachment_id INTEGER NOT NULL,
	PRIMARY KEY (note_id, attachment_id),
	FOREIGN KEY (note_id) REFERENCES performance_notes(id) ON DELETE CASCADE,
	FOREIGN KEY (attachment_id) REFERENCES attachments(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS goals (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	engineer_id INTEGER NOT NULL,
	title TEXT NOT NULL,
	description TEXT,
	goal_type TEXT NOT NULL,
	status TEXT NOT NULL,
	priority TEXT NOT NULL,
	start_date TEXT,
	target_date TEXT,
	completion_date TEXT,
	progress_percentage INTEGER NOT NULL DEFAULT 0
		CHECK (progress_percentage BETWEEN 0 AND 100),
	success_criteria TEXT,
	manager_notes TEXT,
	engineer_notes TEXT,
	review_cycle TEXT,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (engineer_id) REFERENCES engineers(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS one_on_ones (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	engineer_id INTEGER NOT NULL,
	meeting_date TEXT NOT NULL,
	wins TEXT,
	challenges TEXT,
	career_discussion TEXT,
	feedback TEXT,
	manager_topics TEXT,
	engineer_topics TEXT,
	private_manager_notes TEXT,
	shared_notes TEXT,
	follow_up_date TEXT,
	status TEXT NOT NULL,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (engineer_id) REFERENCES engineers(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS onboarding_profiles (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	engineer_id INTEGER NOT NULL UNIQUE,
	answers TEXT NOT NULL DEFAULT '{}',
	meeting_date TEXT,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (engineer_id) REFERENCES engineers(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS follow_ups (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	engineer_id INTEGER NOT NULL,
	source_type TEXT NOT NULL DEFAULT 'manual',
	source_id INTEGER,
	description TEXT NOT NULL,
	owner TEXT NOT NULL,
	due_date TEXT,
	status TEXT NOT NULL,
	priority TEXT NOT NULL,
	completion_date TEXT,
	notes TEXT,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (engineer_id) REFERENCES engineers(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS recognitions (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	engineer_id INTEGER NOT NULL,
	recognition_date TEXT NOT NULL,
	source TEXT NOT NULL,
	source_type TEXT NOT NULL,
	category TEXT NOT NULL,
	summary TEXT NOT NULL,
	details TEXT,
	related_work TEXT,
	review_cycle TEXT,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (engineer_id) REFERENCES engineers(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS recognition_attachments (
	recognition_id INTEGER NOT NULL,
	attachment_id INTEGER NOT NULL,
	PRIMARY KEY (recognition_id, attachment_id),
	FOREIGN KEY (recognition_id) REFERENCES recognitions(id) ON DELETE CASCADE,
	FOREIGN KEY (attachment_id) REFERENCES attachments(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS review_periods (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	label TEXT NOT NULL UNIQUE,
	start_date TEXT NOT NULL,
	end_date TEXT NOT NULL,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CHECK (end_date >= start_date)
);
CREATE TABLE IF NOT EXISTS development_plans (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	engineer_id INTEGER NOT NULL,
	title TEXT NOT NULL DEFAULT 'Personal Development Plan',
	plan_date TEXT,
	review_cycle TEXT,
	raw_markdown TEXT NOT NULL DEFAULT '',
	fields TEXT NOT NULL DEFAULT '{}',
	linked_goal_id INTEGER,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY(engineer_id) REFERENCES engineers(id) ON DELETE CASCADE,
	FOREIGN KEY(linked_goal_id) REFERENCES goals(id) ON DELETE SET NULL
);
CREATE TABLE IF NOT EXISTS ai_provider_configurations (
	provider TEXT PRIMARY KEY,
	display_name TEXT,
	base_url TEXT NOT NULL,
	model TEXT NOT NULL,
	api_version TEXT,
	encrypted_api_key TEXT,
	enabled BOOLEAN NOT NULL DEFAULT TRUE,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS ai_analyses (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	engineer_id INTEGER NOT NULL,
	provider TEXT NOT NULL,
	model TEXT NOT NULL,
	review_cycle TEXT,
	kind TEXT NOT NULL DEFAULT 'insight',
	context_summary TEXT NOT NULL DEFAULT '{}',
	context_hash TEXT NOT NULL,
	output_markdown TEXT NOT NULL,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	FOREIGN KEY (engineer_id) REFERENCES engineers(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_ai_analyses_engineer
	ON ai_analyses (engineer_id, created_at DESC);
CREATE TABLE IF NOT EXISTS users (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	email TEXT NOT NULL UNIQUE COLLATE NOCASE,
	password_hash TEXT NOT NULL,
	role TEXT NOT NULL CHECK (role IN ('manager', 'engineer')),
	engineer_id INTEGER REFERENCES engineers(id) ON DELETE CASCADE,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS sessions (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	token_hash TEXT NOT NULL UNIQUE,
	user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
	created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
	expires_at TEXT NOT NULL
);`

// resolveDatabasePath returns the path to use for the SQLite database. Relative
// paths are absolute-ized against the current working directory so the database
// lands in a stable location regardless of where the executable was launched
// from. The in-memory DSN form ("file:...?mode=memory&cache=shared") used by
// tests is returned untouched — it is a SQLite URI, not a filesystem path.
func resolveDatabasePath(path string) (string, error) {
	if strings.HasPrefix(path, "file:") {
		return path, nil
	}
	return filepath.Abs(path)
}

func openDatabase(path string) (*sql.DB, error) {
	resolved, err := resolveDatabasePath(path)
	if err != nil {
		return nil, fmt.Errorf("resolve database path: %w", err)
	}
	if dir := filepath.Dir(resolved); dir != "" && dir != "." {
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return nil, fmt.Errorf("create database directory: %w", err)
		}
	}
	database, err := sql.Open("sqlite", resolved)
	if err != nil {
		return nil, fmt.Errorf("open database: %w", err)
	}
	database.SetMaxOpenConns(1)
	if err := initializeDatabase(database); err != nil {
		database.Close()
		return nil, err
	}
	return database, nil
}

func initializeDatabase(database *sql.DB) error {
	if _, err := database.Exec("PRAGMA foreign_keys = ON"); err != nil {
		return fmt.Errorf("enable foreign keys: %w", err)
	}
	if _, err := database.Exec(schema); err != nil {
		return fmt.Errorf("initialize schema: %w", err)
	}
	if err := migrateEngineerArchiveColumns(database); err != nil {
		return fmt.Errorf("migrate engineer archive columns: %w", err)
	}
	if err := migrateEngineerJiraUsernameColumn(database); err != nil {
		return fmt.Errorf("migrate engineer jira username column: %w", err)
	}
	if err := migrateEngineerGithubUsernameColumn(database); err != nil {
		return fmt.Errorf("migrate engineer github username column: %w", err)
	}
	if err := migrateEngineerGitlabUsernameColumn(database); err != nil {
		return fmt.Errorf("migrate engineer gitlab username column: %w", err)
	}
	if err := migrateIntegrationDeploymentColumn(database); err != nil {
		return fmt.Errorf("migrate integration deployment column: %w", err)
	}
	if err := migrateNoteAuthorRoleColumn(database); err != nil {
		return fmt.Errorf("migrate note author role column: %w", err)
	}
	if err := migrateAIAnalysisKindColumn(database); err != nil {
		return fmt.Errorf("migrate AI analysis kind column: %w", err)
	}
	if err := seedManagerFromEnv(); err != nil {
		return fmt.Errorf("seed manager account: %w", err)
	}
	if err := seedDefaultReviewPeriods(database, time.Now()); err != nil {
		return fmt.Errorf("seed review periods: %w", err)
	}
	return nil
}

// migrateEngineerArchiveColumns adds the archive columns to pre-existing
// engineers tables. CREATE TABLE IF NOT EXISTS does not alter databases created
// before the columns existed, so each addition is attempted and duplicate-column
// errors are ignored.
func migrateEngineerArchiveColumns(database *sql.DB) error {
	for _, statement := range []string{
		`ALTER TABLE engineers ADD COLUMN archived INTEGER NOT NULL DEFAULT 0`,
		`ALTER TABLE engineers ADD COLUMN departure_date TEXT`,
		`ALTER TABLE engineers ADD COLUMN departure_reason TEXT`,
		`ALTER TABLE engineers ADD COLUMN departure_notes TEXT`,
	} {
		if _, err := database.Exec(statement); err != nil {
			if strings.Contains(err.Error(), "duplicate column name") {
				continue
			}
			return err
		}
	}
	return nil
}

// migrateIntegrationDeploymentColumn adds the Jira deployment-type column to
// pre-existing integration_credentials tables. An empty value means
// auto-detect; "cloud" and "server" force the Jira Cloud (REST v3 + Basic)
// or Server / Data Center (REST v2 + Bearer PAT) connection-test behavior.
func migrateIntegrationDeploymentColumn(database *sql.DB) error {
	statement := `ALTER TABLE integration_credentials ADD COLUMN deployment_type TEXT NOT NULL DEFAULT ''`
	if _, err := database.Exec(statement); err != nil {
		if strings.Contains(err.Error(), "duplicate column name") {
			return nil
		}
		return err
	}
	return nil
}

// migrateEngineerJiraUsernameColumn adds the Jira username column to
// pre-existing engineers tables so the evidence-harvest feature can match an
// engineer to their Jira user.
func migrateEngineerJiraUsernameColumn(database *sql.DB) error {
	statement := `ALTER TABLE engineers ADD COLUMN jira_username TEXT`
	if _, err := database.Exec(statement); err != nil {
		if strings.Contains(err.Error(), "duplicate column name") {
			return nil
		}
		return err
	}
	return nil
}

// migrateEngineerGithubUsernameColumn adds the GitHub username column to
// pre-existing engineers tables so the evidence-harvest feature can match an
// engineer to their GitHub account.
func migrateEngineerGithubUsernameColumn(database *sql.DB) error {
	statement := `ALTER TABLE engineers ADD COLUMN github_username TEXT`
	if _, err := database.Exec(statement); err != nil {
		if strings.Contains(err.Error(), "duplicate column name") {
			return nil
		}
		return err
	}
	return nil
}

// migrateEngineerGitlabUsernameColumn adds the GitLab username column to
// pre-existing engineers tables so the evidence-harvest feature can match an
// engineer to their GitLab account.
func migrateEngineerGitlabUsernameColumn(database *sql.DB) error {
	statement := `ALTER TABLE engineers ADD COLUMN gitlab_username TEXT`
	if _, err := database.Exec(statement); err != nil {
		if strings.Contains(err.Error(), "duplicate column name") {
			return nil
		}
		return err
	}
	return nil
}

// migrateNoteAuthorRoleColumn adds the author_role column to pre-existing
// performance_notes tables so engineer-provided context can be distinguished
// from manager-recorded evidence. Rows written before the column existed are
// manager-recorded evidence, which matches the DEFAULT.
func migrateNoteAuthorRoleColumn(database *sql.DB) error {
	statement := `ALTER TABLE performance_notes ADD COLUMN author_role TEXT NOT NULL DEFAULT 'manager'`
	if _, err := database.Exec(statement); err != nil {
		if strings.Contains(err.Error(), "duplicate column name") {
			return nil
		}
		return err
	}
	return nil
}

// migrateAIAnalysisKindColumn adds the kind column to pre-existing ai_analyses
// tables so 1:1 preparation briefs can be distinguished from holistic
// performance analyses. Rows written before the column existed are insight
// analyses, which matches the DEFAULT.
func migrateAIAnalysisKindColumn(database *sql.DB) error {
	statement := `ALTER TABLE ai_analyses ADD COLUMN kind TEXT NOT NULL DEFAULT 'insight'`
	if _, err := database.Exec(statement); err != nil {
		if strings.Contains(err.Error(), "duplicate column name") {
			return nil
		}
		return err
	}
	return nil
}

func seedDefaultReviewPeriods(database *sql.DB, now time.Time) error {
	const seedKey = "review_period_defaults_seeded"
	var seeded string
	err := database.QueryRow(`
		SELECT setting_value FROM application_settings WHERE setting_key = ?`,
		seedKey,
	).Scan(&seeded)
	if err == nil {
		return nil
	}
	if err != sql.ErrNoRows {
		return err
	}
	transaction, err := database.Begin()
	if err != nil {
		return err
	}
	defer transaction.Rollback()
	for year := now.Year() - 1; year <= now.Year()+2; year++ {
		labelYear := strconv.Itoa(year)
		for _, period := range []struct {
			suffix, startDate, endDate string
		}{
			{"H1", labelYear + "-01-01", labelYear + "-06-30"},
			{"H2", labelYear + "-07-01", labelYear + "-12-31"},
		} {
			if _, err := transaction.Exec(`
				INSERT OR IGNORE INTO review_periods (label, start_date, end_date)
				VALUES (?, ?, ?)`,
				labelYear+" "+period.suffix, period.startDate, period.endDate,
			); err != nil {
				return err
			}
		}
	}
	if _, err := transaction.Exec(`
		INSERT INTO application_settings (setting_key, setting_value)
		VALUES (?, '1')`, seedKey); err != nil {
		return err
	}
	return transaction.Commit()
}
