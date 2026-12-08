import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import CommunityPersistentPanel, {
  CommunityApplicationGate,
  COMMUNITY_APPLICATION_LIMIT_MESSAGE,
  COMMUNITY_APPLICATION_RECEIVED_MESSAGE,
  countPendingCommunityApplications,
  matchesCommunityApplication,
  pendingCommunityApplicationsNotice,
} from "./CommunityPersistentPanel";

function renderPanel(signedIn: boolean, section: "discover" | "profile" | "all" | "communities", deferInitialLoad = false) {
  const path = section === "all" ? "/community" : `/community/${section}`;
  return renderToStaticMarkup(
    createElement(
      Router,
      {
        ssrPath: path,
        children: createElement(CommunityPersistentPanel, { signedIn, section, deferInitialLoad }),
      },
    ),
  );
}

test("persistent Community panel exposes public browsing and a sign-in route to guests", () => {
  const html = renderPanel(false, "discover");
  assert.match(html, /Discover Satsangs/);
  assert.doesNotMatch(html, /Server-backed|Persistent Community/);
  assert.match(html, /href="\/sign-in"/);
  assert.match(html, /Browse public Satsangs/);
  assert.doesNotMatch(html, /My Satsang profile/);
  assert.doesNotMatch(html, /Apply to create a Satsang/);
});

test("Discover keeps public search and profile/activity summaries without the content archive", () => {
  const html = renderPanel(false, "discover");
  const searchIndex = html.indexOf('data-testid="input-community-public-search"');
  const overviewIndex = html.indexOf('data-testid="community-discover-overview"');
  assert.ok(searchIndex >= 0, "Discover should keep its public Satsang search");
  assert.ok(overviewIndex > searchIndex, "profile and activity summaries should follow Discover results");
  for (const label of ["Demography", "Activity History"]) {
    assert.ok(html.includes(label), `Discover is missing ${label}`);
  }
  for (const removedCopy of [
    "YOUR ACCOUNT",
    "Your content and activity",
    "These summaries are not connected to account records yet",
    "Content Archive",
    "Published",
    "Unpublished",
    "Saved Contents",
  ]) {
    assert.ok(!html.includes(removedCopy), `Discover should no longer show ${removedCopy}`);
  }
  assert.doesNotMatch(html, /count unavailable/);
  assert.match(html, /not collected or displayed/);
  assert.match(html, /No activity is inferred or shown as a record/);
  assert.match(html, /href="\/sign-in"/);
});

