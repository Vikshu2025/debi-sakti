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

test("Unified Profile displays DS identity and editable Profile Name without redundant intro copy or Clerk subject", () => {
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
  assert.match(html, /DEBI SAKTI ID/);
  assert.match(html, /Satsang profile/);
  assert.match(html, /checkbox-use-satsang-display-name/);
  assert.match(html, /radio-profile-private/);
  assert.match(html, /radio-profile-public/);
  assert.match(html, /Synthetic Profile/);
  assert.doesNotMatch(html, /synthetic_clerk_subject_do_not_display/);
  assert.doesNotMatch(html, /DEBI SAKTI User ID/);
  assert.doesNotMatch(html, /All real accounts, bookings, transactional carts/);
  assert.match(html, /data-testid="platform-profile-cover"/);
  assert.match(html, /src="\/visuals\/user-dashboard-cover-user\.jpg"/);
  assert.match(html, /data-testid="input-platform-profile-photo"/);
  assert.ok(html.indexOf('data-testid="platform-profile-cover"') < html.indexOf('aria-label="DEBI SAKTI identity details"'));
  assert.doesNotMatch(html, /Profile · development preview|Informational preview · coming soon|DEBI SAKTI ID: Not available yet/);
  assert.doesNotMatch(html, /YOUR PROFILE|My Profile|Manage your DEBI SAKTI identity and the profile information shown in Satsang\./);
  assert.doesNotMatch(html, /DEBI SAKTI identity<\/h2>|Your permanent ID and Profile Name belong to your platform account\.|>01<\/span>/);
});

test("platform readiness notice appears on Account, not DEBI SAKTI Profile", () => {
  const profile = renderToStaticMarkup(createElement(
    Router,
    { ssrPath: "/profile" },
    createElement(InformationPage, { path: "/profile" }),
  ));
  const account = renderToStaticMarkup(createElement(
    Router,
    { ssrPath: "/account" },
    createElement(InformationPage, { path: "/account" }),
  ));
  assert.doesNotMatch(profile, /All real accounts, bookings, transactional carts/);
  assert.match(account, /All real accounts, bookings, transactional carts/);
  assert.match(account, /Event registration remains paused\./);
});

test("Account and Community identity displays never render Clerk subjects", () => {
  const drafts = readFileSync("artifacts/debi-sakti/src/components/SavedPujaDraftsPage.tsx", "utf8");
  const community = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityHub.tsx", "utf8");
  assert.doesNotMatch(drafts, /DEBI SAKTI User ID|<code>\{userId\}/);
  assert.doesNotMatch(community, /DEBI SAKTI User ID|<code>\{platformUserId\}/);
  assert.match(drafts, /identity\?\.dsId/);
  assert.match(community, /identity\?\.dsId/);
});
