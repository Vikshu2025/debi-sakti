import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

const bookingPage = readFileSync(new URL("./DeityPujaBookingPage.tsx", import.meta.url), "utf8");

test("booking editor keeps delivery preference selection without collecting address details", () => {
  assert.match(bookingPage, /Delivered to you/);
  assert.match(bookingPage, /onChange=\{\(\) => selectArpanFulfilment\(value\)\}/);
  assert.match(bookingPage, /fulfilment: arpanFulfilment[,}]/);
  assert.doesNotMatch(bookingPage, /Delivery Destination Details|deliveryAddress|delivery-address/);
  assert.doesNotMatch(bookingPage, /Delivery recipient|Contact mobile|Delivery instructions/);
});
