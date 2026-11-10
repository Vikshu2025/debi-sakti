import { useEffect, useRef, useState } from "react";
import type {
  PujaDeitySlug, PujaDeliveryAddress, PujaGotraEditorParticipant, PujaGotraOption,
} from "./puja-draft-types";

export type PujaEditorSnapshot = {
  deitySlug: PujaDeitySlug;
  pujaCategory: "Regular" | "Special";
  selectedPujaOptionId: string | null;
  selectedPujaDate: string;
  devoteeDetails: PujaGotraEditorParticipant[];
  selectedParticipantCount: number;
  participantCountsByOption: Partial<Record<"single" | "two-persons" | "family" | "large-family", number>>;
  commonGotra: PujaGotraOption | "";
  commonGotraOther: string;
  sankalpText: string;
  completedPujaOptionId: "single" | "two-persons" | "family" | "large-family" | null;
  detailsDialogOptionId: "single" | "two-persons" | "family" | "large-family" | null;
  dialogStep: "details" | "arpan" | "seva";
  basicArpanSelected: boolean;
  pranamiAmount: string;
  additionalArpanSelections: Partial<Record<string, boolean>>;
  arpanFulfilment: "delivered" | "temple" | "distressed" | null;
  deliveryAddress: PujaDeliveryAddress;
  jeevaSevaSelected: boolean;
  prasadSevaSelected: boolean;
  danVikshaAmount: string;
  requestDeclarationAccepted: boolean;
  privacyNoticeAccepted: boolean;
  reviewStage: boolean;
  savedDraftId: string | null;
};

const STORAGE_KEY = "debi-puja-auth-handoff-v1";
type Envelope = { token: string; expiresAt: number; path: string };
type EnvelopeReadResult = { envelope: Envelope | null; error: string | null };

const handoffRecoveryMessage =
  "Your in-progress booking could not be recovered. It was not saved as an account draft. Re-enter the details, or open Account to resume a previously saved draft.";

export function parsePujaAuthHandoffEnvelope(
  raw: string | null,
  now = Date.now(),
): EnvelopeReadResult {
  if (raw === null) return { envelope: null, error: null };
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return { envelope: null, error: handoffRecoveryMessage };
  }
  if (!value || typeof value !== "object") {
    return { envelope: null, error: handoffRecoveryMessage };
  }
  const candidate = value as Record<string, unknown>;
  if (
    typeof candidate.token !== "string"
    || !/^[A-Za-z0-9_-]{32,48000}$/.test(candidate.token)
    || typeof candidate.expiresAt !== "number"
    || !Number.isFinite(candidate.expiresAt)
    || typeof candidate.path !== "string"
    || !candidate.path.startsWith("/")
    || candidate.path.startsWith("//")
  ) {
    return { envelope: null, error: handoffRecoveryMessage };
  }
  if (candidate.expiresAt <= now) {
    return {
      envelope: null,
      error: "Your secure sign-in handoff expired. The in-progress booking was not saved as an account draft. Re-enter the details, or open Account to resume a previously saved draft.",
    };
  }
  return {
    envelope: {
      token: candidate.token,
      expiresAt: candidate.expiresAt,
      path: candidate.path,
    },
    error: null,
  };
}

export function shouldLoadOwnedPujaDraft(
  ownerId: string | null, draftId: string | null, loadedKey: string | null,
) {
  return Boolean(ownerId && draftId && loadedKey !== `${ownerId}:${draftId}`);
}

export type PujaDraftLoadState =
  | "not-requested"
  | "sign-in-required"
  | "checking-owner"
  | "loading"
  | "failed"
  | "loaded";

export function getPujaDraftLoadState(
  ownerId: string | null,
  isSignedIn: boolean,
  draftId: string | null,
  loadedKey: string | null,
  error: string,
): PujaDraftLoadState {
  if (!draftId) return "not-requested";
  if (!isSignedIn) return "sign-in-required";
  if (error) return "failed";
  if (!ownerId) return "checking-owner";
  return loadedKey === `${ownerId}:${draftId}` ? "loaded" : "loading";
}

