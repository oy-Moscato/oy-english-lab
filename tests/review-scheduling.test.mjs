import assert from "node:assert/strict";
import test from "node:test";
import { isReviewMode, isReviewRating, scheduleReview } from "../lib/review-scheduling.ts";

test("recognition and production schedules are isolated", () => {
  const now = new Date("2026-08-22T00:00:00.000Z");
  const recognition = scheduleReview({ mode: "recognition", rating: "good", stage: 1, now });
  const production = scheduleReview({ mode: "production", rating: "good", stage: 1, now });

  assert.equal(recognition.nextStage, 2);
  assert.equal(production.nextStage, 2);
  assert.notEqual(recognition.nextReviewAt, production.nextReviewAt);
  assert.equal(recognition.nextReviewAt, "2026-08-25T00:00:00.000Z");
  assert.equal(production.nextReviewAt, "2026-08-24T00:00:00.000Z");
});

test("again resets the selected track only", () => {
  const result = scheduleReview({ mode: "production", rating: "again", stage: 5, now: new Date("2026-08-22T00:00:00.000Z") });
  assert.deepEqual(result, { nextStage: 0, nextReviewAt: "2026-08-22T00:00:00.000Z", days: 0 });
});

test("review payload guards accept only the two track modes and four ratings", () => {
  assert.equal(isReviewMode("recognition"), true);
  assert.equal(isReviewMode("production"), true);
  assert.equal(isReviewMode("both"), false);
  assert.equal(isReviewRating("again"), true);
  assert.equal(isReviewRating("easy"), true);
  assert.equal(isReviewRating("mastered"), false);
});
