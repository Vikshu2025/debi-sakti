import { and, eq, sql } from "drizzle-orm";
import {
  db,
  communities,
  platformCommunityEntityLinks,
  platformEntityProfiles,
  platformIdentities,
  platformPersonProfiles,
  platformProviderSubjects,
} from "@workspace/db";
import { formatDsId, IdentityLinkConflictError, type IdentityPublicRecord } from "./platform-identity-domain";

export type PlatformIdentityStore = {
  resolveOrCreatePerson(provider: string, providerSubject: string): Promise<IdentityPublicRecord>;
  updateProfileName(provider: string, providerSubject: string, profileName: string): Promise<IdentityPublicRecord>;
};

function publicRecord(
  identity: { id: string; dsNumber: bigint; identityType: string },
  profileName: string | null,
): IdentityPublicRecord {
  if (identity.identityType !== "person") throw new IdentityLinkConflictError();
  return {
    identityId: identity.id,
    dsNumber: identity.dsNumber.toString(),
    identityKind: "person",
    profileName,
  };
}

async function findPerson(tx: Parameters<Parameters<typeof db.transaction>[0]>[0], provider: string, providerSubject: string) {
  const [row] = await tx.select({
    id: platformIdentities.id,
    dsNumber: platformIdentities.dsNumber,
    identityType: platformIdentities.identityType,
    identityStatus: platformIdentities.status,
    profileName: platformPersonProfiles.profileName,
    subjectStatus: platformProviderSubjects.status,
  }).from(platformProviderSubjects)
    .innerJoin(platformPersonProfiles, eq(platformPersonProfiles.identityId, platformProviderSubjects.personIdentityId))
    .innerJoin(platformIdentities, eq(platformIdentities.id, platformPersonProfiles.identityId))
    .where(and(
      eq(platformProviderSubjects.provider, provider),
      eq(platformProviderSubjects.providerSubject, providerSubject),
    )).limit(1);
  if (!row) return null;
  if (row.identityStatus !== "active" || row.subjectStatus !== "active") {
    throw new IdentityLinkConflictError();
  }
  return publicRecord(row, row.profileName);
}

/**
 * Lazily maps the authenticated provider subject to one stable person. The
 * provider subject is supplied only by server auth middleware, never by input.
 * A transaction advisory lock plus the unique mapping constraint serialize
 * concurrent first access. A rare external conflict closes its losing identity
 * row; allocated DS numbers are never reused.
 */
export const platformIdentityStore: PlatformIdentityStore = {
  async resolveOrCreatePerson(provider, providerSubject) {
    if (!provider.trim() || provider.length > 40 || !providerSubject.trim() || providerSubject.length > 255) {
      throw new IdentityLinkConflictError();
    }
    return db.transaction(async tx => {
      await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${`${provider}:${providerSubject}`}, 0))`);
      const existing = await findPerson(tx, provider, providerSubject);
      if (existing) return existing;

      const [identity] = await tx.insert(platformIdentities)
        .values({ identityType: "person" })
        .returning({
          id: platformIdentities.id,
          dsNumber: platformIdentities.dsNumber,
          identityType: platformIdentities.identityType,
        });
      await tx.insert(platformPersonProfiles).values({ identityId: identity.id });
      const [mapping] = await tx.insert(platformProviderSubjects).values({
        personIdentityId: identity.id,
        provider,
        providerSubject,
      }).onConflictDoNothing({
        target: [platformProviderSubjects.provider, platformProviderSubjects.providerSubject],
      }).returning({ id: platformProviderSubjects.id });

      if (mapping) return publicRecord(identity, null);

       await tx.update(platformIdentities)
         .set({ status: "closed", closedAt: new Date() })
         .where(eq(platformIdentities.id, identity.id));
      const winner = await findPerson(tx, provider, providerSubject);
      if (!winner) throw new IdentityLinkConflictError();
      return winner;
    });
  },

  async updateProfileName(provider, providerSubject, profileName) {
    const current = await this.resolveOrCreatePerson(provider, providerSubject);
    const [updated] = await db.update(platformPersonProfiles)
      .set({ profileName, updatedAt: new Date() })
      .where(eq(platformPersonProfiles.identityId, current.identityId))
      .returning({ profileName: platformPersonProfiles.profileName });
    if (!updated) throw new IdentityLinkConflictError();
    return { ...current, profileName: updated.profileName };
  },
};

/**
 * Internal, idempotent entity-link helper for a future approved registration
 * flow. It is deliberately not exposed as a client endpoint or run as a
 * backfill. Current Community approval is not wired until the migration is
 * applied and its identity assignment policy is separately verified.
 */
export async function ensureCommunityEntityIdentity(communityId: string) {
  return db.transaction(async tx => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtextextended(${"community-entity:" + communityId}, 0))`);
    const [existing] = await tx.select({
      id: platformIdentities.id,
      dsNumber: platformIdentities.dsNumber,
      identityType: platformIdentities.identityType,
    }).from(platformCommunityEntityLinks)
      .innerJoin(platformEntityProfiles, eq(platformEntityProfiles.identityId, platformCommunityEntityLinks.identityId))
      .innerJoin(platformIdentities, eq(platformIdentities.id, platformEntityProfiles.identityId))
      .where(eq(platformCommunityEntityLinks.communityId, communityId)).limit(1);
    if (existing) return { identityId: existing.id, dsId: formatDsId(existing.dsNumber), created: false };

    const [community] = await tx.select({
      id: communities.id,
      approvalStatus: communities.approvalStatus,
    }).from(communities)
      .where(eq(communities.id, communityId)).limit(1);
    if (!community || community.approvalStatus !== "approved") return null;
    const [identity] = await tx.insert(platformIdentities)
      .values({ identityType: "entity" })
      .returning({ id: platformIdentities.id, dsNumber: platformIdentities.dsNumber });
    await tx.insert(platformEntityProfiles).values({ identityId: identity.id, entityType: "community" });
    const [link] = await tx.insert(platformCommunityEntityLinks)
      .values({ communityId, identityId: identity.id })
      .onConflictDoNothing({ target: platformCommunityEntityLinks.communityId })
      .returning({ communityId: platformCommunityEntityLinks.communityId });
    if (link) return { identityId: identity.id, dsId: formatDsId(identity.dsNumber), created: true };

    await tx.update(platformIdentities)
      .set({ status: "closed", closedAt: new Date() })
      .where(eq(platformIdentities.id, identity.id));
    const [winner] = await tx.select({
      identityId: platformIdentities.id,
      dsNumber: platformIdentities.dsNumber,
    }).from(platformCommunityEntityLinks)
      .innerJoin(platformEntityProfiles, eq(platformEntityProfiles.identityId, platformCommunityEntityLinks.identityId))
      .innerJoin(platformIdentities, eq(platformIdentities.id, platformEntityProfiles.identityId))
      .where(eq(platformCommunityEntityLinks.communityId, communityId)).limit(1);
    if (!winner) throw new IdentityLinkConflictError();
    return { identityId: winner.identityId, dsId: formatDsId(winner.dsNumber), created: false };
  });
}
