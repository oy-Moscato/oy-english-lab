import assert from "node:assert/strict";
import test from "node:test";
import { readingTasks } from "../app/content/reading-passages.ts";
import { scoreReadingAttempt } from "../lib/reading-diagnostic.ts";

const task = readingTasks[0];

function input(overrides = {}) {
  return {
    mainIdeaOptionId: task.mainIdea.correctId,
    evidenceSentenceId: task.evidence.correctSentenceId,
    sentenceOptionId: task.sentence.correctId,
    secondPassOptionId: task.mainIdea.correctId,
    durationMs: 180_000,
    mainIdeaDurationMs: 50_000,
    evidenceDurationMs: 45_000,
    sentenceDurationMs: 45_000,
    hintUsage: { mainIdea: false, evidence: false, sentence: false },
    selfErrorTags: [],
    vocabularySelected: [],
    ...overrides,
  };
}

test("server scoring separates main idea from evidence location", () => {
  const result = scoreReadingAttempt(task, input({ evidenceSentenceId: "s1" }));
  assert.equal(result.correctness.mainIdea, true);
  assert.equal(result.correctness.evidence, false);
  assert.ok(result.errorTags.includes("evidence_location"));
  assert.match(result.feedback.interpretation, /证据定位/);
});

test("sentence errors use the task-specific diagnostic tag", () => {
  const result = scoreReadingAttempt(task, input({ sentenceOptionId: "a" }));
  assert.equal(result.correctness.sentenceAnalysis, false);
  assert.ok(result.errorTags.includes(task.sentence.errorTag));
  assert.match(result.feedback.interpretation, /而不是简单增加背单词数量/);
});

test("second-pass correction is stored separately from first answer", () => {
  const result = scoreReadingAttempt(task, input({ mainIdeaOptionId: "b" }));
  assert.equal(result.correctness.mainIdea, false);
  assert.equal(result.correctness.secondPass, true);
});
