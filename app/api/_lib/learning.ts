import { and, desc, eq, gte } from "drizzle-orm";
import { getChatGPTUser, type ChatGPTUser } from "../../chatgpt-auth";
import { ensureDatabase, getDb } from "../../../db";
import {
  reflections,
  reviewEvents,
  speakingSessions,
  userPreferences,
  vocabularyItems,
} from "../../../db/schema";

export const scaffoldModes = ["zh-heavy", "bilingual", "english-first"] as const;
export type ScaffoldMode = (typeof scaffoldModes)[number];
export const DEFAULT_SCAFFOLD_MODE: ScaffoldMode = "zh-heavy";
export const speechLocales = ["en-US", "en-GB"] as const;

// Cloudflare D1 rejects statements with more than 100 bound parameters.
// Keep this local to the seeding path so future starter fields cannot silently
// turn the initial workspace insert into an oversized statement again.
export const D1_MAX_BOUND_PARAMETERS = 100;

export const starterItems = [
  {
    id: "starter-deliberate",
    itemType: "word",
    word: "deliberate",
    phonetic: "/dɪˈlɪbərət/",
    meaning: "done with intention and careful thought",
    meaningZh: "有意识的；经过认真思考的",
    definitionEn: "done with intention and careful thought",
    example: "She took a deliberate pause before answering.",
    exampleZh: "她在回答前有意识地停顿了一下。",
    partOfSpeech: "adjective",
    usageNoteZh: "常用来描述经过选择、并非下意识的动作或决定。",
    cnPitfallZh: "这里不是“慢”的意思；重点是有意为之。",
    pronunciationTipZh: "重音在第二音节 li；不要把末尾读成 /eɪt/。",
    collocationsJson: JSON.stringify(["a deliberate choice", "a deliberate pause"]),
  },
  {
    id: "starter-nuance",
    itemType: "word",
    word: "nuance",
    phonetic: "/ˈnuːɑːns/",
    meaning: "a small detail that creates a subtle difference",
    meaningZh: "细微差别；微妙之处",
    definitionEn: "a small detail that creates a subtle difference",
    example: "The translation misses the nuance of the original phrase.",
    exampleZh: "这个翻译没有传达出原句的微妙之处。",
    partOfSpeech: "noun",
    usageNoteZh: "适合谈语言、观点和情绪里不容易直接说出的细微差别。",
    cnPitfallZh: "不要只把它理解成 detail；nuance 通常强调细节造成的语气或意义变化。",
    pronunciationTipZh: "nuance 在美式英语中常接近 /nuːɑːns/，不要拆成两个重音。",
    collocationsJson: JSON.stringify(["a subtle nuance", "miss the nuance"]),
  },
  {
    id: "starter-find-your-feet",
    itemType: "phrase",
    word: "I’m still finding my feet, but I’m getting there.",
    phonetic: "/aɪm stɪl ˈfaɪndɪŋ maɪ fiːt/",
    meaning: "a natural way to describe gradual progress in a new situation",
    meaningZh: "我还在适应，不过正在慢慢上手。",
    definitionEn: "a natural way to describe gradual progress in a new situation",
    example: "I’m still finding my feet, but I’m getting there with the new workflow.",
    exampleZh: "我还在适应新的工作流程，不过已经慢慢上手了。",
    partOfSpeech: "phrase",
    usageNoteZh: "find your feet 表示在新环境中逐渐找到节奏；getting there 表示正在接近理想状态。",
    cnPitfallZh: "不要逐字说成 find my foot；这是固定表达，feet 用复数。",
    pronunciationTipZh: "finding my 连读时保持轻快；不要把每个词都读得一样重。",
    collocationsJson: JSON.stringify(["still finding my feet", "I’m getting there"]),
  },
  {
    id: "starter-think-through",
    itemType: "phrase",
    word: "Let me think that through for a second.",
    phonetic: "/let miː θɪŋk ðæt θruː/",
    meaning: "a calm way to ask for a little time to form an answer",
    meaningZh: "让我想一下这件事。",
    definitionEn: "a calm way to ask for a little time to form an answer",
    example: "Let me think that through for a second before I give you an answer.",
    exampleZh: "在回答你之前，让我先想一下这件事。",
    partOfSpeech: "phrase",
    usageNoteZh: "比直接说 I don’t know 更能表达你正在认真处理问题。",
    cnPitfallZh: "think through 后面要接被认真考虑的事情；不要说 think it for a second。",
    pronunciationTipZh: "that 的 /ð/ 要轻一些，through 拉长元音 /uː/。",
    collocationsJson: JSON.stringify(["think that through", "think it through carefully"]),
  },
  {
    id: "starter-fair-point",
    itemType: "phrase",
    word: "That’s a fair point — I hadn’t considered it that way.",
    phonetic: "/ðæts ə fer pɔɪnt/",
    meaning: "a thoughtful way to acknowledge another perspective",
    meaningZh: "这个观点很有道理——我之前没从这个角度想过。",
    definitionEn: "a thoughtful way to acknowledge another perspective",
    example: "That’s a fair point. I hadn’t considered it that way before.",
    exampleZh: "这个观点很有道理，我之前确实没从这个角度考虑过。",
    partOfSpeech: "phrase",
    usageNoteZh: "fair point 是礼貌承认对方理由值得认真考虑，不等于无条件同意。",
    cnPitfallZh: "英语里通常还要补充自己的反应；只说 yes 容易显得敷衍。",
    pronunciationTipZh: "fair point 可以自然连读，重点落在 fair 和 point。",
    collocationsJson: JSON.stringify(["That’s a fair point", "consider it that way"]),
  },
] as const;

