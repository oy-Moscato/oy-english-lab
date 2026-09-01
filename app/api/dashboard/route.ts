import { and, desc, eq, gte } from "drizzle-orm";
import { getDb } from "../../../db";
import {
  examSnapshots,
  readingSessions,
  reflections,
  reviewEvents,
  speakingSessions,
} from "../../../db/schema";
import { computeLearningFocus } from "../../../lib/adaptive-priority";
import {
  demoItems,
  getCurrentUser,
  getUserItems,
  getUserPreferences,
  serializeVocabularyItem,
  todayKey,
} from "../_lib/learning";

export const dynamic = "force-dynamic";

function parseStringArray(value: string) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export async function GET() {
  const current = await getCurrentUser();
  if (!current) {
    return Response.json({
      authenticated: false,
      user: null,
      preferences: { scaffoldMode: "zh-heavy", speechLocale: "en-US" },
      items: demoItems,
      metrics: {
        recognitionDue: null,
        productionDue: null,
        reviewedToday: null,
        speakingComplete: false,
        reflectionComplete: false,
        activityDays: [],
      },
      focus: computeLearningFocus(null, []),
      latestSnapshot: null,
    });
  }

  try {
    const rows = await getUserItems(current.userKey);
    const preferences = await getUserPreferences(current.userKey);
    const db = getDb();
    const now = new Date().toISOString();
    const start = `${todayKey()}T00:00:00.000Z`;
    const weekStartDate = new Date();
    weekStartDate.setUTCHours(0, 0, 0, 0);
    weekStartDate.setUTCDate(weekStartDate.getUTCDate() - 6);
    const weekStart = weekStartDate.toISOString();

    const [events, sessions, savedReflections, snapshots, readingHistory] = await Promise.all([
      db.select().from(reviewEvents).where(and(eq(reviewEvents.userKey, current.userKey), gte(reviewEvents.reviewedAt, weekStart))),
      db.select().from(speakingSessions).where(and(eq(speakingSessions.userKey, current.userKey), gte(speakingSessions.completedAt, weekStart))),
      db.select().from(reflections).where(and(eq(reflections.userKey, current.userKey), gte(reflections.updatedAt, weekStart))),
      db.select().from(examSnapshots).where(eq(examSnapshots.userKey, current.userKey)).orderBy(desc(examSnapshots.createdAt)).limit(1),
      db.select().from(readingSessions).where(eq(readingSessions.userKey, current.userKey)).orderBy(desc(readingSessions.completedAt)).limit(8),
    ]);

    const items = rows.map(serializeVocabularyItem);
    const activityDays = new Set<string>();
    events.forEach((event) => activityDays.add(event.reviewedAt.slice(0, 10)));
    sessions.forEach((session) => activityDays.add(session.completedAt.slice(0, 10)));
    savedReflections.forEach((reflection) => activityDays.add(reflection.updatedAt.slice(0, 10)));
    readingHistory.forEach((session) => activityDays.add(session.completedAt.slice(0, 10)));
    const latestSnapshot = snapshots[0] ?? null;
    const focus = computeLearningFocus(latestSnapshot, readingHistory.map((session) => ({
      mainIdeaCorrect: session.mainIdeaCorrect,
      evidenceCorrect: session.evidenceCorrect,
      sentenceAnalysisCorrect: session.sentenceAnalysisCorrect,
      secondPassCorrect: session.secondPassCorrect,
      durationMs: session.durationMs,
      hintCount: session.hintCount,
      errorTags: parseStringArray(session.errorTagsJson),
      completedAt: session.completedAt,
    })));

    return Response.json({
      authenticated: true,
      user: { displayName: current.user.displayName, email: current.user.email },
      preferences: {
        scaffoldMode: preferences.scaffoldMode,
        speechLocale: preferences.speechLocale,
      },
      items,
      metrics: {
        recognitionDue: rows.filter((item) => item.recognitionNextReviewAt <= now).length,
        productionDue: rows.filter((item) => item.productionNextReviewAt <= now).length,
        reviewedToday: events.filter((event) => event.reviewedAt >= start).length,
        speakingComplete: sessions.some((session) => session.completedAt >= start),
        reflectionComplete: savedReflections.some((reflection) => reflection.dateKey === todayKey()),
        activityDays: [...activityDays].sort(),
      },
      focus,
      latestSnapshot,
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to load dashboard" },
      { status: 500 },
    );
  }
}
