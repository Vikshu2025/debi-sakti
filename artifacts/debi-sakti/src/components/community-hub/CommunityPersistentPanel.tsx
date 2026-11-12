import { useCallback, useEffect, useState } from "react";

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
  approvalStatus: "pending" | "approved" | "rejected" | "suspended";
  verificationStatus: "not_required" | "pending" | "verified" | "rejected";
  followerCount: number;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
};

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

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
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
    throw new Error(message || "Community service is temporarily unavailable.");
  }
  return body as T;
}

export default function CommunityPersistentPanel({ signedIn }: { signedIn: boolean }) {
  const [communities, setCommunities] = useState<CommunitySummary[]>([]);
  const [mine, setMine] = useState<MyCommunities | null>(null);
  const [profile, setProfile] = useState<CommunityProfile | null>(null);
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
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const reload = useCallback(() => setReloadKey(value => value + 1), []);
  const load = useCallback(async (signal: AbortSignal) => {
    setLoading(true);
    setError("");
    try {
      const list = await requestJson<{ communities: CommunitySummary[] }>("/api/community/communities", { signal });
      setCommunities(list.communities);
      if (signedIn) {
        const [profileResult, ownResult] = await Promise.all([
          requestJson<{ profile: CommunityProfile | null }>("/api/community/profile", { signal }),
          requestJson<MyCommunities>("/api/community/my/communities", { signal }),
        ]);
        setProfile(profileResult.profile);
        setMine(ownResult);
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
      }
    } catch (loadError) {
      if (!signal.aborted) setError(loadError instanceof Error ? loadError.message : "Community data could not be loaded.");
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, [signedIn]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load, reloadKey]);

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
      setNotice("Your Community profile was saved.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Profile could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  const createApplication = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await requestJson<{ community: CommunitySummary }>("/api/community/communities", {
        method: "POST",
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
      });
      setNotice(`Application received. “${result.community.name}” is pending platform approval and is not publicly listed.`);
      setApplication(current => ({ ...current, name: "", description: "", topics: "" }));
      reload();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Community application could not be sent.");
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
        ? "Following this community for updates. Following does not make you a member."
        : result.result === "joined"
          ? "You joined this community. Membership is separate from following."
          : result.result === "already_joined"
            ? "You are already a member."
            : "Your membership request was sent to the community owner.");
      reload();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "That Community action could not be completed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="community-live" aria-labelledby="community-live-title">
      <div className="community-live__head">
        <div>
          <span className="community-hub__eyebrow">Persistent Community · Phase 1</span>
          <h2 id="community-live-title">Approved communities</h2>
          <p>Public browsing is open. New communities appear only after platform approval; organization and temple profiles also require verification.</p>
        </div>
        <span className="community-live__badge">Server-backed</span>
      </div>

      {notice && <p className="community-live__notice" role="status">{notice}</p>}
      {error && <p className="community-live__error" role="alert">{error}</p>}
      {loading ? <p role="status">Loading approved communities…</p> : communities.length ? (
        <div className="community-live__grid">
          {communities.map(community => (
            <article className="community-live__card" key={community.id}>
              <div>
                <span className="community-live__type">{community.communityType} · {community.category}</span>
                <h3>{community.name}</h3>
                <p>{community.description}</p>
              </div>
              {community.topics.length > 0 && <p className="community-live__topics">{community.topics.join(" · ")}</p>}
              <small>{community.followerCount} following · {community.memberCount} members · {community.joinPolicy === "approval" ? "approval to join" : "open membership"}</small>
              {signedIn && <div className="community-live__actions">
                <button type="button" className="community-live__button" disabled={busy} onClick={() => void communityAction(community, "follow")}>Follow</button>
                <button type="button" className="community-live__button community-live__button--primary" disabled={busy} onClick={() => void communityAction(community, "join")}>
                  {community.joinPolicy === "approval" ? "Request to join" : "Join"}
                </button>
              </div>}
            </article>
          ))}
        </div>
      ) : <p className="community-live__empty">No approved public communities are available yet.</p>}

      {!signedIn ? (
        <div className="community-live__signin">
          <p>Sign in with a verified email to create a profile, follow or join communities, or submit a community application.</p>
          <a href="sign-in" className="community-live__button community-live__button--primary">Sign in</a>
        </div>
      ) : (
        <div className="community-live__forms">
          <section className="community-live__form-card" aria-labelledby="community-live-profile">
            <h3 id="community-live-profile">My Community profile</h3>
            <p>Profile visibility starts private. Personal contact details are not collected or displayed.</p>
            <label>Display name
              <input value={profileForm.displayName} maxLength={60} onChange={event => setProfileForm(current => ({ ...current, displayName: event.target.value }))} />
            </label>
            <label>Short bio
              <textarea value={profileForm.bio} maxLength={240} rows={3} onChange={event => setProfileForm(current => ({ ...current, bio: event.target.value }))} />
            </label>
            <label>Profile visibility
              <select value={profileForm.visibility} onChange={event => setProfileForm(current => ({ ...current, visibility: event.target.value as "public" | "private" }))}>
                <option value="private">Private</option>
                <option value="public">Public</option>
              </select>
            </label>
            <button type="button" className="community-live__button community-live__button--primary" disabled={busy || !profileForm.displayName.trim()} onClick={() => void saveProfile()}>
              {profile ? "Save profile" : "Create profile"}
            </button>
          </section>

          <section className="community-live__form-card" aria-labelledby="community-live-application">
            <h3 id="community-live-application">Apply to create a community</h3>
            <p>Applications are private until approved. Do not include addresses, phone numbers, booking details, or other personal contact information.</p>
            <form onSubmit={event => void createApplication(event)}>
              <label>Community name
                <input required minLength={2} maxLength={80} value={application.name} onChange={event => setApplication(current => ({ ...current, name: event.target.value }))} />
              </label>
              <label>Community type
                <select value={application.communityType} onChange={event => setApplication(current => ({ ...current, communityType: event.target.value as CommunitySummary["communityType"] }))}>
                  <option value="individual">Individual creator</option>
                  <option value="organization">Organisation</option>
                  <option value="temple">Temple</option>
                  <option value="group">Community group</option>
                </select>
              </label>
              <label>Category
                <select value={application.category} onChange={event => setApplication(current => ({ ...current, category: event.target.value }))}>
                  <option value="deity">Deity</option>
                  <option value="temple">Temple</option>
                  <option value="organization">Organisation</option>
                  <option value="festival">Festival</option>
                  <option value="interest">Interest</option>
                </select>
              </label>
              <label>Description
                <textarea required maxLength={600} rows={3} value={application.description} onChange={event => setApplication(current => ({ ...current, description: event.target.value }))} />
              </label>
              <label>Topics, separated by commas
                <input maxLength={240} value={application.topics} onChange={event => setApplication(current => ({ ...current, topics: event.target.value }))} />
              </label>
              <label>Guidelines, one per line
                <textarea required rows={3} value={application.guidelines} onChange={event => setApplication(current => ({ ...current, guidelines: event.target.value }))} />
              </label>
              <label>Who can discover it?
                <select value={application.visibility} onChange={event => setApplication(current => ({ ...current, visibility: event.target.value as CommunitySummary["visibility"] }))}>
                  <option value="public">Public after approval</option>
                </select>
              </label>
              <label>Joining
                <select value={application.joinPolicy} onChange={event => setApplication(current => ({ ...current, joinPolicy: event.target.value as CommunitySummary["joinPolicy"] }))}>
                  <option value="open">Open membership</option>
                  <option value="approval">Owner approval required</option>
                </select>
              </label>
              <button type="submit" className="community-live__button community-live__button--primary" disabled={busy}>Submit for approval</button>
            </form>
          </section>
        </div>
      )}

      {mine && (mine.owned.length > 0 || mine.joinRequests.length > 0) && (
        <section className="community-live__mine" aria-labelledby="community-live-mine">
          <h3 id="community-live-mine">Your Community activity</h3>
          {mine.owned.map(item => <p key={`owned-${item.id}`}><strong>{item.name}</strong> · Application: {item.approvalStatus.replace("_", " ")} · Verification: {item.verificationStatus.replace("_", " ")}</p>)}
          {mine.joinRequests.map(item => <p key={`request-${item.id}`}><strong>{item.name}</strong> · Membership request pending</p>)}
        </section>
      )}
    </section>
  );
}
