CREATE TABLE feedback (
 id TEXT PRIMARY KEY NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 kind TEXT NOT NULL,
 message TEXT NOT NULL,
 screen TEXT NOT NULL DEFAULT '',
 version TEXT NOT NULL DEFAULT '',
 season INTEGER,
 phase TEXT NOT NULL DEFAULT '',
 session_hash TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'new',
 owner_note TEXT NOT NULL DEFAULT '',
 reviewed_at TEXT
);
--> statement-breakpoint
CREATE INDEX feedback_created_idx ON feedback(created_at);
--> statement-breakpoint
CREATE INDEX feedback_session_idx ON feedback(session_hash, created_at);
