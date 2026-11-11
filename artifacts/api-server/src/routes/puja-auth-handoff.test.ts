import assert from "node:assert/strict";
import test from "node:test";
import express from "express";
import { createPujaAuthHandoffRouter, openHandoff, sealHandoff } from "./puja-auth-handoff";

const secret = "unit-test-only-secret-not-a-real-credential-123456";
function snapshot(deitySlug = "kali") {
  return {
    deitySlug, pujaCategory: "Regular", selectedPujaOptionId: "family",
    selectedPujaDate: "2026-12-02",
    devoteeDetails: [
      { name: " Test Devotee ", relationship: "Self", gotraOverride: "", gotraOverrideOther: "" },
      { name: "Test Two", relationship: "Spouse", gotraOverride: "Other", gotraOverrideOther: "Custom family gotra" },
      { name: "Test Three", relationship: "Child", gotraOverride: "Don't Know", gotraOverrideOther: "" },
      { name: "", relationship: "", gotraOverride: "", gotraOverrideOther: "" },
    ],
    selectedParticipantCount: 3, participantCountsByOption: { family: 3 },
    commonGotra: "Other", commonGotraOther: "Common test gotra", sankalpText: "Synthetic wish\nSecond line",
    completedPujaOptionId: "family", detailsDialogOptionId: null, dialogStep: "seva",
    basicArpanQuantity: 2, pranamiAmount: "501", additionalArpanQuantities: { coconut: 2 },
    arpanFulfilment: "delivered",
    jeevaSevaSelected: true, prasadSevaSelected: true, danVikshaAmount: "100",
    requestDeclarationAccepted: true, privacyNoticeAccepted: true, reviewStage: true, savedDraftId: null,
  };
}

test("secure guest auth handoff preserves exact state and is browser/owner bound", async t => {
  let clock = Date.now();
  const app = express();
  app.use("/api/puja-auth-handoff", createPujaAuthHandoffRouter(
    req => req.get("x-test-owner") ?? null, () => secret, () => clock,
  ));
  const server = app.listen(0);
  await new Promise<void>(resolve => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const origin = `http://127.0.0.1:${address.port}`;
  t.after(() => new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())));
  async function post(path: string, body: unknown, cookie = "", owner = "", requestOrigin = origin) {
    return fetch(`${origin}/api/puja-auth-handoff${path}`, {
      method: "POST", headers: {
        "Content-Type": "application/json", origin: requestOrigin, cookie, "x-test-owner": owner,
      }, body: JSON.stringify(body),
    });
  }
  for (const deity of ["kali", "tara", "bhavatarini", "adya"]) {
    await t.test(`${deity}: guest → reload → verified-account return preserves every field`, async () => {
      const state = snapshot(deity);
      assert.equal("deliveryAddress" in state, false);
      const sealed = await post("", { snapshot: state });
      assert.equal(sealed.status, 200);
      const cookieHeader = sealed.headers.get("set-cookie")!;
      assert.match(cookieHeader, /HttpOnly/i);
      assert.match(cookieHeader, /SameSite=Lax/i);
      const cookie = cookieHeader.split(";")[0];
      const body = await sealed.json() as { token: string; expiresAt: number };
      assert.deepEqual(Object.keys(body).sort(), ["expiresAt", "token"]);
      assert.ok(!JSON.stringify(body).includes("Test Devotee"));
      assert.throws(() => openHandoff(body.token, secret, "different-browser"));
      const reload = await post("/restore", { token: body.token }, cookie);
      assert.equal(reload.status, 200);
      assert.deepEqual((await reload.json() as { snapshot: unknown }).snapshot, state);
      const authenticated = await post("/restore", { token: body.token }, cookie, "clerk-test-owner");
      assert.equal(authenticated.status, 200);
      const claimed = await authenticated.json() as { token: string; snapshot: unknown };
      assert.deepEqual(claimed.snapshot, state);
      const resumed = await post("/restore", { token: claimed.token }, cookie, "clerk-test-owner");
      assert.equal(resumed.status, 200);
      assert.deepEqual((await resumed.json() as { snapshot: unknown }).snapshot, state);
      assert.equal((await post("/restore", { token: claimed.token }, cookie, "other-owner")).status, 410);
      assert.equal((await post("/restore", { token: claimed.token }, cookie)).status, 410);
      assert.equal((await post("/restore", { token: body.token })).status, 410);
      const badToken = body.token.substring(0, 30) + (body.token[30] === "A" ? "B" : "A") + body.token.substring(31);
      assert.equal((await post("/restore", { token: badToken }, cookie)).status, 410);
      clock += 60 * 60 * 1000 + 1;
      assert.equal((await post("/restore", { token: body.token }, cookie)).status, 410);
    });
  }
  await t.test("cross-origin and malformed snapshots are rejected", async () => {
    assert.equal((await post("", { snapshot: snapshot() }, "", "", "https://unrelated.example")).status, 403);
    assert.equal((await post("", { snapshot: { deitySlug: "kali" } })).status, 400);
    assert.equal((await post("", { snapshot: { ...snapshot(), deitySlug: "invalid" } })).status, 400);
    assert.equal((await post("", {
      snapshot: {
        ...snapshot(),
        deliveryAddress: { recipientName: "Synthetic Recipient" },
      },
    })).status, 400);
  });
});

