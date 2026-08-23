CREATE TABLE `reflections` (
	`id` text PRIMARY KEY NOT NULL,
	`user_key` text NOT NULL,
	`date_key` text NOT NULL,
	`content` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `reflections_user_date_idx` ON `reflections` (`user_key`,`date_key`);--> statement-breakpoint
CREATE TABLE `review_events` (
	`id` text PRIMARY KEY NOT NULL,
	`user_key` text NOT NULL,
	`item_id` text NOT NULL,
	`mode` text NOT NULL,
	`rating` text NOT NULL,
	`previous_stage` integer NOT NULL,
	`next_stage` integer NOT NULL,
	`next_review_at` text NOT NULL,
	`reviewed_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `review_events_user_reviewed_idx` ON `review_events` (`user_key`,`reviewed_at`);--> statement-breakpoint
CREATE INDEX `review_events_item_mode_idx` ON `review_events` (`item_id`,`mode`);--> statement-breakpoint
CREATE TABLE `speaking_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`user_key` text NOT NULL,
	`prompt_id` text NOT NULL,
	`attempt` text DEFAULT '' NOT NULL,
	`reflection` text DEFAULT '' NOT NULL,
	`self_rating` integer NOT NULL,
	`completed_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `speaking_sessions_user_completed_idx` ON `speaking_sessions` (`user_key`,`completed_at`);--> statement-breakpoint
CREATE TABLE `user_preferences` (
	`user_key` text PRIMARY KEY NOT NULL,
	`scaffold_mode` text DEFAULT 'bilingual' NOT NULL,
	`speech_locale` text DEFAULT 'en-US' NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `vocabulary_items` (
	`id` text PRIMARY KEY NOT NULL,
	`user_key` text NOT NULL,
	`item_type` text DEFAULT 'word' NOT NULL,
	`word` text NOT NULL,
	`phonetic` text DEFAULT '' NOT NULL,
	`meaning` text,
	`meaning_zh` text DEFAULT '' NOT NULL,
	`definition_en` text DEFAULT '' NOT NULL,
	`example` text DEFAULT '' NOT NULL,
	`example_zh` text DEFAULT '' NOT NULL,
	`part_of_speech` text DEFAULT '' NOT NULL,
	`usage_note_zh` text DEFAULT '' NOT NULL,
	`cn_pitfall_zh` text,
	`pronunciation_tip_zh` text,
	`collocations_json` text DEFAULT '[]' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`review_stage` integer DEFAULT 0 NOT NULL,
	`next_review_at` text NOT NULL,
	`recognition_stage` integer DEFAULT 0 NOT NULL,
	`recognition_next_review_at` text NOT NULL,
	`production_stage` integer DEFAULT 0 NOT NULL,
	`production_next_review_at` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE INDEX `vocabulary_items_user_key_idx` ON `vocabulary_items` (`user_key`);--> statement-breakpoint
CREATE INDEX `vocabulary_items_recognition_due_idx` ON `vocabulary_items` (`user_key`,`recognition_next_review_at`);--> statement-breakpoint
CREATE INDEX `vocabulary_items_production_due_idx` ON `vocabulary_items` (`user_key`,`production_next_review_at`);