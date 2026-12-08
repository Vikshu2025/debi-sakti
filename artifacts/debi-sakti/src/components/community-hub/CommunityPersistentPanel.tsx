import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { COMMUNITY_MAX_PENDING_APPLICATIONS } from "@workspace/api-zod";
import {
  buildPublicCommunitySearchApiUrl,
  normalizeCommunitySearch,
  readCommunitySearchFromUrl,
} from "./community-discovery-search";
import CommunityProfileIllustrativePreview from "./CommunityProfileIllustrativePreview";

type CommunitySummary = {
  id: string;
  name: string;
  description: string;
  communityType: "individual" | "organization" | "temple" | "group";
  category: string;
  topics: string[];
  guidelines: string[];
  visibility: "public" | "unlisted" | "private";
  joinPolicy: "open" | "approval";
  approvalStatus: "pending" | "approved" | "rejected" | "suspended" | "withdrawn";
  verificationStatus: "not_required" | "pending" | "verified" | "rejected";
  followerCount: number;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
};

export const COMMUNITY_APPLICATION_RECEIVED_MESSAGE =
  "Application received successfully. Your Satsang application is pending review by the DEBI SAKTI team. We’ll notify you when a decision is made.";

export const COMMUNITY_APPLICATION_LIMIT_MESSAGE =
  "You have reached the maximum limit of 3 pending Satsang applications. You may submit another application when one of your pending applications is approved, rejected, or withdrawn.";

export function countPendingCommunityApplications(
  communities: Array<Pick<CommunitySummary, "approvalStatus">>,
) {
  return communities.filter(community => community.approvalStatus === "pending").length;
}

export function matchesCommunityApplication(
  existing: Pick<CommunitySummary, "name" | "communityType" | "approvalStatus">[],
  name: string,
  communityType: CommunitySummary["communityType"],
) {
  const normalizedName = name.trim().toLowerCase();
  return existing.some(community =>
    community.approvalStatus === "pending"
    && community.communityType === communityType
    && community.name.trim().toLowerCase() === normalizedName,
  );
}

export function pendingCommunityApplicationsNotice(count: number) {
  if (count === 1) return COMMUNITY_APPLICATION_RECEIVED_MESSAGE;
  if (count > 1) {
    return `${count} Satsang applications have been received successfully. They are pending review by the DEBI SAKTI team. We’ll notify you when decisions are made.`;
  }
  return "";
}

type CommunityApplicationGateProps = {
  pendingApplicationCount: number | null;
  busy: boolean;
  loading: boolean;
  onRefresh: () => void;
  children: ReactNode;
};

export function CommunityApplicationGate({
  pendingApplicationCount,
  busy,
  loading,
  onRefresh,
  children,
}: CommunityApplicationGateProps) {
  const remaining = pendingApplicationCount === null
    ? null
    : Math.max(0, COMMUNITY_MAX_PENDING_APPLICATIONS - pendingApplicationCount);

  return (
    <div className="community-live__application-gate">
      <div className="community-live__application-capacity">
        <div className="community-live__actions">
          <p role="status" aria-live="polite">
            {pendingApplicationCount === null
              ? "Checking your pending Satsang applications…"
              : `${pendingApplicationCount} of ${COMMUNITY_MAX_PENDING_APPLICATIONS} pending application slots used.`}
          </p>
          <button type="button" className="community-live__button" disabled={busy || loading} onClick={onRefresh} data-testid="button-refresh-community-application-count">
            Refresh pending count
          </button>
        </div>
        {pendingApplicationCount !== null && pendingApplicationCount > 0 && (
          <p className="community-live__notice" role="status" aria-live="polite">
            {pendingCommunityApplicationsNotice(pendingApplicationCount)}
          </p>
        )}
        {remaining !== null && remaining > 0 && (
          <p>{remaining} pending application {remaining === 1 ? "slot" : "slots"} remaining.</p>
        )}
      </div>
      {pendingApplicationCount === null ? (
        <section className="community-live__form-card" aria-labelledby="community-live-application-pending">
          <h3 id="community-live-application-pending">Checking application availability</h3>
          <p role="status">The creation form will appear after your pending application count is loaded.</p>
        </section>
      ) : pendingApplicationCount >= COMMUNITY_MAX_PENDING_APPLICATIONS ? (
        <section className="community-live__form-card" aria-labelledby="community-live-application-limit">
          <h3 id="community-live-application-limit">Application limit reached</h3>
          <p className="community-live__error" role="alert">{COMMUNITY_APPLICATION_LIMIT_MESSAGE}</p>
        </section>
      ) : children}
    </div>
  );
}

