import assert from "node:assert/strict";
import test from "node:test";

import { parseClusterRepsInput } from "./training-prescription.ts";

test("parses complete cluster structures", () => {
  assert.deepEqual(parseClusterRepsInput("2+2+2"), { message: "", valid: true, values: [2, 2, 2] });
  assert.deepEqual(parseClusterRepsInput("3+3+3").values, [3, 3, 3]);
  assert.deepEqual(parseClusterRepsInput("4+2+2").values, [4, 2, 2]);
  assert.deepEqual(parseClusterRepsInput(" 2 + 2 + 2 ").values, [2, 2, 2]);
});

test("keeps intermediate input invalid until the sequence is complete", () => {
  for (const value of ["", "2+", "2+2+"]) {
    assert.equal(parseClusterRepsInput(value).valid, false, value);
  }
  assert.deepEqual(parseClusterRepsInput("2").values, [2]);
  assert.equal(parseClusterRepsInput("2+2+2").valid, true);
});

test("rejects malformed or non-positive cluster structures", () => {
  for (const value of ["2++2", "0+2", "2+-2", "2.5+2", "dos+dos"]) {
    assert.equal(parseClusterRepsInput(value).valid, false, value);
  }
});
