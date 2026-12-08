import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import express, { type RequestHandler } from "express";
import { createServer } from "node:http";
import test from "node:test";
import type { PujaCheckoutResponse } from "@workspace/api-zod";
import { verifyTelegramInitData } from "../lib/telegram-init-data";
import { createCommunitySocialCaptionRouter } from "./community-social-caption";
import { createEventRegistrationRouter } from "./event-registration";
import { createPujaReviewRouter } from "./puja-review";
import { createTelegramMiniAppRouter } from "./telegram-mini-app";

const authenticate: RequestHandler = (req, res, next) => {
  const userId = req.get("x-test-user");
  if (!userId) {
    res.status(401).json({ message: "Sign in required." });
    return;
  }
  res.locals.platformUserId = userId;
  next();
};

async function withServer(
  mount: (app: express.Express) => void,
  run: (baseUrl: string) => Promise<void>,
) {
  const app = express();
  mount(app);
  const server = createServer(app);
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
}

test("Puja schedule returns only the historical unpublished values", async () => {
  await withServer(app => app.use("/api", createPujaReviewRouter()), async baseUrl => {
    for (const slug of ["das-mahavidya", "vishnu-sahasranam", "neel-saraswati", "bagalamukhi"]) {
      const response = await fetch(`${baseUrl}/api/puja-drafts/${slug}/schedule`);
      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), {
        date: null,
        venue: null,
        timing: null,
        packageRates: {
          single: null,
          "two-persons": null,
          family: null,
          "large-family": null,
        },
      });
    }
    assert.equal((await fetch(`${baseUrl}/api/puja-drafts/unknown/schedule`)).status, 404);
  });
});

test("Arpan pricing stays pending on legacy and deity-specific public routes", async () => {
  await withServer(app => app.use("/api", createPujaReviewRouter()), async baseUrl => {
    const expected = {
      basicArpanExtraUnitPrice: null,
      maxItemQuantity: 20,
      currency: "INR",
    };
    for (const slug of [
      "kali",
      "tara",
      "bhavatarini",
      "adya",
      "das-mahavidya",
      "vishnu-sahasranam",
      "neel-saraswati",
      "bagalamukhi",
    ]) {
      const response = await fetch(`${baseUrl}/api/puja-drafts/${slug}/arpan-pricing`);
      assert.equal(response.status, 200, slug);
      assert.deepEqual(await response.json(), expected);
      assert.equal(response.headers.get("cache-control"), "no-store");
    }
    const legacy = await fetch(`${baseUrl}/api/puja-drafts/arpan-pricing`);
    assert.equal(legacy.status, 200);
    assert.deepEqual(await legacy.json(), expected);
    assert.equal((await fetch(`${baseUrl}/api/puja-drafts/not-a-puja/arpan-pricing`)).status, 404);
  });
});

test("Puja account endpoints authenticate and fail closed without storage", async () => {
  const validCheckout = {
    sourceDraftId: "f22f13b2-327b-47e3-a4d7-e39ab9ff8cf5",
    idempotencyKey: "ce08a342-b841-4d78-8da6-d647c8e4660d",
  };
  await withServer(app => {
    app.use(express.json());
    app.use("/api", createPujaReviewRouter({
      authenticate,
      verifiedEmailLookup: async userId => userId === "verified-test-owner",
    }));
  }, async baseUrl => {
    const noAuth = await fetch(`${baseUrl}/api/puja-bookings`);
    assert.equal(noAuth.status, 401);

    const unverified = await fetch(`${baseUrl}/api/puja-bookings`, {
      headers: { "x-test-user": "unverified-test-owner" },
    });
    assert.equal(unverified.status, 403);

    const headers = { "content-type": "application/json", "x-test-user": "verified-test-owner" };
    const response = await fetch(`${baseUrl}/api/puja-checkouts`, {
      method: "POST", headers, body: JSON.stringify(validCheckout),
    });
    assert.equal(response.status, 503);
    const disabledPayload = await response.json() as { message?: unknown };
    assert.match(String(disabledPayload.message ?? ""), /No booking, payment, or address was created or changed/);

    const malformed = await fetch(`${baseUrl}/api/puja-checkouts`, {
      method: "POST", headers, body: JSON.stringify({ sourceDraftId: "bad" }),
    });
    assert.equal(malformed.status, 400);

    const checkoutId = "f22f13b2-327b-47e3-a4d7-e39ab9ff8cf5";
    for (const path of [
      `/api/puja-checkouts/${checkoutId}`,
      `/api/puja-checkouts/${checkoutId}/saved-addresses`,
      `/api/puja-checkouts/${checkoutId}/delivery-address`,
      "/api/profile/addresses",
    ]) {
      const response = await fetch(`${baseUrl}${path}`, { headers });
      assert.equal(response.status, 503, path);
    }

    const address = {
      countryCode: "IN",
      recipientName: "Synthetic Recipient",
      mobile: "+919876543210",
      houseNumber: "12",
      streetAddress: "Synthetic Road",
      locality: "Test Locality",
      city: "Kolkata",
      state: "West Bengal",
      pinCode: "700001",
    };
    const savedAddressPayload = JSON.stringify({ label: "Synthetic", address, isPreferred: false });
    const createAddress = await fetch(`${baseUrl}/api/profile/addresses`, {
      method: "POST", headers, body: savedAddressPayload,
    });
    assert.equal(createAddress.status, 503);

    const updateAddress = await fetch(`${baseUrl}/api/profile/addresses/${checkoutId}`, {
      method: "PATCH", headers, body: savedAddressPayload,
    });
    assert.equal(updateAddress.status, 503);

    const deleteAddress = await fetch(`${baseUrl}/api/profile/addresses/${checkoutId}`, {
      method: "DELETE", headers: { ...headers, "X-Confirm-Delete": "true" },
    });
    assert.equal(deleteAddress.status, 503);

    const confirmDelivery = await fetch(`${baseUrl}/api/puja-checkouts/${checkoutId}/delivery-address`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        mode: "one_time",
        address,
        confirmationKey: "ce08a342-b841-4d78-8da6-d647c8e4660d",
        confirmForTransaction: true,
        saveAsProfileAddress: false,
      }),
    });
    assert.equal(confirmDelivery.status, 503);
  });
});