type CommunityProfile = {
  id: string;
  displayName: string;
  bio: string;
  visibility: "public" | "private";
  createdAt: string;
  updatedAt: string;
};

type MyCommunities = {
  owned: CommunitySummary[];
  memberships: CommunitySummary[];
  followed: CommunitySummary[];
  joinRequests: CommunitySummary[];
};

type CommunityJoinRequest = {
  id: string;
  profileId: string | null;
  displayName: string;
  status: "pending" | "approved" | "declined" | "cancelled";
  createdAt: string;
};

type CommunityJoinQueue = {
  community: CommunitySummary;
  requests: CommunityJoinRequest[];
};

export type CommunityPanelSection = "all" | "discover" | "communities" | "profile";

async function requestJson<T>(path: string, init?: RequestInit, expectedStatus?: number): Promise<T> {
  const response = await fetch(path, {
    ...init,
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      ...(init?.headers ?? {}),
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
    },
  });
  const body: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = body && typeof body === "object" && "message" in body
      ? String((body as { message?: unknown }).message ?? "")
      : "";
    const error = new Error(message || "Satsang service is temporarily unavailable.") as Error & { status: number };
    error.status = response.status;
    throw error;
  }
  if (expectedStatus !== undefined && response.status !== expectedStatus) {
    throw new Error(`Satsang service returned an unexpected response (${response.status}).`);
  }
  return body as T;
}

