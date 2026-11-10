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

export function shouldLoadOwnedPujaDraft(
  ownerId: string | null, draftId: string | null, loadedKey: string | null,
) {
  return Boolean(ownerId && draftId && loadedKey !== `${ownerId}:${draftId}`);
}

function readEnvelope(): Envelope | null {
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (typeof value.token !== "string" || value.expiresAt <= Date.now()) {
      sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return value;
  } catch {
    sessionStorage.removeItem(STORAGE_KEY);
    return null;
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
    sessionStorage.removeItem(STORAGE_KEY);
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
    let envelope: Envelope | null;
    try { envelope = readEnvelope(); } catch {
      setError("Your browser cannot retain the secure sign-in handoff. Keep this page open.");
      setRestoring(false);
      return;
    }
    // An explicit owned-draft URL is authoritative, not an older guest checkpoint.
    if (!envelope || envelope.path !== path || hasRequestedDraft) {
      hydrated.current = true;
      if (hasRequestedDraft && envelope?.path === path) clear();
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
    }).catch(cause => {
      if (!cancelled) {
        clear();
        setError(cause instanceof Error ? cause.message : "Your sign-in handoff could not be restored.");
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
