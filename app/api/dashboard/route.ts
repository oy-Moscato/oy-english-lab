import { and, eq, gte } from "drizzle-orm";
import { getDb } from "../../../db";
import { reflections, reviewEvents, speakingSessions } from "../../../db/schema";
import {
  demoItems,
  getCurrentUser,
  getUserItems,
  getUserPreferences,
  serializeVocabularyItem,
  todayKey,
} from "../_lib/learning";

export const dynamic = "force-dynamic";

export async function GET() {
  const current = await getCurrentUser();
  if (!current) {
    return Response.json({
      authenticated: false,
      user: null,
      preferences: { scaffoldMode: "bilingual", speechLocale: "en-US" },
      items: demoItems,
      metrics: {
        recognitionDue: null,
        productionDue: null,
        reviewedToday: null,
        speakingComplete: false,
        reflectionComplete: false,
        activityDays: [],
      },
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

    const [events, sessions, savedReflections] = await Promise.all([
      db.select().from(reviewEvents).where(and(eq(reviewEvents.userKey, current.userKey), gte(reviewEvents.reviewedAt, weekStart))),
      db.select().from(speakingSessions).where(and(eq(speakingSessions.userKey, current.userKey), gte(speakingSessions.completedAt, weekStart))),
      db.select().from(reflections).where(and(eq(reflections.userKey, current.userKey), gte(reflections.updatedAt, weekStart))),
    ]);

    const items = rows.map(serializeVocabularyItem);
    const activityDays = new Set<string>();
    events.forEach((event) => activityDays.add(event.reviewedAt.slice(0, 10)));
    sessions.forEach((session) => activityDays.add(session.completedAt.slice(0, 10)));
    savedReflections.forEach((reflection) => activityDays.add(reflection.updatedAt.slice(0, 10)));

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
    });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Unable to load dashboard" },
      { status: 500 },
    );
  }
}
