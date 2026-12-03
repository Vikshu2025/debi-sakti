import { Router, type Request, type RequestHandler } from "express";
import {
  CancelSatsangDistributionBody,
  CancelSatsangDistributionParams,
  CancelSatsangDistributionResponse,
  CreateSatsangDistributionBody,
  CreateSatsangDistributionResponse,
  GetSatsangDistributionParams,
  GetSatsangDistributionResponse,
  ListSatsangDistributionsResponse,
  ReviewSatsangDistributionBody,
  ReviewSatsangDistributionParams,
  ReviewSatsangDistributionResponse,
  ScheduleSatsangDistributionBody,
  ScheduleSatsangDistributionParams,
  ScheduleSatsangDistributionResponse,
  SubmitSatsangDistributionParams,
  SubmitSatsangDistributionResponse,
  TestDispatchSatsangDistributionParams,
  TestDispatchSatsangDistributionResponse,
  RetrySatsangDistributionParams,
  RetrySatsangDistributionResponse,
  UpdateSatsangDistributionBody,
  UpdateSatsangDistributionParams,
  UpdateSatsangDistributionResponse,
} from "@workspace/api-zod";
import {
  SatsangDistributionError,
} from "../lib/satsang-distribution-domain";
import type { SatsangDistributionTestModeDecision } from "../lib/satsang-distribution-gate";
import {
  createSatsangDistributionService,
  type SatsangDistributionRepository,
} from "../lib/satsang-distribution-service";

type RouterOptions = {
  /** Existing Clerk, verified-email, and same-origin request guards. */
  beforeAdmin: RequestHandler[];
  getActorId: (request: Request) => string;
  isPlatformAdmin: (actorId: string) => Promise<boolean>;
  repository: SatsangDistributionRepository;
  testModeDecision: () => SatsangDistributionTestModeDecision;
};

function safeError(error: unknown, res: Parameters<RequestHandler>[1]) {
  if (error instanceof SatsangDistributionError) {
    res.status(error.statusCode).json({ code: error.code, message: error.message });
    return;
  }
  res.status(500).json({
    code: "SATSANG_DISTRIBUTION_ERROR",
    message: "The distribution request could not be completed.",
  });
}

