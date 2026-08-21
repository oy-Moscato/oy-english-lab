export const REVIEW_INTERVAL_DAYS = Object.freeze([0, 1, 3, 7, 14, 30]);
export const RATINGS = Object.freeze(["again", "hard", "good", "easy"]);

export function scheduleReview({ stage = 0, rating, now = new Date() }) {
  if (!RATINGS.includes(rating)) {
    throw new Error(`Unsupported review rating: ${rating}`);
  }

  const currentStage = Math.max(0, Math.min(5, Number(stage) || 0));
  const currentTime = now instanceof Date ? new Date(now) : new Date(now);
  if (Number.isNaN(currentTime.getTime())) {
    throw new Error("A valid review timestamp is required");
  }

  let newStage = currentStage;
  if (rating === "again") newStage = 0;
  if (rating === "good") newStage = Math.min(5, currentStage + 1);
  if (rating === "easy") newStage = Math.min(5, currentStage + 2);

  const intervalDays = rating === "again"
    ? 0
    : REVIEW_INTERVAL_DAYS[newStage];
  const nextReview = new Date(currentTime);
  nextReview.setUTCDate(nextReview.getUTCDate() + intervalDays);

  return {
    previousStage: currentStage,
    newStage,
    intervalDays,
    nextReviewAt: nextReview.toISOString(),
  };
}
