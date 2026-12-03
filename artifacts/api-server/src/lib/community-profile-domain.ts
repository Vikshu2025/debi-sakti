export function resolveEffectiveSatsangDisplayName(input: {
  useSatsangDisplayName: boolean;
  satsangDisplayName: string;
  profileName: string | null;
  legacyDisplayName: string;
}) {
  const alias = input.satsangDisplayName.trim();
  const profileName = input.profileName?.trim() ?? "";
  const legacyDisplayName = input.legacyDisplayName.trim();
  if (input.useSatsangDisplayName && alias) return alias;
  return profileName || legacyDisplayName;
}

export function getDistinctSatsangDisplayName(displayName: string, profileName: string | null) {
  const storedName = displayName.trim();
  const mainName = profileName?.trim() ?? "";
  return storedName && (!mainName || storedName !== mainName) ? storedName : "";
}

export function satsangDisplayNameFollowsProfileName(
  satsangDisplayName: string,
  previousProfileName: string | null,
) {
  const previousName = previousProfileName?.trim() ?? "";
  return Boolean(previousName) && satsangDisplayName.trim() === previousName;
}

export function publicSatsangProfileFields<T extends {
  id: string;
  displayName: string;
  bio: string;
  visibility: string;
  createdAt: Date;
  updatedAt: Date;
}>(profile: T | null | undefined) {
  if (!profile || profile.visibility !== "public") return null;
  return {
    id: profile.id,
    displayName: profile.displayName,
    bio: profile.bio,
    visibility: "public" as const,
    createdAt: profile.createdAt.toISOString(),
    updatedAt: profile.updatedAt.toISOString(),
  };
}