test("legacy auth handoff basket selection restores as one included basket without an invented paid extra", async t => {
  const app = express();
  app.use("/api/puja-auth-handoff", createPujaAuthHandoffRouter(
    req => req.get("x-test-owner") ?? null, () => secret,
  ));
  const server = app.listen(0);
  await new Promise<void>(resolve => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const origin = `http://127.0.0.1:${address.port}`;
  t.after(() => new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())));

  const legacy = {
    ...snapshot(),
    basicArpanSelected: true,
    additionalArpanSelections: { coconut: true },
  } as Record<string, unknown>;
  delete legacy.basicArpanQuantity;
  delete legacy.additionalArpanQuantities;
  const response = await fetch(`${origin}/api/puja-auth-handoff`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      origin,
    },
    body: JSON.stringify({ snapshot: legacy }),
  });
  assert.equal(response.status, 200);
  const cookie = response.headers.get("set-cookie")!.split(";")[0];
  const sealed = await response.json() as { token: string };
  const restored = await fetch(`${origin}/api/puja-auth-handoff/restore`, {
    method: "POST",
    headers: { "Content-Type": "application/json", origin, cookie },
    body: JSON.stringify({ token: sealed.token }),
  });
  assert.equal(restored.status, 200);
  const body = await restored.json() as { snapshot: Record<string, unknown> };
  assert.equal(body.snapshot.basicArpanQuantity, 1);
  assert.deepEqual(body.snapshot.additionalArpanQuantities, { coconut: 1 });
  assert.equal("basicArpanSelected" in body.snapshot, false);
  assert.equal("additionalArpanSelections" in body.snapshot, false);
});

test("legacy handoff restore redacts historical address and reseals an address-free snapshot", async t => {
  let clock = Date.now();
  const app = express();
  app.use("/api/puja-auth-handoff", createPujaAuthHandoffRouter(
    req => req.get("x-test-owner") ?? null, () => secret, () => clock,
  ));
  const server = app.listen(0);
  await new Promise<void>(resolve => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const origin = `http://127.0.0.1:${address.port}`;
  t.after(() => new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve())));

  const post = (path: string, body: unknown, cookie = "") => fetch(`${origin}/api/puja-auth-handoff${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", origin, cookie },
    body: JSON.stringify(body),
  });
  const initial = await post("", { snapshot: snapshot() });
  assert.equal(initial.status, 200);
  const cookie = initial.headers.get("set-cookie")!.split(";")[0];
  const binding = cookie.slice("puja_auth_handoff=".length);
  const originalSnapshot = snapshot();
  const legacySnapshot = {
    ...originalSnapshot,
    deliveryAddress: {
      recipientName: "Synthetic Recipient",
      streetAddress: "Synthetic Historical Address",
    },
  };
  const legacyToken = sealHandoff({
    snapshot: legacySnapshot,
    ownerId: null,
    expiresAt: clock + 60 * 60 * 1000,
  }, secret, binding);

  const restored = await post("/restore", { token: legacyToken }, cookie);
  assert.equal(restored.status, 200);
  const body = await restored.json() as { snapshot: unknown; token: string };
  assert.deepEqual(body.snapshot, originalSnapshot);
  assert.doesNotMatch(JSON.stringify(body), /Synthetic Recipient|Synthetic Historical Address/);
  const resealed = openHandoff(body.token, secret, binding) as { snapshot: unknown };
  assert.deepEqual(resealed.snapshot, originalSnapshot);
  assert.equal("deliveryAddress" in (resealed.snapshot as Record<string, unknown>), false);
  clock += 1;
});

test("handoff fails closed if the server secret is unavailable", async () => {
  const app = express();
  app.use(createPujaAuthHandoffRouter(() => null, () => undefined));
  const server = app.listen(0);
  await new Promise<void>(resolve => server.once("listening", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const origin = `http://127.0.0.1:${address.port}`;
  try {
    const response = await fetch(origin, {
      method: "POST", headers: { origin, "Content-Type": "application/json" }, body: JSON.stringify({ snapshot: snapshot() }),
    });
    assert.equal(response.status, 503);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});
