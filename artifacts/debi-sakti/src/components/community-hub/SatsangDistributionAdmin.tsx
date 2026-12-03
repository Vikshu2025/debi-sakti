import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  getGetSatsangDistributionQueryKey,
  getListSatsangDistributionsQueryKey,
  useCancelSatsangDistribution,
  useCreateSatsangDistribution,
  useGetSatsangDistribution,
  useListSatsangDistributions,
  useRetrySatsangDistribution,
  useReviewSatsangDistribution,
  useScheduleSatsangDistribution,
  useSubmitSatsangDistribution,
  useTestDispatchSatsangDistribution,
  useUpdateSatsangDistribution,
  type SatsangDistribution,
  type SatsangDistributionInput,
  type SatsangDistributionPlatform,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import {
  AlertCircle,
  Check,
  Clock3,
  Eye,
  FilePlus2,
  History,
  RotateCw,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { getDistributionActionVisibility } from "./satsang-distribution-ui-state";
import "./satsang-distribution-admin.css";

const distributionFormSchema = z.object({
  title: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(1200),
  destinations: z.array(z.enum(["telegram", "facebook_page", "instagram", "whatsapp_business"])).min(1).max(4),
});

const channels: { id: SatsangDistributionPlatform; label: string; short: string }[] = [
  { id: "telegram", label: "Telegram", short: "TG" },
  { id: "facebook_page", label: "Facebook Pages", short: "FB" },
  { id: "instagram", label: "Instagram", short: "IG" },
  { id: "whatsapp_business", label: "WhatsApp Business", short: "WA" },
];

const statusLabel: Record<string, string> = {
  draft: "Draft",
  pending_approval: "Awaiting approval",
  approved: "Approved",
  rejected: "Rejected",
  scheduled: "Scheduled",
  queued: "Queued",
  sending: "In progress",
  accepted: "Accepted · simulated",
  delivered: "Delivered",
  failed: "Failed",
  cancelled: "Cancelled",
  needs_review: "Needs review",
};

function errorMessage(error: unknown) {
  if (error instanceof Error && error.message) return error.message;
  return "The request could not be completed. Please try again.";
}

function isForbidden(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const candidate = error as { status?: unknown; statusCode?: unknown; message?: unknown };
  return candidate.status === 403
    || candidate.statusCode === 403
    || (typeof candidate.message === "string" && /\b403\b|forbidden/i.test(candidate.message));
}

function isUnauthorized(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const candidate = error as { status?: unknown; statusCode?: unknown; message?: unknown };
  return candidate.status === 401
    || candidate.statusCode === 401
    || (typeof candidate.message === "string" && /\b401\b|unauthorized|sign in/i.test(candidate.message));
}

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function channelLabel(platform: string) {
  return channels.find(channel => channel.id === platform)?.label ?? platform;
}

export default function SatsangDistributionAdmin() {
  const queryClient = useQueryClient();
  const listQuery = useListSatsangDistributions({
    query: {
      // The API is the authority for authentication and admin access. The
      // browser never supplies a user identity to enable distribution actions.
      enabled: true,
      queryKey: getListSatsangDistributionsQueryKey(),
    },
  });
  const distributions = listQuery.data?.distributions ?? [];
  const form = useForm<SatsangDistributionInput>({
    resolver: zodResolver(distributionFormSchema),
    defaultValues: { title: "", body: "", destinations: [] },
  });
  const [selectedId, setSelectedId] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const [reviewReason, setReviewReason] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [scheduleAt, setScheduleAt] = useState("");
  const [notice, setNotice] = useState("");
  const [noticeError, setNoticeError] = useState(false);

  const detailQuery = useGetSatsangDistribution(selectedId, {
    query: {
      enabled: Boolean(selectedId),
      queryKey: getGetSatsangDistributionQueryKey(selectedId),
    },
  });
  const detail = detailQuery.data?.distribution;
  const title = form.watch("title") ?? "";
  const body = form.watch("body") ?? "";
  const destinations = form.watch("destinations") ?? [];

  const createDraft = useCreateSatsangDistribution();
  const updateDraft = useUpdateSatsangDistribution();
  const submitDraft = useSubmitSatsangDistribution();
  const reviewDraft = useReviewSatsangDistribution();
  const scheduleDraft = useScheduleSatsangDistribution();
  const cancelDraft = useCancelSatsangDistribution();
  const testDispatch = useTestDispatchSatsangDistribution();
  const retryDispatch = useRetrySatsangDistribution();

  const refresh = (id?: string) => {
    void queryClient.invalidateQueries({ queryKey: getListSatsangDistributionsQueryKey() });
    if (id) void queryClient.invalidateQueries({ queryKey: getGetSatsangDistributionQueryKey(id) });
  };

  const showError = (error: unknown) => {
    setNotice(errorMessage(error));
    setNoticeError(true);
  };

  const startNew = () => {
    setSelectedId("");
    setEditingId(null);
    form.reset({ title: "", body: "", destinations: [] });
    setPreview(false);
    setNotice("");
  };

  const toggleDestination = (destination: SatsangDistributionPlatform) => {
    const current = form.getValues("destinations");
    form.setValue(
      "destinations",
      current.includes(destination) ? current.filter(item => item !== destination) : [...current, destination],
      { shouldDirty: true, shouldValidate: true },
    );
  };

  const saveDraft = form.handleSubmit(input => {
    const normalizedInput: SatsangDistributionInput = {
      title: title.trim(),
      body: body.trim(),
      destinations,
    };
    setNotice("");
    setNoticeError(false);
    const onSuccess = (item: SatsangDistribution) => {
      setSelectedId(item.id);
      setEditingId(item.id);
      setNotice("Draft saved. It has not been sent.");
      refresh(item.id);
    };
    if (editingId) {
      updateDraft.mutate({ distributionId: editingId, data: normalizedInput }, {
        onSuccess: result => onSuccess(result.distribution),
        onError: showError,
      });
    } else {
      createDraft.mutate({ data: normalizedInput }, {
        onSuccess: result => onSuccess(result.distribution),
        onError: showError,
      });
    }
  });

  const runAction = (
    action: (callbacks: { onSuccess: () => void; onError: (error: unknown) => void }) => void,
    message: string,
    id = selectedId,
  ) => {
    setNotice("");
    setNoticeError(false);
    action({
      onSuccess: () => {
        setNotice(message);
        refresh(id);
      },
      onError: showError,
    });
  };

  const busy = createDraft.isPending || updateDraft.isPending || submitDraft.isPending
    || reviewDraft.isPending || scheduleDraft.isPending || cancelDraft.isPending
    || testDispatch.isPending || retryDispatch.isPending;
  const authRequired = isUnauthorized(listQuery.error) || isUnauthorized(detailQuery.error);
  const forbidden = authRequired || isForbidden(listQuery.error) || isForbidden(detailQuery.error);

  if (forbidden) {
    return (
      <main className="satsang-admin" data-testid="satsang-distribution-admin">
        <div className="satsang-admin__wrap">
          <header className="satsang-admin__masthead">
            <div>
              <span className="satsang-admin__eyebrow">DEBI SAKTI · SATSANG OPERATIONS</span>
              <h1>Distribution desk</h1>
              <p>Private operational workspace for approved distribution duties.</p>
            </div>
          </header>
          <div className="satsang-admin__access satsang-admin__access--denied" role="alert" data-testid="status-distribution-forbidden">
            <AlertCircle aria-hidden="true" />
            <div><strong>{authRequired ? "Sign-in required" : "Administrator access required"}</strong><p>{authRequired ? "A verified Clerk session is required. Sign-in is not available in this review build; no admin controls are available." : "Your account is not authorized to view distribution operations. No admin controls are available."}</p></div>
          </div>
        </div>
      </main>
    );
  }

  if (listQuery.isLoading) {
    return (
      <main className="satsang-admin" data-testid="satsang-distribution-admin">
        <div className="satsang-admin__wrap">
          <header className="satsang-admin__masthead">
            <div>
              <span className="satsang-admin__eyebrow">DEBI SAKTI · SATSANG OPERATIONS</span>
              <h1>Distribution desk</h1>
              <p>Preparing the private distribution workspace…</p>
            </div>
          </header>
          <div className="satsang-admin__skeleton" role="status" aria-label="Loading distribution workspace">
            <i /><i /><i />
          </div>
        </div>
      </main>
    );
  }

  if (listQuery.isError) {
    return (
      <main className="satsang-admin" data-testid="satsang-distribution-admin">
        <div className="satsang-admin__wrap">
          <header className="satsang-admin__masthead">
            <div>
              <span className="satsang-admin__eyebrow">DEBI SAKTI · SATSANG OPERATIONS</span>
              <h1>Distribution desk</h1>
              <p>Private operational workspace for Satsang publishing coordination.</p>
            </div>
          </header>
          <div className="satsang-admin__access satsang-admin__access--denied" role="alert" data-testid="status-distribution-load-error">
            <AlertCircle aria-hidden="true" />
            <div><strong>Workspace unavailable</strong><p>Distribution records could not be loaded. Admin controls are hidden until access is confirmed.</p>
              <button type="button" className="satsang-admin__button" data-testid="button-retry-distribution-list" onClick={() => void listQuery.refetch()}>Try again</button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const selectedStatus = detail?.status ?? distributions.find(item => item.id === selectedId)?.status;
  const editable = selectedId ? selectedStatus === "draft" || selectedStatus === "rejected" : true;
  const isDraft = selectedStatus === "draft";
  const isPending = selectedStatus === "pending_approval";
  const canSchedule = selectedStatus === "approved";
  const { canDispatch, canRetry } = getDistributionActionVisibility(
    selectedStatus,
    detail?.scheduledAt,
  );

  return (
    <main className="satsang-admin" data-testid="satsang-distribution-admin">
      <div className="satsang-admin__wrap">
        <header className="satsang-admin__masthead">
          <div>
            <span className="satsang-admin__eyebrow">DEBI SAKTI · SATSANG OPERATIONS</span>
            <h1>Distribution desk</h1>
            <p>Prepare, review and track official Satsang messages with a clear audit trail.</p>
          </div>
          <div className="satsang-admin__masthead-mark" aria-hidden="true"><span>DS</span><i /></div>
        </header>

        <aside className="satsang-admin__fake-note" role="note" data-testid="notice-fake-only">
          <ShieldCheck size={19} aria-hidden="true" />
          <div><strong>Simulation only</strong><p>No real social account is connected. Test dispatch and retry use deterministic fake adapters; no external message is sent.</p></div>
          <span className="satsang-admin__fake-stamp">NO LIVE SEND</span>
        </aside>

        <div className="satsang-admin__workspace">
          <aside className="satsang-admin__queue" aria-label="Distribution records">
            <div className="satsang-admin__queue-head">
              <div><span className="satsang-admin__eyebrow">WORK QUEUE</span><h2>Distributions</h2></div>
              <button type="button" className="satsang-admin__icon-button" aria-label="Create a new draft" title="New draft" data-testid="button-new-distribution" onClick={startNew}><FilePlus2 size={18} /></button>
            </div>
            <div className="satsang-admin__queue-count" data-testid="text-distribution-count">{distributions.length} {distributions.length === 1 ? "record" : "records"}</div>
            {distributions.length ? (
              <ul className="satsang-admin__queue-list">
                {distributions.map(item => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`satsang-admin__queue-item${selectedId === item.id ? " is-selected" : ""}`}
                      onClick={() => {
                        setSelectedId(item.id);
                        setEditingId(item.status === "draft" || item.status === "rejected" ? item.id : null);
                        form.reset({
                          title: item.title,
                          body: item.body,
                          destinations: item.destinations.map(destination => destination.platform),
                        });
                        setPreview(false);
                        setNotice("");
                      }}
                      data-testid={`button-select-distribution-${item.id}`}
                      aria-current={selectedId === item.id ? "true" : undefined}
                    >
                      <span className={`satsang-admin__status-dot satsang-admin__status-dot--${item.status}`} />
                      <span className="satsang-admin__queue-copy"><strong>{item.title}</strong><small>{statusLabel[item.status] ?? item.status}</small><small>{dateLabel(item.updatedAt)}</small></span>
                      <span className="satsang-admin__queue-arrow" aria-hidden="true">›</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="satsang-admin__empty" data-testid="empty-distribution-queue">
                <span className="satsang-admin__empty-mark"><FilePlus2 size={20} /></span>
                <strong>Nothing in the queue</strong>
                <p>Start a draft when an official Satsang message is ready for review.</p>
                <button type="button" className="satsang-admin__text-button" data-testid="button-empty-new-distribution" onClick={startNew}>Create first draft</button>
              </div>
            )}
          </aside>

          <div className="satsang-admin__main">
            <section className="satsang-admin__editor" aria-labelledby="distribution-editor-title">
              <div className="satsang-admin__section-top">
                <div>
                  <span className="satsang-admin__eyebrow">{editingId ? "DRAFT WORKSPACE" : "MESSAGE COMPOSER"}</span>
                  <h2 id="distribution-editor-title">{editingId ? "Edit distribution" : selectedId ? "Message record" : "New distribution"}</h2>
                </div>
                <button type="button" className={`satsang-admin__button satsang-admin__button--quiet${preview ? " is-active" : ""}`} data-testid="button-toggle-distribution-preview" aria-pressed={preview} onClick={() => setPreview(value => !value)}><Eye size={15} />{preview ? "Edit message" : "Preview"}</button>
              </div>

              {preview ? (
                <div className="satsang-admin__preview" data-testid="distribution-preview">
                  <div className="satsang-admin__preview-brand"><span>DEBI SAKTI</span><span>SATSANG · PREVIEW</span></div>
                  <h3>{title.trim() || "Your message title"}</h3>
                  <p>{body.trim() || "Your message will appear here as recipients will read it."}</p>
                  <div className="satsang-admin__preview-channels">
                    {destinations.length ? destinations.map(channel => <span key={channel}>{channelLabel(channel)}</span>) : <small>Choose one or more destinations to preview.</small>}
                  </div>
                  <small className="satsang-admin__preview-caption">Internal preview only · No external send</small>
                </div>
              ) : (
                <Form {...form}>
                  <form className="satsang-admin__form" onSubmit={saveDraft}>
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem className="satsang-admin__label">
                          <FormLabel>Message title</FormLabel>
                          <FormControl>
                            <input
                              {...field}
                              className="satsang-admin__field"
                              data-testid="input-distribution-title"
                              maxLength={120}
                              disabled={!editable || busy}
                              placeholder="A clear, respectful title"
                            />
                          </FormControl>
                          <small>{title.length}/120 characters</small>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="body"
                      render={({ field }) => (
                        <FormItem className="satsang-admin__label">
                          <FormLabel>Message</FormLabel>
                          <FormControl>
                            <textarea
                              {...field}
                              className="satsang-admin__field satsang-admin__textarea"
                              data-testid="input-distribution-body"
                              maxLength={1200}
                              disabled={!editable || busy}
                              placeholder="Write the message for the DEBI SAKTI Satsang community."
                            />
                          </FormControl>
                          <small>{body.length}/1200 characters</small>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="destinations"
                      render={() => (
                        <FormItem>
                          <fieldset className="satsang-admin__channels" disabled={!editable || busy}>
                            <legend>Destinations <span>Select one or more</span></legend>
                            <div className="satsang-admin__channel-grid">
                              {channels.map(channel => (
                                <label key={channel.id} className={`satsang-admin__channel${destinations.includes(channel.id) ? " is-checked" : ""}`}>
                                  <input
                                    type="checkbox"
                                    data-testid={`checkbox-destination-${channel.id}`}
                                    checked={destinations.includes(channel.id)}
                                    onChange={() => toggleDestination(channel.id)}
                                  />
                                  <span className="satsang-admin__channel-mark">{channel.short}</span>
                                  <span>{channel.label}</span>
                                  <Check className="satsang-admin__channel-check" size={15} aria-hidden="true" />
                                </label>
                              ))}
                            </div>
                          </fieldset>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="satsang-admin__form-foot">
                      <p>Saving creates an unpublished draft. Submission sends it to the approval queue.</p>
                      <button type="submit" className="satsang-admin__button satsang-admin__button--primary" data-testid="button-save-distribution-draft" disabled={!editable || busy}>
                        {busy ? "Saving…" : editingId ? "Save changes" : "Save draft"}
                      </button>
                    </div>
                  </form>
                </Form>
              )}
              {!editable && <p className="satsang-admin__locked-note" data-testid="status-distribution-readonly">This record is no longer a draft. Message content is read-only.</p>}
            </section>

            <section className="satsang-admin__operations" aria-labelledby="distribution-operations-title">
              <div className="satsang-admin__section-top">
                <div><span className="satsang-admin__eyebrow">CONTROLLED WORKFLOW</span><h2 id="distribution-operations-title">Review & dispatch</h2></div>
                {selectedStatus && <span className={`satsang-admin__status-pill satsang-admin__status-pill--${selectedStatus}`} data-testid="status-distribution-current">{statusLabel[selectedStatus] ?? selectedStatus}</span>}
              </div>
              {!selectedId ? (
                <div className="satsang-admin__operations-empty" data-testid="empty-distribution-selection">Save a draft or select a record to open its workflow controls.</div>
              ) : detailQuery.isLoading ? (
                <div className="satsang-admin__detail-skeleton" role="status" data-testid="status-distribution-detail-loading"><i /><i /></div>
              ) : detailQuery.isError ? (
                <div className="satsang-admin__inline-error" role="alert" data-testid="status-distribution-detail-error">This record could not be loaded. <button type="button" onClick={() => void detailQuery.refetch()}>Try again</button></div>
              ) : (
                <>
                  <div className="satsang-admin__steps" aria-label="Distribution workflow">
                    <span className={isDraft ? "is-current" : "is-done"}><i>01</i>Draft</span><b />
                    <span className={isPending ? "is-current" : ["approved", "scheduled", "queued", "sending", "accepted", "delivered", "failed"].includes(selectedStatus ?? "") ? "is-done" : ""}><i>02</i>Approval</span><b />
                    <span className={["scheduled", "queued", "sending", "accepted", "delivered", "failed"].includes(selectedStatus ?? "") ? "is-current" : ""}><i>03</i>Delivery check</span>
                  </div>
                  {isDraft && <div className="satsang-admin__action-row" data-testid="distribution-submit-actions">
                    <p>Submit this saved draft for a second-person review before any test dispatch.</p>
                    <button type="button" className="satsang-admin__button satsang-admin__button--primary" data-testid="button-submit-distribution-approval" disabled={busy} onClick={() => runAction(callbacks => submitDraft.mutate({ distributionId: selectedId }, callbacks), "Submitted for approval.")}><Send size={15} />Submit for approval</button>
                  </div>}
                  {isPending && <div className="satsang-admin__review" data-testid="distribution-review-actions">
                    <label className="satsang-admin__label" htmlFor="distribution-review-reason">Review reason <span>Required for either decision</span>
                      <textarea id="distribution-review-reason" className="satsang-admin__field satsang-admin__textarea satsang-admin__textarea--short" data-testid="input-distribution-review-reason" minLength={3} maxLength={500} value={reviewReason} onChange={event => setReviewReason(event.target.value)} placeholder="Record the decision context for the audit trail." />
                    </label>
                    <div className="satsang-admin__button-row">
                      <button type="button" className="satsang-admin__button satsang-admin__button--primary" data-testid="button-approve-distribution" disabled={busy || reviewReason.trim().length < 3} onClick={() => runAction(callbacks => reviewDraft.mutate({ distributionId: selectedId, data: { decision: "approved", reason: reviewReason.trim() } }, callbacks), "Distribution approved.")}><Check size={15} />Approve</button>
                      <button type="button" className="satsang-admin__button satsang-admin__button--danger" data-testid="button-reject-distribution" disabled={busy || reviewReason.trim().length < 3} onClick={() => runAction(callbacks => reviewDraft.mutate({ distributionId: selectedId, data: { decision: "rejected", reason: reviewReason.trim() } }, callbacks), "Distribution rejected.")}><X size={15} />Reject</button>
                    </div>
                  </div>}
                  {canSchedule && <div className="satsang-admin__schedule" data-testid="distribution-schedule-actions">
                    <label className="satsang-admin__label" htmlFor="distribution-schedule-at">Schedule time
                      <input id="distribution-schedule-at" type="datetime-local" className="satsang-admin__field" data-testid="input-distribution-schedule-at" value={scheduleAt} onChange={event => setScheduleAt(event.target.value)} />
                    </label>
                    <p className="satsang-admin__schedule-disclosure" role="note" data-testid="notice-schedule-record-only">Scheduling records the selected time only. No automatic publishing worker is active, so this will not publish when the time arrives.</p>
                    <button type="button" className="satsang-admin__button satsang-admin__button--primary" data-testid="button-schedule-distribution" disabled={busy || !scheduleAt || new Date(scheduleAt).getTime() <= Date.now()} onClick={() => runAction(callbacks => scheduleDraft.mutate({ distributionId: selectedId, data: { scheduledAt: new Date(scheduleAt).toISOString() } }, callbacks), "Scheduled for the selected time.")}><Clock3 size={15} />Schedule distribution</button>
                  </div>}
                  {["scheduled", "queued"].includes(selectedStatus ?? "") && <div className="satsang-admin__cancel" data-testid="distribution-cancel-actions">
                    <label className="satsang-admin__label" htmlFor="distribution-cancel-reason">Cancellation reason
                      <input id="distribution-cancel-reason" className="satsang-admin__field" data-testid="input-distribution-cancel-reason" minLength={3} maxLength={500} value={cancelReason} onChange={event => setCancelReason(event.target.value)} placeholder="Why is this schedule being cancelled?" />
                    </label>
                    <button type="button" className="satsang-admin__button satsang-admin__button--danger" data-testid="button-cancel-distribution" disabled={busy || cancelReason.trim().length < 3} onClick={() => runAction(callbacks => cancelDraft.mutate({ distributionId: selectedId, data: { reason: cancelReason.trim() } }, callbacks), "Scheduled distribution cancelled.")}><X size={15} />Cancel schedule</button>
                  </div>}
                  {canDispatch && <div className="satsang-admin__dispatch" data-testid="distribution-fake-dispatch-actions">
                    <div><strong>Run a deterministic test</strong><p>Fake adapters record simulated results only. No external account or send is involved.</p></div>
                    <div className="satsang-admin__button-row">
                      <button type="button" className="satsang-admin__button satsang-admin__button--primary" data-testid="button-test-dispatch-distribution" disabled={busy} onClick={() => runAction(callbacks => testDispatch.mutate({ distributionId: selectedId }, callbacks), "Fake-only dispatch checks completed.")}><Send size={15} />Test dispatch</button>
                    </div>
                  </div>}
                  {canRetry && <div className="satsang-admin__dispatch satsang-admin__retry" data-testid="distribution-retry-actions">
                    <div><strong>Retry eligible channels</strong><p>Failed and needs-review attempts can be retried within the fixed attempt limit. A needs-review result should be checked before retrying.</p></div>
                    <div className="satsang-admin__button-row">
                      <button type="button" className="satsang-admin__button" data-testid="button-retry-distribution" disabled={busy} onClick={() => runAction(callbacks => retryDispatch.mutate({ distributionId: selectedId }, callbacks), "Fake-only retry completed.")}><RotateCw size={15} />Retry eligible channels</button>
                    </div>
                  </div>}
                </>
              )}
            </section>

            {detail && <section className="satsang-admin__inspection" aria-labelledby="distribution-inspection-title" data-testid="distribution-inspection">
              <div className="satsang-admin__section-top"><div><span className="satsang-admin__eyebrow">RECORD DETAIL</span><h2 id="distribution-inspection-title">Attempts & audit</h2></div><History size={18} aria-hidden="true" /></div>
              <div className="satsang-admin__meta-line"><span>Created by <strong>{detail.createdBy}</strong></span><span>Updated <strong>{dateLabel(detail.updatedAt)}</strong></span>{detail.scheduledAt && <span>Scheduled <strong>{dateLabel(detail.scheduledAt)}</strong></span>}</div>
              <div className="satsang-admin__inspection-grid">
                <section className="satsang-admin__inspect-panel" aria-labelledby="attempts-title">
                  <h3 id="attempts-title">Channel attempts <span>{detail.attempts.length}</span></h3>
                  {detail.attempts.length ? <ul className="satsang-admin__event-list">{detail.attempts.map(attempt => <li key={attempt.id} data-testid={`row-distribution-attempt-${attempt.id}`}><div><strong>{channelLabel(attempt.platform)}</strong><small>Attempt {attempt.attemptNumber} · {attempt.evidence.replaceAll("_", " ")}</small></div><span className={`satsang-admin__status-pill satsang-admin__status-pill--${attempt.status}`}>{statusLabel[attempt.status] ?? attempt.status}</span><time>{dateLabel(attempt.createdAt)}</time>{attempt.resultCode && <code>{attempt.resultCode}</code>}</li>)}</ul> : <p className="satsang-admin__empty-line" data-testid="empty-distribution-attempts">No channel attempts recorded.</p>}
                </section>
                <section className="satsang-admin__inspect-panel" aria-labelledby="approval-title">
                  <h3 id="approval-title">Approval decisions <span>{detail.approvals.length}</span></h3>
                  {detail.approvals.length ? <ul className="satsang-admin__event-list">{detail.approvals.map(approval => <li key={approval.id} data-testid={`row-distribution-approval-${approval.id}`}><div><strong>{approval.decision === "approved" ? "Approved" : "Rejected"} by {approval.actorId}</strong><small>{approval.reason}</small></div><time>{dateLabel(approval.createdAt)}</time></li>)}</ul> : <p className="satsang-admin__empty-line" data-testid="empty-distribution-approvals">No decision recorded yet.</p>}
                </section>
                <section className="satsang-admin__inspect-panel satsang-admin__inspect-panel--wide" aria-labelledby="audit-title">
                  <h3 id="audit-title">Audit trail <span>{detail.auditEvents.length}</span></h3>
                  {detail.auditEvents.length ? <ol className="satsang-admin__audit-list">{detail.auditEvents.map(event => <li key={event.id} data-testid={`row-distribution-audit-${event.id}`}><i /><div><strong>{event.action.replaceAll("_", " ")}</strong><small>By {event.actorId}</small><time>{dateLabel(event.createdAt)}</time>{Object.keys(event.details).length > 0 && <pre>{JSON.stringify(event.details, null, 2)}</pre>}</div></li>)}</ol> : <p className="satsang-admin__empty-line" data-testid="empty-distribution-audit">No audit events recorded.</p>}
                </section>
                <section className="satsang-admin__inspect-panel satsang-admin__inspect-panel--wide" aria-labelledby="provider-events-title">
                  <h3 id="provider-events-title">Fake provider events <span>{detail.providerEvents.length}</span></h3>
                  {detail.providerEvents.length ? <ul className="satsang-admin__event-list">{detail.providerEvents.map(event => <li key={event.id} data-testid={`row-distribution-provider-event-${event.id}`}><div><strong>{channelLabel(event.platform)} · {event.eventType}</strong><small>{event.evidence.replaceAll("_", " ")}</small></div><span className={`satsang-admin__status-pill satsang-admin__status-pill--${event.status}`}>{statusLabel[event.status] ?? event.status}</span><time>{dateLabel(event.receivedAt)}</time></li>)}</ul> : <p className="satsang-admin__empty-line" data-testid="empty-distribution-provider-events">No simulated provider events recorded.</p>}
                </section>
              </div>
            </section>}
          </div>
        </div>
        {notice && <p className={`satsang-admin__notice${noticeError ? " is-error" : ""}`} role={noticeError ? "alert" : "status"} aria-live="polite" data-testid="status-distribution-action">{notice}</p>}
      </div>
    </main>
  );
}
