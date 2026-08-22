export type ReviewMode = "recognition" | "production";
export type ReviewRating = "again" | "hard" | "good" | "easy";

const intervalsByMode: Record<ReviewMode, number[]> = {
  recognition: [0, 1, 3, 7, 14, 30, 60, 120],
  production: [0, 1, 2, 5, 10, 21, 45, 90],
};

export function scheduleReview({
  mode,
  rating,
  stage,
  now = new Date(),
}: {
  mode: ReviewMode;
  rating: ReviewRating;
  stage: number;
  now?: Date;
}) {
  const safeStage = Math.max(0, Math.min(stage, 7));
  const intervals = intervalsByMode[mode];
  let nextStage = safeStage;
  let days = intervals[safeStage] ?? 1;

  if (rating === "again") {
    nextStage = 0;
    days = 0;
  } else if (rating === "hard") {
    nextStage = safeStage;
    days = Math.max(1, Math.round((intervals[safeStage] ?? 1) * 0.75));
  } else if (rating === "good") {
    nextStage = Math.min(7, safeStage + 1);
    days = Math.max(1, intervals[nextStage] ?? 1);
  } else {
    nextStage = Math.min(7, safeStage + 2);
    days = Math.max(1, Math.round((intervals[nextStage] ?? 1) * 1.75));
  }

  const nextReviewAt = new Date(now.getTime() + days * 24 * 60 * 60 * 1000).toISOString();
  return { nextStage, nextReviewAt, days };
}

export function isReviewMode(value: unknown): value is ReviewMode {
  return value === "recognition" || value === "production";
}

export function isReviewRating(value: unknown): value is ReviewRating {
  return value === "again" || value === "hard" || value === "good" || value === "easy";
}
