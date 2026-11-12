import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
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
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ImagePlus, Pencil, Shield, Trash2 } from "lucide-react";
import "./community-hub.css";

const PAGE_SIZE = 20;
const postBodySchema = z.object({
  body: z.string().max(1200),
  externalUrl: z.string().max(2000).nullable().optional(),
});
const CommunityPostFormSchema = postBodySchema.extend({
  communityId: z.string().uuid("Choose a valid community."),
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
  return error instanceof Error ? error.message : "Community service is temporarily unavailable.";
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

type CommunityPersistentFeedProps = { signedIn: boolean };

export default function CommunityPersistentFeed({ signedIn }: CommunityPersistentFeedProps) {
  const queryClient = useQueryClient();
  const [communityFilter, setCommunityFilter] = useState("");
  const [cursor, setCursor] = useState<string | undefined>();
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [postError, setPostError] = useState("");
  const [notice, setNotice] = useState("");
  const [photoPreview, setPhotoPreview] = useState("");
  const [photoError, setPhotoError] = useState("");

  const postParams = {
    limit: PAGE_SIZE,
    ...(communityFilter ? { communityId: communityFilter } : {}),
    ...(cursor ? { cursor } : {}),
  };
  const postsQuery = useListCommunityPosts(postParams, {
    query: { queryKey: getListCommunityPostsQueryKey(postParams) },
  });
  const publicCommunitiesQuery = useListPublicCommunities(undefined, {
    query: { queryKey: getListPublicCommunitiesQueryKey() },
  });
  const myCommunitiesQuery = useListMyCommunities({
    query: { enabled: signedIn, queryKey: getListMyCommunitiesQueryKey() },
  });
  const reportsQuery = useListCommunityReports({
    query: { enabled: signedIn, queryKey: getListCommunityReportsQueryKey() },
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

  const feedCommunities = useMemo(() => {
    const listed = publicCommunitiesQuery.data?.communities ?? [];
    const combined = [...listed, ...joinedCommunities];
    return [...new Map(combined.map(community => [community.id, community])).values()];
  }, [publicCommunitiesQuery.data?.communities, joinedCommunities]);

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
      setPostError("Choose an approved community that you own or have joined before posting.");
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
        setNotice("Your post is now in the server-backed Community feed.");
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
    <section className="community-live community-feed-live" aria-labelledby="community-feed-live-title">
      <header className="community-live__head">
        <div>
          <span className="community-hub__eyebrow">Persistent Community · Stage 2</span>
          <h2 id="community-feed-live-title">Community Feed</h2>
          <p>Posts and comments are saved to Community records. Public visitors see only published content in approved public communities.</p>
        </div>
        <span className="community-live__badge">Server-backed</span>
      </header>

      {notice && <p className="community-live__notice" role="status" data-testid="status-community-feed">{notice}</p>}
      {postError && <p className="community-live__error" role="alert">{postError}</p>}

      {!signedIn ? (
        <div className="community-live__signin">
          <p>Anyone can read public posts. Sign in with a verified email and join an approved community to post, comment, react, report, or block.</p>
          <a href="/sign-in" className="community-live__button community-live__button--primary">Sign in</a>
        </div>
      ) : (
        <section className="community-live__form-card community-feed-live__composer" aria-labelledby="community-feed-compose-title">
          <h3 id="community-feed-compose-title">Share a reflection</h3>
          <p>Posts are visible only to people permitted by that community’s visibility. External links are displayed plainly; DEBI SAKTI does not fetch or cross-post their content.</p>
          {myCommunitiesQuery.isLoading ? <p role="status">Loading your approved communities…</p> : joinedCommunities.length ? (
            <Form {...postForm}>
              <form onSubmit={publish} noValidate>
                <FormField control={postForm.control} name="communityId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Post to an approved community</FormLabel>
                    <FormControl>
                      <select {...field} data-testid="select-post-community">
                        <option value="">Choose a community</option>
                        {joinedCommunities.map(community => <option key={community.id} value={community.id}>{community.name}</option>)}
                      </select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={postForm.control} name="body" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Your words</FormLabel>
                    <FormControl>
                      <textarea {...field} maxLength={1200} rows={4} placeholder="A reading, a memory, a question held with care…" data-testid="input-community-post-body" />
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
                <details className="community-feed-live__photo-demo">
                  <summary><ImagePlus size={15} aria-hidden="true" /> Local-only photo preview (not posted)</summary>
                  <label>
                    Choose a photo for this device preview
                    <input type="file" accept="image/*" onChange={event => onPhotoChosen(event.target.files?.[0])} data-testid="input-community-local-photo" />
                  </label>
                  <small>Photo upload is not part of this stage. The selected image is never sent to the API or included in the post.</small>
                  {photoError && <p className="community-live__error" role="alert">{photoError}</p>}
                  {photoPreview && <img className="community-feed-live__photo" src={photoPreview} alt="Local-only photo preview; not uploaded or posted" />}
                </details>
                <button type="submit" className="community-live__button community-live__button--primary" disabled={createPost.isPending} data-testid="button-create-community-post">
                  {createPost.isPending ? "Posting…" : "Create post"}
                </button>
              </form>
            </Form>
          ) : <p className="community-live__empty">Join an approved community before posting. Following a community does not grant member posting access.</p>}
        </section>
      )}

      <label className="community-feed-live__filter">
        Filter by community
        <select value={communityFilter} onChange={event => {
          setCommunityFilter(event.target.value);
          setCursor(undefined);
          setPosts([]);
        }} data-testid="select-community-feed-filter">
          <option value="">All communities I can read</option>
          {feedCommunities.map(community => <option key={community.id} value={community.id}>{community.name}</option>)}
        </select>
      </label>

      {postsQuery.isLoading && !posts.length ? <p role="status">Loading Community posts…</p> : null}
      {postsQuery.isError && <p className="community-live__error" role="alert">{errorText(postsQuery.error)}</p>}
      {!postsQuery.isLoading && !posts.length && !postsQuery.isError && (
        <p className="community-live__empty">No published posts are available in the communities you can read yet.</p>
      )}
      <div className="community-feed-live__list">
        {posts.map(post => (
          <CommunityPostCard
            key={post.id}
            post={post}
            signedIn={signedIn}
            onRefresh={refreshFeed}
            onNotice={setNotice}
          />
        ))}
      </div>
      {postsQuery.data?.nextCursor && (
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
          <p>Only platform administrators and owners/moderators of the relevant community can load or act on these reports. Each decision requires a reason and is recorded in the moderation audit.</p>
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
    </section>
  );
}

function CommunityPostCard({
  post,
  signedIn,
  onRefresh,
  onNotice,
}: {
  post: CommunityPost;
  signedIn: boolean;
  onRefresh: () => void;
  onNotice: (message: string) => void;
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
    if (!window.confirm("Delete this post? It will no longer appear in the Community feed.")) return;
    deletePost.mutate({ postId: post.id }, {
      onSuccess: () => {
        onNotice("Your post was deleted.");
        onRefresh();
      },
      onError: mutationError => setError(errorText(mutationError)),
    });
  };

  const blockAuthor = () => {
    if (!post.authorProfileId || !window.confirm(`Hide ${post.authorDisplayName}'s Community profile and content from your feed?`)) return;
    blockProfile.mutate({ profileId: post.authorProfileId }, {
      onSuccess: () => {
        onNotice("This profile is now hidden from your Community feed.");
        onRefresh();
      },
      onError: mutationError => setError(errorText(mutationError)),
    });
  };

  return (
    <article className="community-live__card community-feed-live__post" data-testid={`card-community-post-${post.id}`}>
      <div className="community-feed-live__post-head">
        <div>
          <span className="community-live__type">{post.communityName}</span>
          <h3>{post.authorDisplayName}</h3>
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
      ) : <>
        {post.body && <p className="community-feed-live__body">{post.body}</p>}
        {post.externalUrl && <a className="community-feed-live__external" href={post.externalUrl} target="_blank" rel="noopener noreferrer">
          <span>{post.externalUrl}</span><span aria-hidden="true">↗</span>
        </a>}
      </>}

      <div className="community-feed-live__counts">
        <span>{post.reactionCount} appreciations</span>
        <span>{post.commentCount} comments</span>
      </div>
      <div className="community-live__actions">
        <button type="button" className="community-live__button" aria-pressed={post.viewerHasReacted} disabled={!signedIn || !post.viewerCanInteract || setReaction.isPending || removeReaction.isPending} onClick={toggleReaction} data-testid={`button-react-community-post-${post.id}`}>
          {post.viewerHasReacted ? "Appreciated" : "Appreciate"}
        </button>
        <button type="button" className="community-live__button" aria-expanded={commentsOpen} onClick={() => setCommentsOpen(value => !value)} data-testid={`button-comments-community-post-${post.id}`}>
          {commentsOpen ? "Hide comments" : "View comments"}
        </button>
        <button type="button" className="community-live__button" disabled={!signedIn} onClick={() => setReportOpen(value => !value)} data-testid={`button-report-community-post-${post.id}`}>Report</button>
        {signedIn && post.authorProfileId && !post.viewerIsAuthor && (
          <button type="button" className="community-live__button" disabled={blockProfile.isPending} onClick={blockAuthor} data-testid={`button-block-community-author-${post.id}`}>Hide author</button>
        )}
      </div>
      {signedIn && !post.viewerCanInteract && <small className="community-feed-live__hint">Join this community to react or comment. Following alone does not grant member access.</small>}
      {!signedIn && <small className="community-feed-live__hint">Sign in and join the community to react or comment.</small>}

      {reportOpen && signedIn && <ReportForm targetType="post" targetId={post.id} onDone={() => {
        setReportOpen(false);
        onNotice("Your report was sent to the authorized Community moderation queue.");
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
