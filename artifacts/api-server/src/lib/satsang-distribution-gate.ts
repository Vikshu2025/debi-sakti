import { isIP } from "node:net";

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

const DEFAULT_POSTGRES_PORT = 5432;
const ALLOWED_NON_PRODUCTION_ENVIRONMENTS = new Set(["development"]);
const DATABASE_NAME_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9_.-]{0,61}[A-Za-z0-9])?$/;
const DNS_HOST_PATTERN = /^(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)(?:\.(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?))*\.?$/;
const PLACEHOLDER_MARKER_PATTERN = /(?:^|[._-])(?:placeholder|change[-_]?me|unknown|not[-_]?configured|not[-_]?provisioned|example|your[-_]?(?:host|hostname|database|db)|todo|tbd|insert[-_]?(?:host|database|db)|replace[-_]?(?:me|host|database|db))(?:[._-]|$)/i;
const DATABASE_PLACEHOLDER_MARKER_PATTERN = /(?:^|[._-])(?:placeholder|change[-_]?me|unknown|not[-_]?configured|not[-_]?provisioned|example|your[-_]?(?:host|hostname|database|db)|(?:database|db)[-_]?name|todo|tbd|undefined|null|none|insert[-_]?(?:host|database|db)|replace[-_]?(?:me|host|database|db))(?:[._-]|$)/i;
const RESERVED_HOST_SUFFIXES = [".invalid", ".example", ".test", ".localhost"] as const;
const EXACT_PLACEHOLDER_HOSTS = new Set([
  "localhost",
  "localhost.localdomain",
  "host",
  "hostname",
  "db-host",
  "database-host",
  "0.0.0.0",
  "[::]",
]);
const EXACT_PLACEHOLDER_DATABASE_NAMES = new Set([
  "database",
  "database-name",
  "db-name",
  "your-database",
  "your-db",
  "host",
  "hostname",
  "localhost",
  "placeholder",
  "changeme",
  "unknown",
  "not-configured",
  "not-provisioned",
  "example",
]);
const ROUTING_QUERY_KEYS = new Set(["host", "port", "hostaddr", "service"]);

function containsWhitespaceOrControl(value: string) {
  return /[\s\p{Cc}]/u.test(value);
}

function normalizeNumericIpv4Host(host: string) {
  const normalizedHost = host.toLowerCase().replace(/\.$/, "");
  const ipv4PartPattern = /^(?:0x[0-9a-f]+|[0-9]+)$/i;
  const hasNumericIpv4Syntax = normalizedHost.split(".").every(part => ipv4PartPattern.test(part));
  if (!hasNumericIpv4Syntax) return normalizedHost;

  try {
    // WHATWG URL parsing canonicalizes legacy numeric IPv4 forms such as 127.1.
    const canonicalHost = new URL(`http://${normalizedHost}/`).hostname;
    return isIP(canonicalHost) === 4 ? canonicalHost : null;
  } catch {
    return null;
  }
}

function isPlaceholderIdentity(host: string, databaseName: string) {
  const normalizedHost = host.toLowerCase();
  const normalizedDatabaseName = databaseName.toLowerCase();
  return PLACEHOLDER_MARKER_PATTERN.test(normalizedHost)
    || DATABASE_PLACEHOLDER_MARKER_PATTERN.test(normalizedDatabaseName)
    || EXACT_PLACEHOLDER_HOSTS.has(normalizedHost)
    || EXACT_PLACEHOLDER_DATABASE_NAMES.has(normalizedDatabaseName)
    || RESERVED_HOST_SUFFIXES.some(suffix => normalizedHost.endsWith(suffix))
    || ["example.com", "example.net", "example.org"].includes(normalizedHost);
}

