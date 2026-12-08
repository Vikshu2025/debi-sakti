import { Link } from "wouter";
import {
  getListPublicCommunitiesQueryKey,
  useListPublicCommunities,
} from "@workspace/api-client-react";
import CommunityPersistentFeed from "./CommunityPersistentFeed";
import CommunityPersistentPanel from "./CommunityPersistentPanel";
import CommunitySectionNavigation from "./CommunitySectionNavigation";
import CommunitySocialConnect from "./CommunitySocialConnect";
import { buildCommunityDiscoverHref } from "./community-discovery-search";
import "./community-experience.css";

type CommunityView = "feed" | "discover" | "communities" | "social-connect";

const viewByPath: Record<string, CommunityView> = {
  "/community": "feed",
  "/community/discover": "discover",
  "/community/communities": "communities",
  "/community/social-connect": "social-connect",
};

const pageCopy: Record<CommunityView, { title: string; description: string }> = {
  feed: {
    title: "Satsang",
    description: "Share updates and discover Satsangs around devotion, culture, wellness and service.",
  },
  discover: {
    title: "Discover Satsangs",
    description: "Explore approved public spaces. Satsang applications and organization verification remain subject to review.",
  },
  communities: {
    title: "Your Satsangs",
    description: "Manage memberships, join requests, and Satsang applications from your signed-in account.",
  },
  "social-connect": {
    title: "Social Connect",
    description: "Preview an independent directory of ordinary social links. No external accounts are connected.",
  },
};

function CommunityGuidance() {
  return (
    <aside className="community-experience__side-card" aria-labelledby="community-guidance-title">
      <span className="community-hub__eyebrow">Be kind and respectful</span>
      <h2 id="community-guidance-title">Satsang guidelines</h2>
      <p>Respect every tradition and make room for thoughtful conversation.</p>
      <ul>
        <li>Meet difference with kindness and open-mindedness.</li>
        <li>Let wisdom, compassion and service guide the conversation.</li>
        <li>Share only what you intend to make visible; report content that may be unsafe or impersonating someone.</li>
        <li>Hate, harassment, communal hostility, abuse, scams, exploitation and deliberate provocation are not welcome. Use the existing Report action when a post concerns you.</li>
      </ul>
    </aside>
  );
}

const communityThemes = [
  "Devotion & Spirituality",
  "Wisdom & Learning",
  "Festivals & Culture",
  "Wellness",
  "Service & Seva / Charity",
  "Satsangs",
];

function CommunityThemes() {
  return (
    <section className="community-experience__themes" aria-labelledby="community-themes-title" data-testid="community-theme-cues">
      <div>
        <span className="community-hub__eyebrow">Browse by interest</span>
        <h2 id="community-themes-title">Explore topics</h2>
      </div>
      <ul>
        {communityThemes.map(theme => <li key={theme}>{theme}</li>)}
      </ul>
      <p>Topic labels are descriptive; feed filtering is not available yet.</p>
    </section>
  );
}

function ApprovedCommunitiesContext() {
  const query = useListPublicCommunities(undefined, {
    query: { queryKey: getListPublicCommunitiesQueryKey() },
  });
  const communities = query.data?.communities ?? [];

  return (
    <aside className="community-experience__side-card community-approved-context" aria-labelledby="community-approved-context-title" data-testid="community-approved-context">
      <span className="community-hub__eyebrow">Discover</span>
      <h2 id="community-approved-context-title">Public Satsangs</h2>
      {query.isLoading ? (
        <p role="status">Loading approved public Satsangs…</p>
      ) : query.isError ? (
        <p role="alert">Approved Satsangs could not be loaded. Visit Discover to try again.</p>
      ) : communities.length ? (
        <ul className="community-approved-context__list">
          {communities.slice(0, 3).map(community => (
            <li key={community.id}>
              <Link
                href={buildCommunityDiscoverHref(community.name)}
                data-testid={`link-community-context-${community.id}`}
              >
                <strong>{community.name}</strong>
                <small>{community.communityType} · {community.category}</small>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p>No approved public Satsangs are available yet.</p>
      )}
      <Link href="/community/discover" className="community-experience__context-link" data-testid="link-community-context-discover">
        Discover all Satsangs
      </Link>
    </aside>
  );
}

function PreviewCommunitiesContext() {
  return (
    <aside className="community-experience__side-card community-approved-context" data-testid="community-preview-context">
      <span className="community-hub__eyebrow">Discover</span>
      <h2>Public Satsangs</h2>
      <p>Preview-safe mode does not load Satsang data automatically.</p>
      <Link href="/community/discover" className="community-experience__context-link">
        Open Discover
      </Link>
    </aside>
  );
}

function CommunityShortcuts() {
  return (
    <aside className="community-experience__side-card community-experience__shortcuts" aria-labelledby="community-shortcuts-title">
      <span className="community-hub__eyebrow">Your account</span>
      <h2 id="community-shortcuts-title">Your Satsangs</h2>
      <Link href="/community/discover" data-testid="link-community-discover-shortcut">Discover Satsangs</Link>
      <Link href="/community/communities" data-testid="link-community-memberships-shortcut">My Satsangs</Link>
    </aside>
  );
}

export default function CommunityExperience({
  path,
  platformUserId,
  visualOnlyPreview = false,
}: {
  path: string;
  platformUserId: string | null;
  visualOnlyPreview?: boolean;
}) {
  const view = viewByPath[path] ?? "feed";
  const signedIn = Boolean(platformUserId);
  const copy = pageCopy[view];

  return (
    <main className="community-hub community-experience" data-testid={`community-page-${view}`}>
      <div className="community-experience__wrap">
        {view !== "feed" && (
          <header className="community-experience__intro">
            <div className="community-experience__brand">
              <div className="community-experience__brand-copy">
                <span className="community-hub__eyebrow">SATSANG</span>
                <h1>{copy.title}</h1>
                <p>{copy.description}</p>
              </div>
            </div>
            {view === "social-connect" && (
              <span className="community-experience__status community-experience__status--preview">
                Preview only · not saved
              </span>
            )}
          </header>
        )}

        {view === "social-connect" ? (
          <>
            <div className="community-experience__social">
              <p className="community-experience__social-note" data-testid="community-social-separation">
                Social Connect is a separate directory of ordinary public links. It does not connect to external accounts or combine external feeds.
              </p>
              <CommunitySocialConnect signedIn={signedIn} />
            </div>
          </>
        ) : (
          <>
          <div className="community-experience__layout">
            <CommunitySectionNavigation />
            <section className="community-experience__main" aria-label={copy.title}>
              {view === "feed" ? (
                <CommunityPersistentFeed signedIn={signedIn} visualOnlyPreview={visualOnlyPreview} />
              ) : (
                <CommunityPersistentPanel signedIn={signedIn} section={view} deferInitialLoad={visualOnlyPreview} />
              )}
            </section>
            <div className="community-experience__context">
              {(view === "feed" || view === "discover") && <CommunityThemes />}
              {view === "feed" && (visualOnlyPreview ? <PreviewCommunitiesContext /> : <ApprovedCommunitiesContext />)}
              {view !== "discover" && <CommunityShortcuts />}
              {view !== "discover" && <CommunityGuidance />}
            </div>
          </div>
          </>
        )}
      </div>
    </main>
  );
}
