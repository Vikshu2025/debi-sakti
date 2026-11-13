import assert from "node:assert/strict";
import test from "node:test";
import express, { type RequestHandler } from "express";
import { createServer } from "node:http";
import type { IdentityPublicRecord } from "../lib/platform-identity-domain";
import type { PlatformIdentityStore } from "../lib/platform-identity-store";
import { createPlatformIdentityRouter } from "./platform-identity";

function createMemoryStore() {
  const subjects = new Map<string, string>();
  const people = new Map<string, IdentityPublicRecord>();
  let nextNumber = 1n;
  let resolveCalls = 0;
  const store: PlatformIdentityStore = {
    async resolveOrCreatePerson(provider, providerSubject) {
      resolveCalls += 1;
      const key = `${provider}:${providerSubject}`;
      const existingId = subjects.get(key);
      if (existingId) return people.get(existingId)!;
      await Promise.resolve();
      const concurrentWinner = subjects.get(key);
      if (concurrentWinner) return people.get(concurrentWinner)!;
      const identityId = `synthetic-person-${nextNumber}`;
      const record: IdentityPublicRecord = {
        identityId,
        dsNumber: (nextNumber++).toString(),
        identityKind: "person",
        profileName: null,
      };
      subjects.set(key, identityId);
      people.set(identityId, record);
      return record;
    },
    async updateProfileName(provider, providerSubject, profileName) {
      const record = await this.resolveOrCreatePerson(provider, providerSubject);
      const updated = { ...record, profileName };
      people.set(record.identityId, updated);
      return updated;
    },
  };
  return { store, subjects, people, resolveCalls: () => resolveCalls };
}

const authenticate: RequestHandler = (req, res, next) => {
  const subject = req.get("x-test-clerk-subject");
  if (!subject) {
    res.status(401).json({ code: "AUTHENTICATION_REQUIRED", message: "Sign in to continue." });
    return;
  }
  res.locals.platformUserId = subject;
  next();
};

