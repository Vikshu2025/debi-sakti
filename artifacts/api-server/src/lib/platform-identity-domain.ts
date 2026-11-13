export type IdentityKind = "person" | "entity";

export type IdentityPublicRecord = {
  identityId: string;
  dsNumber: string;
  identityKind: IdentityKind;
  profileName: string | null;
};

export function formatDsId(dsNumber: string | bigint) {
  const value = String(dsNumber);
  if (!/^\d+$/.test(value)) throw new Error("DS identity number must be numeric.");
  if (BigInt(value) < 1n) throw new Error("DS identity number must be positive.");
  return `DS-${value.padStart(8, "0")}`;
}

export function normalizeProfileName(value: unknown): string {
  if (typeof value !== "string") throw new Error("Enter a Profile Name.");
  const normalized = value.trim();
  if (normalized.length < 1 || normalized.length > 80) {
    throw new Error("Profile Name must be between 1 and 80 characters.");
  }
  return normalized;
}

export type IdentityRoleState = {
  roleCode: string;
  scopeType: "platform" | "entity";
  scopeIdentityId: string | null;
  assignmentStatus: "active" | "revoked";
  verificationStatus: "not_required" | "pending" | "verified" | "rejected";
};

/**
 * A DS identity or role label grants no permission by itself. A role is usable
 * only when active, verified (or explicitly not requiring verification), and
 * scoped to the exact requested platform/entity scope.
 */
export function hasVerifiedIdentityRole(
  role: IdentityRoleState,
  roleCode: string,
  scope: { type: "platform" } | { type: "entity"; identityId: string },
) {
  if (role.assignmentStatus !== "active"
    || (role.verificationStatus !== "verified" && role.verificationStatus !== "not_required")
    || role.roleCode !== roleCode) return false;
  if (scope.type === "platform") {
    return role.scopeType === "platform" && role.scopeIdentityId === null;
  }
  return role.scopeType === "entity" && role.scopeIdentityId === scope.identityId;
}

export class IdentityLinkConflictError extends Error {
  constructor(message = "This authentication identity is unavailable for linking.") {
    super(message);
    this.name = "IdentityLinkConflictError";
  }
}
