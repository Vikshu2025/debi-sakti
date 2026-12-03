export const COMMUNITY_POST_COMPOSER_EVENT = "satsang:post-composer";

export function requestCommunityPostComposer(open: boolean) {
  window.dispatchEvent(new CustomEvent(COMMUNITY_POST_COMPOSER_EVENT, { detail: { open } }));
}
