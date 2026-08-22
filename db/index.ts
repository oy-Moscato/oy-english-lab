import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

const initializedDatabases = new WeakSet<object>();
let runtimeEnv: { DB?: D1Database } | null = null;

async function getRuntimeEnv() {
  if (!runtimeEnv) {
    const workerModule = await import("cloudflare:workers");
    runtimeEnv = workerModule.env as { DB?: D1Database };
  }
  return runtimeEnv;
}

const schemaStatements = [
  `CREATE TABLE IF NOT EXISTS vocabulary_items (
    id TEXT PRIMARY KEY NOT NULL,
    user_key TEXT NOT NULL,
    item_type TEXT NOT NULL DEFAULT 'word',
    word TEXT NOT NULL,
    phonetic TEXT NOT NULL DEFAULT '',
    meaning TEXT,
    meaning_zh TEXT NOT NULL DEFAULT '',
    definition_en TEXT NOT NULL DEFAULT '',
    example TEXT NOT NULL DEFAULT '',
    example_zh TEXT NOT NULL DEFAULT '',
    part_of_speech TEXT NOT NULL DEFAULT '',
    usage_note_zh TEXT NOT NULL DEFAULT '',
    cn_pitfall_zh TEXT,
    pronunciation_tip_zh TEXT,
    collocations_json TEXT NOT NULL DEFAULT '[]',
    notes TEXT NOT NULL DEFAULT '',
    review_stage INTEGER NOT NULL DEFAULT 0,
    next_review_at TEXT NOT NULL,
    recognition_stage INTEGER NOT NULL DEFAULT 0,
    recognition_next_review_at TEXT NOT NULL,
    production_stage INTEGER NOT NULL DEFAULT 0,
    production_next_review_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS vocabulary_items_user_key_idx ON vocabulary_items(user_key)`,
  `CREATE INDEX IF NOT EXISTS vocabulary_items_recognition_due_idx ON vocabulary_items(user_key, recognition_next_review_at)`,
  `CREATE INDEX IF NOT EXISTS vocabulary_items_production_due_idx ON vocabulary_items(user_key, production_next_review_at)`,
  `CREATE TABLE IF NOT EXISTS review_events (
    id TEXT PRIMARY KEY NOT NULL,
    user_key TEXT NOT NULL,
    item_id TEXT NOT NULL,
    mode TEXT NOT NULL,
    rating TEXT NOT NULL,
    previous_stage INTEGER NOT NULL,
    next_stage INTEGER NOT NULL,
    next_review_at TEXT NOT NULL,
    reviewed_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS review_events_user_reviewed_idx ON review_events(user_key, reviewed_at)`,
  `CREATE INDEX IF NOT EXISTS review_events_item_mode_idx ON review_events(item_id, mode)`,
  `CREATE TABLE IF NOT EXISTS user_preferences (
    user_key TEXT PRIMARY KEY NOT NULL,
    scaffold_mode TEXT NOT NULL DEFAULT 'bilingual',
    speech_locale TEXT NOT NULL DEFAULT 'en-US',
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS speaking_sessions (
    id TEXT PRIMARY KEY NOT NULL,
    user_key TEXT NOT NULL,
    prompt_id TEXT NOT NULL,
    attempt TEXT NOT NULL DEFAULT '',
    reflection TEXT NOT NULL DEFAULT '',
    self_rating INTEGER NOT NULL,
    completed_at TEXT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS speaking_sessions_user_completed_idx ON speaking_sessions(user_key, completed_at)`,
  `CREATE TABLE IF NOT EXISTS reflections (
    id TEXT PRIMARY KEY NOT NULL,
    user_key TEXT NOT NULL,
    date_key TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS reflections_user_date_idx ON reflections(user_key, date_key)`,
];

export async function ensureDatabase() {
  const workerEnv = await getRuntimeEnv();
  const database = workerEnv.DB;
  if (!database) {
    throw new Error(
      "Cloudflare D1 binding `DB` is unavailable. Set the d1 field in .openai/hosting.json to `DB`.",
    );
  }

  if (!initializedDatabases.has(database)) {
    await database.batch(schemaStatements.map((statement) => database.prepare(statement)));
    initializedDatabases.add(database);
  }
}

export function getDb() {
  if (!runtimeEnv?.DB) {
    throw new Error(
      "Cloudflare D1 binding `DB` is unavailable. Set the `d1` field in .openai/hosting.json to `DB` or let your control plane inject the real binding values before using the database."
    );
  }

  return drizzle(runtimeEnv.DB, { schema });
}
