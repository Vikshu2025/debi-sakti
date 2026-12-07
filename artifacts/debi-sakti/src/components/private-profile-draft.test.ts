import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  appendSocialLink,
  clearCommunicationDraft,
  clearProfessionalDraft,
  createEmptyPrivateProfileDraft,
  removeSocialLink,
} from "./private-profile-draft";

const pageSource = readFileSync(new URL("./UnifiedProfilePage.tsx", import.meta.url), "utf8");

test("private profile draft starts blank and supports multiple social links", () => {
  const draft = createEmptyPrivateProfileDraft();
  for (const [field, value] of Object.entries(draft)) {
    if (field === "socialLinks") assert.deepEqual(value, []);
    else assert.equal(value, "", `${field} should be optional and blank`);
  }

  const links = [
    { id: "link-1", platform: "Instagram", url: "https://example.invalid/one" },
  ];
  const twoLinks = appendSocialLink(links, "link-2");
  const threeLinks = appendSocialLink(twoLinks, "link-3");
  assert.equal(threeLinks.length, 3);
  assert.equal(threeLinks[1]?.platform, "");

  const afterRemove = removeSocialLink(threeLinks, "link-2");
  assert.deepEqual(afterRemove.map(link => link.id), ["link-1", "link-3"]);
  assert.deepEqual(removeSocialLink(afterRemove, "link-1").map(link => link.id), ["link-3"]);
});

test("clear actions remove communication and professional values independently", () => {
  const filled = {
    ...createEmptyPrivateProfileDraft(),
    addressLine1: "Synthetic address",
    mobile: "0000000000",
    email: "preview@example.invalid",
    profession: "Synthetic profession",
    organisation: "Synthetic organisation",
    socialLinks: [{ id: "social", platform: "Other", url: "https://example.invalid" }],
  };
  const communicationCleared = clearCommunicationDraft(filled);
  assert.equal(communicationCleared.addressLine1, "");
  assert.equal(communicationCleared.mobile, "");
  assert.equal(communicationCleared.email, "");
  assert.equal(communicationCleared.socialLinks.length, 0);
  assert.equal(communicationCleared.profession, "Synthetic profession");

  const professionalCleared = clearProfessionalDraft(communicationCleared);
  assert.equal(professionalCleared.profession, "");
  assert.equal(professionalCleared.organisation, "");
});

test("unified profile visibly renders the optional communication and professional fields", () => {
  for (const label of [
    "Short Bio (optional)",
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
    assert.ok(pageSource.includes(label), `Expected profile UI to include ${label}`);
  }
  assert.match(pageSource, /button-add-social-link/);
  assert.match(pageSource, /button-remove-social-link/);
  assert.match(pageSource, /Save communication details \(unavailable\)/);
  assert.match(pageSource, /Nothing here is sent or saved/);
});

test("private draft fields are not included in the existing public Satsang profile save request", () => {
  const saveBody = pageSource.match(/body:\s*JSON\.stringify\(\{([\s\S]*?)\}\),/)?.[1];
  assert.ok(saveBody, "expected the existing profile update payload");
  for (const privateField of [
    "addressLine1", "mobile", "email", "socialLinks",
    "otherCommunicationDetails", "profession", "professionalWebsite",
  ]) {
    assert.ok(!saveBody.includes(privateField), `${privateField} must not be sent to the public-profile endpoint`);
  }
});
