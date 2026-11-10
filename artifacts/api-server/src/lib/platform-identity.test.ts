import assert from "node:assert/strict";
import test from "node:test";
import express from "express";
import { requireVerifiedPlatformEmail } from "./platform-identity";

test("account service requests require a server-verified email", async t => {
  const app = express();
  app.use((req, res, next) => {
    if (req.get("x-test-user")) res.locals.platformUserId = req.get("x-test-user");
    next();
  });
  app.get("/allowed", requireVerifiedPlatformEmail(async userId => userId === "verified-account"), (_req, res) => {
    res.json({ ok: true });
  });
  app.get("/lookup-error", requireVerifiedPlatformEmail(async () => {
    throw new Error("test-only lookup failure");
  }), (_req, res) => {
    res.json({ ok: true });
  });

  const server = app.listen(0);
  await new Promise<void>(resolve => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  t.after(async () => {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  });
  const root = `http://127.0.0.1:${address.port}`;

  const anonymous = await fetch(`${root}/allowed`);
  assert.equal(anonymous.status, 401);

  const unverified = await fetch(`${root}/allowed`, { headers: { "x-test-user": "unverified-account" } });
  assert.equal(unverified.status, 403);
  assert.equal((await unverified.json() as { code: string }).code, "EMAIL_VERIFICATION_REQUIRED");

  const verified = await fetch(`${root}/allowed`, { headers: { "x-test-user": "verified-account" } });
  assert.equal(verified.status, 200);

  const unavailable = await fetch(`${root}/lookup-error`, { headers: { "x-test-user": "verified-account" } });
  assert.equal(unavailable.status, 503);
  assert.equal((await unavailable.json() as { code: string }).code, "EMAIL_VERIFICATION_STATUS_UNAVAILABLE");
});
