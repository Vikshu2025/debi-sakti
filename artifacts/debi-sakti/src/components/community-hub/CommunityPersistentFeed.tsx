import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  getListCommunityPostsQueryKey,
  getListCommunityPostCommentsQueryKey,
  getListCommunityReportsQueryKey,
  getListMyCommunitiesQueryKey,
  getListPublicCommunitiesQueryKey,
  useActOnCommunityReport,
  useBlockCommunityProfile,
  useCreateCommunityComment,
  useCreateCommunityPost,
  useDeleteCommunityPost,
  useListCommunityPostComments,
  useListCommunityPosts,
  useListCommunityReports,
  useListMyCommunities,
  useListPublicCommunities,
  useRemoveCommunityReaction,
  useReportCommunityContent,
  useSetCommunityReaction,
  useUpdateCommunityPost,
} from "@workspace/api-client-react";
import type {
  CommunityComment,
  CommunityPost,
  CommunityPostUpdate,
  CommunityReport,
  CommunityReportActionInput,
  CommunityReportInput,
} from "@workspace/api-client-react";
import { filterCommunityPostsForScope, type CommunityFeedScope } from "./community-discovery-search";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Bookmark, Heart, ImagePlus, MessageCircle, Pencil, Share2, Shield, Trash2 } from "lucide-react";
import { COMMUNITY_POST_COMPOSER_EVENT } from "./community-composer-event";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import "./community-hub.css";

const PAGE_SIZE = 20;
const postBodySchema = z.object({
  body: z.string().max(1200),
  externalUrl: z.string().max(2000).nullable().optional(),
});
const CommunityPostFormSchema = postBodySchema.extend({
  communityId: z.string().uuid("Choose a valid Satsang."),
});
const postUpdateSchema = postBodySchema.partial();
const commentSchema = z.object({ body: z.string().trim().min(1).max(500) });
const reportSchema = z.object({
  targetType: z.enum(["profile", "community", "post", "comment"]),
  targetId: z.string().max(100),
  reason: z.enum(["harassment", "impersonation", "unsafe_content", "spam", "privacy", "other"]),
  details: z.string().max(1000),
});
const reportActionSchema = z.object({
  status: z.enum(["reviewing", "resolved", "dismissed"]),
  action: z.enum(["hide_content", "remove_content", "warn_owner", "no_action"]),
  reason: z.string().trim().min(3).max(500),
});
type CommunityPostFormValues = {
  communityId: string;
  body: string;
  externalUrl?: string | null;
};

function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Satsang service is temporarily unavailable.";
}

function profileInitials(name: string) {
  const initials = name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("");
  return initials.toLocaleUpperCase() || "SM";
}

function FeedAuthorHeader({
  name,
}: {
  name: string;
}) {
  return (
    <div className="community-feed-author" data-testid="community-post-author">
      <span className="community-feed-author__avatar" role="img" aria-label={`${name} profile image`}>
        {profileInitials(name)}
      </span>
      <div className="community-feed-author__details">
        <strong className="community-feed-author__name">{name}</strong>
      </div>
    </div>
  );
}

const visualPreviewProfiles = {
  image: { name: "Ananya Sen" },
  article: { name: "Ritwik Das" },
  "third-image": { name: "Madhuri Roy" },
} satisfies Record<CommunityPreviewKind, { name: string }>;

function CommunityPreviewAuthorHeader({
  profile,
}: {
  profile: { name: string };
}) {
  return (
    <div className="community-feed-author community-feed-author--preview" data-testid="community-preview-author">
      <span className="community-feed-author__avatar" role="img" aria-label={`${profile.name} illustrative profile icon`}>
        {profileInitials(profile.name)}
      </span>
      <div className="community-feed-author__details">
        <strong className="community-feed-author__name">{profile.name}</strong>
        <span className="community-feed-author__preview-label">Illustrative profile · not saved</span>
      </div>
    </div>
  );
}