export const demoItems = starterItems.map((item, index) => ({
  ...item,
  notes: "",
  recognitionStage: 0,
  productionStage: 0,
  recognitionNextReviewAt: new Date(Date.now() + index * 86400000).toISOString(),
  productionNextReviewAt: new Date(Date.now() + index * 86400000).toISOString(),
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  collocations: JSON.parse(item.collocationsJson) as string[],
}));

export async function starterItemId(userKey: string, starterId: string) {
  const input = new TextEncoder().encode(`${userKey}\u0000${starterId}`);
  const digest = await crypto.subtle.digest("SHA-256", input);
  const fingerprint = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
  return `starter-${fingerprint.slice(0, 32)}`;
}

export async function buildStarterRows(userKey: string, now: string) {
  return Promise.all(
    starterItems.map(async (item) => ({
      ...item,
      id: await starterItemId(userKey, item.id),
      userKey,
      notes: "",
      reviewStage: 0,
      nextReviewAt: now,
      recognitionStage: 0,
      recognitionNextReviewAt: now,
      productionStage: 0,
      productionNextReviewAt: now,
      createdAt: now,
      updatedAt: now,
    })),
  );
}

export function chunkRowsByBoundParameterLimit<T extends Record<string, unknown>>(
  rows: T[],
  limit = D1_MAX_BOUND_PARAMETERS,
) {
  if (rows.length === 0) return [];
  const parametersPerRow = Object.keys(rows[0]).length;
  if (parametersPerRow === 0 || parametersPerRow > limit) {
    throw new Error("A starter vocabulary row exceeds the D1 bound-parameter limit.");
  }

  const rowsPerStatement = Math.max(1, Math.floor(limit / parametersPerRow));
  const chunks: T[][] = [];
  for (let index = 0; index < rows.length; index += rowsPerStatement) {
    chunks.push(rows.slice(index, index + rowsPerStatement));
  }
  return chunks;
}

export type CurrentUser = {
  user: ChatGPTUser;
  userKey: string;
};

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const user = await getChatGPTUser();
  if (!user) return null;
  return { user, userKey: user.email.trim().toLowerCase() };
}

export function unauthorizedResponse() {
  return Response.json(
    { error: "请先使用 ChatGPT 登录，登录后才能同步学习数据。" },
    { status: 401 },
  );
}

export async function ensureUserWorkspace(userKey: string) {
  await ensureDatabase();
  const db = getDb();
  const preferences = await db
    .select({ userKey: userPreferences.userKey })
    .from(userPreferences)
    .where(eq(userPreferences.userKey, userKey))
    .limit(1);

  if (preferences.length === 0) {
    const rows = await buildStarterRows(userKey, new Date().toISOString());
    for (const chunk of chunkRowsByBoundParameterLimit(rows)) {
      await db.insert(vocabularyItems).values(chunk).onConflictDoNothing();
    }
    await db.insert(userPreferences).values({ userKey, scaffoldMode: DEFAULT_SCAFFOLD_MODE, speechLocale: "en-US" }).onConflictDoNothing();
  }
}

export async function getUserItems(userKey: string) {
  await ensureUserWorkspace(userKey);
  const db = getDb();
  return db
    .select()
    .from(vocabularyItems)
    .where(eq(vocabularyItems.userKey, userKey))
    .orderBy(desc(vocabularyItems.createdAt));
}

export function serializeVocabularyItem(row: typeof vocabularyItems.$inferSelect) {
  let collocations: string[] = [];
  try {
    const parsed = JSON.parse(row.collocationsJson);
    if (Array.isArray(parsed)) collocations = parsed.filter((value): value is string => typeof value === "string");
  } catch {
    collocations = [];
  }

  return {
    id: row.id,
    itemType: row.itemType,
    word: row.word,
    phonetic: row.phonetic,
    meaning: row.meaning,
    meaningZh: row.meaningZh,
    definitionEn: row.definitionEn,
    example: row.example,
    exampleZh: row.exampleZh,
    partOfSpeech: row.partOfSpeech,
    usageNoteZh: row.usageNoteZh,
    cnPitfallZh: row.cnPitfallZh,
    pronunciationTipZh: row.pronunciationTipZh,
    collocations,
    notes: row.notes,
    recognitionStage: row.recognitionStage,
    recognitionNextReviewAt: row.recognitionNextReviewAt,
    productionStage: row.productionStage,
    productionNextReviewAt: row.productionNextReviewAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export async function getUserPreferences(userKey: string) {
  await ensureUserWorkspace(userKey);
  const db = getDb();
  const [preferences] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.userKey, userKey))
    .limit(1);
  return preferences ?? { userKey, scaffoldMode: DEFAULT_SCAFFOLD_MODE, speechLocale: "en-US", updatedAt: new Date().toISOString() };
}

export function todayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export async function getTodayActivity(userKey: string) {
  await ensureUserWorkspace(userKey);
  const db = getDb();
  const start = `${todayKey()}T00:00:00.000Z`;
  const [reviews, speaking, reflection] = await Promise.all([
    db.select().from(reviewEvents).where(and(eq(reviewEvents.userKey, userKey), gte(reviewEvents.reviewedAt, start))),
    db.select().from(speakingSessions).where(eq(speakingSessions.userKey, userKey)),
    db.select().from(reflections).where(and(eq(reflections.userKey, userKey), eq(reflections.dateKey, todayKey()))),
  ]);
  return {
    reviews: reviews.filter((event) => event.reviewedAt >= start),
    speakingComplete: speaking.some((session) => session.completedAt >= start),
    reflectionComplete: reflection.length > 0,
  };
}
