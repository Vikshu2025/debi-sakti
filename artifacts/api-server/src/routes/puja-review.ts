import { Router, type RequestHandler, type Response } from "express";
import {
  ConfirmPujaCheckoutDeliveryAddressBody,
  CreateProfileSavedAddressBody,
  CreatePujaCheckoutBody,
  DeleteProfileSavedAddressParams,
  GetPujaCheckoutParams,
  GetPujaScheduleParams,
  GetPujaScheduleResponse,
  GetPujaCheckoutResponse,
  type PujaCheckoutResponse,
  ListPujaCheckoutSavedAddressesParams,
  UpdateProfileSavedAddressBody,
  UpdateProfileSavedAddressParams,
} from "@workspace/api-zod";
import {
  getPlatformUserId,
  requireVerifiedPlatformEmail,
  type VerifiedEmailLookup,
} from "../lib/platform-identity";

const scheduledSlugs = [
  "das-mahavidya",
  "vishnu-sahasranam",
  "neel-saraswati",
  "bagalamukhi",
] as const;

const arpanPricingSlugs = [
  "kali",
  "tara",
  "bhavatarini",
  "adya",
  "das-mahavidya",
  "vishnu-sahasranam",
  "neel-saraswati",
  "bagalamukhi",
] as const;

const pendingArpanPricing = {
  basicArpanExtraUnitPrice: null,
  // Retain the historically defined cap without publishing an unapproved price.
  maxItemQuantity: 20,
  currency: "INR" as const,
};

const unpublishedSchedule = {
  date: null,
  venue: null,
  timing: null,
  packageRates: {
    single: null,
    "two-persons": null,
    family: null,
    "large-family": null,
  },
};

const notAvailable = {
  code: "PUJA_STORAGE_DISABLED",
  message: "Puja account storage is not available. No booking, payment, or address was created or changed.",
};

function sendUnavailable(res: Response): void {
  res.status(503).json(notAvailable);
}

const noStore: RequestHandler = (_req, res, next) => {
  res.set("Cache-Control", "no-store").set("X-Content-Type-Options", "nosniff");
  next();
};

const requireUser: RequestHandler = (req, res, next) => {
  const userId = getPlatformUserId(req);
  if (!userId) {
    res.status(401).json({ code: "AUTHENTICATION_REQUIRED", message: "Sign in to continue." });
    return;
  }
  res.locals.platformUserId = userId;
  next();
};

const requireSameOriginMutation: RequestHandler = (req, res, next) => {
  const hasBody = Number(req.get("content-length") ?? 0) > 0 || !!req.get("transfer-encoding");
  const mutating = ["POST", "PUT", "PATCH", "DELETE"].includes(req.method);
  if (req.get("sec-fetch-site") === "cross-site"
    || (mutating && hasBody && !req.is("application/json"))) {
    res.status(400).json({ message: "Use the signed-in DEBI SAKTI page for this request." });
    return;
  }
  next();
};

