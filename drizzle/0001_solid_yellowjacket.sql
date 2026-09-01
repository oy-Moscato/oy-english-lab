CREATE TABLE `exam_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`user_key` text NOT NULL,
	`exam_type` text NOT NULL,
	`exam_date` text,
	`total_score` real NOT NULL,
	`listening_score` real NOT NULL,
	`reading_score` real NOT NULL,
	`writing_translation_score` real NOT NULL,
	`source_type` text DEFAULT 'manual' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `exam_snapshots_user_created_idx` ON `exam_snapshots` (`user_key`,`created_at`);--> statement-breakpoint
CREATE TABLE `reading_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_key` text NOT NULL,
	`passage_id` text NOT NULL,
	`started_at` text NOT NULL,
	`completed_at` text NOT NULL,
	`duration_ms` integer NOT NULL,
	`main_idea_option_id` text NOT NULL,
	`main_idea_correct` integer NOT NULL,
	`main_idea_duration_ms` integer NOT NULL,
	`evidence_sentence_id` text NOT NULL,
	`evidence_correct` integer NOT NULL,
	`evidence_duration_ms` integer NOT NULL,
	`sentence_option_id` text NOT NULL,
	`sentence_analysis_correct` integer NOT NULL,
	`sentence_duration_ms` integer NOT NULL,
	`hint_usage_json` text DEFAULT '{}' NOT NULL,
	`hint_count` integer DEFAULT 0 NOT NULL,
	`error_tags_json` text DEFAULT '[]' NOT NULL,
	`vocabulary_selected_json` text DEFAULT '[]' NOT NULL,
	`second_pass_option_id` text NOT NULL,
	`second_pass_correct` integer NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `reading_sessions_user_completed_idx` ON `reading_sessions` (`user_key`,`completed_at`);--> statement-breakpoint
CREATE INDEX `reading_sessions_user_passage_idx` ON `reading_sessions` (`user_key`,`passage_id`);
