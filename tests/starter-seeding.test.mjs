import assert from "node:assert/strict";
import test from "node:test";
import {
  buildStarterRows,
  chunkRowsByBoundParameterLimit,
  D1_MAX_BOUND_PARAMETERS,
  starterItemId,
} from "../app/api/_lib/learning.ts";

test("starter vocabulary inserts stay below the D1 bound-parameter limit", async () => {
  const rows = await buildStarterRows("learner@example.test", "2026-09-01T00:00:00.000Z");
  const chunks = chunkRowsByBoundParameterLimit(rows);

  assert.deepEqual(chunks.map((chunk) => chunk.length), [4, 1]);
  for (const chunk of chunks) {
    const boundParameters = Object.keys(chunk[0]).length * chunk.length;
    assert.ok(boundParameters <= D1_MAX_BOUND_PARAMETERS);
  }
});

test("starter vocabulary IDs are stable and isolated per user", async () => {
  const first = await starterItemId("first@example.test", "starter-deliberate");
  const firstAgain = await starterItemId("first@example.test", "starter-deliberate");
  const second = await starterItemId("second@example.test", "starter-deliberate");

  assert.equal(first, firstAgain);
  assert.notEqual(first, second);
  assert.equal(first.includes("first@example.test"), false);
});
