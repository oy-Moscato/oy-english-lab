import { eq } from "drizzle-orm";
import { getDb } from "../../db";
import { vocabularyItems } from "../../db/schema";

const STARTER_VOCABULARY = [
  {
    word: "deliberate",
    phonetic: "/dɪˈlɪbərət/",
    meaning: "done with intention and careful thought",
    example: "She took a deliberate pause before answering.",
    partOfSpeech: "adjective",
  },
  {
    word: "nuance",
    phonetic: "/ˈnuːɑːns/",
    meaning: "a small detail that creates a subtle difference",
    example: "The translation misses the nuance of the original phrase.",
    partOfSpeech: "noun",
  },
  {
    word: "resilient",
    phonetic: "/rɪˈzɪliənt/",
    meaning: "able to recover quickly after difficulty",
    example: "A resilient learner keeps returning to the work.",
    partOfSpeech: "adjective",
  },
  {
    word: "articulate",
    phonetic: "/ɑːrˈtɪkjələt/",
    meaning: "able to express an idea clearly and effectively",
    example: "He can articulate complex ideas in simple language.",
    partOfSpeech: "adjective",
  },
  {
    word: "immerse",
    phonetic: "/ɪˈmɜːrs/",
    meaning: "to become deeply involved in an activity or environment",
    example: "Try to immerse yourself in English for ten minutes today.",
    partOfSpeech: "verb",
  },
];

type Database = Awaited<ReturnType<typeof getDb>>;

export async function ensureStarterVocabulary(
  db: Database,
  userKey: string,
): Promise<void> {
  const existing = await db
    .select({ id: vocabularyItems.id })
    .from(vocabularyItems)
    .where(eq(vocabularyItems.userKey, userKey))
    .limit(1);

  if (existing.length > 0) return;

  const now = new Date().toISOString();
  await db.insert(vocabularyItems).values(
    STARTER_VOCABULARY.map((item) => ({
      id: crypto.randomUUID(),
      userKey,
      ...item,
      notes: "Starter word — edit or archive it as your own library grows.",
      reviewStage: 0,
      nextReviewAt: now,
      createdAt: now,
      updatedAt: now,
    })),
  );
}
