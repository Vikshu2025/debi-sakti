import test from "node:test";
import assert from "node:assert/strict";
import {
  getPujaDraftLoadState,
  parsePujaAuthHandoffEnvelope,
  shouldLoadOwnedPujaDraft,
} from "./puja-auth-handoff";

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

test("saved draft loading states keep failed or unauthorized drafts out of the empty editor", () => {
  assert.equal(getPujaDraftLoadState("owner", true, null, null, ""), "not-requested");
  assert.equal(getPujaDraftLoadState(null, false, "draft-one", null, ""), "sign-in-required");
  assert.equal(getPujaDraftLoadState(null, true, "draft-one", null, ""), "checking-owner");
  assert.equal(getPujaDraftLoadState("owner", true, "draft-one", null, ""), "loading");
  assert.equal(getPujaDraftLoadState("owner", true, "draft-one", null, "API unavailable"), "failed");
  assert.equal(getPujaDraftLoadState(
    "owner",
    true,
    "draft-one",
    "owner:draft-one",
    "",
  ), "loaded");
});

test("expired authentication handoffs return an explicit recovery error", () => {
  const result = parsePujaAuthHandoffEnvelope(
    JSON.stringify({
      token: "a".repeat(40),
      expiresAt: 1_000,
      path: "/dash-mahavidya/kali",
    }),
    1_001,
  );
  assert.equal(result.envelope, null);
  assert.match(result.error ?? "", /expired/i);
  assert.match(result.error ?? "", /not saved as an account draft/i);
  assert.match(result.error ?? "", /Account/i);
});

test("malformed authentication handoffs return a safe re-entry message", () => {
  for (const raw of [
    "{",
    JSON.stringify({ token: "short", expiresAt: 5_000, path: "/dash-mahavidya/kali" }),
    JSON.stringify({ token: "a".repeat(40), expiresAt: Number.NaN, path: "/dash-mahavidya/kali" }),
    JSON.stringify({ token: "a".repeat(40), expiresAt: 5_000, path: "//attacker.example" }),
  ]) {
    const result = parsePujaAuthHandoffEnvelope(raw, 1_000);
    assert.equal(result.envelope, null);
    assert.match(result.error ?? "", /could not be recovered/i);
    assert.match(result.error ?? "", /not saved as an account draft/i);
    assert.match(result.error ?? "", /re-enter/i);
  }
});

test("missing handoffs are not reported as expired or malformed", () => {
  assert.deepEqual(parsePujaAuthHandoffEnvelope(null, 1_000), {
    envelope: null,
    error: null,
  });
});
