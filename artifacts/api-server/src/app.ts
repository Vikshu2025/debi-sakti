import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import router from "./routes";
import { logger } from "./lib/logger";
import { createRegistrationRouter } from "./routes/event-registration";
import { registrationStore } from "./lib/registration-store";
import { createSevakRouter } from "./routes/ai-sevak";
import { createPujaDraftRouter } from "./routes/puja-drafts";
import { createPujaBookingRouter } from "./routes/puja-bookings";
import { createPujaCheckoutRouter, parsePujaCheckoutEncryptionKey } from "./routes/puja-checkouts";
import {
  createPujaDeliveryAddressRouter,
  parseDeliveryAddressEncryptionKey,
} from "./routes/puja-delivery-addresses";
import {
  createProfileSavedAddressesRouter,
  parseProfileSavedAddressEncryptionKey,
} from "./routes/profile-saved-addresses";
import { createPujaAuthHandoffRouter } from "./routes/puja-auth-handoff";
import { createCommunityRouter } from "./routes/community";
import { createPlatformIdentityRouter } from "./routes/platform-identity";
import { platformIdentityStore } from "./lib/platform-identity-store";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
  getClerkProxyHost,
} from "./middlewares/clerkProxyMiddleware";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
// Before broad legacy parsers/CORS: limited JSON only, no cross-origin access.
app.use("/api/ai-sevak", createSevakRouter());
app.use("/api/event-registration", createRegistrationRouter(registrationStore, process.env.NODE_ENV === "development"));
app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());
// Same-origin only; must precede broad legacy CORS and JSON parsing.
app.use("/api/puja-auth-handoff", clerkMiddleware((req) => ({
  publishableKey: publishableKeyFromHost(
    getClerkProxyHost(req) ?? "", process.env.CLERK_PUBLISHABLE_KEY,
  ),
})), createPujaAuthHandoffRouter());
app.use(cors());
app.use(express.json({ limit: "32kb" }));
app.use(express.urlencoded({ extended: true }));

// Draft routes use Clerk's verified browser session and remain separate from
// the public Kali Puja event-registration endpoint above.
app.use(
  "/api/puja-drafts",
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
  createPujaDraftRouter(),
);
app.use(
  "/api/profile/addresses",
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
  createProfileSavedAddressesRouter({
    enabled: process.env.NODE_ENV === "development"
      && process.env.PROFILE_SAVED_ADDRESSES_ENABLED === "true",
    encryptionKey: parseProfileSavedAddressEncryptionKey(
      process.env.PROFILE_SAVED_ADDRESS_ENCRYPTION_KEY,
    ),
    keyVersion: process.env.PROFILE_SAVED_ADDRESS_ENCRYPTION_KEY_VERSION ?? "v1",
  }),
);
app.use(
  "/api/platform-identity",
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
  createPlatformIdentityRouter({
    // Identity mapping stays fail-closed until the additive development
    // migration has been reviewed and the owner explicitly enables it.
    enabled: process.env.NODE_ENV === "development"
      && process.env.PLATFORM_IDENTITY_ENABLED === "true",
    store: platformIdentityStore,
  }),
);
app.use(
  "/api/puja-checkouts",
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
  createPujaCheckoutRouter({
    enabled: process.env.NODE_ENV === "development"
      && process.env.PUJA_CHECKOUT_ENABLED === "true",
    addressEnabled: process.env.NODE_ENV === "development"
      && process.env.PUJA_CHECKOUT_ADDRESS_ENABLED === "true"
      && process.env.PROFILE_SAVED_ADDRESSES_ENABLED === "true",
    checkoutEncryptionKey: parseDeliveryAddressEncryptionKey(
      process.env.PUJA_DELIVERY_ADDRESS_ENCRYPTION_KEY,
    ),
    checkoutKeyVersion: process.env.PUJA_DELIVERY_ADDRESS_ENCRYPTION_KEY_VERSION ?? "v1",
    profileEncryptionKey: parseProfileSavedAddressEncryptionKey(
      process.env.PROFILE_SAVED_ADDRESS_ENCRYPTION_KEY,
    ),
    profileKeyVersion: process.env.PROFILE_SAVED_ADDRESS_ENCRYPTION_KEY_VERSION ?? "v1",
  }),
);
app.use(
  "/api/puja-bookings",
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
  createPujaDeliveryAddressRouter({
    enabled: process.env.NODE_ENV === "development"
      && process.env.PUJA_DELIVERY_ADDRESS_ENABLED === "true",
    encryptionKey: parseDeliveryAddressEncryptionKey(
      process.env.PUJA_DELIVERY_ADDRESS_ENCRYPTION_KEY,
    ),
    keyVersion: process.env.PUJA_DELIVERY_ADDRESS_ENCRYPTION_KEY_VERSION ?? "v1",
  }),
);
app.use(
  "/api/puja-bookings",
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
  createPujaBookingRouter(),
);
app.use(
  "/api/community",
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
  createCommunityRouter({
    // Development Preview is available for implementation/testing. A future
    // published environment stays fail-closed until explicitly enabled.
    enabled: process.env.NODE_ENV !== "production" || process.env.COMMUNITY_ENABLED === "true",
  }),
);
app.use("/api", router);

export default app;