function readEnvelope(): EnvelopeReadResult {
  try {
    const result = parsePujaAuthHandoffEnvelope(sessionStorage.getItem(STORAGE_KEY));
    if (result.error) sessionStorage.removeItem(STORAGE_KEY);
    return result;
  } catch {
    return {
      envelope: null,
      error: "Your browser could not restore the secure sign-in handoff. The in-progress booking was not saved as an account draft. Re-enter the details, or open Account to resume a previously saved draft.",
    };
  }
}

function removeEnvelope() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // A browser that blocks storage must not prevent the user from continuing.
  }
}

async function handoffRequest(path: string, body: unknown) {
  const response = await fetch(`/api/puja-auth-handoff${path}`, {
    method: "POST", credentials: "same-origin",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Secure sign-in handoff is unavailable.");
  return result;
}

export function usePujaAuthHandoff(
  snapshot: PujaEditorSnapshot,
  restore: (value: PujaEditorSnapshot) => void,
  ownerId: string | null,
  authReady: boolean | null | undefined,
  hasRequestedDraft: boolean,
) {
  const [error, setError] = useState("");
  const [active, setActive] = useState(false);
  const [restoring, setRestoring] = useState(() => typeof window !== "undefined");
  const latest = useRef(snapshot);
  const restoreRef = useRef(restore);
  latest.current = snapshot;
  restoreRef.current = restore;
  const hydrated = useRef(false);
  const identity = useRef<string | null>(ownerId);
  const generation = useRef(0);
  const path = typeof window === "undefined" ? "" : window.location.pathname;
  const signature = JSON.stringify(snapshot);

  const clear = () => {
    generation.current++;
    removeEnvelope();
    setActive(false);
  };
  const checkpoint = async () => {
    const version = ++generation.current;
    const value = await handoffRequest("", { snapshot: latest.current });
    if (version !== generation.current) return;
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...value, path }));
    setActive(true);
    setError("");
  };

  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    const initial = !hydrated.current;
    if (identity.current && identity.current !== ownerId) {
      clear();
      identity.current = ownerId;
      setRestoring(false);
      return;
    }
    identity.current = ownerId;
    // An explicit owned-draft URL is authoritative, not an older guest checkpoint.
    if (hasRequestedDraft) {
      clear();
      hydrated.current = true;
      setError("");
      setRestoring(false);
      return;
    }
    const { envelope, error: envelopeError } = readEnvelope();
    if (envelopeError) {
      hydrated.current = true;
      setError(envelopeError);
      setRestoring(false);
      return;
    }
    if (!envelope || envelope.path !== path || hasRequestedDraft) {
      hydrated.current = true;
      setRestoring(false);
      return;
    }
    setRestoring(true);
    void handoffRequest("/restore", { token: envelope.token }).then(value => {
      if (cancelled) return;
      if (value.snapshot.deitySlug !== latest.current.deitySlug) throw new Error("This temporary draft belongs to another deity.");
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
        token: value.token, expiresAt: value.expiresAt, path,
      }));
      if (initial) restoreRef.current(value.snapshot);
      hydrated.current = true;
      setActive(true);
      setError("");
    }).catch(cause => {
      if (!cancelled) {
        clear();
        const message = cause instanceof Error && cause.message !== "Failed to fetch"
          ? cause.message
          : handoffRecoveryMessage;
        setError(/not saved as an account draft/i.test(message)
          ? message
          : `${message} ${handoffRecoveryMessage}`);
      }
    }).finally(() => { if (!cancelled) setRestoring(false); });
    return () => { cancelled = true; };
  }, [authReady, ownerId, path, hasRequestedDraft]);

  useEffect(() => {
    if (!active || restoring) return;
    const timer = window.setTimeout(() => {
      void checkpoint().catch(cause => setError(cause instanceof Error ? cause.message : "Secure handoff update failed."));
    }, 300);
    return () => window.clearTimeout(timer);
  }, [active, restoring, signature, ownerId]);

  return { prepare: checkpoint, clear, error, restoring };
}
