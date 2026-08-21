import { sql } from "drizzle-orm";
import {
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const vocabularyItems = sqliteTable(
  "vocabulary_items",
  {
    id: text("id").primaryKey(),
    userKey: text("user_key").notNull(),
    word: text("word").notNull(),
    phonetic: text("phonetic").notNull().default(""),
    meaning: text("meaning").notNull(),
    example: text("example").notNull().default(""),
    partOfSpeech: text("part_of_speech").notNull().default("word"),
    notes: text("notes").notNull().default(""),
    reviewStage: integer("review_stage").notNull().default(0),
    nextReviewAt: text("next_review_at").notNull(),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    archivedAt: text("archived_at"),
  },
  (table) => ({
    userReviewIdx: index("vocabulary_user_review_idx").on(
      table.userKey,
      table.nextReviewAt,
    ),
    userWordIdx: index("vocabulary_user_word_idx").on(
      table.userKey,
      table.word,
    ),
  }),
);

export const reviewEvents = sqliteTable(
  "review_events",
  {
    id: text("id").primaryKey(),
    userKey: text("user_key").notNull(),
    vocabularyItemId: text("vocabulary_item_id").notNull(),
    rating: text("rating").notNull(),
    previousStage: integer("previous_stage").notNull(),
    newStage: integer("new_stage").notNull(),
    reviewedAt: text("reviewed_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    userReviewedIdx: index("review_events_user_reviewed_idx").on(
      table.userKey,
      table.reviewedAt,
    ),
    itemReviewedIdx: index("review_events_item_reviewed_idx").on(
      table.vocabularyItemId,
      table.reviewedAt,
    ),
  }),
);

export const speakingSessions = sqliteTable(
  "speaking_sessions",
  {
    id: text("id").primaryKey(),
    userKey: text("user_key").notNull(),
    sessionDate: text("session_date").notNull(),
    prompt: text("prompt").notNull(),
    reflection: text("reflection").notNull().default(""),
    completedAt: text("completed_at"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    userDateUnique: uniqueIndex("speaking_sessions_user_date_unique").on(
      table.userKey,
      table.sessionDate,
    ),
  }),
);

export const dailyNotes = sqliteTable(
  "daily_notes",
  {
    id: text("id").primaryKey(),
    userKey: text("user_key").notNull(),
    noteDate: text("note_date").notNull(),
    content: text("content").notNull().default(""),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    userDateUnique: uniqueIndex("daily_notes_user_date_unique").on(
      table.userKey,
      table.noteDate,
    ),
  }),
);