function normalizeHostPort(hostPort: string) {
  let host: string;
  let configuredPort: string | undefined;

  if (hostPort.startsWith("[")) {
    const match = /^(\[[0-9a-f:.]+\])(?::([0-9]+))?$/i.exec(hostPort);
    if (!match) return null;
    [, host, configuredPort] = match;
    try {
      const parsed = new URL(`postgresql://${host}/`);
      if (!parsed.hostname.startsWith("[") || !parsed.hostname.endsWith("]")) return null;
      host = parsed.hostname.toLowerCase();
      // Treat IPv4-mapped IPv6 as ambiguous with its IPv4 endpoint; do not let
      // the same network target acquire a distinct gate identity.
      if (host.startsWith("[::ffff:")) return null;
    } catch {
      return null;
    }
  } else {
    const match = /^([^:/?#@]+)(?::([0-9]+))?$/.exec(hostPort);
    if (!match) return null;
    [, host, configuredPort] = match;
    if (host.length > 253 || !DNS_HOST_PATTERN.test(host)) return null;
    const normalizedHost = normalizeNumericIpv4Host(host);
    if (!normalizedHost) return null;
    host = normalizedHost;
  }

  const port = configuredPort === undefined ? DEFAULT_POSTGRES_PORT : Number(configuredPort);
  if (!Number.isInteger(port) || port < 1 || port > 65535) return null;
  return { host, port };
}

/**
 * Parse a non-secret identity label in canonical hostname[:port]/database-name
 * form. The default PostgreSQL port is normalized to 5432.
 */
export function normalizeDatabaseIdentityLabel(identity: string | undefined) {
  if (!identity || containsWhitespaceOrControl(identity) || identity.includes("://")) return null;
  if (identity.includes("@") || identity.includes("?") || identity.includes("#")) return null;

  const separator = identity.indexOf("/");
  if (separator <= 0 || separator !== identity.lastIndexOf("/")) return null;
  const hostPort = identity.slice(0, separator);
  const databaseName = identity.slice(separator + 1);
  if (!DATABASE_NAME_PATTERN.test(databaseName)) return null;

  const normalizedHostPort = normalizeHostPort(hostPort);
  if (!normalizedHostPort || isPlaceholderIdentity(normalizedHostPort.host, databaseName)) return null;
  return `${normalizedHostPort.host}:${normalizedHostPort.port}/${databaseName}`;
}

/**
 * Derive only a non-secret database identity. Credentials and connection query
 * options are never returned to callers or logged. Routing query parameters are
 * rejected because the PostgreSQL driver can use them to override the authority.
 * Fragments and ambiguous database paths are also rejected.
 */
export function databaseIdentityFromUrl(databaseUrl: string | undefined) {
  if (!databaseUrl || containsWhitespaceOrControl(databaseUrl)) return null;
  try {
    const parsed = new URL(databaseUrl);
    if (parsed.protocol !== "postgres:" && parsed.protocol !== "postgresql:") return null;
    if (!parsed.hostname || parsed.hash || !parsed.port) return null;
    if ([...parsed.searchParams.keys()].some(key => ROUTING_QUERY_KEYS.has(key.toLowerCase()))) return null;
    const encodedDatabaseName = parsed.pathname.slice(1);
    if (!encodedDatabaseName || encodedDatabaseName.includes("/")) return null;
    const databaseName = decodeURIComponent(encodedDatabaseName);
    if (containsWhitespaceOrControl(databaseName) || databaseName.includes("/")) return null;
    const host = parsed.hostname;
    const port = parsed.port ? `:${parsed.port}` : "";
    return normalizeDatabaseIdentityLabel(`${host}${port}/${databaseName}`);
  } catch {
    return null;
  }
}

/**
 * Distribution access is always disabled outside the explicitly approved
 * development environment. Test access requires explicit mode opt-in plus
 * matching, distinct, valid database identity labels. Missing or malformed
 * configuration fails closed.
 */
export function evaluateSatsangDistributionTestMode(
  config: SatsangDistributionTestModeConfig,
): SatsangDistributionTestModeDecision {
  if (!config.nodeEnv || !ALLOWED_NON_PRODUCTION_ENVIRONMENTS.has(config.nodeEnv) || config.testMode !== "true") {
    return { allowed: false, code: "DISTRIBUTION_TEST_MODE_DISABLED" };
  }

  const actualDatabaseId = databaseIdentityFromUrl(config.databaseUrl);
  const expectedTestDatabaseId = normalizeDatabaseIdentityLabel(config.testDatabaseId);
  const productionDatabaseId = normalizeDatabaseIdentityLabel(config.productionDatabaseId);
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
