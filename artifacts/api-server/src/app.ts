import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import router from "./routes";
import { logger } from "./lib/logger";
import { createCommunityRouter } from "./routes/community";
import { createSevakRouter } from "./routes/ai-sevak";
import { createCommunitySocialCaptionRouter } from "./routes/community-social-caption";
import { createEventRegistrationRouter } from "./routes/event-registration";
import { createPujaReviewRouter } from "./routes/puja-review";
import { createTelegramMiniAppRouter } from "./routes/telegram-mini-app";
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
// Clerk's same-origin proxy must run before CORS and body parsing middleware.
app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());
app.use(cors());
// Keep AI Sevak's route-specific 20 KB, non-inflating JSON parser ahead of
// the broad parser so its request-size and compression limits are effective.
app.use("/api/ai-sevak", createSevakRouter());
// These public endpoints keep their own small, strict body parsers and remain
// independent of the database-backed Community and Puja repositories.
app.use("/api/event-registration", createEventRegistrationRouter());
app.use(
  "/api/telegram",
  createTelegramMiniAppRouter({ botToken: process.env.TELEGRAM_BOT_TOKEN }),
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const clerkForRequest = (req: import("express").Request) => ({
  publishableKey: publishableKeyFromHost(
    getClerkProxyHost(req) ?? "",
    process.env.CLERK_PUBLISHABLE_KEY,
  ),
});

// Puja schedule is source-defined but unpublished; account storage operations
// return 503 until a compatible schema and privacy approval exist.
app.use(
  "/api/puja-bookings",
  clerkMiddleware(clerkForRequest),
);
app.use(
  "/api/puja-checkouts",
  clerkMiddleware(clerkForRequest),
);
app.use(
  "/api/profile/addresses",
  clerkMiddleware(clerkForRequest),
);
app.use("/api", createPujaReviewRouter());

app.use(
  "/api/community/social-caption-adaptations",
  clerkMiddleware(clerkForRequest),
  createCommunitySocialCaptionRouter({
    enabled: process.env.NODE_ENV !== "production" || process.env.COMMUNITY_ENABLED === "true",
  }),
);

app.use(
  "/api/community",
  clerkMiddleware(req => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
  createCommunityRouter({
    // Development remains available for local review. Production stays closed
    // until the existing community feature flag is explicitly enabled.
    enabled: process.env.NODE_ENV !== "production" || process.env.COMMUNITY_ENABLED === "true",
  }),
);

app.use("/api", router);

export default app;