test("Preview-safe Discover and account panels defer database-backed reads until an explicit action", () => {
  const discover = renderPanel(false, "discover", true);
  assert.match(discover, /Search approved public Satsangs/);
  assert.match(discover, /Search when you choose to load approved public Satsangs/);
  assert.doesNotMatch(discover, /Loading approved Satsangs|No approved public Satsangs are available yet/);

  const account = renderPanel(true, "communities", true);
  assert.match(account, /Preview-safe mode: Satsang account data is not loaded automatically/);
  assert.match(account, /data-testid="button-load-community-data"/);
  assert.doesNotMatch(account, /Apply to create a Satsang/);
  const source = readFileSync("artifacts/debi-sakti/src/components/community-hub/CommunityPersistentPanel.tsx", "utf8");
  assert.match(source, /if \(!shouldLoad\) \{\s*setLoading\(false\);\s*return;/);
});

test("signed-in Community panel exposes profile and application controls without an owner-ID field", () => {
  const html = renderPanel(true, "all");
  assert.match(html, /My Satsang profile/);
  assert.match(html, /Checking application availability/);
  assert.match(html, /Checking your pending Satsang applications/);
  assert.doesNotMatch(html, /Submit for approval/);
  assert.match(html, /Join or request access using a Satsang ID/);
  assert.doesNotMatch(html, /ownerUserId|Clerk ID|user ID/i);
});

test("Satsang Profile no longer contains the DEBI SAKTI cover/photo area and retains the real profile form", () => {
  const html = renderPanel(true, "profile");
  const examplesIndex = html.indexOf('data-testid="community-profile-illustrative-preview"');
  assert.ok(examplesIndex >= 0, "the Satsang profile preview remains available");
  assert.doesNotMatch(html, /platform-profile-cover|platform-profile-photo-picker|input-platform-profile-photo/);
  assert.doesNotMatch(html, /user-dashboard-cover-user\.jpg/);
  assert.match(html, /aria-label="Satsang profile"/);
  assert.doesNotMatch(html, /community-live__head/);
  assert.doesNotMatch(html, /Finding meaning through wisdom|128|Followers · sample|Visibility · private example/);
  assert.match(html, /My Satsangs/);
  assert.match(html, /My Posts \/ Contributions/);
  for (const platform of ["WhatsApp", "Facebook", "Instagram", "LinkedIn", "YouTube", "X\/Twitter", "Telegram", "Other"]) {
    assert.match(html, new RegExp(platform));
  }
  assert.match(html, /not saved/);
  assert.match(html, /not active links or connected accounts/);
  assert.match(html, /data-testid="button-save-community-profile"/);
  assert.match(html, /data-testid="input-community-profile-name"/);
  assert.match(html, /data-testid="input-community-profile-bio"/);
  assert.match(html, /data-testid="select-community-profile-visibility"/);
  assert.match(html, /data-testid="button-save-community-profile"/);
  assert.match(html, /My Satsang profile<\/h3>/);
  assert.doesNotMatch(html, /community-profile-connections|YOUR CONNECTIONS|More than Friends|Pending Friend Requests/);
});

test("guest Satsang Profile does not show the DEBI SAKTI cover/photo preview or real profile editor", () => {
  const html = renderPanel(false, "profile");
  assert.doesNotMatch(html, /platform-profile-cover|platform-profile-photo-picker|input-platform-profile-photo/);
  assert.doesNotMatch(html, /user-dashboard-cover-user\.jpg/);
  assert.doesNotMatch(html, /Illustrative demo profile|Followers · sample/);
  assert.doesNotMatch(html, /input-community-profile-name|input-community-profile-bio|button-save-community-profile/);
  assert.doesNotMatch(html, /Edit my actual profile/);
  assert.match(html, /data-testid="community-profile-signin"/);
  assert.match(html, /href="\/sign-in"/);
  assert.doesNotMatch(html, /community-profile-connections|YOUR CONNECTIONS|More than Friends|Pending Friend Requests/);
});

test("application gate shows loading first and post-fetch UI for zero through three pending applications", () => {
  const form = createElement("section", { className: "community-live__form-card" },
    createElement("h3", null, "Apply to create a Satsang"),
    createElement("form", null, createElement("input", { value: "Synthetic retained value", readOnly: true })),
  );
  const renderGate = (count: number | null) => renderToStaticMarkup(createElement(
    CommunityApplicationGate,
    {
      pendingApplicationCount: count,
      busy: false,
      loading: false,
      onRefresh: () => undefined,
      children: form,
    },
  ));

  const loadingHtml = renderGate(null);
  assert.match(loadingHtml, /Checking application availability/);
  assert.match(loadingHtml, /Checking your pending Satsang applications/);
  assert.doesNotMatch(loadingHtml, /Synthetic retained value/);

  for (const [count, remaining] of [[0, 3], [1, 2], [2, 1]] as const) {
    const html = renderGate(count);
    assert.match(html, new RegExp(`${count} of 3 pending application slots used`));
    assert.match(html, new RegExp(`${remaining} pending application slots? remaining`));
    assert.match(html, /Apply to create a Satsang/);
    assert.match(html, /Synthetic retained value/);
    assert.doesNotMatch(html, new RegExp(COMMUNITY_APPLICATION_LIMIT_MESSAGE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  }

  const fullHtml = renderGate(3);
  assert.match(fullHtml, /3 of 3 pending application slots used/);
  assert.match(fullHtml, new RegExp(COMMUNITY_APPLICATION_LIMIT_MESSAGE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.doesNotMatch(fullHtml, /Apply to create a Satsang|Synthetic retained value/);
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
  assert.match(COMMUNITY_APPLICATION_LIMIT_MESSAGE, /maximum limit of 3 pending Satsang applications/);
  assert.equal(
    COMMUNITY_APPLICATION_RECEIVED_MESSAGE,
    "Application received successfully. Your Satsang application is pending review by the DEBI SAKTI team. We’ll notify you when a decision is made.",
  );
  assert.equal(pendingCommunityApplicationsNotice(1), COMMUNITY_APPLICATION_RECEIVED_MESSAGE);
  assert.match(pendingCommunityApplicationsNotice(2), /2 Satsang applications have been received successfully/);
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

test("the server-confirmation notice is separate from application form fields", () => {
  const html = renderToStaticMarkup(createElement(CommunityApplicationGate, {
    pendingApplicationCount: 1,
    busy: false,
    loading: false,
    onRefresh: () => undefined,
    children: createElement("form", null, createElement("input", { value: "Synthetic form value", readOnly: true })),
  }));
  assert.match(html, new RegExp(COMMUNITY_APPLICATION_RECEIVED_MESSAGE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  assert.match(html, /role="status"/);
  assert.match(html, /Synthetic form value/);
  assert.doesNotMatch(html, new RegExp(`value="${COMMUNITY_APPLICATION_RECEIVED_MESSAGE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`));
});
