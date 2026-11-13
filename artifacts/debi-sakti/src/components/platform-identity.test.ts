import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import InformationPage from "./InformationPage";
import {
  PlatformIdentityContext,
  PlatformUserIdContext,
  type PlatformIdentityContextValue,
} from "./clerk-ui-context";

const identityContext: PlatformIdentityContextValue = {
  identity: { dsId: "DS-00001258", profileName: "Synthetic Profile" },
  status: "ready",
  error: "",
  refresh: async () => undefined,
  saveProfileName: async profileName => ({ dsId: "DS-00001258", profileName }),
};

test("Profile displays DS identity and editable Profile Name without rendering the Clerk subject", () => {
  const html = renderToStaticMarkup(createElement(
    Router,
    { ssrPath: "/profile" },
    createElement(
      PlatformUserIdContext.Provider,
      { value: "synthetic_clerk_subject_do_not_display" },
      createElement(
        PlatformIdentityContext.Provider,
        { value: identityContext },
        createElement(InformationPage, { path: "/profile" }),
      ),
    ),
  ));
  assert.match(html, /DS-00001258/);
  assert.match(html, /Profile Name/);
  assert.match(html, /Synthetic Profile/);
  assert.doesNotMatch(html, /synthetic_clerk_subject_do_not_display/);
  assert.doesNotMatch(html, /DEBI SAKTI User ID/);
});

test("Account and Community identity displays never render Clerk subjects", () => {
  const drafts = readFileSync("artifacts/debi-sakti/src/components/SavedPujaDraftsPage.tsx", "utf8");
  const community = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityHub.tsx", "utf8");
  assert.doesNotMatch(drafts, /DEBI SAKTI User ID|<code>\{userId\}/);
  assert.doesNotMatch(community, /DEBI SAKTI User ID|<code>\{platformUserId\}/);
  assert.match(drafts, /identity\?\.dsId/);
  assert.match(community, /identity\?\.dsId/);
});
