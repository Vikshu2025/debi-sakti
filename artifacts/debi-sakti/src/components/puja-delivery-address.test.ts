import assert from "node:assert/strict";
import test from "node:test";
import {
  capturePujaDeliveryAddressFieldChange,
  createEmptyPujaDeliveryAddress,
  validatePujaDeliveryAddress,
} from "./puja-draft-types";

test("delivery field changes capture currentTarget before a deferred state updater runs", () => {
  for (const [field, value] of [
    ["streetAddress", "Example Street"],
    ["instructions", "Leave at reception"],
  ] as const) {
    const event: { currentTarget: { value: string } | null } = {
      currentTarget: { value },
    };
    const update = capturePujaDeliveryAddressFieldChange(event, field);

    // React clears SyntheticEvent.currentTarget after dispatch. The state updater
    // may run later, so it must use the synchronously captured string.
    event.currentTarget = null;
    assert.ok(update);
    const next = update(createEmptyPujaDeliveryAddress());
    assert.equal(next[field], value);
  }
});

test("a missing delivery input target does not produce a deferred updater", () => {
  assert.equal(
    capturePujaDeliveryAddressFieldChange({ currentTarget: null }, "streetAddress"),
    null,
  );
});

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
