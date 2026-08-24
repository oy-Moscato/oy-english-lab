import { sql } from "drizzle-orm";
import { index, integer, real, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const vocabularyItems = sqliteTable(
  "vocabulary_items",
  {
    id: text("id").primaryKey(),
    userKey: text("user_key").notNull(),
    itemType: text("item_type").notNull().default("word"),
    word: text("word").notNull(),
    phonetic: text("phonetic").notNull().default(""),
    // Legacy P0-compatible field. P1 never silently replaces it.
    meaning: text("meaning"),
    meaningZh: text("meaning_zh").notNull().default(""),
    definitionEn: text("definition_en").notNull().default(""),
    example: text("example").notNull().default(""),
    exampleZh: text("example_zh").notNull().default(""),
    partOfSpeech: text("part_of_speech").notNull().default(""),
    usageNoteZh: text("usage_note_zh").notNull().default(""),
    cnPitfallZh: text("cn_pitfall_zh"),
    pronunciationTipZh: text("pronunciation_tip_zh"),
    collocationsJson: text("collocations_json").notNull().default("[]"),
    notes: text("notes").notNull().default(""),
    // Legacy P0 track, retained for additive migration compatibility.
    reviewStage: integer("review_stage").notNull().default(0),
    nextReviewAt: text("next_review_at").notNull(),
    recognitionStage: integer("recognition_stage").notNull().default(0),
    recognitionNextReviewAt: text("recognition_next_review_at").notNull(),
    productionStage: integer("production_stage").notNull().default(0),
    productionNextReviewAt: text("production_next_review_at").notNull(),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    userKeyIdx: index("vocabulary_items_user_key_idx").on(table.userKey),
    recognitionDueIdx: index("vocabulary_items_recognition_due_idx").on(
      table.userKey,
      table.recognitionNextReviewAt,
    ),
    productionDueIdx: index("vocabulary_items_production_due_idx").on(
      table.userKey,
      table.productionNextReviewAt,
    ),
  }),
);

export const reviewEvents = sqliteTable(
  "review_events",
  {
    id: text("id").primaryKey(),
    userKey: text("user_key").notNull(),
    itemId: text("item_id").notNull(),
    mode: text("mode").notNull(),
    rating: text("rating").notNull(),
    previousStage: integer("previous_stage").notNull(),
    nextStage: integer("next_stage").notNull(),
    nextReviewAt: text("next_review_at").notNull(),
    reviewedAt: text("reviewed_at").notNull(),
  },
  (table) => ({
    userReviewedIdx: index("review_events_user_reviewed_idx").on(
      table.userKey,
      table.reviewedAt,
    ),
    itemModeIdx: index("review_events_item_mode_idx").on(
      table.itemId,
      table.mode,
    ),
  }),
);

export const userPreferences = sqliteTable("user_preferences", {
  userKey: text("user_key").primaryKey(),
  scaffoldMode: text("scaffold_mode").notNull().default("zh-heavy"),
  speechLocale: text("speech_locale").notNull().default("en-US"),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const speakingSessions = sqliteTable(
  "speaking_sessions",
  {
    id: text("id").primaryKey(),
    userKey: text("user_key").notNull(),
    promptId: text("prompt_id").notNull(),
    attempt: text("attempt").notNull().default(""),
    reflection: text("reflection").notNull().default(""),
    selfRating: integer("self_rating").notNull(),
    completedAt: text("completed_at").notNull(),
  },
  (table) => ({
    userCompletedIdx: index("speaking_sessions_user_completed_idx").on(
      table.userKey,
      table.completedAt,
    ),
  }),
);

export const reflections = sqliteTable(
  "reflections",
  {
    id: text("id").primaryKey(),
    userKey: text("user_key").notNull(),
    dateKey: text("date_key").notNull(),
    content: text("content").notNull(),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    userDateIdx: index("reflections_user_date_idx").on(
      table.userKey,
      table.dateKey,
    ),
  }),
);

export const examSnapshots = sqliteTable(
  "exam_snapshots",
  {
    id: text("id").primaryKey(),
    userKey: text("user_key").notNull(),
    examType: text("exam_type").notNull(),
    examDate: text("exam_date"),
    totalScore: real("total_score").notNull(),
    listeningScore: real("listening_score").notNull(),
    readingScore: real("reading_score").notNull(),
    writingTranslationScore: real("writing_translation_score").notNull(),
    sourceType: text("source_type").notNull().default("manual"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    userCreatedIdx: index("exam_snapshots_user_created_idx").on(
      table.userKey,
      table.createdAt,
    ),
  }),
);

export const readingSessions = sqliteTable(
  "reading_sessions",
  {
    id: text("id").primaryKey(),
    userKey: text("user_key").notNull(),
    passageId: text("passage_id").notNull(),
    startedAt: text("started_at").notNull(),
    completedAt: text("completed_at").notNull(),
    durationMs: integer("duration_ms").notNull(),
    mainIdeaOptionId: text("main_idea_option_id").notNull(),
    mainIdeaCorrect: integer("main_idea_correct", { mode: "boolean" }).notNull(),
    mainIdeaDurationMs: integer("main_idea_duration_ms").notNull(),
    evidenceSentenceId: text("evidence_sentence_id").notNull(),
    evidenceCorrect: integer("evidence_correct", { mode: "boolean" }).notNull(),
    evidenceDurationMs: integer("evidence_duration_ms").notNull(),
    sentenceOptionId: text("sentence_option_id").notNull(),
    sentenceAnalysisCorrect: integer("sentence_analysis_correct", { mode: "boolean" }).notNull(),
    sentenceDurationMs: integer("sentence_duration_ms").notNull(),
    hintUsageJson: text("hint_usage_json").notNull().default("{}"),
    hintCount: integer("hint_count").notNull().default(0),
    errorTagsJson: text("error_tags_json").notNull().default("[]"),
    vocabularySelectedJson: text("vocabulary_selected_json").notNull().default("[]"),
    secondPassOptionId: text("second_pass_option_id").notNull(),
    secondPassCorrect: integer("second_pass_correct", { mode: "boolean" }).notNull(),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => ({
    userCompletedIdx: index("reading_sessions_user_completed_idx").on(
      table.userKey,
      table.completedAt,
    ),
    userPassageIdx: index("reading_sessions_user_passage_idx").on(
      table.userKey,
      table.passageId,
    ),
  }),
);