function CommunityPreviewActions() {
  const actions = [
    { label: "Like", Icon: Heart },
    { label: "Comment", Icon: MessageCircle },
    { label: "Save", Icon: Bookmark },
    { label: "Share", Icon: Share2 },
  ];

  return (
    <div className="community-feed-live__preview-actions" data-testid="community-preview-actions">
      <small>Preview actions · inactive</small>
      <div role="group" aria-label="Preview actions, unavailable">
        {actions.map(({ label, Icon }) => (
          <button
            key={label}
            type="button"
            disabled
            aria-label={`${label} preview item; inactive`}
            title="This visual preview does not record interactions"
          >
            <Icon size={17} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

type CommunityPreviewKind = "image" | "article" | "third-image";
type FocusedFeedItem =
  | { type: "preview"; kind: CommunityPreviewKind }
  | { type: "post"; post: CommunityPost }
  | null;

function CommunityPreviewOpenArea({
  label,
  onOpen,
  children,
}: {
  label: string;
  onOpen?: (trigger: HTMLElement) => void;
  children: ReactNode;
}) {
  if (!onOpen) return <div>{children}</div>;

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    onOpen(event.currentTarget);
  };

  return (
    <div
      className="community-feed-live__preview-open community-feed-live__preview-open--limited"
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-haspopup="dialog"
      onClick={event => onOpen(event.currentTarget)}
      onKeyDown={handleKeyDown}
    >
      {children}
      <span className="community-feed-live__continue-hint" aria-hidden="true">
        Open to view the full post
      </span>
    </div>
  );
}

function CommunityImageVisualPreview({
  kind,
  onOpen,
}: {
  kind: "image" | "third-image";
  onOpen?: (trigger: HTMLElement) => void;
}) {
  const isThird = kind === "third-image";
  const profile = visualPreviewProfiles[kind];
  return (
    <article
      className="community-live__card community-feed-live__post community-feed-live__visual-preview"
      aria-label={isThird ? "Unpublished third image visual preview" : "Unpublished visual feed preview"}
      data-testid={isThird ? "community-third-image-preview" : "community-attached-image-preview"}
    >
      <CommunityPreviewAuthorHeader profile={profile} />
      <CommunityPreviewOpenArea label="Open selected image in screen view" onOpen={onOpen}>
        <figure className={`community-feed-live__visual-preview-figure${onOpen ? " community-feed-live__visual-preview-figure--limited" : ""}`}>
          {isThird ? (
            <img
              src="/@fs/home/runner/workspace/attached_assets/Screenshot_2026-11-15-22-13-35-217_com.google.android.apps.pho_1794761138471.jpg"
              alt="A decorated shrine display with two adorned deity figures and floral offerings."
              width={720}
              height={588}
              loading="eager"
              data-testid="image-community-third-preview"
            />
          ) : (
            <img
              src="/@fs/home/runner/workspace/attached_assets/1794754545812_1794754577659.png"
              alt="A person seated on a boat on the Ganges at sunset in Varanasi; the image reads “Evening in Spiritual Varanasi”."
              loading="eager"
              data-testid="image-community-feed-preview"
            />
          )}
        </figure>
      </CommunityPreviewOpenArea>
      <CommunityPreviewActions />
    </article>
  );
}

function safeExternalLink(raw: string) {
  if (!raw.trim()) return null;
  try {
    const url = new URL(raw.trim());
    const host = url.hostname.toLowerCase().replace(/\.$/, "");
    if (url.protocol !== "https:" || url.username || url.password
      || !host.includes(".") || host === "localhost"
      || host.endsWith(".localhost") || host.endsWith(".local")) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

function isForbidden(error: unknown) {
  return !!error && typeof error === "object" && "status" in error
    && Number((error as { status?: unknown }).status) === 403;
}

type CommunityPersistentFeedProps = {
  signedIn: boolean;
  visualOnlyPreview?: boolean;
};

function CommunityArticleVisualPreview({ onOpen }: { onOpen?: (trigger: HTMLElement) => void } = {}) {
  return (
    <article
      className="community-live__card community-feed-live__post community-feed-live__article-preview"
      aria-label="Unpublished article visual preview"
      data-testid="community-article-visual-preview"
    >
      <CommunityPreviewAuthorHeader profile={visualPreviewProfiles.article} />
      <CommunityPreviewOpenArea label="Open selected article in screen view" onOpen={onOpen}>
        <span className="community-feed-live__article-preview-label">Article preview · not published</span>
        <header className="community-feed-live__article-preview-head">
          <h3>মা আদ্যাশক্তি মহাকালী</h3>
          <p>সৃষ্টির আদি শক্তি, জগতের চিরন্তন মহামায়া</p>
        </header>
        <div className="community-feed-live__article-preview-copy">
        <p>সনাতন হিন্দুধর্মে মা আদ্যাশক্তি মহাকালী হলেন সৃষ্টির আদি শক্তি, অনন্ত শক্তি ও পরম চৈতন্যের স্বরূপ। 'আদ্যা' শব্দের অর্থ আদি বা প্রথম। তিনি সেই পরম শক্তি, যাঁর থেকে সমগ্র বিশ্বব্রহ্মাণ্ডের সৃষ্টি, যাঁর শক্তিতে তার স্থিতি এবং যাঁর মধ্যেই শেষ পর্যন্ত সমস্ত সৃষ্টির বিলয় ঘটে। তিনি কেবল দেবী নন, তিনি স্বয়ং শক্তির আদি উৎস।</p>

        <h4>আদ্যাশক্তির মহিমা</h4>
        <p>শাক্ত দর্শন অনুসারে, মা আদ্যাশক্তি অনাদি, অনন্ত ও অসীম। ব্রহ্মা, বিষ্ণু ও মহেশ্বর—ত্রিদেবের সৃষ্টিকার্য, পালন ও সংহারও তাঁর মহাশক্তির দ্বারাই পরিচালিত। তিনি কাল, দেশ ও রূপের ঊর্ধ্বে এক পরম সত্তা। সমগ্র জীবজগৎ, প্রকৃতি এবং বিশ্বব্রহ্মাণ্ডের প্রতিটি সত্তার মধ্যেই তাঁর শক্তির প্রকাশ।</p>
        <p>দুর্গা, লক্ষ্মী, সরস্বতী এবং দশমহাবিদ্যার বিভিন্ন দেবীমূর্তিকে আদ্যাশক্তিরই নানাবিধ শক্তিপ্রকাশ হিসেবে শাক্ত পরম্পরায় ব্যাখ্যা করা হয়। অর্থাৎ, দেবীশক্তির সকল রূপের মধ্যেই বিরাজমান সেই আদি ও পরম শক্তি হলেন মা আদ্যাশক্তি।</p>

        <h4>মা আদ্যাশক্তির রূপ ও প্রতীকী তাৎপর্য</h4>
        <p>মা কালীর ভয়ংকরী রূপের অন্তরালে নিহিত রয়েছে গভীর আধ্যাত্মিক দর্শন।</p>
        <ul>
          <li>শ্যামবর্ণ রূপ: অসীম মহাশূন্য, সৃষ্টির পূর্বাবস্থা এবং পরম সত্যের প্রতীক।</li>
          <li>মুণ্ডমালা: অহংকার, অজ্ঞানতা ও জাগতিক আসক্তির বিনাশের প্রতীক।</li>
          <li>লেলিহান জিহ্বা: নেতিবাচক শক্তি ও অশুভের বিনাশের প্রতীক।</li>
          <li>অস্ত্রধারণ: অধর্ম, অশুভ ও জীবনের প্রতিবন্ধকতা দূর করার শক্তির প্রকাশ।</li>
          <li>শিবের বক্ষের উপর অবস্থান: শিব ও শক্তির অবিচ্ছেদ্য সম্পর্কের প্রতীক। শিব চৈতন্য এবং শক্তি সেই চৈতন্যের কার্যকরী প্রকাশ।</li>
        </ul>

        <h4>বিশ্বজননী ও করুণাময়ী মা</h4>
        <p>মা আদ্যাশক্তি একদিকে যেমন অশুভ বিনাশিনী, অন্যদিকে তেমনই তিনি অসীম স্নেহময়ী বিশ্বজননী। ভক্তের কাছে তিনি আশ্রয়, সাহস, শক্তি ও পরম ভরসার প্রতীক। তাঁর কৃপায় মানুষের অহংকার, অজ্ঞানতা, ভয় ও নেতিবাচকতা দূর হয় বলে ভক্তদের বিশ্বাস।</p>
        <p>তিনি ভক্তকে শুধু জাগতিক বিপদ থেকে রক্ষা করেন না, বরং আত্মোপলব্ধি ও আধ্যাত্মিক মুক্তির পথেও পরিচালিত করেন।</p>

        <h4>আধ্যাত্মিক গুরুত্ব ও সাধনা</h4>
        <p>তন্ত্রসাধনা ও শাক্ত উপাসনায় মা আদ্যাশক্তির বিশেষ গুরুত্ব রয়েছে। দেবীমাহাত্ম্য, কালীতন্ত্র প্রভৃতি ধর্মীয় ও তান্ত্রিক গ্রন্থে দেবীশক্তির মাহাত্ম্য বিভিন্নভাবে আলোচিত হয়েছে।</p>
        <p>মায়ের উপাসনায় মন্ত্রজপ, ধ্যান, পূজা, হোম এবং ভক্তিমূলক সাধনার প্রচলন রয়েছে। ভক্তদের মধ্যে প্রচলিত একটি মন্ত্র হলো—</p>
        <blockquote>“ওঁ হ্রীং শ্রীং ক্লীং আদ্যকালিকা পরমেশ্বরী স্বাহা।”</blockquote>
        <p>ভক্তদের বিশ্বাস, মায়ের আরাধনায় সাহস, মানসিক শক্তি, প্রজ্ঞা ও অন্তরের শান্তি লাভ করা যায়। একই সঙ্গে জাগতিক কামনা পূরণের পাশাপাশি মোক্ষ বা পরম মুক্তির পথও উন্মুক্ত হয়।</p>

        <h4>আধুনিক জীবনেও মা আদ্যাশক্তির প্রাসঙ্গিকতা</h4>
        <p>বর্তমান যুগে মা আদ্যাশক্তির দর্শন আমাদের শেখায় প্রতিকূলতার সামনে মাথা নত না করে সাহস ও আত্মবিশ্বাসের সঙ্গে এগিয়ে যেতে। অহংকার, লোভ, হিংসা ও অজ্ঞানতার ঊর্ধ্বে উঠে সত্য, ন্যায় ও মানবিকতার পথে চলাই তাঁর শক্তিতত্ত্বের অন্যতম অন্তর্নিহিত শিক্ষা।</p>

        <h4>ভক্তদের প্রতি আহ্বান</h4>
        <p>মা আদ্যাশক্তি মহাকালী কেবল পূজার দেবী নন, তিনি সমগ্র সৃষ্টির আদি উৎস ও চিরন্তন শক্তির প্রতীক। তাঁর চরণে আত্মসমর্পণের মধ্য দিয়ে ভক্ত খুঁজে পান সাহস, শান্তি, সুরক্ষা ও আত্মিক মুক্তির প্রেরণা।</p>
        <p>জয় মা আদ্যাশক্তি।</p>
          <p>জয় মা মহাকালী।</p>
        </div>
      </CommunityPreviewOpenArea>
      <CommunityPreviewActions />
    </article>
  );
}

export default function CommunityPersistentFeed({
  signedIn,
  visualOnlyPreview = false,
}: CommunityPersistentFeedProps) {
  const queryClient = useQueryClient();
  const [communityFilter, setCommunityFilter] = useState("");
  const [feedScope, setFeedScope] = useState<CommunityFeedScope>("all");
  const [cursor, setCursor] = useState<string | undefined>();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [postError, setPostError] = useState("");
  const [notice, setNotice] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [focusedItem, setFocusedItem] = useState<FocusedFeedItem>(null);
  const [focusedNotice, setFocusedNotice] = useState("");
  const focusedTriggerRef = useRef<HTMLElement | null>(null);
  const feedRootRef = useRef<HTMLElement | null>(null);

  const openPreview = (kind: CommunityPreviewKind, trigger: HTMLElement) => {
    focusedTriggerRef.current = trigger;
    setFocusedNotice("");
    setFocusedItem({ type: "preview", kind });
  };
  const closeFocusedView = () => {
    setFocusedItem(null);
    setFocusedNotice("");
  };

  useEffect(() => {
    const handleComposerRequest = (event: Event) => {
      const open = (event as CustomEvent<{ open?: boolean }>).detail?.open;
      if (typeof open === "boolean") setComposerOpen(open);
    };
    window.addEventListener(COMMUNITY_POST_COMPOSER_EVENT, handleComposerRequest);
    return () => window.removeEventListener(COMMUNITY_POST_COMPOSER_EVENT, handleComposerRequest);
  }, []);

  const postParams = {
    limit: PAGE_SIZE,
    ...(communityFilter ? { communityId: communityFilter } : {}),
    ...(cursor ? { cursor } : {}),
  };
  const postsQuery = useListCommunityPosts(postParams, {
    query: { queryKey: getListCommunityPostsQueryKey(postParams), enabled: !visualOnlyPreview },
  });
  const publicCommunitiesQuery = useListPublicCommunities(undefined, {
    query: { queryKey: getListPublicCommunitiesQueryKey(), enabled: !visualOnlyPreview },
  });
  const myCommunitiesQuery = useListMyCommunities({
    query: { enabled: signedIn && !visualOnlyPreview, queryKey: getListMyCommunitiesQueryKey() },
  });
  const reportsQuery = useListCommunityReports({
    query: { enabled: signedIn && !visualOnlyPreview, queryKey: getListCommunityReportsQueryKey() },
  });
  const createPost = useCreateCommunityPost();

  const postForm = useForm<CommunityPostFormValues>({
    resolver: zodResolver(CommunityPostFormSchema),
    defaultValues: { communityId: "", body: "", externalUrl: "" },
  });

  const joinedCommunities = useMemo(() => {
    const mine = myCommunitiesQuery.data;
    if (!mine) return [];
    const candidates = [...mine.owned, ...mine.memberships];
    const unique = new Map(candidates.map(community => [community.id, community]));
    return [...unique.values()].filter(community => community.approvalStatus === "approved"
      && ((community.communityType !== "organization" && community.communityType !== "temple")
        || community.verificationStatus === "verified"));
  }, [myCommunitiesQuery.data]);

  useEffect(() => {
    if (!composerOpen) return;
    const panel = document.getElementById("community-feed-composer");
    const focusTarget = panel?.querySelector<HTMLElement>(
      signedIn
        ? '[data-testid="select-post-community"], [data-testid="link-community-signin-post"], [data-testid="link-community-find-satsang"]'
        : '[data-testid="link-community-signin-post"]',
    );
    focusTarget?.focus({ preventScroll: true });
  }, [composerOpen, signedIn, joinedCommunities.length, myCommunitiesQuery.isLoading]);

  const feedCommunities = useMemo(() => {
    const listed = publicCommunitiesQuery.data?.communities ?? [];
    const combined = [...listed, ...joinedCommunities, ...(myCommunitiesQuery.data?.followed ?? [])];
    return [...new Map(combined.map(community => [community.id, community])).values()];
  }, [publicCommunitiesQuery.data?.communities, joinedCommunities, myCommunitiesQuery.data?.followed]);

  const followedCommunityIds = useMemo(
    () => new Set((myCommunitiesQuery.data?.followed ?? []).map(community => community.id)),
    [myCommunitiesQuery.data?.followed],
  );
  const memberCommunityIds = useMemo(
    () => new Set([...(myCommunitiesQuery.data?.owned ?? []), ...(myCommunitiesQuery.data?.memberships ?? [])]
      .map(community => community.id)),
    [myCommunitiesQuery.data?.owned, myCommunitiesQuery.data?.memberships],
  );
  const visiblePosts = useMemo(
    () => filterCommunityPostsForScope(posts, feedScope, followedCommunityIds, memberCommunityIds),
    [posts, feedScope, followedCommunityIds, memberCommunityIds],
  );

  useEffect(() => {
    if (!postsQuery.data) return;
    setPosts(current => {
      const incoming = postsQuery.data!.posts;
      if (!cursor) return incoming;
      const byId = new Map(current.map(post => [post.id, post]));
      for (const post of incoming) byId.set(post.id, post);
      return [...byId.values()];
    });
  }, [postsQuery.data, cursor]);

  const refreshFeed = () => {
    setCursor(undefined);
    setPosts([]);
    void queryClient.invalidateQueries({ queryKey: getListCommunityPostsQueryKey() });
    void queryClient.invalidateQueries({ queryKey: getListCommunityReportsQueryKey() });
  };

  const publish = postForm.handleSubmit(values => {
    setPostError("");
    const text = values.body.trim();
    const rawUrl = values.externalUrl?.trim() ?? "";
    const externalUrl = safeExternalLink(rawUrl);
    if (rawUrl && !externalUrl) {
      postForm.setError("externalUrl", { message: "Use a complete, safe HTTPS link." });
      return;
    }
    if (!text && !externalUrl) {
      postForm.setError("body", { message: "Add post text or an external HTTPS link." });
      return;
    }
    if (!values.communityId) {
      setPostError("Choose an approved Satsang that you own or have joined before posting.");
      return;
    }
    createPost.mutate({
      communityId: values.communityId,
      data: { body: text, externalUrl },
    }, {
      onSuccess: () => {
        postForm.reset({ communityId: "", body: "", externalUrl: "" });
        setPhotoPreview("");
        setPhotoError("");
        if (photoInputRef.current) photoInputRef.current.value = "";
        setNotice("Your post is now on the Satsang feed.");
        refreshFeed();
      },
      onError: error => setPostError(errorText(error)),
    });
  });

  const onPhotoChosen = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      setPhotoPreview("");
      setPhotoError("Choose an image smaller than 5 MB. This preview remains on this device and is not attached to your post.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setPhotoPreview(typeof reader.result === "string" ? reader.result : "");
      setPhotoError("");
    };
    reader.onerror = () => setPhotoError("This local image preview could not be opened.");
    reader.readAsDataURL(file);
  };

  return (
    <section ref={feedRootRef} tabIndex={-1} className="community-live community-feed-live" aria-label="Satsang feed">
      {notice && <p className="community-live__notice" role="status" data-testid="status-community-feed">{notice}</p>}
      {postError && <p className="community-live__error" role="alert">{postError}</p>}

      <Dialog
        open={composerOpen}
        onOpenChange={open => {
          setComposerOpen(open);
          window.dispatchEvent(new CustomEvent(COMMUNITY_POST_COMPOSER_EVENT, { detail: { open } }));
        }}
      >
        <DialogContent
          className="community-feed-composer-dialog"
          data-testid="community-feed-composer-dialog"
          onCloseAutoFocus={event => {
            event.preventDefault();
            document.querySelector<HTMLButtonElement>('[data-testid="button-community-create-post"]')?.focus();
          }}
        >
          <DialogHeader className="community-feed-composer-dialog__header">
            <DialogTitle>Create a post</DialogTitle>
            <DialogDescription>
              Write a post for an approved Satsang. Text and HTTPS links are published; selected photos remain local previews only.
            </DialogDescription>
          </DialogHeader>
          <section
            id="community-feed-composer"
            className="community-feed-live__composer-panel"
            aria-label="Create a post"
            data-testid="community-feed-composer"
          >
        {!signedIn ? (
          <div className="community-live__signin">
            <a href="/sign-in" className="community-live__button community-live__button--primary" data-testid="link-community-signin-post">Sign in to post</a>
          </div>
        ) : myCommunitiesQuery.isLoading ? (
          <p role="status">Loading your approved Satsangs…</p>
        ) : joinedCommunities.length ? (
          <section className="community-live__form-card community-feed-live__composer">
            <Form {...postForm}>
              <form onSubmit={publish} noValidate>
                <FormField control={postForm.control} name="communityId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Post to an approved Satsang</FormLabel>
                    <FormControl>
                      <select {...field} data-testid="select-post-community">
                        <option value="">Choose a Satsang</option>
                        {joinedCommunities.map(community => <option key={community.id} value={community.id}>{community.name}</option>)}
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={postForm.control} name="body" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Write a post</FormLabel>
                    <FormControl>
                      <textarea {...field} maxLength={1200} rows={4} placeholder="Share a reflection, question or moment…" data-testid="input-community-post-body" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={postForm.control} name="externalUrl" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Optional external HTTPS link</FormLabel>
                    <FormControl>
                      <input {...field} value={field.value ?? ""} type="url" maxLength={2000} placeholder="https://…" data-testid="input-community-post-link" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <div className="community-feed-live__photo-demo">
                  <div className="community-feed-live__photo-picker">
                    <button
                      type="button"
                      className="community-live__button"
                      onClick={() => photoInputRef.current?.click()}
                      data-testid="button-community-choose-local-photo"
                    >
                      <ImagePlus size={17} aria-hidden="true" />
                      Choose from photos or files
                    </button>
                    <input
                      ref={photoInputRef}
                      className="community-feed-live__photo-input"
                      type="file"
                      accept="image/*"
                      onChange={event => onPhotoChosen(event.target.files?.[0])}
                      data-testid="input-community-local-photo"
                    />
                    <small>Local preview only — selected photos are not sent to the API or included in published posts.</small>
                  </div>
                  {photoError && <p className="community-live__error" role="alert">{photoError}</p>}
                  {photoPreview && (
                    <div className="community-feed-live__photo-preview">
                      <img className="community-feed-live__photo" src={photoPreview} alt="Local-only photo preview; not uploaded or posted" />
                      <button
                        type="button"
                        className="community-live__button"
                        onClick={() => {
                          setPhotoPreview("");
                          setPhotoError("");
                          if (photoInputRef.current) photoInputRef.current.value = "";
                        }}
                        data-testid="button-community-remove-local-photo"
                      >
                        Remove preview
                      </button>
                    </div>
                  )}
                </div>
                <button type="submit" className="community-live__button community-live__button--primary" disabled={createPost.isPending} data-testid="button-create-community-post">
                  {createPost.isPending ? "Posting…" : "Post"}
                </button>
              </form>
            </Form>
          </section>
        ) : (
          <div className="community-feed-live__composer-empty">
            <p>Find a Satsang to start posting.</p>
            <Link href="/community/communities" data-testid="link-community-find-satsang">Explore Satsangs</Link>
          </div>
        )}
          </section>
        </DialogContent>
      </Dialog>

      {!visualOnlyPreview && (
        <>
          <label className="community-feed-live__filter">
            Filter by Satsang
            <select value={communityFilter} onChange={event => {
              setCommunityFilter(event.target.value);
              setCursor(undefined);
              setPosts([]);
            }} data-testid="select-community-feed-filter">
              <option value="">All Satsangs I can read</option>
              {feedCommunities.map(community => <option key={community.id} value={community.id}>{community.name}</option>)}
            </select>
          </label>

          <div className="community-feed-live__scopes" role="group" aria-label="Filter Satsang feed">
            <button
              type="button"
              className="community-live__button"
              aria-pressed={feedScope === "all"}
              onClick={() => setFeedScope("all")}
              data-testid="button-community-feed-scope-all"
            >
              All posts
            </button>
            {signedIn && (
              <>
                <button
                  type="button"
                  className="community-live__button"
                  aria-pressed={feedScope === "following"}
                  disabled={myCommunitiesQuery.isLoading || myCommunitiesQuery.isError}
                  onClick={() => setFeedScope("following")}
                  data-testid="button-community-feed-scope-following"
                >
                  Following
                </button>
                <button
                  type="button"
                  className="community-live__button"
                  aria-pressed={feedScope === "communities"}
                  disabled={myCommunitiesQuery.isLoading || myCommunitiesQuery.isError}
                  onClick={() => setFeedScope("communities")}
                  data-testid="button-community-feed-scope-communities"
                >
                  My Satsangs
                </button>
              </>
            )}
          </div>
          {signedIn && feedScope === "following" && (
            <small className="community-feed-live__hint">Showing visible posts from Satsangs you follow. Following does not grant member access.</small>
          )}
          {signedIn && feedScope === "communities" && (
            <small className="community-feed-live__hint">Showing posts from Satsangs you own or have joined.</small>
          )}
          {signedIn && feedScope !== "all" && myCommunitiesQuery.isLoading && (
            <p role="status">Loading your follows and memberships…</p>
          )}
          {signedIn && feedScope !== "all" && myCommunitiesQuery.isError && (
            <p className="community-live__error" role="alert">Your Satsang follows and memberships could not be loaded. Please refresh before using this feed filter.</p>
          )}

          {postsQuery.isLoading && !posts.length ? <p role="status">Loading Satsang posts…</p> : null}
          {postsQuery.isError && <p className="community-live__error" role="alert">{errorText(postsQuery.error)}</p>}
          {!postsQuery.isLoading && !posts.length && !postsQuery.isError && (
            <p className="community-live__empty">No published posts are available in the Satsangs you can read yet.</p>
          )}
        </>
      )}
      <div className="community-feed-live__list">
        {import.meta.env.DEV && (
          <CommunityImageVisualPreview kind="image" onOpen={trigger => openPreview("image", trigger)} />
        )}
        {import.meta.env.DEV && (
          <CommunityArticleVisualPreview onOpen={trigger => openPreview("article", trigger)} />
        )}
        {import.meta.env.DEV && (
          <CommunityImageVisualPreview kind="third-image" onOpen={trigger => openPreview("third-image", trigger)} />
        )}
        {visiblePosts.map(post => (
          <CommunityPostCard
            key={post.id}
            post={post}
            signedIn={signedIn}
            onRefresh={refreshFeed}
            onNotice={setNotice}
            onOpenFocus={trigger => {
              focusedTriggerRef.current = trigger;
              setFocusedNotice("");
              setFocusedItem({ type: "post", post });
            }}
          />
        ))}
      </div>
      {!visualOnlyPreview && !postsQuery.isLoading && posts.length > 0 && visiblePosts.length === 0
        && (feedScope === "all" || !signedIn || (!myCommunitiesQuery.isLoading && !myCommunitiesQuery.isError)) && (
        <p className="community-live__empty" role="status" data-testid="empty-community-feed-scope">
          {feedScope === "following"
            ? "No visible posts are available from Satsangs you follow yet."
            : feedScope === "communities"
              ? "No posts are available from your Satsangs yet."
              : "No posts match this Satsang filter."}
          {" "}
          <Link href="/community/discover">Discover public Satsangs</Link>
        </p>
      )}
      {!visualOnlyPreview && postsQuery.data?.nextCursor && (
        <button
          type="button"
          className="community-live__button"
          disabled={postsQuery.isFetching}
          onClick={() => setCursor(postsQuery.data?.nextCursor ?? undefined)}
          data-testid="button-load-more-community-posts"
        >
          {postsQuery.isFetching ? "Loading…" : "Load more posts"}
        </button>
      )}

      {signedIn && reportsQuery.data?.reports?.length ? (
        <section className="community-feed-live__moderation" aria-labelledby="community-moderation-queue-title">
          <div className="community-live__head">
            <div><span className="community-hub__eyebrow">Authorized scope only</span><h3 id="community-moderation-queue-title">Moderation queue</h3></div>
            <Shield size={19} aria-hidden="true" />
          </div>
          <p>Only platform administrators and owners/moderators of the relevant Satsang can load or act on these reports. Each decision requires a reason and is recorded in the moderation audit.</p>
          {reportsQuery.data.reports.map(report => (
            <ModerationReportCard key={report.id} report={report} onChanged={() => {
              void queryClient.invalidateQueries({ queryKey: getListCommunityReportsQueryKey() });
              refreshFeed();
            }} />
          ))}
        </section>
      ) : null}
      {signedIn && reportsQuery.isError && !isForbidden(reportsQuery.error) && (
        <p className="community-live__error" role="alert">The moderation queue could not be loaded: {errorText(reportsQuery.error)}</p>
      )}
      <Dialog
        open={focusedItem !== null}
        onOpenChange={open => {
          if (!open) closeFocusedView();
        }}
      >
        <DialogContent
          className="community-feed-focus-dialog"
          data-testid="dialog-community-post-focus"
          onCloseAutoFocus={event => {
            event.preventDefault();
            requestAnimationFrame(() => {
              const trigger = focusedTriggerRef.current;
              (trigger?.isConnected ? trigger : feedRootRef.current)?.focus({ preventScroll: true });
              focusedTriggerRef.current = null;
            });
          }}
        >
          <DialogHeader className="community-feed-focus-header">
            <DialogTitle>Post view</DialogTitle>
            <DialogDescription>Only the selected post is shown. Close to return to the Satsang feed.</DialogDescription>
          </DialogHeader>
          <div className="community-feed-focus-scroll" data-testid="community-focused-post">
            {focusedNotice && <p className="community-live__notice" role="status">{focusedNotice}</p>}
            {focusedItem?.type === "preview" && focusedItem.kind === "image" && (
              <CommunityImageVisualPreview kind="image" />
            )}
            {focusedItem?.type === "preview" && focusedItem.kind === "article" && (
              <CommunityArticleVisualPreview />
            )}
            {focusedItem?.type === "preview" && focusedItem.kind === "third-image" && (
              <CommunityImageVisualPreview kind="third-image" />
            )}
            {focusedItem?.type === "post" && (
              <CommunityPostCard
                post={posts.find(post => post.id === focusedItem.post.id) ?? focusedItem.post}
                signedIn={signedIn}
                focusView
                onRefresh={refreshFeed}
                onNotice={message => {
                  setNotice(message);
                  setFocusedNotice(message);
                }}
                onCloseFocus={closeFocusedView}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function CommunityPostCard({
  post,
  signedIn,
  onRefresh,
  onNotice,
  onOpenFocus,
  onCloseFocus,
  focusView = false,
}: {
  post: CommunityPost;
  signedIn: boolean;
  onRefresh: () => void;
  onNotice: (message: string) => void;
  onOpenFocus?: (trigger: HTMLElement) => void;
  onCloseFocus?: () => void;
  focusView?: boolean;
}) {
  const queryClient = useQueryClient();
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentCursor, setCommentCursor] = useState<string | undefined>();
  const [comments, setComments] = useState<CommunityComment[]>([]);
  const [reportOpen, setReportOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const updateForm = useForm<CommunityPostUpdate>({
    resolver: zodResolver(postUpdateSchema),
    defaultValues: { body: post.body, externalUrl: post.externalUrl ?? "" },
  });
  const commentForm = useForm<{ body: string }>({
    resolver: zodResolver(commentSchema),
    defaultValues: { body: "" },
  });
  const commentsParams = {
    postId: post.id,
    limit: PAGE_SIZE,
    ...(commentCursor ? { cursor: commentCursor } : {}),
  };
  const commentsQuery = useListCommunityPostComments(commentsParams, {
    query: {
      enabled: commentsOpen,
      queryKey: getListCommunityPostCommentsQueryKey(commentsParams),
    },
  });
  const updatePost = useUpdateCommunityPost();
  const deletePost = useDeleteCommunityPost();
  const createComment = useCreateCommunityComment();
  const setReaction = useSetCommunityReaction();
  const removeReaction = useRemoveCommunityReaction();
  const blockProfile = useBlockCommunityProfile();
  const hasLongPreview = !focusView
    && (post.body.length > 300 || (post.externalUrl?.length ?? 0) > 160);

  useEffect(() => {
    if (!commentsQuery.data) return;
    setComments(current => {
      const incoming = commentsQuery.data!.comments;
      if (!commentCursor) return incoming;
      const byId = new Map(current.map(comment => [comment.id, comment]));
      for (const comment of incoming) byId.set(comment.id, comment);
      return [...byId.values()];
    });
  }, [commentsQuery.data, commentCursor]);

  const saveEdit = updateForm.handleSubmit(values => {
    setError("");
    const text = values.body?.trim() ?? "";
    const rawUrl = values.externalUrl?.trim() ?? "";
    const externalUrl = safeExternalLink(rawUrl);
    if (rawUrl && !externalUrl) {
      updateForm.setError("externalUrl", { message: "Use a complete, safe HTTPS link." });
      return;
    }
    if (!text && !externalUrl) {
      updateForm.setError("body", { message: "A post must contain text or an external link." });
      return;
    }
    updatePost.mutate({
      postId: post.id,
      data: { body: text, externalUrl },
    }, {
      onSuccess: () => {
        setEditing(false);
        onNotice("Your post was updated.");
        onRefresh();
      },
      onError: mutationError => setError(errorText(mutationError)),
    });
  });

  const addComment = commentForm.handleSubmit(values => {
    createComment.mutate({ postId: post.id, data: { body: values.body.trim() } }, {
      onSuccess: () => {
        commentForm.reset({ body: "" });
        setCommentCursor(undefined);
        setComments([]);
        void queryClient.invalidateQueries({ queryKey: getListCommunityPostCommentsQueryKey({ postId: post.id }) });
        onRefresh();
      },
      onError: mutationError => setError(errorText(mutationError)),
    });
  });

  const toggleReaction = () => {
    const mutation = post.viewerHasReacted ? removeReaction : setReaction;
    mutation.mutate({ postId: post.id }, {
      onSuccess: onRefresh,
      onError: mutationError => setError(errorText(mutationError)),
    });
  };

  const deleteOwnPost = () => {
    if (!window.confirm("Delete this post? It will no longer appear in the Satsang feed.")) return;
    deletePost.mutate({ postId: post.id }, {
      onSuccess: () => {
        onCloseFocus?.();
        onNotice("Your post was deleted.");
        onRefresh();
      },
      onError: mutationError => setError(errorText(mutationError)),
    });
  };

  const blockAuthor = () => {
    if (!post.authorProfileId || !window.confirm(`Hide ${post.authorDisplayName}'s Satsang profile and content from your feed?`)) return;
    blockProfile.mutate({ profileId: post.authorProfileId }, {
      onSuccess: () => {
        onNotice("This profile is now hidden from your Satsang feed.");
        onRefresh();
      },
      onError: mutationError => setError(errorText(mutationError)),
    });
  };

  const sharePost = async () => {
    const communityUrl = `${window.location.origin}/community`;
    // Posts may belong to member-only communities; never push their text outside
    // the Community visibility boundary through the browser share sheet.
    const shareText = "Explore DEBI SAKTI Satsang.";
    try {
      if (navigator.share) {
        await navigator.share({ text: shareText, url: communityUrl });
        onNotice("Share opened. DEBI SAKTI did not post or save anything.");
        return;
      }
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard access is unavailable.");
      await navigator.clipboard.writeText([shareText, communityUrl].filter(Boolean).join("\n"));
      onNotice("Post text and Satsang link copied.");
    } catch (shareError) {
      if (shareError instanceof Error && shareError.name === "AbortError") {
        onNotice("Share cancelled. Nothing was posted.");
      } else {
        setError("Could not share or copy this post. Check browser permissions and try again.");
      }
    }
  };

  const handlePostClick = (event: MouseEvent<HTMLElement>) => {
    if (!onOpenFocus) return;
    const target = event.target;
    if (target instanceof Element && target.closest("button, a, input, textarea, select, form, [role='button']")) return;
    onOpenFocus(event.currentTarget);
  };
  const handlePostKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (!onOpenFocus || event.target !== event.currentTarget) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    onOpenFocus(event.currentTarget);
  };

  return (
    <article
      className={`community-live__card community-feed-live__post${onOpenFocus ? " community-feed-live__post--openable" : ""}`}
      data-testid={`card-community-post-${post.id}`}
      tabIndex={onOpenFocus ? 0 : undefined}
      aria-haspopup={onOpenFocus ? "dialog" : undefined}
      aria-label={onOpenFocus ? `Post from ${post.authorDisplayName} in ${post.communityName}; press Enter to open full-screen.` : undefined}
      onClick={onOpenFocus ? handlePostClick : undefined}
      onKeyDown={onOpenFocus ? handlePostKeyDown : undefined}
    >
      <div className="community-feed-live__post-head">
        <div className="community-feed-live__post-context">
          <span className="community-live__type">{post.communityName}</span>
          <FeedAuthorHeader name={post.authorDisplayName} />
          <small>{new Date(post.createdAt).toLocaleString()}{post.updatedAt !== post.createdAt ? " · edited" : ""}</small>
        </div>
        {post.viewerIsAuthor && signedIn && <div className="community-live__actions">
          <button type="button" className="community-live__button" onClick={() => {
            updateForm.reset({ body: post.body, externalUrl: post.externalUrl ?? "" });
            setEditing(value => !value);
          }} data-testid={`button-edit-community-post-${post.id}`}><Pencil size={14} /> {editing ? "Cancel edit" : "Edit"}</button>
          <button type="button" className="community-live__button" disabled={deletePost.isPending} onClick={deleteOwnPost} data-testid={`button-delete-community-post-${post.id}`}><Trash2 size={14} /> Delete</button>
        </div>}
      </div>

      {error && <p className="community-live__error" role="alert">{error}</p>}
      {editing ? (
        <Form {...updateForm}>
          <form className="community-feed-live__edit-form" onSubmit={saveEdit} noValidate>
            <FormField control={updateForm.control} name="body" render={({ field }) => (
              <FormItem><FormLabel>Edit post</FormLabel><FormControl><textarea {...field} rows={4} maxLength={1200} /></FormControl><FormMessage /></FormItem>
            )} />
            <FormField control={updateForm.control} name="externalUrl" render={({ field }) => (
              <FormItem><FormLabel>External HTTPS link</FormLabel><FormControl><input {...field} value={field.value ?? ""} type="url" maxLength={2000} /></FormControl><FormMessage /></FormItem>
            )} />
            <button type="submit" className="community-live__button community-live__button--primary" disabled={updatePost.isPending}>{updatePost.isPending ? "Saving…" : "Save changes"}</button>
          </form>
        </Form>
      ) : (
        <>
          <div className={`community-feed-live__post-copy${hasLongPreview ? " community-feed-live__post-copy--limited" : ""}`}>
            {post.body && <p className="community-feed-live__body">{post.body}</p>}
            {post.externalUrl && <a className="community-feed-live__external" href={post.externalUrl} target="_blank" rel="noopener noreferrer">
              <span>{post.externalUrl}</span><span aria-hidden="true">↗</span>
            </a>}
          </div>
          {hasLongPreview && (
            <small className="community-feed-live__post-continue-hint">Open this post to continue reading.</small>
          )}
        </>
      )}

      <div className="community-feed-live__counts">
        <span>{post.reactionCount} likes</span>
        <span>{post.commentCount} comments</span>
      </div>
      <div className="community-live__actions">
        <button type="button" className="community-live__button" aria-pressed={post.viewerHasReacted} disabled={!signedIn || !post.viewerCanInteract || setReaction.isPending || removeReaction.isPending} onClick={toggleReaction} data-testid={`button-react-community-post-${post.id}`}>
          {post.viewerHasReacted ? "Liked" : "Like"}
        </button>
        <button type="button" className="community-live__button" aria-expanded={commentsOpen} onClick={() => setCommentsOpen(value => !value)} data-testid={`button-comments-community-post-${post.id}`}>
          {commentsOpen ? "Hide comments" : "Comment"}
        </button>
        <button type="button" className="community-live__button" onClick={() => void sharePost()} data-testid={`button-share-community-post-${post.id}`}>
          <Share2 size={14} aria-hidden="true" /> Share
        </button>
        <button type="button" className="community-live__button" disabled={!signedIn} onClick={() => setReportOpen(value => !value)} data-testid={`button-report-community-post-${post.id}`}>Report</button>
        {signedIn && post.authorProfileId && !post.viewerIsAuthor && (
          <button type="button" className="community-live__button" disabled={blockProfile.isPending} onClick={blockAuthor} data-testid={`button-block-community-author-${post.id}`}>Hide author</button>
        )}
      </div>
      {signedIn && !post.viewerCanInteract && <small className="community-feed-live__hint">Join this Satsang to react or comment. Following alone does not grant member access.</small>}
      {!signedIn && <small className="community-feed-live__hint">Sign in and join the Satsang to react or comment.</small>}

      {reportOpen && signedIn && <ReportForm targetType="post" targetId={post.id} onDone={() => {
        setReportOpen(false);
      onNotice("Your report was sent to the authorized Satsang moderation queue.");
        onRefresh();
      }} />}

      {commentsOpen && <section className="community-feed-live__comments" aria-label={`Comments on ${post.authorDisplayName}'s post`}>
        {commentsQuery.isLoading && !comments.length && <p role="status">Loading comments…</p>}
        {commentsQuery.isError && <p className="community-live__error" role="alert">{errorText(commentsQuery.error)}</p>}
        {comments.map(comment => <CommunityCommentRow key={comment.id} comment={comment} signedIn={signedIn} onReported={onRefresh} />)}
        {commentsQuery.data?.nextCursor && <button type="button" className="community-live__button" disabled={commentsQuery.isFetching} onClick={() => setCommentCursor(commentsQuery.data?.nextCursor ?? undefined)}>Load more comments</button>}
        {signedIn && post.viewerCanInteract ? (
          <Form {...commentForm}>
            <form className="community-feed-live__comment-form" onSubmit={addComment} noValidate>
              <FormField control={commentForm.control} name="body" render={({ field }) => (
                <FormItem><FormLabel className="sr-only">Write a comment</FormLabel><FormControl><input {...field} maxLength={500} placeholder="Add a thoughtful comment…" data-testid={`input-community-comment-${post.id}`} /></FormControl><FormMessage /></FormItem>
              )} />
              <button type="submit" className="community-live__button community-live__button--primary" disabled={createComment.isPending} data-testid={`button-submit-community-comment-${post.id}`}>Comment</button>
            </form>
          </Form>
        ) : null}
      </section>}
    </article>
  );
}

function CommunityCommentRow({
  comment,
  signedIn,
  onReported,
}: {
  comment: CommunityComment;
  signedIn: boolean;
  onReported: () => void;
}) {
  const [reportOpen, setReportOpen] = useState(false);
  return (
    <div className="community-feed-live__comment">
      <div><strong>{comment.authorDisplayName}</strong><p>{comment.body}</p></div>
      {signedIn && <button type="button" className="community-live__button community-live__button--small" onClick={() => setReportOpen(value => !value)}>Report</button>}
      {reportOpen && <ReportForm targetType="comment" targetId={comment.id} onDone={() => {
        setReportOpen(false);
        onReported();
      }} />}
    </div>
  );
}

function ReportForm({
  targetType,
  targetId,
  onDone,
}: {
  targetType: CommunityReportInput["targetType"];
  targetId: string;
  onDone: () => void;
}) {
  const [error, setError] = useState("");
  const report = useReportCommunityContent();
  const form = useForm<CommunityReportInput>({
    resolver: zodResolver(reportSchema),
    defaultValues: { targetType, targetId, reason: "spam", details: "" },
  });
  const submit = form.handleSubmit(values => {
    setError("");
    report.mutate({ data: { ...values, targetType, targetId } }, {
      onSuccess: onDone,
      onError: mutationError => setError(errorText(mutationError)),
    });
  });
  return (
    <Form {...form}>
      <form className="community-feed-live__report-form" onSubmit={submit} noValidate>
        <FormField control={form.control} name="reason" render={({ field }) => (
          <FormItem><FormLabel>Report reason</FormLabel><FormControl><select {...field}>
            <option value="harassment">Harassment</option><option value="impersonation">Impersonation</option>
            <option value="unsafe_content">Unsafe content</option><option value="spam">Spam</option>
            <option value="privacy">Privacy concern</option><option value="other">Other</option>
          </select></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="details" render={({ field }) => (
          <FormItem><FormLabel>Details (optional)</FormLabel><FormControl><textarea {...field} rows={2} maxLength={1000} /></FormControl><FormMessage /></FormItem>
        )} />
        {error && <p className="community-live__error" role="alert">{error}</p>}
        <div className="community-live__actions">
          <button type="submit" className="community-live__button community-live__button--primary" disabled={report.isPending}>Send report</button>
          <button type="button" className="community-live__button" onClick={onDone}>Cancel</button>
        </div>
      </form>
    </Form>
  );
}

function ModerationReportCard({ report, onChanged }: { report: CommunityReport; onChanged: () => void }) {
  const [error, setError] = useState("");
  const form = useForm<CommunityReportActionInput>({
    resolver: zodResolver(reportActionSchema),
    defaultValues: { status: "resolved", action: "hide_content", reason: "" },
  });
  const action = useActOnCommunityReport();
  const submit = form.handleSubmit(values => {
    setError("");
    action.mutate({ reportId: report.id, data: values }, {
      onSuccess: onChanged,
      onError: mutationError => setError(errorText(mutationError)),
    });
  });
  return (
    <article className="community-feed-live__report-card">
      <p><strong>{report.targetType}</strong> · {report.reason} · {report.status}</p>
      <p>{report.details || "No additional details provided."}</p>
      <Form {...form}>
        <form onSubmit={submit} noValidate>
          <FormField control={form.control} name="action" render={({ field }) => (
            <FormItem><FormLabel>Moderation action</FormLabel><FormControl><select {...field}>
              <option value="hide_content">Hide content</option><option value="remove_content">Remove content</option>
              <option value="warn_owner">Warn owner</option><option value="no_action">No action</option>
            </select></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="reason" render={({ field }) => (
            <FormItem><FormLabel>Decision reason (required)</FormLabel><FormControl><input {...field} minLength={3} maxLength={500} /></FormControl><FormMessage /></FormItem>
          )} />
          {error && <p className="community-live__error" role="alert">{error}</p>}
          <button type="submit" className="community-live__button community-live__button--primary" disabled={action.isPending} data-testid={`button-moderate-report-${report.id}`}>{action.isPending ? "Saving…" : "Record decision"}</button>
        </form>
      </Form>
    </article>
  );
}
