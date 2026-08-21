import { and, eq, isNull } from "drizzle-orm";
import { getDb } from "../../../db";
import { reviewEvents, vocabularyItems } from "../../../db/schema";
import { apiErrorResponse, unauthorizedResponse } from "../../lib/api-errors";
import { getRequestContext } from "../../lib/request-context";
import { RATINGS, scheduleReview } from "../../lib/review-schedule.mjs";

export async function POST(request: Request) {
  const context = await getRequestContext(request);
  if (!context) return unauthorizedResponse();

  try {
    const payload = (await request.json()) as {
      id?: string;
      rating?: string;
    };
    if (!payload.id || !payload.rating || !RATINGS.includes(payload.rating)) {
      return Response.json(
        { error: "id and a valid rating are required" },
        { status: 400 },
      );
    }

    const db = await getDb();
    const [item] = await db
      .select()
      .from(vocabularyItems)
      .where(
        and(
          eq(vocabularyItems.id, payload.id),
          eq(vocabularyItems.userKey, context.userKey),
          isNull(vocabularyItems.archivedAt),
        ),
      )
      .limit(1);

    if (!item) return Response.json({ error: "vocabulary item not found" }, { status: 404 });

    const now = new Date().toISOString();
    const schedule = scheduleReview({
      stage: item.reviewStage,
      rating: payload.rating,
      now,
    });

    await db
      .update(vocabularyItems)
      .set({
        reviewStage: schedule.newStage,
        nextReviewAt: schedule.nextReviewAt,
        updatedAt: now,
      })
      .where(eq(vocabularyItems.id, item.id));

    await db.insert(reviewEvents).values({
      id: crypto.randomUUID(),
      userKey: context.userKey,
      vocabularyItemId: item.id,
      rating: payload.rating,
      previousStage: schedule.previousStage,
      newStage: schedule.newStage,
      reviewedAt: now,
    });

    const [updatedItem] = await db
      .select()
      .from(vocabularyItems)
      .where(eq(vocabularyItems.id, item.id))
      .limit(1);

    return Response.json({ item: updatedItem, schedule });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
