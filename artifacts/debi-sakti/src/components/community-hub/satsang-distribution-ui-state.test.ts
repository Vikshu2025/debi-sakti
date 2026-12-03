import assert from "node:assert/strict";
import test from "node:test";
import { getDistributionActionVisibility } from "./satsang-distribution-ui-state";

test("retry controls are independently available for failed and needs-review records", () => {
  assert.deepEqual(getDistributionActionVisibility("failed", null), {
    canDispatch: false,
    canRetry: true,
  });
  assert.deepEqual(getDistributionActionVisibility("needs_review", null), {
    canDispatch: false,
    canRetry: true,
  });
});

test("initial fake dispatch remains limited to approved or due scheduled records", () => {
  assert.deepEqual(getDistributionActionVisibility("approved", null), {
    canDispatch: true,
    canRetry: false,
  });
  assert.equal(
    getDistributionActionVisibility("scheduled", "2026-12-01T11:00:00.000Z", Date.parse("2026-12-01T10:00:00.000Z")).canDispatch,
    false,
  );
  assert.equal(
    getDistributionActionVisibility("scheduled", "2026-12-01T09:00:00.000Z", Date.parse("2026-12-01T10:00:00.000Z")).canDispatch,
    true,
  );
});
