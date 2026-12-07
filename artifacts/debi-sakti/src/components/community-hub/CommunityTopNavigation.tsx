import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { useLocation } from "wouter";
import CommunitySectionNavigation from "./CommunitySectionNavigation";
import { COMMUNITY_POST_COMPOSER_EVENT, requestCommunityPostComposer } from "./community-composer-event";
import "./community-experience.css";

export default function CommunityTopNavigation() {
  const [path, navigate] = useLocation();
  const [composerOpen, setComposerOpen] = useState(false);
  const openComposerAfterNavigation = useRef(false);
  const isHome = path === "/community";
  const isDashboard = path === "/dashboard";

  useEffect(() => {
    const handleComposerRequest = (event: Event) => {
      const open = (event as CustomEvent<{ open?: boolean }>).detail?.open;
      if (typeof open === "boolean") setComposerOpen(open);
    };
    window.addEventListener(COMMUNITY_POST_COMPOSER_EVENT, handleComposerRequest);
    return () => window.removeEventListener(COMMUNITY_POST_COMPOSER_EVENT, handleComposerRequest);
  }, []);

  useEffect(() => {
    if (!isHome && composerOpen) {
      setComposerOpen(false);
      requestCommunityPostComposer(false);
    }
  }, [composerOpen, isHome]);

  useEffect(() => {
    if (!isHome || !openComposerAfterNavigation.current) return;
    openComposerAfterNavigation.current = false;
    setComposerOpen(true);
    const frame = window.requestAnimationFrame(() => requestCommunityPostComposer(true));
    return () => window.cancelAnimationFrame(frame);
  }, [isHome]);

  return (
    <div className="community-shell-nav" data-testid="community-shell-navigation">
      <CommunitySectionNavigation variant="topbar" />
      {(isHome || isDashboard) && (
        <button
          type="button"
          className="community-shell-nav__create"
          aria-label={composerOpen ? "Close post composer" : "Create a post"}
          aria-expanded={composerOpen}
          aria-controls={composerOpen ? "community-feed-composer" : undefined}
          data-testid="button-community-create-post"
          onClick={() => {
            if (isDashboard) {
              openComposerAfterNavigation.current = true;
              navigate("/community");
              return;
            }
            const open = !composerOpen;
            setComposerOpen(open);
            requestCommunityPostComposer(open);
          }}
        >
          {composerOpen ? <span aria-hidden="true">×</span> : <Plus size={20} aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