async function withServer(
  run: (baseUrl: string, memory: ReturnType<typeof createMemoryStore>) => Promise<void>,
  options: { enabled?: boolean; verified?: boolean } = {},
) {
  const memory = createMemoryStore();
  const app = express();
  app.use(express.json());
  app.use("/api/platform-identity", createPlatformIdentityRouter({
    enabled: options.enabled ?? true,
    authenticate,
    verifiedEmailLookup: async () => options.verified !== false,
    store: memory.store,
    identity: req => String(req.res?.locals.platformUserId ?? "") || null,
  }));
  const server = createServer(app);
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  try {
    await run(`http://127.0.0.1:${address.port}/api/platform-identity`, memory);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}

test("identity endpoint is fail-closed when disabled and does not create a mapping", async () => {
  await withServer(async (baseUrl, memory) => {
    const response = await fetch(`${baseUrl}/me`, {
      method: "POST",
      headers: { "x-test-clerk-subject": "synthetic-clerk-a", origin: new URL(baseUrl).origin },
    });
    assert.equal(response.status, 503);
    assert.equal((await response.json() as { code: string }).code, "PLATFORM_IDENTITY_NOT_READY");
    assert.equal(memory.resolveCalls(), 0);
  }, { enabled: false });
});

test("identity mapping requires authentication and verified email without changing Clerk verification behavior", async () => {
  await withServer(async (baseUrl, memory) => {
    const anonymous = await fetch(`${baseUrl}/me`, { method: "POST" });
    assert.equal(anonymous.status, 401);
    const unverified = await fetch(`${baseUrl}/me`, {
      method: "POST",
      headers: { "x-test-clerk-subject": "synthetic-unverified", origin: new URL(baseUrl).origin },
    });
    assert.equal(unverified.status, 403);
    assert.equal(memory.resolveCalls(), 0);
  }, { verified: false });
});

test("current server session maps idempotently and response exposes only the DS display ID", async () => {
  await withServer(async (baseUrl, memory) => {
    const headers = { "x-test-clerk-subject": "synthetic-clerk-a", origin: new URL(baseUrl).origin };
    const responses = await Promise.all(Array.from({ length: 12 }, () => fetch(`${baseUrl}/me`, { method: "POST", headers })));
    const payloads = await Promise.all(responses.map(async response => {
      assert.equal(response.status, 200);
      return response.json() as Promise<{ identity: { dsId: string; profileName: string | null; providerSubject?: string } }>;
    }));
    assert.deepEqual(new Set(payloads.map(body => body.identity.dsId)), new Set(["DS-00000001"]));
    assert.equal(memory.people.size, 1);
    assert.ok(payloads.every(body => body.identity.profileName === null));
    assert.ok(payloads.every(body => body.identity.providerSubject === undefined));
    assert.equal(memory.subjects.has("clerk:synthetic-clerk-a"), true);
  });
});

test("Profile Name edits are owner-derived, bounded, and reject client-supplied identity fields", async () => {
  await withServer(async (baseUrl, memory) => {
    const headers = {
      "x-test-clerk-subject": "synthetic-clerk-owner",
      "Content-Type": "application/json",
      origin: new URL(baseUrl).origin,
    };
    const saved = await fetch(`${baseUrl}/me/profile-name`, {
      method: "PATCH", headers, body: JSON.stringify({ profileName: "  Synthetic Profile  " }),
    });
    assert.equal(saved.status, 200);
    assert.deepEqual(await saved.json(), { identity: { dsId: "DS-00000001", profileName: "Synthetic Profile" } });
    const injected = await fetch(`${baseUrl}/me/profile-name`, {
      method: "PATCH", headers, body: JSON.stringify({ profileName: "Name", providerSubject: "someone-else" }),
    });
    assert.equal(injected.status, 200);
    assert.deepEqual(await injected.json(), { identity: { dsId: "DS-00000001", profileName: "Name" } });
    assert.equal(memory.people.size, 1);
    assert.equal([...memory.people.values()][0]?.profileName, "Name");
    const crossOrigin = await fetch(`${baseUrl}/me/profile-name`, {
      method: "PATCH",
      headers: {
        "x-test-clerk-subject": "synthetic-clerk-owner",
        "Content-Type": "application/json",
        origin: "https://untrusted.example",
      },
      body: JSON.stringify({ profileName: "Cross-origin change" }),
    });
    assert.equal(crossOrigin.status, 400);
    assert.equal([...memory.people.values()][0]?.profileName, "Name");
  });
});

test("matching names do not merge distinct provider subjects", async () => {
  await withServer(async (baseUrl, memory) => {
    const origin = new URL(baseUrl).origin;
    const first = await fetch(`${baseUrl}/me`, {
      method: "POST", headers: { "x-test-clerk-subject": "synthetic-clerk-a", origin },
    });
    const second = await fetch(`${baseUrl}/me`, {
      method: "POST", headers: { "x-test-clerk-subject": "synthetic-clerk-b", origin },
    });
    const firstIdentity = (await first.json() as { identity: { dsId: string } }).identity;
    const secondIdentity = (await second.json() as { identity: { dsId: string } }).identity;
    assert.notEqual(firstIdentity.dsId, secondIdentity.dsId);
    assert.equal(memory.people.size, 2);
    const updateFirst = await fetch(`${baseUrl}/me/profile-name`, {
      method: "PATCH",
      headers: {
        "x-test-clerk-subject": "synthetic-clerk-a",
        origin,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ profileName: "First person only" }),
    });
    assert.equal(updateFirst.status, 200);
    assert.equal([...memory.people.values()].find(person => person.dsNumber === "1")?.profileName, "First person only");
    assert.equal([...memory.people.values()].find(person => person.dsNumber === "2")?.profileName, null);
  });
});
