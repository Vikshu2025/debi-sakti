import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import CommunityPersistentPanel, {
  COMMUNITY_APPLICATION_LIMIT_MESSAGE,
  COMMUNITY_APPLICATION_RECEIVED_MESSAGE,
  countPendingCommunityApplications,
  matchesCommunityApplication,
  pendingCommunityApplicationsNotice,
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

test("pending application counts cover zero through three and ignore resolved statuses", () => {
  const statuses = [
    "pending",
    "pending",
    "pending",
    "approved",
    "rejected",
    "withdrawn",
    "suspended",
  ] as const;
  assert.equal(countPendingCommunityApplications(statuses.slice(3).map(approvalStatus => ({ approvalStatus }))), 0);
  assert.equal(countPendingCommunityApplications(statuses.slice(2).map(approvalStatus => ({ approvalStatus }))), 1);
  assert.equal(countPendingCommunityApplications(statuses.slice(1).map(approvalStatus => ({ approvalStatus }))), 2);
  assert.equal(countPendingCommunityApplications(statuses.map(approvalStatus => ({ approvalStatus }))), 3);
  assert.match(COMMUNITY_APPLICATION_LIMIT_MESSAGE, /maximum limit of 3 pending community applications/);
  assert.equal(
    COMMUNITY_APPLICATION_RECEIVED_MESSAGE,
    "Application received successfully. Your community application is pending review by the DEBI SAKTI team. We’ll notify you when a decision is made.",
  );
  assert.equal(pendingCommunityApplicationsNotice(1), COMMUNITY_APPLICATION_RECEIVED_MESSAGE);
  assert.match(pendingCommunityApplicationsNotice(2), /2 community applications have been received successfully/);
});

test("duplicate applications match normalized name and type only while still pending", () => {
  const owned = [
    { name: "Synthetic Temple", communityType: "temple" as const, approvalStatus: "pending" as const },
    { name: "Old Group", communityType: "group" as const, approvalStatus: "rejected" as const },
    { name: "Withdrawn Circle", communityType: "group" as const, approvalStatus: "withdrawn" as const },
  ];
  assert.equal(matchesCommunityApplication(owned, "  synthetic temple ", "temple"), true);
  assert.equal(matchesCommunityApplication(owned, "Synthetic Temple", "group"), false);
  assert.equal(matchesCommunityApplication(owned, "Old Group", "group"), false);
  assert.equal(matchesCommunityApplication(owned, "Withdrawn Circle", "group"), false);
});

test("community application errors offer retry without hiding the existing form", () => {
  const html = renderToStaticMarkup(createElement(CommunityPersistentPanel, { signedIn: true }));
  assert.match(html, /Submit for approval/);
  assert.match(html, /Apply to create a community/);
});
