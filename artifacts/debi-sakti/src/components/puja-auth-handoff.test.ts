import test from "node:test";
import assert from "node:assert/strict";
import { shouldLoadOwnedPujaDraft } from "./puja-auth-handoff";

test("identifying the signed-in owner does not suppress the initial draft fetch", () => {
  assert.equal(shouldLoadOwnedPujaDraft("clerk-owner", "draft-one", null), true);
});
test("only the successfully loaded owner/draft pair suppresses repeat loading", () => {
  assert.equal(shouldLoadOwnedPujaDraft("clerk-owner", "draft-one", "clerk-owner:draft-one"), false);
  assert.equal(shouldLoadOwnedPujaDraft("clerk-owner", "draft-two", "clerk-owner:draft-one"), true);
  assert.equal(shouldLoadOwnedPujaDraft("new-owner", "draft-one", "clerk-owner:draft-one"), true);
});
test("guest and absent draft IDs do not trigger owner-only requests", () => {
  assert.equal(shouldLoadOwnedPujaDraft(null, "draft-one", null), false);
  assert.equal(shouldLoadOwnedPujaDraft("clerk-owner", null, null), false);
});
