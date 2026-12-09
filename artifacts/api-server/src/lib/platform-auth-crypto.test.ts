import assert from "node:assert/strict";
import test from "node:test";
import {
  checkPassword,
  checkUsername,
  createPublicDsId,
  hashPassword,
  verifyPassword,
} from "./platform-auth-crypto";

test("username normalization is case-insensitive without changing the displayed choice", () => {
  assert.deepEqual(checkUsername(" Devi_Sevak "), {
    valid: true,
    display: "Devi_Sevak",
    key: "devi_sevak",
  });
  assert.equal(checkUsername("ab").valid, false);
  assert.equal(checkUsername("two words").valid, false);
});

test("registration password policy rejects short and excessive values", () => {
  assert.equal(checkPassword("short"), false);
  assert.equal(checkPassword("a".repeat(12)), true);
  assert.equal(checkPassword("a".repeat(129)), false);
});

test("public DEBI SAKTI IDs are random opaque values, not username-derived", () => {
  const first = createPublicDsId();
  const second = createPublicDsId();
  assert.match(first, /^DS-[A-F0-9]{24}$/);
  assert.notEqual(first, second);
});

test("password hashes are salted, encoded, and verify without storing plaintext", async () => {
  const password = "correct horse battery staple";
  const first = await hashPassword(password);
  const second = await hashPassword(password);
  assert.notEqual(first, second);
  assert.doesNotMatch(first, new RegExp(password));
  assert.equal(await verifyPassword(password, first), true);
  assert.equal(await verifyPassword("wrong password", first), false);
});
