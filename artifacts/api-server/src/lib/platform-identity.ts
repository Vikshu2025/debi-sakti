import { clerkClient, getAuth } from "@clerk/express";
import type { Request, RequestHandler } from "express";

export type PlatformUserId = string;
export type VerifiedEmailLookup = (platformUserId: PlatformUserId) => Promise<boolean>;

/**
 * The authenticated Clerk subject is the single DEBI SAKTI account identity.
 * Feature data stays in separate tables and uses this value only as its owner
 * reference; this helper does not create a second user registry.
 */
export function getPlatformUserId(req: Request): PlatformUserId | null {
  return getAuth(req).userId ?? null;
}

export async function hasVerifiedPlatformEmail(platformUserId: PlatformUserId): Promise<boolean> {
  const user = await clerkClient.users.getUser(platformUserId);
  return user.emailAddresses.some(address => address.verification?.status === "verified");
}

export function requireVerifiedPlatformEmail(
  lookup: VerifiedEmailLookup = hasVerifiedPlatformEmail,
): RequestHandler {
  return async (_req, res, next): Promise<void> => {
    const platformUserId = String(res.locals.platformUserId ?? "");
    if (!platformUserId) {
      res.status(401).json({ code: "AUTHENTICATION_REQUIRED", message: "Sign in to continue." });
      return;
    }

    try {
      if (!(await lookup(platformUserId))) {
        res.status(403).json({
          code: "EMAIL_VERIFICATION_REQUIRED",
          message: "Verify an email address to save a draft or use an account service. Phone-only activation is not supported in this initial phase.",
        });
        return;
      }
      next();
    } catch {
      res.status(503).json({
        code: "EMAIL_VERIFICATION_STATUS_UNAVAILABLE",
        message: "Email verification could not be checked. Please try again shortly.",
      });
    }
  };
}
