import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  formatDsId,
  hasVerifiedIdentityRole,
  normalizeProfileName,
} from "./platform-identity-domain";

test("DS display IDs are zero padded and expand without changing the stored number", () => {
  assert.equal(formatDsId(1n), "DS-00000001");
  assert.equal(formatDsId(1258n), "DS-00001258");
  assert.equal(formatDsId(100_000_000n), "DS-100000000");
  assert.throws(() => formatDsId("not-a-number"), /numeric/);
  assert.throws(() => formatDsId(0n), /positive/);
});

test("Profile Name is trimmed, bounded, and not required to be unique", () => {
  assert.equal(normalizeProfileName("  Durga Bhakta  "), "Durga Bhakta");
  assert.throws(() => normalizeProfileName("  "), /between 1 and 80/);
  assert.throws(() => normalizeProfileName("x".repeat(81)), /between 1 and 80/);
  assert.equal(normalizeProfileName("Same name"), normalizeProfileName("Same name"));
});

test("role permission requires active assignment, accepted verification, and exact scope", () => {
  const role = {
    roleCode: "temple_sevak",
    scopeType: "entity" as const,
    scopeIdentityId: "synthetic-entity-1",
    assignmentStatus: "active" as const,
    verificationStatus: "verified" as const,
  };
  assert.equal(hasVerifiedIdentityRole(role, "temple_sevak", { type: "entity", identityId: "synthetic-entity-1" }), true);
  assert.equal(hasVerifiedIdentityRole(role, "temple_sevak", { type: "entity", identityId: "synthetic-entity-2" }), false);
  assert.equal(hasVerifiedIdentityRole({ ...role, verificationStatus: "pending" }, "temple_sevak", { type: "entity", identityId: "synthetic-entity-1" }), false);
  assert.equal(hasVerifiedIdentityRole({ ...role, assignmentStatus: "revoked" }, "temple_sevak", { type: "entity", identityId: "synthetic-entity-1" }), false);
  assert.equal(hasVerifiedIdentityRole(role, "temple_sevak", { type: "platform" }), false);
  assert.equal(hasVerifiedIdentityRole({
    ...role, scopeType: "platform", scopeIdentityId: null, verificationStatus: "not_required",
  }, "platform_admin", { type: "platform" }), false);
});

test("person and entity identity kinds share one database-generated number column and legacy owner schemas stay provider keyed", () => {
  const schema = readFileSync("lib/db/src/schema/platform-identities.ts", "utf8");
  const migration = readFileSync("lib/db/migrations/0004_platform_identities.sql", "utf8");
  const identityTable = schema.slice(schema.indexOf('pgTable("platform_identities"'), schema.indexOf('pgTable("platform_person_profiles"'));
  assert.match(identityTable, /generatedAlwaysAsIdentity/);
  assert.match(identityTable, /identityType: text\("identity_type"\)/);
  assert.match(migration, /ds_number bigint GENERATED ALWAYS AS IDENTITY/);
  assert.match(migration, /identity_type IN \('person', 'entity'\)/);
  assert.match(migration, /prevent_platform_identity_reuse/);
  assert.match(migration, /prevent_platform_role_event_mutation/);
  assert.match(schema, /platformCommunityEntityLinks.*communities/s);
  assert.doesNotMatch(migration, /MAX\s*\(\s*id\s*\)|UPDATE\s+public\.(puja|community|profile)/i);
  const drafts = readFileSync("lib/db/src/schema/puja-booking-drafts.ts", "utf8");
  const community = readFileSync("lib/db/src/schema/community.ts", "utf8");
  assert.match(drafts, /userId: text\("user_id"\)/);
  assert.match(community, /userId: text\("user_id"\)/);
  assert.match(community, /ownerUserId: text\("owner_user_id"\)/);
});

test("identity foundation keeps encrypted contact data out of public identity responses and never stores Clerk email during mapping", () => {
  const schema = readFileSync("lib/db/src/schema/platform-identities.ts", "utf8");
  const store = readFileSync("artifacts/api-server/src/lib/platform-identity-store.ts", "utf8");
  const route = readFileSync("artifacts/api-server/src/routes/platform-identity.ts", "utf8");
  assert.match(schema, /valueCiphertext: binary\("value_ciphertext"\)/);
  assert.match(schema, /lookupHash: binary\("lookup_hash"\)/);
  assert.doesNotMatch(store, /emailAddresses|getUser\(/);
  assert.match(route, /dsId: formatDsId\(record\.dsNumber\)/);
  assert.doesNotMatch(route, /providerSubject\s*:/);
});
