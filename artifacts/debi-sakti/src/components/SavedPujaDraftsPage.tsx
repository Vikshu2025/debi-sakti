import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { SignInButton, useAuth, useClerk } from "@clerk/react";
import { ListPujaBookingStatusesResponse } from "@workspace/api-zod";
import type { PujaBookingStatus } from "@workspace/api-zod";
import {
  PujaDraftListResponse,
  PujaDraftRecord,
  PujaDeitySlug,
  SAVED_PUJA_DRAFT_PRIVACY_NOTICE,
  isDraftExpiryReminderDue,
} from "./puja-draft-types";
import { ClerkUiReadyContext, usePlatformIdentity } from "./clerk-ui-context";
import { personalReadinessNotice } from "../identity-content";
import "./saved-puja-drafts.css";

const BOOKING_ROUTE_BY_DEITY: Record<PujaDeitySlug, string> = {
  kali: "/dash-mahavidya/kali",
  tara: "/dash-mahavidya/tara",
  bhavatarini: "/devis/bhavatarini",
  adya: "/devis/adya/service",
  "das-mahavidya": "/puja-seva/das-mahavidya/book",
  "vishnu-sahasranam": "/puja-seva/vishnu-sahasranam/book",
  "neel-saraswati": "/puja-seva/neel-saraswati/book",
  bagalamukhi: "/puja-seva/bagalamukhi/book",
};
const KALI_BOOKING_ROUTE = BOOKING_ROUTE_BY_DEITY.kali;

function formatDate(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(date);
}

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value);
}

function bookingStatusLabel(status: PujaBookingStatus["bookingStatus"]) {
  return {
    pending_verification: "Pending verification",
    confirmed: "Confirmed",
    declined: "Declined",
    cancelled: "Cancelled",
  }[status];
}

function paymentStatusLabel(status: PujaBookingStatus["paymentStatus"]) {
  return {
    not_started: "Not started",
    pending: "Pending",
    successful: "Successful",
    failed: "Failed",
    refunded: "Refunded",
  }[status];
}

function BookingRequestCard({ booking }: { booking: PujaBookingStatus }) {
  return (
    <article className="saved-drafts__card saved-drafts__booking" data-testid="puja-booking-status">
      <div className="saved-drafts__card-heading">
        <div>
          <span className="tag">Booking request</span>
          <h2>{booking.deityName} · {formatDate(booking.pujaDate)}</h2>
        </div>
        <strong className="saved-drafts__booking-reference">{booking.reference}</strong>
      </div>
      <dl className="saved-drafts__details">
        <div><dt>Booking status</dt><dd>{bookingStatusLabel(booking.bookingStatus)}</dd></div>
        <div><dt>Payment status</dt><dd>{paymentStatusLabel(booking.paymentStatus)}</dd></div>
        <div><dt>Submitted</dt><dd>{formatDate(booking.createdAt)}</dd></div>
        <div><dt>Last updated</dt><dd>{formatDate(booking.updatedAt)}</dd></div>
      </dl>
      {booking.bookingStatus === "pending_verification" && (
        <p className="saved-drafts__booking-note">
          The request is awaiting review. This status does not confirm Puja or date availability.
        </p>
      )}
    </article>
  );
}

function Reminder({ draft, now }: { draft: PujaDraftRecord; now: number }) {
  const expiresAt = new Date(draft.expiresAt).getTime();
  if (!isDraftExpiryReminderDue(draft.expiresAt, now)) return null;
  const days = Math.max(0, Math.ceil((expiresAt - now) / (24 * 60 * 60 * 1000)));
  return (
    <p className="saved-drafts__expiry-reminder" role="status">
      This draft is scheduled to expire in {days} {days === 1 ? "day" : "days"} on {formatDate(draft.expiresAt)}.
      Resume or update it to restart the 90-day inactivity period; expiry cannot extend beyond the selected puja date.
    </p>
  );
}

function AccountReadinessNotice() {
  return (
    <section className="saved-drafts__readiness" aria-label="Platform readiness">
      <p role="note">{personalReadinessNotice}</p>
    </section>
  );
}