test("verified checkout preview reads only an in-memory fixture and all writes remain disabled", async () => {
  const checkoutId = "f22f13b2-327b-47e3-a4d7-e39ab9ff8cf5";
  const fixture: PujaCheckoutResponse = {
    checkout: {
      id: checkoutId,
      sourceDraftId: "9504413a-d867-4113-a7fa-e3a2a15e3920",
      deitySlug: "kali",
      deityName: "Kali",
      category: "Regular",
      packageId: "single",
      pujaDate: new Date("2026-12-20T00:00:00.000Z"),
      fulfilment: "temple",
      quote: {
        package: { id: "single", name: "Single", peopleCount: "1 Person", amount: 0 },
        arpanItems: [],
        arpanSubtotal: 0,
        sevaItems: [],
        sevaSubtotal: 0,
        grandTotal: 0,
        currency: "INR",
      },
      checkoutStatus: "awaiting_address",
      bookingStatus: "not_submitted",
      paymentStatus: "not_started",
      paymentEnabled: false,
      addressCollectionEnabled: false,
      createdAt: new Date("2026-12-08T00:00:00.000Z"),
      expiresAt: new Date("2026-12-09T00:00:00.000Z"),
    },
    message: "Synthetic test preview only. No booking, address, or payment was created.",
  };
  const inMemory = new Map([[checkoutId, fixture]]);
  let previewReads = 0;

  await withServer(app => {
    app.use(express.json());
    app.use("/api", createPujaReviewRouter({
      authenticate,
      verifiedEmailLookup: async userId => userId === "verified-test-owner",
      inMemoryCheckoutPreview: (userId, id) => {
        previewReads += 1;
        return userId === "verified-test-owner" ? inMemory.get(id) ?? null : null;
      },
    }));
  }, async baseUrl => {
    const path = `${baseUrl}/api/puja-checkouts/${checkoutId}`;
    assert.equal((await fetch(path)).status, 401);
    assert.equal(previewReads, 0);
    assert.equal((await fetch(path, { headers: { "x-test-user": "unverified-test-owner" } })).status, 403);
    assert.equal(previewReads, 0);

    const headers = { "x-test-user": "verified-test-owner" };
    const response = await fetch(path, { headers });
    assert.equal(response.status, 200);
    const body = await response.json() as PujaCheckoutResponse;
    assert.equal(body.checkout.id, checkoutId);
    assert.equal(body.checkout.bookingStatus, "not_submitted");
    assert.equal(body.checkout.paymentStatus, "not_started");
    assert.equal(body.checkout.paymentEnabled, false);
    assert.equal(body.checkout.addressCollectionEnabled, false);
    assert.match(body.message, /Synthetic test preview only/);
    assert.equal(previewReads, 1);

    const writeHeaders = { ...headers, "content-type": "application/json" };
    const createCheckout = await fetch(`${baseUrl}/api/puja-checkouts`, {
      method: "POST",
      headers: writeHeaders,
      body: JSON.stringify({
        sourceDraftId: fixture.checkout.sourceDraftId,
        idempotencyKey: "ce08a342-b841-4d78-8da6-d647c8e4660d",
      }),
    });
    assert.equal(createCheckout.status, 503);
    const confirmAddress = await fetch(`${path}/delivery-address`, {
      method: "POST",
      headers: writeHeaders,
      body: JSON.stringify({
        mode: "one_time",
        address: {
          countryCode: "IN",
          recipientName: "Synthetic Recipient",
          mobile: "+919876543210",
          houseNumber: "12",
          streetAddress: "Synthetic Road",
          locality: "Test Locality",
          city: "Kolkata",
          state: "West Bengal",
          pinCode: "700001",
        },
        confirmationKey: "3e1a6d13-a005-4c4c-86a3-65dc0b0a9a89",
        confirmForTransaction: true,
        saveAsProfileAddress: true,
      }),
    });
    assert.equal(confirmAddress.status, 503);
    assert.equal(inMemory.size, 1);
    assert.equal(inMemory.get(checkoutId), fixture);
    assert.equal(previewReads, 1);
  });
});

