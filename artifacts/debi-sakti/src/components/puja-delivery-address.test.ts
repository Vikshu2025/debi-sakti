import assert from "node:assert/strict";
import test from "node:test";
import {
  createEmptyPujaDeliveryAddress,
  validatePujaDeliveryAddress,
} from "./puja-draft-types";

test("a complete delivery address passes client validation", () => {
  const address = {
    ...createEmptyPujaDeliveryAddress(),
    recipientName: "Test Recipient",
    mobile: "+91 98765 43210",
    houseNumber: "12B",
    streetAddress: "Example Street",
    locality: "Example Area",
    city: "Kolkata",
    state: "West Bengal",
    pinCode: "700001",
  };
  assert.deepEqual(validatePujaDeliveryAddress(address), {});
});

test("optional delivery fields may remain blank, while required fields are identified", () => {
  const address = {
    ...createEmptyPujaDeliveryAddress(),
    recipientName: "Test Recipient",
    mobile: "9876543210",
    houseNumber: "12B",
    streetAddress: "Example Street",
    locality: "Example Area",
    city: "Kolkata",
    state: "West Bengal",
    pinCode: "700001",
  };
  assert.equal(Object.keys(validatePujaDeliveryAddress(address)).length, 0);

  const empty = validatePujaDeliveryAddress(createEmptyPujaDeliveryAddress());
  assert.equal(empty.landmark, undefined);
  assert.equal(empty.instructions, undefined);
  assert.ok(empty.recipientName);
  assert.ok(empty.mobile);
  assert.ok(empty.pinCode);
});

test("delivery contact and PIN validation reject malformed values", () => {
  const address = {
    ...createEmptyPujaDeliveryAddress(),
    recipientName: "Test Recipient",
    mobile: "123",
    houseNumber: "12B",
    streetAddress: "Example Street",
    locality: "Example Area",
    city: "Kolkata",
    state: "West Bengal",
    pinCode: "70A01",
  };
  const errors = validatePujaDeliveryAddress(address);
  assert.match(errors.mobile ?? "", /valid mobile number/);
  assert.match(errors.pinCode ?? "", /6-digit PIN/);
});