async function requestMyCommunitiesWithTimeout(timeoutMs = 8_000): Promise<MyCommunities> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await requestJson<MyCommunities>("/api/community/my/communities", { signal: controller.signal });
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export default function CommunityPersistentPanel({
  signedIn,
  section = "all",
  deferInitialLoad = false,
}: {
  signedIn: boolean;
  section?: CommunityPanelSection;
  deferInitialLoad?: boolean;
}) {
  const [location] = useLocation();
  const locationSearch = typeof window === "undefined" ? "" : window.location.search;
  const [communities, setCommunities] = useState<CommunitySummary[]>([]);
  const [communitySearchInput, setCommunitySearchInput] = useState(() => readCommunitySearchFromUrl(
    typeof window === "undefined" ? "" : window.location.search,
  ));
  const [communitySearch, setCommunitySearch] = useState(() => readCommunitySearchFromUrl(
    typeof window === "undefined" ? "" : window.location.search,
  ));
  const [mine, setMine] = useState<MyCommunities | null>(null);
  const [profile, setProfile] = useState<CommunityProfile | null>(null);
  const [joinQueues, setJoinQueues] = useState<CommunityJoinQueue[]>([]);
  const [joinCommunityId, setJoinCommunityId] = useState("");
  const [joinReasons, setJoinReasons] = useState<Record<string, string>>({});
  const [profileForm, setProfileForm] = useState({ displayName: "", bio: "", visibility: "private" as "public" | "private" });
  const [application, setApplication] = useState({
    name: "",
    description: "",
    communityType: "individual" as CommunitySummary["communityType"],
    category: "deity",
    topics: "",
    guidelines: "Be respectful.\nDo not post private contact details or booking information.",
    visibility: "public" as CommunitySummary["visibility"],
    joinPolicy: "open" as CommunitySummary["joinPolicy"],
  });
  const [loading, setLoading] = useState(!deferInitialLoad);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [pendingApplicationCount, setPendingApplicationCount] = useState<number | null>(null);
  const [applicationRetryAvailable, setApplicationRetryAvailable] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [requestedSection, setRequestedSection] = useState<CommunityPanelSection | null>(
    deferInitialLoad ? null : section,
  );

  const shouldLoad = !deferInitialLoad || requestedSection === section;
  const reload = useCallback(() => setReloadKey(value => value + 1), []);
  useEffect(() => {
    if (section !== "discover") return;
    const fromUrl = readCommunitySearchFromUrl(locationSearch);
    setCommunitySearchInput(fromUrl);
    setCommunitySearch(fromUrl);
  }, [location, locationSearch, section]);
  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const list = await requestJson<{ communities: CommunitySummary[] }>(
        buildPublicCommunitySearchApiUrl(communitySearch),
        { signal },
      );
      setCommunities(list.communities);
      if (signedIn) {
        const [profileResult, ownResult] = await Promise.all([
          requestJson<{ profile: CommunityProfile | null }>("/api/community/profile", { signal }),
          requestJson<MyCommunities>("/api/community/my/communities", { signal }),
        ]);
        setProfile(profileResult.profile);
        setMine(ownResult);
        setPendingApplicationCount(countPendingCommunityApplications(ownResult.owned));
        const managedCommunities = [...new Map(
          [...ownResult.owned, ...ownResult.memberships].map(community => [community.id, community]),
        ).values()];
        const queues = await Promise.all(managedCommunities.map(async community => {
          try {
            const result = await requestJson<{ requests: CommunityJoinRequest[] }>(
              `/api/community/communities/${encodeURIComponent(community.id)}/join-requests`,
              { signal },
            );
            return result.requests.length ? { community, requests: result.requests } : null;
          } catch (queueError) {
            if (queueError && typeof queueError === "object" && "status" in queueError
              && Number((queueError as { status?: unknown }).status) === 403) return null;
            throw queueError;
          }
        }));
        if (!signal.aborted) setJoinQueues(queues.filter((queue): queue is CommunityJoinQueue => !!queue));
        if (profileResult.profile) {
          setProfileForm({
            displayName: profileResult.profile.displayName,
            bio: profileResult.profile.bio,
            visibility: profileResult.profile.visibility,
          });
        }
      } else {
        setProfile(null);
        setMine(null);
        setJoinQueues([]);
        setPendingApplicationCount(null);
      }
    } catch (loadError) {
      if (!signal.aborted) setError(loadError instanceof Error ? loadError.message : "Satsang data could not be loaded.");
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [communitySearch, signedIn]);

  useEffect(() => {
    if (!shouldLoad) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load, reloadKey, shouldLoad]);

  const saveProfile = async () => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await requestJson<{ profile: CommunityProfile }>("/api/community/profile", {
        method: "PUT",
        body: JSON.stringify(profileForm),
      });
      setProfile(result.profile);
      setNotice("Your Satsang profile was saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Profile could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  const createApplication = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy || pendingApplicationCount === null
      || pendingApplicationCount >= COMMUNITY_MAX_PENDING_APPLICATIONS) return;
    setBusy(true);
    setError("");
    setNotice("");

    // After an uncertain result, check the server-owned pending list before
    // retrying so a request that succeeded despite a lost response is not duplicated.
    if (applicationRetryAvailable) {
      try {
        const ownResult = await requestMyCommunitiesWithTimeout();
        setMine(ownResult);
        const pendingCount = countPendingCommunityApplications(ownResult.owned);
        setPendingApplicationCount(pendingCount);
        if (pendingCount >= COMMUNITY_MAX_PENDING_APPLICATIONS) {
          setApplicationRetryAvailable(false);
          setError(COMMUNITY_APPLICATION_LIMIT_MESSAGE);
          setBusy(false);
          return;
        }
        if (matchesCommunityApplication(ownResult.owned, application.name, application.communityType)) {
          setNotice(pendingCommunityApplicationsNotice(pendingCount));
          setApplicationRetryAvailable(false);
          setBusy(false);
          return;
        }
      } catch {
        setError("We couldn’t check whether the earlier request was received. Your entries are still here. Refresh your Satsang page before retrying.");
        setBusy(false);
        return;
      }
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 20_000);
    try {
      const result = await requestJson<{ community: CommunitySummary }>("/api/community/communities", {
        method: "POST",
        signal: controller.signal,
        body: JSON.stringify({
          name: application.name,
          description: application.description,
          communityType: application.communityType,
          category: application.category,
          topics: application.topics.split(",").map(value => value.trim()).filter(Boolean),
          guidelines: application.guidelines.split("\n").map(value => value.trim()).filter(Boolean),
          visibility: application.visibility,
          joinPolicy: application.joinPolicy,
        }),
      }, 201);
      if (result.community.approvalStatus !== "pending") {
        throw new Error("The server did not confirm that your application is pending review.");
      }
      const nextPendingCount = Math.min(
        COMMUNITY_MAX_PENDING_APPLICATIONS,
        (pendingApplicationCount ?? 0) + 1,
      );
      setPendingApplicationCount(nextPendingCount);
      setNotice(pendingCommunityApplicationsNotice(nextPendingCount));
      setApplicationRetryAvailable(false);
      setMine(current => ({
        owned: [result.community, ...(current?.owned ?? []).filter(item => item.id !== result.community.id)],
        memberships: current?.memberships ?? [],
        followed: current?.followed ?? [],
        joinRequests: current?.joinRequests ?? [],
      }));
      reload();
    } catch (createError) {
      // A timeout or lost response can happen after the server has committed.
      // Recheck the owner's private list before presenting a retry.
      let pendingWasCreated = false;
      let observedPendingCount: number | null = null;
      try {
        const ownResult = await requestMyCommunitiesWithTimeout();
        setMine(ownResult);
        observedPendingCount = countPendingCommunityApplications(ownResult.owned);
        setPendingApplicationCount(observedPendingCount);
        pendingWasCreated = matchesCommunityApplication(
          ownResult.owned,
          application.name,
          application.communityType,
        );
      } catch {
        // Keep the original form intact and show the error below.
      }
      if (pendingWasCreated) {
        setApplicationRetryAvailable(false);
        setNotice(pendingCommunityApplicationsNotice(observedPendingCount ?? 1));
        setError("");
      } else {
        const message = createError instanceof Error && createError.name === "AbortError"
          ? "We couldn’t confirm whether your application was received."
          : createError instanceof Error
            ? createError.message
            : "Your Satsang application could not be sent.";
        setApplicationRetryAvailable(true);
        setError(`${message} Your entries are still here. You can retry submission.`);
      }
    } finally {
      window.clearTimeout(timeoutId);
      setBusy(false);
    }
  };

  const withdrawApplication = async (community: CommunitySummary) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await requestJson<{ community: CommunitySummary }>(
        `/api/community/communities/${encodeURIComponent(community.id)}/withdraw`,
        { method: "POST" },
        200,
      );
      setMine(current => current ? ({
        ...current,
        owned: current.owned.map(item => item.id === result.community.id ? result.community : item),
      }) : current);
      setPendingApplicationCount(current => current === null ? null : Math.max(0, current - 1));
      setNotice("Application withdrawn. A pending application slot is now available.");
      reload();
    } catch (withdrawError) {
      setError(withdrawError instanceof Error ? withdrawError.message : "The application could not be withdrawn.");
    } finally {
      setBusy(false);
    }
  };

  const communityAction = async (community: CommunitySummary, action: "follow" | "join") => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await requestJson<{ following?: boolean; result?: string }>(
        `/api/community/communities/${encodeURIComponent(community.id)}/${action}`,
        { method: "POST", body: "{}" },
      );
      setNotice(action === "follow"
        ? "Following this Satsang for updates. Following does not make you a member."
        : result.result === "joined"
          ? "You joined this Satsang. Membership is separate from following."
          : result.result === "already_joined"
            ? "You are already a member."
            : "Your membership request was sent to the Satsang owner.");
      reload();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "That Satsang action could not be completed.");
    } finally {
      setBusy(false);
    }
  };

  const joinById = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const id = joinCommunityId.trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
      setError("Enter the Satsang ID shared by its owner.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await requestJson<{ result: string }>(
        `/api/community/communities/${encodeURIComponent(id)}/join`,
        { method: "POST", body: "{}" },
      );
      setNotice(result.result === "joined"
        ? "You joined the Satsang. Its private feed is now available in your account."
        : result.result === "already_joined"
          ? "You are already a member of this Satsang."
          : "Your join request was sent to the Satsang owner. Private content remains hidden until approval.");
      setJoinCommunityId("");
      reload();
    } catch (joinError) {
      setError(joinError instanceof Error ? joinError.message : "This Satsang could not be joined.");
    } finally {
      setBusy(false);
    }
  };

  const decideJoinRequest = async (
    queue: CommunityJoinQueue,
    request: CommunityJoinRequest,
    decision: "approved" | "declined",
  ) => {
    const reason = joinReasons[request.id]?.trim() ?? "";
    if (reason.length < 3) {
      setError("Enter a brief reason of at least three characters before deciding.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await requestJson(
        `/api/community/communities/${encodeURIComponent(queue.community.id)}/join-requests/${encodeURIComponent(request.id)}`,
        { method: "PATCH", body: JSON.stringify({ decision, reason }) },
      );
      setNotice(decision === "approved" ? "Membership approved." : "Join request declined.");
      setJoinReasons(current => {
        const next = { ...current };
        delete next[request.id];
        return next;
      });
      reload();
    } catch (decisionError) {
      setError(decisionError instanceof Error ? decisionError.message : "The join request could not be updated.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      className="community-live"
      aria-labelledby={section === "profile" ? undefined : "community-live-title"}
      aria-label={section === "profile" ? "Satsang profile" : undefined}
    >
      {section !== "profile" && (
        <div className="community-live__head">
          <div>
            <span className="community-hub__eyebrow">
              {section === "discover" ? "Discover"
                : section === "communities" ? "Satsangs"
                  : "Satsang"}
            </span>
            <h2 id="community-live-title">
              {section === "discover" ? "Discover Satsangs"
                : section === "communities" ? "Your Satsangs"
                  : "Satsang"}
            </h2>
            <p>
              {section === "discover"
                ? "Browse public Satsangs. New Satsangs appear after review; organization and temple profiles require verification."
                : section === "communities"
                  ? "Manage your memberships, join requests, and Satsang applications."
                  : "Browse public posts. Sign in to join Satsangs and participate."}
            </p>
          </div>
        </div>
      )}

      {notice && <p className="community-live__notice" role="status">{notice}</p>}
      {error && <p className="community-live__error" role="alert">{error}</p>}
      {deferInitialLoad && !shouldLoad && section !== "discover" && (
        <div className="community-live__signin" data-testid="community-preview-load-gate">
          <p>Preview-safe mode: Satsang account data is not loaded automatically.</p>
          <button
            type="button"
            className="community-live__button community-live__button--primary"
            onClick={() => setRequestedSection(section)}
            data-testid="button-load-community-data"
          >
            Load Satsang data
          </button>
        </div>
      )}
      {section === "discover" && (
        <form
          className="community-live__discovery-search"
          role="search"
          onSubmit={event => {
            event.preventDefault();
            setRequestedSection(section);
            setCommunitySearch(normalizeCommunitySearch(communitySearchInput));
          }}
        >
          <label htmlFor="community-public-search">Search approved public Satsangs</label>
          <div className="community-live__discovery-search-row">
            <input
              id="community-public-search"
              type="search"
              maxLength={100}
              value={communitySearchInput}
              onChange={event => setCommunitySearchInput(event.target.value)}
              placeholder="Name or description"
              autoComplete="off"
              data-testid="input-community-public-search"
            />
            <button type="submit" className="community-live__button community-live__button--primary" disabled={loading} data-testid="button-community-public-search">
              Search
            </button>
            {(communitySearch || communitySearchInput) && (
              <button
                type="button"
                className="community-live__button"
                disabled={loading}
                onClick={() => {
                  setRequestedSection(section);
                  setCommunitySearchInput("");
                  setCommunitySearch("");
                }}
                data-testid="button-clear-community-search"
              >
                Clear
              </button>
            )}
          </div>
          <small>Search checks approved public Satsang names and descriptions only. Private and unlisted spaces are not searched.</small>
        </form>
      )}
      {(section === "discover" || section === "all") && deferInitialLoad && !shouldLoad ? (
        <p role="status" data-testid="community-preview-search-prompt">
          Search when you choose to load approved public Satsangs. Private and unlisted spaces are not searched.
        </p>
      ) : (section === "discover" || section === "all") && (loading ? <p role="status">Loading approved Satsangs…</p> : communities.length ? (
        <div className="community-live__grid">
          {communities.map(community => (
            <article className="community-live__card" key={community.id} data-testid={`card-public-community-${community.id}`}>
              <div>
                <span className="community-live__type">{community.communityType} · {community.category}</span>
                <h3>{community.name}</h3>
                <p>{community.description}</p>
              </div>
              {community.topics.length > 0 && <p className="community-live__topics">{community.topics.join(" · ")}</p>}
              <small>{community.followerCount} following · {community.memberCount} members · {community.joinPolicy === "approval" ? "approval to join" : "open membership"}</small>
              {signedIn && <div className="community-live__actions">
                <button type="button" className="community-live__button" disabled={busy} onClick={() => void communityAction(community, "follow")} data-testid={`button-follow-community-${community.id}`}>Follow</button>
                <button type="button" className="community-live__button community-live__button--primary" disabled={busy} onClick={() => void communityAction(community, "join")} data-testid={`button-join-community-${community.id}`}>
                  {community.joinPolicy === "approval" ? "Request to join" : "Join"}
                </button>
              </div>}
            </article>
          ))}
        </div>
      ) : <p className="community-live__empty">
        {communitySearch
          ? "No approved public Satsangs match this search."
          : "No approved public Satsangs are available yet."}
      </p>)}

      {section === "discover" && (
        <section className="community-discover-overview" aria-label="Profile and activity summaries" data-testid="community-discover-overview">
          <div className="community-discover-overview__detail-grid">
            <section className="community-discover-overview__detail" aria-labelledby="community-discover-demography-title">
              <span className="community-hub__eyebrow">PROFILE INFORMATION</span>
              <h4 id="community-discover-demography-title">Demography</h4>
              <p>Demographic information is not collected or displayed.</p>
            </section>
            <section className="community-discover-overview__detail" aria-labelledby="community-discover-activity-title">
              <span className="community-hub__eyebrow">RECENT ACTIVITY</span>
              <h4 id="community-discover-activity-title">Activity History</h4>
              <p>An activity history is not available yet. No activity is inferred or shown as a record.</p>
            </section>
          </div>
        </section>
      )}

      {!signedIn && section !== "discover" && section !== "profile" && (
        <div className="community-live__signin">
          <p>Sign in with a verified email to view your Satsang profile and manage memberships or applications.</p>
          <a href="/sign-in" className="community-live__button community-live__button--primary" data-testid="link-community-sign-in">Sign in</a>
        </div>
      )}

      {!signedIn && section === "discover" && (
        <div className="community-live__signin">
          <p>Sign in with a verified email to follow or join Satsangs, create a Satsang profile, or apply to create a Satsang.</p>
          <a href="/sign-in" className="community-live__button community-live__button--primary" data-testid="link-community-sign-in">Sign in</a>
        </div>
      )}

      {(section === "profile" || section === "all") && (
        <>
          <div className="community-live__forms">
            {section === "profile" && (
              <>
                <CommunityProfileIllustrativePreview />
              </>
            )}
            {!signedIn && section === "profile" && (
              <div className="community-live__signin" data-testid="community-profile-signin">
                <p>Sign in with a verified email to create or edit your own private-by-default Satsang profile.</p>
                <a href="/sign-in" className="community-live__button community-live__button--primary" data-testid="link-community-sign-in">Sign in</a>
              </div>
            )}
            {signedIn && <section id="community-profile-editor" className="community-live__form-card community-profile-editor" aria-labelledby="community-live-profile">
              <span className="community-profile-editor__label">Your actual profile · saved to your account</span>
              <h3 id="community-live-profile">My Satsang profile</h3>
              <p>This is your actual Satsang profile, saved to your account through the private-by-default profile service. Profile visibility starts private. Personal contact details are not collected or displayed.</p>
              <label>Display name
                <input value={profileForm.displayName} maxLength={60} onChange={event => setProfileForm(current => ({ ...current, displayName: event.target.value }))} data-testid="input-community-profile-name" />
              </label>
              <label>Short bio
                <textarea value={profileForm.bio} maxLength={240} rows={3} onChange={event => setProfileForm(current => ({ ...current, bio: event.target.value }))} data-testid="input-community-profile-bio" />
              </label>
              <label>Profile visibility
                <select value={profileForm.visibility} onChange={event => setProfileForm(current => ({ ...current, visibility: event.target.value as "public" | "private" }))} data-testid="select-community-profile-visibility">
                  <option value="private">Private</option>
                  <option value="public">Public</option>
                </select>
              </label>
              <button type="button" className="community-live__button community-live__button--primary" disabled={busy || !profileForm.displayName.trim()} onClick={() => void saveProfile()} data-testid="button-save-community-profile">
                {profile ? "Save profile" : "Create profile"}
              </button>
            </section>}
          </div>
        </>
      )}

      {signedIn && (section === "communities" || section === "all") && (!deferInitialLoad || shouldLoad) && (
        <>
        <div className="community-live__forms">
          <CommunityApplicationGate
            pendingApplicationCount={pendingApplicationCount}
            busy={busy}
            loading={loading}
            onRefresh={reload}
          >
            <section className="community-live__form-card" aria-labelledby="community-live-application">
              <h3 id="community-live-application">Apply to create a Satsang</h3>
              <p>Applications are private until approved. Do not include addresses, phone numbers, booking details, or other personal contact information.</p>
              <form onSubmit={event => void createApplication(event)}>
                <label>Satsang name
                  <input required minLength={2} maxLength={80} value={application.name} onChange={event => setApplication(current => ({ ...current, name: event.target.value }))} data-testid="input-community-application-name" />
                </label>
                <label>Satsang type
                  <select value={application.communityType} onChange={event => setApplication(current => ({ ...current, communityType: event.target.value as CommunitySummary["communityType"] }))} data-testid="select-community-application-type">
                    <option value="individual">Individual creator</option>
                    <option value="organization">Organisation</option>
                    <option value="temple">Temple</option>
                    <option value="group">Satsang group</option>
                  </select>
                </label>
                <label>Category
                  <select value={application.category} onChange={event => setApplication(current => ({ ...current, category: event.target.value }))} data-testid="select-community-application-category">
                    <option value="deity">Deity</option>
                    <option value="temple">Temple</option>
                    <option value="organization">Organisation</option>
                    <option value="festival">Festival</option>
                    <option value="interest">Interest</option>
                  </select>
                </label>
                <label>Description
                  <textarea required maxLength={600} rows={3} value={application.description} onChange={event => setApplication(current => ({ ...current, description: event.target.value }))} data-testid="input-community-application-description" />
                </label>
                <label>Topics, separated by commas
                  <input maxLength={240} value={application.topics} onChange={event => setApplication(current => ({ ...current, topics: event.target.value }))} data-testid="input-community-application-topics" />
                </label>
                <label>Guidelines, one per line
                  <textarea required rows={3} value={application.guidelines} onChange={event => setApplication(current => ({ ...current, guidelines: event.target.value }))} data-testid="input-community-application-guidelines" />
                </label>
                <label>Who can discover it?
                  <select value={application.visibility} onChange={event => setApplication(current => ({ ...current, visibility: event.target.value as CommunitySummary["visibility"] }))} data-testid="select-community-application-visibility">
                    <option value="public">Public after approval</option>
                    <option value="unlisted">Unlisted — not shown in public discovery</option>
                    <option value="private">Private — member-only content</option>
                  </select>
                </label>
                <small>Unlisted and private Satsangs do not appear in public discovery. Their posts and comments remain limited to members and Satsang managers.</small>
                <label>Joining
                  <select value={application.joinPolicy} onChange={event => setApplication(current => ({ ...current, joinPolicy: event.target.value as CommunitySummary["joinPolicy"] }))} data-testid="select-community-application-join-policy">
                    <option value="open">Open membership</option>
                    <option value="approval">Owner approval required</option>
                  </select>
                </label>
                <button type="submit" className="community-live__button community-live__button--primary" disabled={busy} data-testid="button-submit-community-application">
                  {busy ? "Submitting…" : applicationRetryAvailable ? "Retry submission" : "Submit for approval"}
                </button>
              </form>
            </section>
          </CommunityApplicationGate>
        </div>
        <form className="community-live__join-by-id" onSubmit={event => void joinById(event)}>
            <label>Join or request access using a Satsang ID
            <input value={joinCommunityId} onChange={event => setJoinCommunityId(event.target.value)} placeholder="Satsang UUID shared by its owner" autoComplete="off" data-testid="input-community-join-id" />
          </label>
          <button type="submit" className="community-live__button community-live__button--primary" disabled={busy || !joinCommunityId.trim()} data-testid="button-community-join-by-id">Continue</button>
        </form>
        </>
      )}

      {(section === "communities" || section === "all") && mine && (mine.owned.length > 0 || mine.memberships.length > 0 || mine.followed.length > 0 || mine.joinRequests.length > 0 || joinQueues.length > 0) && (
        <section className="community-live__mine" aria-labelledby="community-live-mine">
          <h3 id="community-live-mine">Your Satsang activity</h3>
          {mine.owned.map(item => (
            <p key={`owned-${item.id}`}>
              <strong>{item.name}</strong> · Application: {item.approvalStatus.replace("_", " ")} · Visibility: {item.visibility}
              {item.visibility !== "public" ? ` · Satsang ID: ${item.id}` : ""}
              {item.approvalStatus === "pending" && (
                <button type="button" className="community-live__button" disabled={busy} onClick={() => void withdrawApplication(item)} data-testid={`button-withdraw-community-application-${item.id}`}>
                  Withdraw application
                </button>
              )}
            </p>
          ))}
          {mine.memberships.map(item => <p key={`member-${item.id}`}><strong>{item.name}</strong> · Member · {item.visibility !== "public" ? `Satsang ID: ${item.id}` : "Public Satsang"}</p>)}
          {mine.followed.map(item => <p key={`followed-${item.id}`}><strong>{item.name}</strong> · Following updates</p>)}
          {mine.joinRequests.map(item => <p key={`request-${item.id}`}><strong>{item.name}</strong> · Membership request pending</p>)}
          {joinQueues.map(queue => (
            <section className="community-live__join-queue" key={queue.community.id} aria-label={`Join requests for ${queue.community.name}`}>
              <h4>Join requests · {queue.community.name}</h4>
              {queue.requests.map(request => (
                <article key={request.id} className="community-live__join-request">
                  <p><strong>{request.displayName}</strong> · Requested {new Date(request.createdAt).toLocaleDateString()}</p>
                  <label>Decision reason
                    <input
                      value={joinReasons[request.id] ?? ""}
                      minLength={3}
                      maxLength={500}
                      onChange={event => setJoinReasons(current => ({ ...current, [request.id]: event.target.value }))}
                      placeholder="Briefly explain the decision"
                      data-testid={`input-community-join-decision-reason-${request.id}`}
                    />
                  </label>
                  <div className="community-live__actions">
                    <button type="button" className="community-live__button community-live__button--primary" disabled={busy} onClick={() => void decideJoinRequest(queue, request, "approved")} data-testid={`button-approve-community-join-${request.id}`}>Approve</button>
                    <button type="button" className="community-live__button" disabled={busy} onClick={() => void decideJoinRequest(queue, request, "declined")} data-testid={`button-decline-community-join-${request.id}`}>Decline</button>
                  </div>
                </article>
              ))}
            </section>
          ))}
        </section>
      )}
      {(section === "communities" || section === "all") && !loading && mine
        && mine.owned.length === 0 && mine.memberships.length === 0 && mine.followed.length === 0
        && mine.joinRequests.length === 0 && joinQueues.length === 0 && (
          <p className="community-live__empty">You do not have any Satsang memberships or applications yet.</p>
        )}
    </section>
  );
}
