import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "../../../db";
import {
  dailyNotes,
  reviewEvents,
  speakingSessions,
  vocabularyItems,
} from "../../../db/schema";
import { apiErrorResponse, unauthorizedResponse } from "../../lib/api-errors";
import { ensureStarterVocabulary } from "../../lib/seed";
import { dateKey, getRequestContext } from "../../lib/request-context";

export async function GET(request: Request) {
  const context = await getRequestContext(request);
  if (!context) return unauthorizedResponse();

  try {
    const db = await getDb();
    await ensureStarterVocabulary(db, context.userKey);

    const vocabulary = await db
      .select()
      .from(vocabularyItems)
      .where(
        and(
          eq(vocabularyItems.userKey, context.userKey),
          isNull(vocabularyItems.archivedAt),
        ),
      )
      .orderBy(asc(vocabularyItems.nextReviewAt), desc(vocabularyItems.createdAt));

    const [note] = await db
      .select()
      .from(dailyNotes)
      .where(
        and(
          eq(dailyNotes.userKey, context.userKey),
          eq(dailyNotes.noteDate, context.today),
        ),
      )
      .limit(1);

    const [speaking] = await db
      .select()
      .from(speakingSessions)
      .where(
        and(
          eq(speakingSessions.userKey, context.userKey),
          eq(speakingSessions.sessionDate, context.today),
        ),
      )
      .limit(1);

    const reviewHistory = await db
      .select({ reviewedAt: reviewEvents.reviewedAt })
      .from(reviewEvents)
      .where(eq(reviewEvents.userKey, context.userKey));

    const reviewedToday = reviewHistory.filter(
      (event) => dateKey(new Date(event.reviewedAt), context.timezone) === context.today,
    ).length;
    const now = Date.now();
    const dueCount = vocabulary.filter(
      (item) => new Date(item.nextReviewAt).getTime() <= now,
    ).length;
    const speakingCompleted = Boolean(speaking?.completedAt);
    const noteCompleted = Boolean(note?.content.trim());
    const reviewCompleted = vocabulary.length > 0 && dueCount === 0;
    const completedBlocks =
      Number(reviewCompleted || reviewedToday > 0) +
      Number(speakingCompleted) +
      Number(noteCompleted);

    return Response.json({
      user: {
        displayName: context.user.displayName,
        email: context.user.email,
      },
      timezone: context.timezone,
      today: context.today,
      vocabulary,
      speaking: speaking ?? null,
      note: note ?? null,
      stats: {
        totalVocabulary: vocabulary.length,
        dueCount,
        reviewedToday,
        speakingCompleted,
        noteCompleted,
        completedBlocks,
        progressPercent: Math.round((completedBlocks / 3) * 100),
      },
    });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