export function createSatsangDistributionRouter(options: RouterOptions) {
  const router = Router();
  const service = createSatsangDistributionService(options.repository);

  router.use((_req, res, next) => {
    const decision = options.testModeDecision();
    if (!decision.allowed) {
      res.status(503).json({
        code: decision.code,
        message: "Satsang distribution is unavailable until an isolated test database is explicitly configured.",
      });
      return;
    }
    next();
  });

  router.use(...options.beforeAdmin);
  router.use((req, res, next) => {
    const actorId = options.getActorId(req);
    if (!actorId) {
      res.status(401).json({ code: "AUTHENTICATION_REQUIRED", message: "Sign in to continue." });
      return;
    }
    void options.isPlatformAdmin(actorId).then(isAdmin => {
      if (!isAdmin) {
        res.status(403).json({ code: "PLATFORM_ADMIN_REQUIRED", message: "Platform administrator access required." });
        return;
      }
      res.locals.satsangDistributionActorId = actorId;
      next();
    }).catch(() => {
      res.status(503).json({ code: "ADMIN_AUTHORIZATION_UNAVAILABLE", message: "Administrator access could not be verified." });
    });
  });

  const actorId = (req: Request) => String(req.res?.locals.satsangDistributionActorId ?? "");
  const run: (action: (req: Request, res: Parameters<RequestHandler>[1]) => Promise<void>) => RequestHandler =
    action => (req, res) => {
      void action(req, res).catch(error => safeError(error, res));
    };

  router.get("/", run(async (_req, res) => {
    const distributions = await service.list();
    res.json(ListSatsangDistributionsResponse.parse({ distributions }));
  }));

  router.post("/", run(async (req, res) => {
    const body = CreateSatsangDistributionBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ code: "INVALID_DISTRIBUTION_INPUT", message: "Check the post content and selected destinations." });
      return;
    }
    const distribution = await service.create(body.data, actorId(req));
    res.status(201).json(CreateSatsangDistributionResponse.parse({ distribution }));
  }));

  router.get("/:distributionId", run(async (req, res) => {
    const params = GetSatsangDistributionParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ code: "INVALID_DISTRIBUTION_ID", message: "Distribution ID is invalid." });
      return;
    }
    const distribution = await service.get(params.data.distributionId);
    res.json(GetSatsangDistributionResponse.parse({ distribution }));
  }));

  router.patch("/:distributionId", run(async (req, res) => {
    const params = UpdateSatsangDistributionParams.safeParse(req.params);
    const body = UpdateSatsangDistributionBody.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json({ code: "INVALID_DISTRIBUTION_UPDATE", message: "Check the post content and selected destinations." });
      return;
    }
    const distribution = await service.update(params.data.distributionId, body.data, actorId(req));
    res.json(UpdateSatsangDistributionResponse.parse({ distribution }));
  }));

  router.post("/:distributionId/submit", run(async (req, res) => {
    const params = SubmitSatsangDistributionParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ code: "INVALID_DISTRIBUTION_ID", message: "Distribution ID is invalid." });
      return;
    }
    const distribution = await service.submit(params.data.distributionId, actorId(req));
    res.json(SubmitSatsangDistributionResponse.parse({ distribution }));
  }));

  router.post("/:distributionId/decision", run(async (req, res) => {
    const params = ReviewSatsangDistributionParams.safeParse(req.params);
    const body = ReviewSatsangDistributionBody.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json({ code: "INVALID_DISTRIBUTION_DECISION", message: "Choose approve or reject and provide a reason." });
      return;
    }
    const distribution = await service.review(
      params.data.distributionId,
      body.data.decision,
      body.data.reason,
      actorId(req),
    );
    res.json(ReviewSatsangDistributionResponse.parse({ distribution }));
  }));

  router.post("/:distributionId/schedule", run(async (req, res) => {
    const params = ScheduleSatsangDistributionParams.safeParse(req.params);
    const body = ScheduleSatsangDistributionBody.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json({ code: "INVALID_DISTRIBUTION_SCHEDULE", message: "Choose a valid future date and time." });
      return;
    }
    const distribution = await service.schedule(
      params.data.distributionId,
      body.data.scheduledAt.toISOString(),
      actorId(req),
    );
    res.json(ScheduleSatsangDistributionResponse.parse({ distribution }));
  }));

  router.post("/:distributionId/cancel", run(async (req, res) => {
    const params = CancelSatsangDistributionParams.safeParse(req.params);
    const body = CancelSatsangDistributionBody.safeParse(req.body);
    if (!params.success || !body.success) {
      res.status(400).json({ code: "INVALID_DISTRIBUTION_CANCELLATION", message: "Provide a cancellation reason." });
      return;
    }
    const distribution = await service.cancel(
      params.data.distributionId,
      body.data.reason,
      actorId(req),
    );
    res.json(CancelSatsangDistributionResponse.parse({ distribution }));
  }));

  router.post("/:distributionId/test-dispatch", run(async (req, res) => {
    const params = TestDispatchSatsangDistributionParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ code: "INVALID_DISTRIBUTION_ID", message: "Distribution ID is invalid." });
      return;
    }
    const distribution = await service.testDispatch(params.data.distributionId, actorId(req));
    res.json(TestDispatchSatsangDistributionResponse.parse({ distribution }));
  }));

  router.post("/:distributionId/retry", run(async (req, res) => {
    const params = RetrySatsangDistributionParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ code: "INVALID_DISTRIBUTION_ID", message: "Distribution ID is invalid." });
      return;
    }
    const distribution = await service.retry(params.data.distributionId, actorId(req));
    res.json(RetrySatsangDistributionResponse.parse({ distribution }));
  }));

  return router;
}
