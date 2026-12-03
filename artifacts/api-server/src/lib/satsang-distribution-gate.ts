export type SatsangDistributionTestModeConfig = {
  nodeEnv?: string;
  testMode?: string;
  databaseUrl?: string;
  testDatabaseId?: string;
  productionDatabaseId?: string;
};

export type SatsangDistributionTestModeDecision = {
  allowed: boolean;
  code: "DISTRIBUTION_TEST_MODE_DISABLED" | "DISTRIBUTION_DATABASE_NOT_ISOLATED" | "DISTRIBUTION_TEST_MODE_READY";
};

/**
 * Derive only a non-secret database identity. Credentials and query parameters
 * are deliberately excluded and must never be returned to callers or logged.
 */
export function databaseIdentityFromUrl(databaseUrl: string | undefined) {
  if (!databaseUrl) return null;
  try {
    const parsed = new URL(databaseUrl);
    if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") return null;
    const databaseName = decodeURIComponent(parsed.pathname.replace(/^\/+/, ""));
    if (!parsed.hostname || !databaseName) return null;
    const port = parsed.port ? `:${parsed.port}` : "";
    return `${parsed.hostname.toLowerCase()}${port}/${databaseName}`;
  } catch {
    return null;
  }
}

/**
 * Distribution access is always disabled in production. Preview/test access
 * requires explicit mode opt-in plus matching, distinct, non-secret database
 * identity labels. Missing or malformed configuration fails closed.
 */
export function evaluateSatsangDistributionTestMode(
  config: SatsangDistributionTestModeConfig,
): SatsangDistributionTestModeDecision {
  if (config.nodeEnv === "production" || config.testMode !== "true") {
    return { allowed: false, code: "DISTRIBUTION_TEST_MODE_DISABLED" };
  }

  const actualDatabaseId = databaseIdentityFromUrl(config.databaseUrl);
  const expectedTestDatabaseId = config.testDatabaseId?.trim();
  const productionDatabaseId = config.productionDatabaseId?.trim();
  if (
    !actualDatabaseId
    || !expectedTestDatabaseId
    || !productionDatabaseId
    || actualDatabaseId !== expectedTestDatabaseId
    || actualDatabaseId === productionDatabaseId
    || expectedTestDatabaseId === productionDatabaseId
  ) {
    return { allowed: false, code: "DISTRIBUTION_DATABASE_NOT_ISOLATED" };
  }

  return { allowed: true, code: "DISTRIBUTION_TEST_MODE_READY" };
}

export function currentSatsangDistributionTestModeDecision() {
  return evaluateSatsangDistributionTestMode({
    nodeEnv: process.env.NODE_ENV,
    testMode: process.env.SATSANG_DISTRIBUTION_TEST_MODE,
    databaseUrl: process.env.DATABASE_URL,
    testDatabaseId: process.env.SATSANG_DISTRIBUTION_TEST_DATABASE_ID,
    productionDatabaseId: process.env.SATSANG_DISTRIBUTION_PRODUCTION_DATABASE_ID,
  });
}
