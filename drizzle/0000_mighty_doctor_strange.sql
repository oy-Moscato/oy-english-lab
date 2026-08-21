CREATE TABLE `daily_notes` (
	`id` text PRIMARY KEY NOT NULL,
	`user_key` text NOT NULL,
	`note_date` text NOT NULL,
	`content` text DEFAULT '' NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `daily_notes_user_date_unique` ON `daily_notes` (`user_key`,`note_date`);--> statement-breakpoint
CREATE TABLE `review_events` (
	`id` text PRIMARY KEY NOT NULL,
	`user_key` text NOT NULL,
	`vocabulary_item_id` text NOT NULL,
	`rating` text NOT NULL,
	`previous_stage` integer NOT NULL,
	`new_stage` integer NOT NULL,
	`reviewed_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `review_events_user_reviewed_idx` ON `review_events` (`user_key`,`reviewed_at`);--> statement-breakpoint
CREATE INDEX `review_events_item_reviewed_idx` ON `review_events` (`vocabulary_item_id`,`reviewed_at`);--> statement-breakpoint
CREATE TABLE `speaking_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_key` text NOT NULL,
	`session_date` text NOT NULL,
	`prompt` text NOT NULL,
	`reflection` text DEFAULT '' NOT NULL,
	`completed_at` text,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `speaking_sessions_user_date_unique` ON `speaking_sessions` (`user_key`,`session_date`);--> statement-breakpoint
CREATE TABLE `vocabulary_items` (
	`id` text PRIMARY KEY NOT NULL,
	`user_key` text NOT NULL,
	`word` text NOT NULL,
	`phonetic` text DEFAULT '' NOT NULL,
	`meaning` text NOT NULL,
	`example` text DEFAULT '' NOT NULL,
	`part_of_speech` text DEFAULT 'word' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`review_stage` integer DEFAULT 0 NOT NULL,
	`next_review_at` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`archived_at` text
);
--> statement-breakpoint
CREATE INDEX `vocabulary_user_review_idx` ON `vocabulary_items` (`user_key`,`next_review_at`);--> statement-breakpoint
CREATE INDEX `vocabulary_user_word_idx` ON `vocabulary_items` (`user_key`,`word`);