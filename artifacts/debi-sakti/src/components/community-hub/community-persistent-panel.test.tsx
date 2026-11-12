import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import CommunityPersistentPanel from "./CommunityPersistentPanel";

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
