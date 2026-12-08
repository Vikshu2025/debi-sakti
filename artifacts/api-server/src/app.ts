import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import router from "./routes";
import { logger } from "./lib/logger";
import { createCommunityRouter } from "./routes/community";
import { createSevakRouter } from "./routes/ai-sevak";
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
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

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
