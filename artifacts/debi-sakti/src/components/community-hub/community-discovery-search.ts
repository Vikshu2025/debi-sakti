export const COMMUNITY_SEARCH_MAX_LENGTH = 100;

export function normalizeCommunitySearch(value: string): string {
  return value.trim().slice(0, COMMUNITY_SEARCH_MAX_LENGTH);
}

export function readCommunitySearchFromUrl(search: string): string {
  return normalizeCommunitySearch(new URLSearchParams(search).get("q") ?? "");
}

export function buildCommunityDiscoverHref(value: string): string {
  const query = normalizeCommunitySearch(value);
  return query ? `/community/discover?q=${encodeURIComponent(query)}` : "/community/discover";
}

export function buildPublicCommunitySearchApiUrl(value: string): string {
  const query = normalizeCommunitySearch(value);
  return query ? `/api/community/communities?search=${encodeURIComponent(query)}` : "/api/community/communities";
}

export type CommunityFeedScope = "all" | "following" | "communities";

export function filterCommunityPostsForScope<T extends { communityId: string }>(
  posts: T[],
  scope: CommunityFeedScope,
  followedCommunityIds: ReadonlySet<string>,
  memberCommunityIds: ReadonlySet<string>,
): T[] {
  if (scope === "following") return posts.filter(post => followedCommunityIds.has(post.communityId));
  if (scope === "communities") return posts.filter(post => memberCommunityIds.has(post.communityId));
  return posts;
}