test("event registration reports disabled and never returns or stores submitted contact data", async () => {
  await withServer(app => {
    app.use("/api/event-registration", createEventRegistrationRouter());
  }, async baseUrl => {
    const status = await fetch(`${baseUrl}/api/event-registration`);
    assert.equal(status.status, 200);
    assert.deepEqual(await status.json(), {
      enabled: false,
      developmentOnly: true,
      privacyVersion: "development-test-2026-10-20",
      message: "Registration is unavailable. No confirmation has been issued. Please try again later.",
    });

    const response = await fetch(`${baseUrl}/api/event-registration`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: "synthetic@example.invalid",
        consent: true,
        submissionToken: "3e1a6d13-a005-4c4c-86a3-65dc0b0a9a89",
        website: "",
      }),
    });
    assert.equal(response.status, 503);
    assert.equal(JSON.stringify(await response.json()).includes("synthetic@example.invalid"), false);
  });
});

test("Telegram verification uses HMAC and freshness without echoing launch data", async () => {
  const token = "synthetic-telegram-token-for-unit-tests";
  const authDate = Math.floor(Date.now() / 1000);
  const params = new URLSearchParams({
    auth_date: String(authDate),
    query_id: "synthetic-query",
    user: JSON.stringify({ id: 123, first_name: "Test" }),
  });
  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(token).digest();
  params.set("hash", createHmac("sha256", secret).update(dataCheckString).digest("hex"));
  const initData = params.toString();
  assert.deepEqual(verifyTelegramInitData(initData, token, authDate), { verified: true, authDate });
  assert.equal(verifyTelegramInitData(`${initData}&auth_date=${authDate}`, token, authDate), null);
  assert.equal(verifyTelegramInitData(initData, token, authDate - 3601), null);

  await withServer(app => {
    app.use("/api/telegram", createTelegramMiniAppRouter({ botToken: token }));
  }, async baseUrl => {
    const origin = baseUrl;
    const crossOrigin = await fetch(`${baseUrl}/api/telegram/verify-init-data`, {
      method: "POST",
      headers: { origin: "https://cross-origin.invalid", "content-type": "application/json" },
      body: JSON.stringify({ initData }),
    });
    assert.equal(crossOrigin.status, 403);

    const valid = await fetch(`${baseUrl}/api/telegram/verify-init-data`, {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({ initData }),
    });
    assert.equal(valid.status, 200);
    assert.deepEqual(await valid.json(), { verified: true, authDate });
    assert.equal(valid.headers.get("cache-control"), "no-store");
  });
});

test("social caption adaptation is authenticated, verified and returned as an unsaved draft", async () => {
  let adapted = 0;
  await withServer(app => {
    app.use(express.json());
    app.use("/api/community/social-caption-adaptations", createCommunitySocialCaptionRouter({
      enabled: true,
      authenticate,
      verifiedEmailLookup: async userId => userId === "verified-test-owner",
      captionConfig: () => ({
        provider: "replit",
        model: "test-model",
        baseUrl: "https://ai.example.invalid",
        key: "synthetic-test-key",
        search: "none",
        searchKey: "",
      }),
      captionAdapter: async input => {
        adapted += 1;
        assert.equal(input.platform, "instagram");
        assert.equal(input.caption, "A community prayer gathering.");
        return { caption: "Community prayer gathering." };
      },
    }));
  }, async baseUrl => {
    const path = `${baseUrl}/api/community/social-caption-adaptations`;
    const body = JSON.stringify({ platform: "instagram", caption: "A community prayer gathering." });
    const headers = { "content-type": "application/json", "x-test-user": "verified-test-owner" };

    const missingAuth = await fetch(path, {
      method: "POST", headers: { "content-type": "application/json" }, body,
    });
    assert.equal(missingAuth.status, 401);

    const unverified = await fetch(path, {
      method: "POST", headers: { ...headers, "x-test-user": "unverified-test-owner" }, body,
    });
    assert.equal(unverified.status, 403);
    assert.equal(adapted, 0);

    const result = await fetch(path, { method: "POST", headers, body });
    assert.equal(result.status, 200);
    assert.deepEqual(await result.json(), { caption: "Community prayer gathering." });
    assert.equal(adapted, 1);
  });
});
