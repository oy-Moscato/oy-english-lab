import assert from "node:assert/strict";
import test from "node:test";
import {
  computeLearningFocus,
  defaultCet4Prior,
} from "../lib/adaptive-priority.ts";

function session(overrides = {}) {
  return {
    mainIdeaCorrect: true,
    evidenceCorrect: true,
    sentenceAnalysisCorrect: true,
    secondPassCorrect: true,
    durationMs: 120_000,
    hintCount: 0,
    errorTags: [],
    completedAt: "2026-08-24T00:00:00.000Z",
    ...overrides,
  };
}

test("CET-4 prior initially makes reading the explainable focus", () => {
  const focus = computeLearningFocus(defaultCet4Prior, []);
  assert.equal(focus.title, "阅读理解");
  assert.equal(focus.statuses.reading, "重点提升");
  assert.match(focus.reason, /CET-4|阅读表现明显低于/);
  assert.equal(focus.evidenceSummary.insufficient, true);
});

test("stable recent evidence gradually lowers reading priority", () => {
  const focus = computeLearningFocus(defaultCet4Prior, [
    session({ durationMs: 220_000, completedAt: "2026-08-20T00:00:00.000Z" }),
    session({ durationMs: 200_000, completedAt: "2026-08-21T00:00:00.000Z" }),
    session({ durationMs: 140_000, completedAt: "2026-08-22T00:00:00.000Z" }),
    session({ durationMs: 120_000, completedAt: "2026-08-23T00:00:00.000Z" }),
  ]);
  assert.equal(focus.statuses.reading, "逐步降低权重");
  assert.match(focus.reason, /耗时正在下降/);
});

test("repeated syntax evidence changes the next task reason", () => {
  const focus = computeLearningFocus(defaultCet4Prior, [
    session({ sentenceAnalysisCorrect: false, errorTags: ["syntax_parsing"], completedAt: "2026-08-21T00:00:00.000Z" }),
    session({ sentenceAnalysisCorrect: false, errorTags: ["syntax_parsing"], completedAt: "2026-08-22T00:00:00.000Z" }),
    session({ sentenceAnalysisCorrect: false, errorTags: ["syntax_parsing"], completedAt: "2026-08-23T00:00:00.000Z" }),
  ]);
  assert.equal(focus.title, "长句结构");
  assert.match(focus.reason, /长句结构/);
});
