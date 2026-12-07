import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  createEmptyPujaDeliveryAddress,
  validatePujaDeliveryAddress,
} from "./PujaCheckoutDeliveryAddressForm";

test("checkout address validation requires recipient and core destination fields", () => {
  const errors = validatePujaDeliveryAddress(createEmptyPujaDeliveryAddress());
  assert.deepEqual(Object.keys(errors).sort(), [
    "city",
    "houseNumber",
    "locality",
    "mobile",
    "pinCode",
    "recipientName",
    "state",
    "streetAddress",
  ]);
  assert.equal("landmark" in errors, false);
  assert.equal("instructions" in errors, false);
});

test("checkout address accepts valid synthetic details with optional fields blank", () => {
  const errors = validatePujaDeliveryAddress({
    recipientName: "Synthetic Recipient",
    mobile: "00000000",
    houseNumber: "Test 0",
    streetAddress: "Synthetic Street",
    locality: "Test Area",
    landmark: "",
    city: "Test City",
    state: "Test State",
    pinCode: "000000",
    instructions: "",
  });
  assert.deepEqual(errors, {});
});

test("checkout address rejects invalid mobile and non-six-digit PIN", () => {
  const errors = validatePujaDeliveryAddress({
    recipientName: "Synthetic Recipient",
    mobile: "1234",
    houseNumber: "Test 0",
    streetAddress: "Synthetic Street",
    locality: "Test Area",
    landmark: "",
    city: "Test City",
    state: "Test State",
    pinCode: "12345",
    instructions: "",
  });
  assert.equal(errors.mobile, "Enter a valid mobile number with 8 to 15 digits.");
  assert.equal(errors.pinCode, "Enter a valid 6-digit PIN code.");
});

test("checkout form preview never sends or stores the synthetic form values", () => {
  const component = readFileSync(
    "artifacts/debi-sakti/src/components/PujaCheckoutDeliveryAddressForm.tsx",
    "utf8",
  );
  assert.match(component, /Development preview · synthetic fixture/);
  assert.match(component, /does not send or save any address/);
  assert.match(component, /Preview validation passed/);
  assert.doesNotMatch(component, /fetch\(|localStorage|sessionStorage/);
});
