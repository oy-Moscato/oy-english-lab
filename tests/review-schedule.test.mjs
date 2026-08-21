import assert from "node:assert/strict";
import test from "node:test";
import {
  REVIEW_INTERVAL_DAYS,
  scheduleReview,
} from "../app/lib/review-schedule.mjs";

const now = new Date("2026-08-21T10:00:00.000Z");

test("again returns a card to the immediate queue", () => {
  const result = scheduleReview({ stage: 4, rating: "again", now });
  assert.equal(result.newStage, 0);
  assert.equal(result.intervalDays, 0);
  assert.equal(result.nextReviewAt, now.toISOString());
});

test("hard keeps a mature card at its current interval", () => {
  const result = scheduleReview({ stage: 2, rating: "hard", now });
  assert.equal(result.newStage, 2);
  assert.equal(result.intervalDays, REVIEW_INTERVAL_DAYS[2]);
  assert.equal(result.nextReviewAt, "2026-08-24T10:00:00.000Z");
});

test("good advances one explainable stage", () => {
  const result = scheduleReview({ stage: 0, rating: "good", now });
  assert.equal(result.newStage, 1);
  assert.equal(result.intervalDays, 1);
  assert.equal(result.nextReviewAt, "2026-08-22T10:00:00.000Z");
});

test("easy advances two stages but caps at the thirty-day interval", () => {
  const result = scheduleReview({ stage: 4, rating: "easy", now });
  assert.equal(result.newStage, 5);
  assert.equal(result.intervalDays, 30);
  assert.equal(result.nextReviewAt, "2026-09-20T10:00:00.000Z");
});
