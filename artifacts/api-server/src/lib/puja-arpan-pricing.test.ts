import assert from "node:assert/strict";
import { test } from "node:test";
import {
  DEFAULT_BASIC_ARPAN_EXTRA_UNIT_PRICE_INR,
  MAX_ARPAN_ITEM_QUANTITY,
  readBasicArpanExtraUnitPrice,
} from "./puja-arpan-pricing";

test("additional Basic Arpan Basket price has the documented server-side default", () => {
  assert.equal(readBasicArpanExtraUnitPrice(""), DEFAULT_BASIC_ARPAN_EXTRA_UNIT_PRICE_INR);
  assert.equal(DEFAULT_BASIC_ARPAN_EXTRA_UNIT_PRICE_INR, 369);
  assert.equal(MAX_ARPAN_ITEM_QUANTITY, 20);
});

test("authorized server configuration can revise the price only to a whole rupee amount", () => {
  assert.equal(readBasicArpanExtraUnitPrice("450"), 450);
  assert.equal(readBasicArpanExtraUnitPrice("0"), 0);
  for (const invalid of ["-1", "1.5", "1e3", "10000000", " 369x"]) {
    assert.throws(() => readBasicArpanExtraUnitPrice(invalid), /must be a whole rupee amount/);
  }
});
