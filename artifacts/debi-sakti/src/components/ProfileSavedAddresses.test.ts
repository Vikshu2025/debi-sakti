import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const page = readFileSync("artifacts/debi-sakti/src/components/PersonalPage.tsx", "utf8");
const component = readFileSync("artifacts/debi-sakti/src/components/ProfileSavedAddresses.tsx", "utf8");
const addressType = readFileSync("artifacts/debi-sakti/src/components/puja-draft-types.ts", "utf8");
const checkout = readFileSync("artifacts/debi-sakti/src/components/PujaCheckoutPage.tsx", "utf8");

test("saved-address management appears only on the Profile page in development", () => {
  assert.match(page, /isProfile && import\.meta\.env\.DEV && <ProfileSavedAddresses \/>/);
  assert.doesNotMatch(addressType, /savedAddress|profileAddress/);
});

test("Profile address UI uses owner-scoped API calls and never browser storage", () => {
  assert.match(component, /fetch\("\/api\/profile\/addresses"/);
  assert.match(component, /method: isEdit \? "PATCH" : "POST"/);
  assert.match(component, /method: "DELETE"/);
  assert.match(component, /credentials: "same-origin"/);
  assert.doesNotMatch(component, /localStorage|sessionStorage/);
  assert.doesNotMatch(component, /userId\s*:/);
});

test("address entry stays unavailable when storage is disabled or email is unverified", () => {
  assert.match(component, /PROFILE_ADDRESS_STORAGE_DISABLED/);
  assert.match(component, /Saved-address storage is disabled in this development preview/);
  assert.match(component, /Verify an email address on your account/);
  assert.match(component, /visibleState === "ready" && editing === null/);
  assert.match(component, /visibleState === "ready" && \(/);
});

test("checkout can suggest Preferred without selecting it; drafts remain address-free", () => {
  assert.match(component, /Only one address can be Preferred/);
  assert.match(checkout, /Preferred · suggestion/);
  assert.match(checkout, /selectedAddressId, setSelectedAddressId] = useState\(''\)/);
  assert.match(checkout, /Confirm selected address for this checkout/);
  const draftData = addressType.slice(
    addressType.indexOf("export type PujaDraftData"),
    addressType.indexOf("export type PujaDraftQuote"),
  );
  assert.doesNotMatch(draftData, /address:/);
});