export function createPujaReviewRouter(options: {
  authenticate?: RequestHandler;
  verifiedEmailLookup?: VerifiedEmailLookup;
  /** Test-only, read-only in-memory fixture. The application never supplies this. */
  inMemoryCheckoutPreview?: (
    userId: string,
    checkoutId: string,
  ) => Promise<PujaCheckoutResponse | null> | PujaCheckoutResponse | null;
} = {}) {
  const router = Router();
  router.use(noStore);

  // The earlier API exposed global pricing metadata. Keep that path for old
  // clients, but expose no unapproved live price in the restored preview.
  router.get("/puja-drafts/arpan-pricing", (_req, res): void => {
    res.json(pendingArpanPricing);
  });

  router.get("/puja-drafts/:deitySlug/arpan-pricing", (req, res): void => {
    if (!(arpanPricingSlugs as readonly string[]).includes(req.params.deitySlug)) {
      res.status(404).json({ message: "Arpan pricing is not available for this Puja." });
      return;
    }
    res.json(pendingArpanPricing);
  });

  router.get("/puja-drafts/:deitySlug/schedule", (req, res): void => {
    const params = GetPujaScheduleParams.safeParse({ deitySlug: req.params.deitySlug });
    if (!params.success || !(scheduledSlugs as readonly string[]).includes(params.data.deitySlug)) {
      res.status(404).json({ message: "This Puja does not use a centrally scheduled flow." });
      return;
    }
    res.json(GetPujaScheduleResponse.parse(unpublishedSchedule));
  });

  const authenticate = options.authenticate ?? requireUser;
  const verified = [authenticate, requireVerifiedPlatformEmail(options.verifiedEmailLookup)];
  const verifiedMutation = [...verified, requireSameOriginMutation];
  const unavailable: RequestHandler = (_req, res): void => sendUnavailable(res);

  router.get("/puja-bookings", ...verified, unavailable);

  router.post("/puja-checkouts", ...verifiedMutation, (req, res): void => {
    if (!CreatePujaCheckoutBody.safeParse(req.body).success) {
      res.status(400).json({ message: "Invalid checkout request. No booking or payment was created." });
      return;
    }
    sendUnavailable(res);
  });

  router.get("/puja-checkouts/:checkoutId", ...verified, async (req, res): Promise<void> => {
    const checkoutId = Array.isArray(req.params.checkoutId) ? req.params.checkoutId[0] : req.params.checkoutId;
    if (!GetPujaCheckoutParams.safeParse({ checkoutId }).success) {
      res.status(404).json({ message: "Checkout not found." });
      return;
    }
    if (process.env.NODE_ENV === "test" && options.inMemoryCheckoutPreview) {
      try {
        const userId = String(res.locals.platformUserId);
        const preview = await options.inMemoryCheckoutPreview(userId, checkoutId);
        const parsed = preview ? GetPujaCheckoutResponse.safeParse(preview) : null;
        if (parsed?.success) {
          res.json(parsed.data);
          return;
        }
      } catch {
        // Keep the read-only preview fail-closed if its in-memory fixture fails.
      }
    }
    sendUnavailable(res);
  });

  router.get("/puja-checkouts/:checkoutId/saved-addresses", ...verified, (req, res): void => {
    if (!ListPujaCheckoutSavedAddressesParams.safeParse({ checkoutId: req.params.checkoutId }).success) {
      res.status(404).json({ message: "Checkout not found." });
      return;
    }
    sendUnavailable(res);
  });

  router.get("/puja-checkouts/:checkoutId/delivery-address", ...verified, (req, res): void => {
    if (!GetPujaCheckoutParams.safeParse({ checkoutId: req.params.checkoutId }).success) {
      res.status(404).json({ message: "Checkout not found." });
      return;
    }
    sendUnavailable(res);
  });

  router.post("/puja-checkouts/:checkoutId/delivery-address", ...verifiedMutation, (req, res): void => {
    if (!GetPujaCheckoutParams.safeParse({ checkoutId: req.params.checkoutId }).success) {
      res.status(404).json({ message: "Checkout not found." });
      return;
    }
    if (!ConfirmPujaCheckoutDeliveryAddressBody.safeParse(req.body).success) {
      res.status(400).json({ message: "Invalid address confirmation. No address was saved." });
      return;
    }
    sendUnavailable(res);
  });

  router.get("/profile/addresses", ...verified, unavailable);

  router.post("/profile/addresses", ...verifiedMutation, (req, res): void => {
    if (!CreateProfileSavedAddressBody.safeParse(req.body).success) {
      res.status(400).json({ message: "Invalid saved address. No address was saved." });
      return;
    }
    sendUnavailable(res);
  });

  router.patch("/profile/addresses/:addressId", ...verifiedMutation, (req, res): void => {
    if (!UpdateProfileSavedAddressParams.safeParse({ addressId: req.params.addressId }).success) {
      res.status(404).json({ message: "Saved address not found." });
      return;
    }
    if (!UpdateProfileSavedAddressBody.safeParse(req.body).success) {
      res.status(400).json({ message: "Invalid saved address. No address was changed." });
      return;
    }
    sendUnavailable(res);
  });

  router.delete("/profile/addresses/:addressId", ...verifiedMutation, (req, res): void => {
    if (!DeleteProfileSavedAddressParams.safeParse({ addressId: req.params.addressId }).success) {
      res.status(404).json({ message: "Saved address not found." });
      return;
    }
    if (req.get("X-Confirm-Delete") !== "true") {
      res.status(400).json({ message: "Explicit deletion confirmation is required." });
      return;
    }
    sendUnavailable(res);
  });

  return router;
}
