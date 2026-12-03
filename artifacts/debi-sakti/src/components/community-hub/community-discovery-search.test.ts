import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCommunityDiscoverHref,
  buildPublicCommunitySearchApiUrl,
  filterCommunityPostsForScope,
  normalizeCommunitySearch,
  readCommunitySearchFromUrl,
} from "./community-discovery-search";

test("Community search links and API requests preserve bounded user terms", () => {
  assert.equal(normalizeCommunitySearch("  wellness  "), "wellness");
  assert.equal(readCommunitySearchFromUrl("?q=Festivals%20%26%20Culture"), "Festivals & Culture");
  assert.equal(buildCommunityDiscoverHref("  wellness & seva "), "/community/discover?q=wellness%20%26%20seva");
  assert.equal(buildPublicCommunitySearchApiUrl("  Wellness & Seva "), "/api/community/communities?search=Wellness%20%26%20Seva");
  assert.equal(buildCommunityDiscoverHref("   "), "/community/discover");
  assert.equal(buildPublicCommunitySearchApiUrl("   "), "/api/community/communities");
  assert.equal(normalizeCommunitySearch("x".repeat(140)).length, 100);
});

test("Community feed scopes use the persisted follows and memberships separately", () => {
  const posts = [
    { id: "followed", communityId: "public-followed" },
    { id: "joined", communityId: "private-joined" },
    { id: "other", communityId: "public-other" },
  ];
  const followed = new Set(["public-followed"]);
  const memberships = new Set(["private-joined"]);

  assert.deepEqual(filterCommunityPostsForScope(posts, "all", followed, memberships), posts);
  assert.deepEqual(filterCommunityPostsForScope(posts, "following", followed, memberships), [posts[0]]);
  assert.deepEqual(filterCommunityPostsForScope(posts, "communities", followed, memberships), [posts[1]]);
});
