import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Router } from "wouter";
import InformationPage, { ProfileControl, profileMenuDestinations } from "./InformationPage";
import {
  PlatformIdentityContext,
  PlatformUserIdContext,
  type PlatformIdentityContextValue,
} from "./clerk-ui-context";
import { getSatsangProfileFormState } from "./UnifiedProfilePage";
import {
  appendSocialLink,
  createEmptyPrivateProfileDraft,
  removeSocialLink,
} from "./private-profile-draft";

const identityContext: PlatformIdentityContextValue = {
  identity: { dsId: "DS-00001258", profileName: "Main Profile Name" },
  status: "ready",
  error: "",
  refresh: async () => undefined,
  saveProfileName: async profileName => ({ dsId: "DS-00001258", profileName }),
};

function renderProfile(path: "/profile" | "/community/profile", signedIn = true) {
  return renderToStaticMarkup(createElement(
    Router,
    {
      ssrPath: path,
      children: createElement(
      PlatformUserIdContext.Provider,
      { value: signedIn ? "synthetic-clerk-subject" : null },
      createElement(
        PlatformIdentityContext.Provider,
        { value: identityContext },
        createElement(InformationPage, { path }),
      ),
      ),
    },
  ));
}

test("both legacy profile URLs render the same unified profile page", () => {
  const platformRoute = renderProfile("/profile");
  const formerSatsangRoute = renderProfile("/community/profile");
  for (const html of [platformRoute, formerSatsangRoute]) {
    assert.match(html, /data-testid="unified-profile-page"/);
    assert.match(html, /Satsang profile/);
    assert.match(html, /Profile Name/);
    assert.match(html, /Profile visibility/);
    for (const removedCopy of [
      "YOUR PROFILE",
      "My Profile",
      "Manage your DEBI SAKTI identity and the profile information shown in Satsang.",
      ">01</span>",
      "DEBI SAKTI identity</h2>",
      "Your permanent ID and Profile Name belong to your platform account.",
    ]) {
      assert.doesNotMatch(html, new RegExp(removedCopy.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    }
    assert.doesNotMatch(html, /My Community Profile|My Satsang profile/);
    assert.doesNotMatch(html, /synthetic-clerk-subject/);
  }
  assert.equal(platformRoute, formerSatsangRoute);
});

test("signed-out profile shows sign-in rather than private profile fields", () => {
  const html = renderProfile("/profile", false);
  assert.match(html, /Sign in to manage your profile/);
  assert.match(html, /href="\/sign-in"/);
  assert.doesNotMatch(html, /YOUR PROFILE|My Profile|Manage your DEBI SAKTI identity/);
  assert.doesNotMatch(html, /input-unified-profile-name|textarea-unified-profile-bio|radio-profile-public|profile-communication-details/);
});

test("signed-in unified profile visibly shows optional private and professional draft fields", () => {
  const html = renderProfile("/profile");
  for (const label of [
    "Short Bio",
    "Communication Details",
    "Address line 1",
    "Address line 2",
    "Locality",
    "City / town",
    "District (if applicable)",
    "State / province",
    "PIN / postal code",
    "Country",
    "Mobile / contact number",
    "Email address",
    "Social links",
    "Profile URL",
    "Other communication details",
    "Professional / Occupational Information",
    "Profession / occupation",
    "Designation / role",
    "Organisation / business",
    "Industry / area of work",
    "Professional website / portfolio",
  ]) {
    assert.ok(html.includes(label), `Expected signed-in profile to render ${label}`);
  }
  assert.match(html, /button-add-social-link/);
  assert.match(html, /Save communication details \(unavailable\)/);
  assert.match(html, /Nothing here is sent or saved/);
  assert.match(html, /button-clear-professional-draft/);
});

test("private profile draft is blank by default and supports multiple add/remove social links", () => {
  const draft = createEmptyPrivateProfileDraft();
  assert.equal(draft.addressLine1, "");
  assert.equal(draft.mobile, "");
  assert.equal(draft.email, "");
  assert.equal(draft.profession, "");
  assert.deepEqual(draft.socialLinks, []);

  const withFirst = appendSocialLink(draft.socialLinks, "link-1");
  const withTwo = appendSocialLink(withFirst, "link-2");
  assert.equal(withTwo.length, 2);
  assert.deepEqual(withTwo.map(link => link.id), ["link-1", "link-2"]);

  const afterRemoval = removeSocialLink(withTwo, "link-1");
  assert.equal(afterRemoval.length, 1);
  assert.equal(afterRemoval[0]?.id, "link-2");
  assert.equal(removeSocialLink(afterRemoval, "link-2").length, 0);
});

test("Satsang name falls back to Profile Name and preserves a distinct saved alias", () => {
  assert.deepEqual(
    getSatsangProfileFormState({
      displayName: "Main Profile Name",
      useSatsangDisplayName: false,
      satsangDisplayName: "",
    }, "Main Profile Name"),
    { useSatsangDisplayName: false, satsangDisplayName: "" },
  );
  assert.deepEqual(
    getSatsangProfileFormState({
      displayName: "Satsang Alias",
      useSatsangDisplayName: true,
      satsangDisplayName: "Satsang Alias",
    }, "Main Profile Name"),
    { useSatsangDisplayName: true, satsangDisplayName: "Satsang Alias" },
  );
  assert.deepEqual(getSatsangProfileFormState(null, "Main Profile Name"), {
    useSatsangDisplayName: false,
    satsangDisplayName: "",
  });
});

test("Profile menu has one My Profile destination plus the unchanged Account destination", () => {
  const html = renderToStaticMarkup(createElement(
    Router,
    {
      ssrPath: "/profile",
      children: createElement(ProfileControl, { active: true, onNavigate: () => undefined }),
    },
  ));
  assert.deepEqual(profileMenuDestinations.map(({ href, label }) => [href, label]), [
    ["/profile", "My Profile"],
    ["/account", "Account"],
  ]);
  assert.match(html, /href="\/profile"/);
  assert.match(html, /href="\/account"/);
  assert.doesNotMatch(html, /href="\/community\/profile"|Satsang Profile/);
  const account = readFileSync("artifacts/debi-sakti/src/components/InformationPage.tsx", "utf8");
  assert.match(account, /if \(path === '\/account'\) return <SavedPujaDraftsPage \/>/);
});
