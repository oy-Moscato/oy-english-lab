import { and, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { reviewEvents, vocabularyItems } from "../../../db/schema";
import { isReviewMode, isReviewRating, scheduleReview } from "../../../lib/review-scheduling";
import {
  ensureUserWorkspace,
  getCurrentUser,
  serializeVocabularyItem,
  unauthorizedResponse,
} from "../_lib/learning";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const current = await getCurrentUser();
  if (!current) return unauthorizedResponse();

  try {
    const payload = (await request.json()) as Record<string, unknown>;
    const itemId = typeof payload.itemId === "string" ? payload.itemId : "";
    const mode = payload.mode;
    const rating = payload.rating;
    if (!itemId || !isReviewMode(mode) || !isReviewRating(rating)) {
      return Response.json({ error: "itemId、mode 和 rating 无效。" }, { status: 400 });
    }

    await ensureUserWorkspace(current.userKey);
    const db = getDb();
    const [item] = await db
      .select()
      .from(vocabularyItems)
      .where(and(eq(vocabularyItems.id, itemId), eq(vocabularyItems.userKey, current.userKey)))
      .limit(1);
    if (!item) return Response.json({ error: "item not found" }, { status: 404 });

    const previousStage = mode === "recognition" ? item.recognitionStage : item.productionStage;
    const scheduled = scheduleReview({ mode, rating, stage: previousStage });
    const reviewedAt = new Date().toISOString();
    const updates = mode === "recognition"
      ? { recognitionStage: scheduled.nextStage, recognitionNextReviewAt: scheduled.nextReviewAt, updatedAt: reviewedAt }
      : { productionStage: scheduled.nextStage, productionNextReviewAt: scheduled.nextReviewAt, updatedAt: reviewedAt };

    const [updated] = await db
      .update(vocabularyItems)
      .set(updates)
      .where(and(eq(vocabularyItems.id, itemId), eq(vocabularyItems.userKey, current.userKey)))
      .returning();
    if (!updated) return Response.json({ error: "item update failed" }, { status: 500 });
    await db.insert(reviewEvents).values({
      id: crypto.randomUUID(),
      userKey: current.userKey,
      itemId,
      mode,
      rating,
      previousStage,
      nextStage: scheduled.nextStage,
      nextReviewAt: scheduled.nextReviewAt,
      reviewedAt,
    });

    return Response.json({
      item: serializeVocabularyItem(updated),
      mode,
      rating,
      nextStage: scheduled.nextStage,
      nextReviewAt: scheduled.nextReviewAt,
    });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to save review" }, { status: 500 });
  }
}
