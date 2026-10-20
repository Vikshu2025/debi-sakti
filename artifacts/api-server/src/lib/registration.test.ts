import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import express from "express";
import type { AddressInfo } from "node:net";
import { createRegistrationRouter } from "../routes/event-registration";
import { persistRegistration, validateRegistration, RegistrationLimiter, type RegistrationStore, type RegistrationRow } from "./registration-service";

const input = () => ({ email: "synthetic@example.invalid", consent: true as const, submissionToken: randomUUID(), website: "" });
class MemoryStore implements RegistrationStore {
  rows: RegistrationRow[] = [];
  fail = false;
  async ready() { if (this.fail) throw Error("SECRET DATABASE DETAIL"); }
  async insertOrReplay(row: RegistrationRow) {
    if (this.fail) throw Error("SECRET DATABASE DETAIL");
    const old = this.rows.find(item => item.submissionTokenHash === row.submissionTokenHash);
    if (old) return old.payloadHash === row.payloadHash
      ? { kind: "persisted" as const, reference: old.reference } : { kind: "conflict" as const };
    if (this.rows.some(item => item.email === row.email)) return { kind: "duplicate" as const };
    this.rows.push(row);
    return { kind: "persisted" as const, reference: row.reference };
  }
}
async function api(run: (url: string) => Promise<void>, store: RegistrationStore = new MemoryStore(), enabled = true) {
  const app = express();
  app.use("/api/event-registration", createRegistrationRouter(store, enabled));
  const server = app.listen(0, "127.0.0.1");
  await new Promise<void>(resolve => server.on("listening", resolve));
  try { await run(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/event-registration`); }
  finally { server.closeAllConnections(); await new Promise<void>(resolve => server.close(() => resolve())); }
}
const post = (url: string, body: unknown, headers: Record<string, string> = {}) => fetch(url, {
  method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(body),
});
const json = async (response: Response) => await response.json() as Record<string, unknown>;

test("strict validation requires email and explicit true consent; rejects bot/unknown/sensitive fields", () => {
  assert.equal(validateRegistration({ ...input(), email: "  TEST@Example.invalid " })?.email, "test@example.invalid");
  for (const patch of [
    { email: "" }, { email: "invalid" }, { email: "x".repeat(255) }, { consent: false },
    { consent: "true" }, { submissionToken: "guessable" }, { website: "spam" },
    { attendancePreference: "tantra" }, { passport: "sensitive" },
  ]) assert.equal(validateRegistration({ ...input(), ...patch }), null);
  assert.equal(validateRegistration(null), null);
});

test("private token replay is stable; duplicates never disclose original reference; changed payload conflicts", async () => {
  const store = new MemoryStore(), request = input();
  const first = await persistRegistration(store, request);
  assert.equal(first.kind, "persisted");
  assert.deepEqual(await persistRegistration(store, request), first);
  assert.deepEqual(await persistRegistration(store, { ...request, submissionToken: randomUUID() }), { kind: "duplicate" });
  assert.deepEqual(await persistRegistration(store, { ...request, attendancePreference: "online" }), { kind: "conflict" });
  assert.equal(store.rows.length, 1);
  assert.notEqual(store.rows[0].submissionTokenHash, request.submissionToken);
  assert.match(store.rows[0].reference, /^DS26-[A-Za-z0-9_-]{32}$/);
});

test("development limiter expires quotas, isolates keys and is not fooled by repeated requests", () => {
  let now = 1;
  const limiter = new RegistrationLimiter(() => now);
  assert.equal(limiter.allow("a", 2, 100), true);
  assert.equal(limiter.allow("a", 2, 100), true);
  assert.equal(limiter.allow("a", 2, 100), false);
  assert.equal(limiter.allow("b", 2, 100), true);
  now = 102;
  assert.equal(limiter.allow("a", 2, 100), true);
});

test("API exposes no registrants and confirms only a persisted insert/replay", async () => {
  const store = new MemoryStore();
  await api(async url => {
    const status = await fetch(url);
    assert.equal(status.headers.get("cache-control"), "no-store");
    assert.equal((await json(status)).enabled, true);
    const request = input();
    const response = await post(url, request);
    assert.equal(response.status, 201);
    const confirmation = await json(response);
    assert.equal(confirmation.status, "persisted");
    assert.equal(confirmation.reference, store.rows[0].reference);
    assert.equal("email" in confirmation, false);
    const replay = await post(url, request);
    assert.equal((await json(replay)).reference, confirmation.reference);
    const duplicate = await post(url, { ...request, submissionToken: randomUUID() });
    assert.equal(duplicate.status, 202);
    assert.equal("reference" in await json(duplicate), false);
    assert.equal((await post(url, { ...request, attendancePreference: "online" })).status, 409);
    assert.equal((await fetch(`${url}/registrants`)).status, 404);
    assert.equal((await fetch(url, { method: "OPTIONS" })).status, 405);
  }, store);
});

test("API rejects invalid, oversized, malformed and cross-site requests safely", async () => {
  await api(async url => {
    assert.equal((await post(url, { ...input(), consent: false })).status, 400);
    assert.equal((await post(url, { ...input(), email: "x".repeat(5000) })).status, 413);
    assert.equal((await post(url, input(), { "sec-fetch-site": "cross-site" })).status, 400);
    assert.equal((await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{" })).status, 400);
  });
});

test("production and database failures never issue a confirmation or expose internal details", async () => {
  const store = new MemoryStore(); store.fail = true;
  await api(async url => {
    assert.equal((await json(await fetch(url))).enabled, false);
    const response = await post(url, input());
    assert.equal(response.status, 503);
    const text = await response.text();
    assert.doesNotMatch(text, /reference|SECRET DATABASE DETAIL/);
  }, store);
  await api(async url => {
    assert.equal((await json(await fetch(url))).enabled, false);
    assert.equal((await post(url, input())).status, 503);
  }, new MemoryStore(), false);
});

test("API returns 429 with retry hints; spoofed forwarded IP does not bypass peer quota", async () => {
  await api(async url => {
    for (let i = 0; i < 12; i++) await post(url, { ...input(), consent: false }, { "X-Forwarded-For": `192.0.2.${i}` });
    const response = await post(url, input(), { "X-Forwarded-For": "192.0.2.99" });
    assert.equal(response.status, 429);
    assert.equal(response.headers.get("retry-after"), "60");
  });
});

test("no confirmation response is sent before persistence promise resolves", async () => {
  let release: (() => void) | undefined, entered = false, finished = false;
  const store: RegistrationStore = {
    async ready() {},
    async insertOrReplay(row) {
      entered = true;
      await new Promise<void>(resolve => { release = resolve; });
      return { kind: "persisted", reference: row.reference };
    },
  };
  await api(async url => {
    const pending = post(url, input()).then(result => { finished = true; return result; });
    while (!entered) await new Promise(resolve => setTimeout(resolve, 5));
    assert.equal(finished, false);
    release!();
    assert.equal((await pending).status, 201);
  }, store);
});

test("reviewed migration is create-only, transactional and has conflict-preventing indexes", () => {
  const sql = readFileSync("lib/db/migrations/0001_event_registrations.sql", "utf8");
  assert.match(sql, /BEGIN;/);
  assert.match(sql, /COMMIT;/);
  assert.match(sql, /CREATE TABLE public.event_registrations/);
  assert.equal((sql.match(/CREATE UNIQUE INDEX/g) || []).length, 3);
  assert.doesNotMatch(sql, /^\s*(DROP|TRUNCATE|DELETE|UPDATE|ALTER)\b/im);
});
