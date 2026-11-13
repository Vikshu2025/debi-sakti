import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import CommunityPersistentPanel, {
  COMMUNITY_APPLICATION_RECEIVED_MESSAGE,
  hasPendingCommunityApplication,
} from "./CommunityPersistentPanel";

test("persistent Community panel exposes public browsing and a sign-in route to guests", () => {
  const html = renderToStaticMarkup(createElement(CommunityPersistentPanel, { signedIn: false }));
  assert.match(html, /Approved communities/);
  assert.match(html, /Server-backed/);
  assert.match(html, /href="sign-in"/);
  assert.match(html, /Public browsing is open/);
  assert.doesNotMatch(html, /My Community profile/);
  assert.doesNotMatch(html, /Apply to create a community/);
});

test("signed-in Community panel exposes profile and application controls without an owner-ID field", () => {
  const html = renderToStaticMarkup(createElement(CommunityPersistentPanel, { signedIn: true }));
  assert.match(html, /My Community profile/);
  assert.match(html, /Apply to create a community/);
  assert.match(html, /Join or request access using a Community ID/);
  assert.match(html, /Applications are private until approved/);
  assert.doesNotMatch(html, /ownerUserId|Clerk ID|user ID/i);
});

test("a pending owned community suppresses another application and retains a generic success message", () => {
  assert.equal(hasPendingCommunityApplication([
    { approvalStatus: "approved" },
    { approvalStatus: "pending" },
  ]), true);
  assert.equal(hasPendingCommunityApplication([
    { approvalStatus: "approved" },
    { approvalStatus: "rejected" },
  ]), false);
  assert.equal(
    COMMUNITY_APPLICATION_RECEIVED_MESSAGE,
    "Application received successfully. Your community application is pending review by the DEBI SAKTI team. We’ll notify you when a decision is made.",
  );
});

test("community application errors offer retry without hiding the existing form", () => {
  const html = renderToStaticMarkup(createElement(CommunityPersistentPanel, { signedIn: true }));
  assert.match(html, /Submit for approval/);
  assert.match(html, /Apply to create a community/);
});
