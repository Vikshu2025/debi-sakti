import assert from "node:assert/strict";
import test from "node:test";
import {
  getDistinctSatsangDisplayName,
  publicSatsangProfileFields,
  resolveEffectiveSatsangDisplayName,
  satsangDisplayNameFollowsProfileName,
} from "./community-profile-domain";

test("Satsang display name falls back to Profile Name when the alias is disabled or blank", () => {
  assert.equal(resolveEffectiveSatsangDisplayName({
    useSatsangDisplayName: false,
    satsangDisplayName: "Separate name",
    profileName: "Platform Name",
    legacyDisplayName: "Legacy name",
  }), "Platform Name");
  assert.equal(resolveEffectiveSatsangDisplayName({
    useSatsangDisplayName: true,
    satsangDisplayName: " ",
    profileName: "Platform Name",
    legacyDisplayName: "Legacy name",
  }), "Platform Name");
  assert.equal(resolveEffectiveSatsangDisplayName({
    useSatsangDisplayName: true,
    satsangDisplayName: "  Satsang Name  ",
    profileName: "Platform Name",
    legacyDisplayName: "Legacy name",
  }), "Satsang Name");
});

test("existing distinct Satsang names are preserved as aliases until the member opts out", () => {
  assert.equal(getDistinctSatsangDisplayName("Older Satsang Name", "Platform Name"), "Older Satsang Name");
  assert.equal(getDistinctSatsangDisplayName("Platform Name", "Platform Name"), "");
  assert.equal(getDistinctSatsangDisplayName("Older Satsang Name", null), "Older Satsang Name");
});

test("main-name edits can sync only the Satsang fallback and leave a separate alias unchanged", () => {
  assert.equal(satsangDisplayNameFollowsProfileName("Platform Name", "Platform Name"), true);
  assert.equal(satsangDisplayNameFollowsProfileName("Satsang Alias", "Platform Name"), false);
  assert.equal(satsangDisplayNameFollowsProfileName("Satsang Alias", null), false);
});

test("public profile data includes only selected Satsang name, bio and visibility", () => {
  const profile = {
    id: "synthetic-profile",
    userId: "internal-clerk-subject",
    displayName: "Public Satsang Name",
    bio: "A synthetic bio.",
    visibility: "public",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    updatedAt: new Date("2026-01-02T00:00:00.000Z"),
    privateContact: "never returned",
  };
  const publicView = publicSatsangProfileFields(profile);
  assert.deepEqual(publicView, {
    id: "synthetic-profile",
    displayName: "Public Satsang Name",
    bio: "A synthetic bio.",
    visibility: "public",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-02T00:00:00.000Z",
  });
  assert.equal(publicSatsangProfileFields({ ...profile, visibility: "private" }), null);
});