function SignedInSavedPujaDraftsPage() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const { signOut } = useClerk();
  const { identity, status: identityStatus } = usePlatformIdentity();
  const [drafts, setDrafts] = useState<PujaDraftRecord[]>([]);
  const [bookings, setBookings] = useState<PujaBookingStatus[]>([]);
  const [bookingHasMore, setBookingHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [error, setError] = useState("");
  const [bookingError, setBookingError] = useState("");
  const [notice, setNotice] = useState("");
  const [busyId, setBusyId] = useState("");
  const [reminderNow, setReminderNow] = useState(() => Date.now());
  const bookingFetchController = useRef<AbortController | null>(null);

  const loadDrafts = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/puja-drafts", { credentials: "same-origin", cache: "no-store" });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "Saved drafts could not be loaded.");
      setDrafts((body as PujaDraftListResponse).drafts);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Saved drafts could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadBookings = useCallback(async () => {
    bookingFetchController.current?.abort();
    const controller = new AbortController();
    bookingFetchController.current = controller;
    setBookingLoading(true);
    setBookingError("");
    try {
      const response = await fetch("/api/puja-bookings", {
        credentials: "same-origin",
        cache: "no-store",
        signal: controller.signal,
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "Booking requests could not be loaded.");
      const payload = ListPujaBookingStatusesResponse.safeParse(body);
      if (!payload.success) throw new Error("Booking requests could not be loaded.");
      setBookings(payload.data.bookings);
      setBookingHasMore(payload.data.hasMore);
    } catch (loadError) {
      if (!controller.signal.aborted) {
        setBookingError(loadError instanceof Error ? loadError.message : "Booking requests could not be loaded.");
      }
    } finally {
      if (!controller.signal.aborted) setBookingLoading(false);
      if (bookingFetchController.current === controller) bookingFetchController.current = null;
    }
  }, []);

  useEffect(() => {
    setDrafts([]);
    setBookings([]);
    setBookingHasMore(false);
    setBookingLoading(false);
    if (isLoaded && isSignedIn && userId) {
      void loadDrafts();
      void loadBookings();
    }
    return () => {
      bookingFetchController.current?.abort();
      bookingFetchController.current = null;
    };
  }, [isLoaded, isSignedIn, userId, loadDrafts, loadBookings]);

  useEffect(() => {
    const timer = window.setInterval(() => setReminderNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const deleteDraft = async (draft: PujaDraftRecord) => {
    if (!window.confirm("Permanently delete this saved puja draft? This cannot be undone.")) return;
    setBusyId(draft.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/puja-drafts/${encodeURIComponent(draft.id)}`, {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "X-Confirm-Delete": "true" },
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "Draft could not be deleted.");
      setDrafts(current => current.filter(item => item.id !== draft.id));
      setNotice(body.message || "Draft deleted.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Draft could not be deleted.");
    } finally {
      setBusyId("");
    }
  };

  const deleteAll = async () => {
    if (!drafts.length || !window.confirm(`Permanently delete all ${drafts.length} saved puja drafts? This cannot be undone.`)) return;
    setBusyId("all");
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/puja-drafts", {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "X-Confirm-Delete": "true" },
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.message || "Drafts could not be deleted.");
      setDrafts([]);
      setNotice(body.message || "All drafts deleted.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Drafts could not be deleted.");
    } finally {
      setBusyId("");
    }
  };

  return (
    <main className="saved-drafts wrap" data-testid="saved-puja-drafts-page">
      <header className="saved-drafts__header">
        <p className="eyebrow">Your account</p>
        <h1>Saved Puja Drafts</h1>
        <p>Only drafts in your signed-in account are listed here. They are not submitted bookings; no payment has been taken.</p>
        {isSignedIn && userId && (
          <p className="saved-drafts__identity" data-testid="platform-ds-id">
            DEBI SAKTI ID: {identity?.dsId ?? (identityStatus === "loading" ? "Loading…" : "Not available yet")}
            {identity?.profileName ? <> · Profile Name: {identity.profileName}</> : null}
          </p>
        )}
      </header>
      <details className="saved-drafts__privacy">
        <summary>Privacy Notice – Saved Puja Drafts</summary>
        <div>{SAVED_PUJA_DRAFT_PRIVACY_NOTICE.split("\n").map((line, index) =>
          line.startsWith("- ") ? <div key={index} className="saved-drafts__privacy-bullet">{line}</div>
            : line ? <p key={index}>{line}</p> : <br key={index} />,
        )}</div>
      </details>

      {!isLoaded ? <p role="status">Checking account…</p> : !isSignedIn ? (
        <section className="saved-drafts__empty">
          <h2>Sign in to view your drafts</h2>
          <p>Saved puja details are private and can only be retrieved through the account that saved them.</p>
          <SignInButton mode="modal">
            <button className="btn" type="button">Sign in</button>
          </SignInButton>
        </section>
      ) : (
        <>
          {error && <p className="saved-drafts__message saved-drafts__message--error" role="alert">{error}</p>}
          {notice && <p className="saved-drafts__message" role="status">{notice}</p>}
          <div className="saved-drafts__toolbar">
            <p>{loading ? "Loading saved drafts…" : `${drafts.length} saved ${drafts.length === 1 ? "draft" : "drafts"}`}</p>
            <div className="saved-drafts__toolbar-actions">
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => { void loadDrafts(); void loadBookings(); }}
                disabled={loading || bookingLoading}
              >
                Refresh
              </button>
              <button type="button" className="btn btn-outline" onClick={() => void deleteAll()} disabled={!drafts.length || busyId !== ""}>Delete All Saved Drafts</button>
              <button type="button" className="btn btn-outline" onClick={() => void signOut({ redirectUrl: "/" })}>Sign out</button>
            </div>
          </div>
          {drafts.length ? <div className="saved-drafts__list">
            {drafts.map(draft => (
              <article className="saved-drafts__card" key={draft.id} data-testid="saved-puja-draft">
                <div className="saved-drafts__card-heading">
                  <div>
                    <span className="tag">Draft · not submitted</span>
                    <h2>{draft.data.deityName} · {draft.data.category === "Special" ? "Special Day Puja" : "Regular Puja"}</h2>
                  </div>
                  <strong className="saved-drafts__total">Rs. {formatMoney(draft.quote.grandTotal)}/-</strong>
                </div>
                <dl className="saved-drafts__details">
                  <div><dt>Participation</dt><dd>{draft.quote.package.name} · {draft.data.participants.length} {draft.data.participants.length === 1 ? "Person" : "Persons"}</dd></div>
                  <div><dt>Puja date</dt><dd>{draft.data.pujaDate}</dd></div>
                  <div><dt>Last saved</dt><dd>{formatDate(draft.lastActivityAt)}</dd></div>
                  <div><dt>Scheduled expiry</dt><dd>{formatDate(draft.expiresAt)}</dd></div>
                </dl>
                 <Reminder draft={draft} now={reminderNow} />
                <div className="saved-drafts__actions">
                  <Link
                    className="btn"
                    href={`${BOOKING_ROUTE_BY_DEITY[draft.data.deitySlug]}?draftId=${encodeURIComponent(draft.id)}`}
                  >
                    Resume draft
                  </Link>
                  <button type="button" className="btn btn-outline" disabled={busyId !== ""} onClick={() => void deleteDraft(draft)}>
                    {busyId === draft.id ? "Deleting…" : "Delete draft"}
                  </button>
                </div>
              </article>
            ))}
          </div> : !loading && <section className="saved-drafts__empty">
            <h2>No saved puja drafts</h2>
            <p>When you save a draft from the booking review, it will appear here.</p>
            <Link className="btn btn-outline" href={KALI_BOOKING_ROUTE}>Open Book Your Puja</Link>
          </section>}
          <section className="saved-drafts__booking-section" aria-labelledby="booking-requests-title">
            <div className="saved-drafts__booking-heading">
              <div>
                <p className="eyebrow">Submitted requests</p>
                <h2 id="booking-requests-title">Puja Booking Status</h2>
              </div>
              <span>{bookingLoading ? "Loading…" : `${bookings.length} ${bookings.length === 1 ? "request" : "requests"}`}</span>
            </div>
            {bookingError && <p className="saved-drafts__message saved-drafts__message--error" role="alert">{bookingError}</p>}
            {bookings.length > 0
              ? <div className="saved-drafts__list">{bookings.map(booking => <BookingRequestCard key={booking.id} booking={booking} />)}</div>
              : !bookingLoading && !bookingError && (
                <p className="saved-drafts__booking-empty">
                  No submitted Puja requests are available in this account.
                </p>
              )}
            {!bookingError && bookingHasMore && (
              <p className="saved-drafts__booking-note">Showing the 100 most recent requests.</p>
            )}
            <p className="saved-drafts__booking-note">
              Booking submission is not enabled yet. Saved drafts do not appear here as submitted requests.
            </p>
          </section>
        </>
      )}
      <p className="saved-drafts__footer-note">
        Drafts expire automatically at the earlier of the end of the selected puja date or 90 days without editing or resuming. An in-account reminder appears during the final 7 days, or promptly if fewer than 7 days remain. Email reminders are deferred until DEBI SAKTI has a permanent domain and verified sender identity. Saving a draft does not confirm service availability, submit a booking, or start payment.
      </p>
      <AccountReadinessNotice />
    </main>
  );
}

export default function SavedPujaDraftsPage() {
  const clerkReady = useContext(ClerkUiReadyContext);
  if (!clerkReady) {
    return (
      <main className="saved-drafts wrap">
        <h1>Saved Puja Drafts</h1>
        <p>Sign in through the app to securely access your account drafts.</p>
        <AccountReadinessNotice />
      </main>
    );
  }
  return <SignedInSavedPujaDraftsPage />;
}
