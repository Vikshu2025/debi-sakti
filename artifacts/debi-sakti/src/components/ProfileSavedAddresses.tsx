import { useCallback, useEffect, useState, type FormEvent } from "react";
import { SignInButton, useAuth } from "@clerk/react";
import type { ProfileSavedAddress, ProfileSavedAddressInput } from "@workspace/api-client-react";
import "./profile-saved-addresses.css";

type AddressFormState = {
  label: string;
  isPreferred: boolean;
  countryCode: "IN";
  recipientName: string;
  mobile: string;
  houseNumber: string;
  streetAddress: string;
  locality: string;
  landmark: string;
  city: string;
  state: string;
  pinCode: string;
  instructions: string;
};

const emptyForm: AddressFormState = {
  label: "",
  isPreferred: false,
  countryCode: "IN",
  recipientName: "",
  mobile: "",
  houseNumber: "",
  streetAddress: "",
  locality: "",
  landmark: "",
  city: "",
  state: "",
  pinCode: "",
  instructions: "",
};

function formFromAddress(address: ProfileSavedAddress): AddressFormState {
  return {
    label: address.label,
    isPreferred: address.isPreferred,
    countryCode: address.address.countryCode,
    recipientName: address.address.recipientName,
    mobile: address.address.mobile,
    houseNumber: address.address.houseNumber,
    streetAddress: address.address.streetAddress,
    locality: address.address.locality,
    landmark: address.address.landmark ?? "",
    city: address.address.city,
    state: address.address.state,
    pinCode: address.address.pinCode,
    instructions: address.address.instructions ?? "",
  };
}

function inputFromForm(form: AddressFormState): ProfileSavedAddressInput {
  return {
    label: form.label.trim(),
    isPreferred: form.isPreferred,
    address: {
      countryCode: "IN",
      recipientName: form.recipientName.trim(),
      mobile: form.mobile.trim(),
      houseNumber: form.houseNumber.trim(),
      streetAddress: form.streetAddress.trim(),
      locality: form.locality.trim(),
      landmark: form.landmark.trim(),
      city: form.city.trim(),
      state: form.state.trim(),
      pinCode: form.pinCode.trim(),
      instructions: form.instructions.trim(),
    },
  };
}

function formatAddress(address: ProfileSavedAddress["address"]) {
  return [
    address.recipientName,
    address.mobile,
    address.houseNumber,
    address.streetAddress,
    address.locality,
    address.landmark,
    [address.city, address.state, address.pinCode].filter(Boolean).join(", "),
  ].filter(Boolean);
}

function responseMessage(body: unknown, fallback: string) {
  if (body && typeof body === "object" && "message" in body
    && typeof body.message === "string") return body.message;
  return fallback;
}

function AddressForm({
  initial,
  busy,
  error,
  onCancel,
  onSave,
}: {
  initial: AddressFormState;
  busy: boolean;
  error: string;
  onCancel: () => void;
  onSave: (value: AddressFormState) => void;
}) {
  const [form, setForm] = useState(initial);
  const set = (key: keyof AddressFormState, value: string) =>
    setForm(current => ({ ...current, [key]: value }));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSave(form);
  };

  return (
    <form className="profile-address-form" onSubmit={submit} aria-label="Saved address details">
      <label className="profile-address-form__label">
        Address label
        <input
          value={form.label}
          onChange={event => set("label", event.target.value)}
          maxLength={40}
          autoComplete="off"
          required
        />
      </label>
      <label className="profile-address-preferred">
        <input
          type="checkbox"
          checked={form.isPreferred}
          onChange={event => setForm(current => ({ ...current, isPreferred: event.target.checked }))}
        />
        <span><strong>Mark as Preferred Address</strong><small>Only one address can be Preferred. It may be suggested at checkout, but is never selected or confirmed automatically.</small></span>
      </label>
      <div className="profile-address-form__grid">
        <label>Recipient name<input value={form.recipientName} onChange={event => set("recipientName", event.target.value)} autoComplete="name" maxLength={120} required /></label>
        <label>Contact mobile number<input value={form.mobile} onChange={event => set("mobile", event.target.value)} autoComplete="tel" inputMode="tel" maxLength={24} required /></label>
        <label>Flat/house number<input value={form.houseNumber} onChange={event => set("houseNumber", event.target.value)} autoComplete="address-line1" maxLength={100} required /></label>
        <label>Street address<input value={form.streetAddress} onChange={event => set("streetAddress", event.target.value)} autoComplete="address-line2" maxLength={160} required /></label>
        <label>Locality/area<input value={form.locality} onChange={event => set("locality", event.target.value)} autoComplete="address-level3" maxLength={120} required /></label>
        <label>Landmark <span>(optional)</span><input value={form.landmark} onChange={event => set("landmark", event.target.value)} maxLength={120} /></label>
        <label>City<input value={form.city} onChange={event => set("city", event.target.value)} autoComplete="address-level2" maxLength={100} required /></label>
        <label>State<input value={form.state} onChange={event => set("state", event.target.value)} autoComplete="address-level1" maxLength={100} required /></label>
        <label>PIN code<input value={form.pinCode} onChange={event => set("pinCode", event.target.value)} autoComplete="postal-code" inputMode="numeric" maxLength={6} pattern="[1-9][0-9]{5}" required /></label>
      </div>
      <label className="profile-address-form__label">
        Additional instructions <span>(optional)</span>
        <textarea value={form.instructions} onChange={event => set("instructions", event.target.value)} maxLength={500} rows={3} />
      </label>
      {error && <p className="profile-address-message profile-address-message--error" role="alert">{error}</p>}
      <div className="profile-address-form__actions">
        <button type="button" className="btn btn-outline" onClick={onCancel} disabled={busy}>Cancel</button>
        <button type="submit" className="btn" disabled={busy}>{busy ? "Saving…" : "Save address"}</button>
      </div>
    </form>
  );
}

export default function ProfileSavedAddresses() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const [addresses, setAddresses] = useState<ProfileSavedAddress[]>([]);
  const [loadedOwnerId, setLoadedOwnerId] = useState<string | null>(null);
  const [state, setState] = useState<"loading" | "signed-out" | "ready" | "disabled" | "unverified" | "error">("loading");
  const [editing, setEditing] = useState<ProfileSavedAddress | null | "new">(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);

  const reload = useCallback(() => setRefreshVersion(current => current + 1), []);

  useEffect(() => {
    setAddresses([]);
    setLoadedOwnerId(null);
    setEditing(null);
    setError("");
    setNotice("");
    if (!isLoaded) {
      setState("loading");
      return;
    }
    if (!isSignedIn || !userId) {
      setState("signed-out");
      return;
    }
    const controller = new AbortController();
    setState("loading");
    void fetch("/api/profile/addresses", {
      credentials: "same-origin",
      cache: "no-store",
      signal: controller.signal,
    }).then(async response => {
      const body: unknown = await response.json().catch(() => ({}));
      if (!response.ok) {
        const code = body && typeof body === "object" && "code" in body ? body.code : undefined;
        const failure = Object.assign(new Error(responseMessage(body, "Saved addresses could not be loaded.")), {
          status: response.status,
          code,
        });
        throw failure;
      }
      if (!body || typeof body !== "object" || !Array.isArray((body as { addresses?: unknown }).addresses)) {
        throw new Error("Saved addresses could not be loaded.");
      }
      setAddresses((body as { addresses: ProfileSavedAddress[] }).addresses);
      setLoadedOwnerId(userId);
      setState("ready");
    }).catch(loadError => {
      if (controller.signal.aborted) return;
      const status = Number((loadError as { status?: number })?.status);
      const code = (loadError as { code?: unknown })?.code;
      setAddresses([]);
      setState(code === "PROFILE_ADDRESS_STORAGE_DISABLED" ? "disabled" : status === 403 ? "unverified" : "error");
      if (code !== "PROFILE_ADDRESS_STORAGE_DISABLED" && status !== 403) {
        setError(loadError instanceof Error ? loadError.message : "Saved addresses could not be loaded.");
      }
    });
    return () => controller.abort();
  }, [isLoaded, isSignedIn, userId, refreshVersion]);

  const save = async (form: AddressFormState) => {
    if (editing === null || editing === undefined) return;
    setBusy(true);
    setError("");
    setNotice("");
    const isEdit = editing !== "new";
    try {
      const response = await fetch(isEdit
        ? `/api/profile/addresses/${encodeURIComponent(editing.id)}`
        : "/api/profile/addresses", {
        method: isEdit ? "PATCH" : "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inputFromForm(form)),
      });
      const body: unknown = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(responseMessage(body, "The address could not be saved."));
      const saved = (body as { address: ProfileSavedAddress }).address;
      setAddresses(current => isEdit
        ? current.map(address => address.id === saved.id ? saved : address)
        : [saved, ...current]);
      setEditing(null);
      setNotice(isEdit ? "Saved address updated." : "Saved address added.");
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "The address could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (address: ProfileSavedAddress) => {
    if (!window.confirm(`Permanently delete the saved address “${address.label}”?`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/profile/addresses/${encodeURIComponent(address.id)}`, {
        method: "DELETE",
        credentials: "same-origin",
        headers: { "X-Confirm-Delete": "true" },
      });
      const body: unknown = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(responseMessage(body, "The address could not be deleted."));
      setAddresses(current => current.filter(item => item.id !== address.id));
      setNotice("Saved address deleted.");
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "The address could not be deleted.");
    } finally {
      setBusy(false);
    }
  };
  const visibleState = state === "ready" && loadedOwnerId !== userId ? "loading" : state;

  return (
    <section className="profile-addresses pp-card" aria-labelledby="profile-addresses-title" data-testid="profile-saved-addresses">
      <div className="profile-addresses__heading">
        <div>
          <p className="event-label">Optional · Profile only</p>
          <h2 id="profile-addresses-title">Saved Addresses</h2>
          <p>Manage reusable addresses for your account. If delivery-address checkout is enabled, you can choose one for a specific Puja and confirm it there. Saved addresses are not included in drafts or Review.</p>
        </div>
        {visibleState === "ready" && editing === null && (
          <button type="button" className="btn" onClick={() => { setError(""); setEditing("new"); }}>Add address</button>
        )}
      </div>
      {visibleState === "loading" && <p role="status">Checking saved-address storage…</p>}
      {visibleState === "signed-out" && (
        <div className="profile-addresses__state">
          <p>Sign in with a verified email to manage saved addresses.</p>
          <SignInButton mode="modal"><button type="button" className="btn btn-outline">Sign in</button></SignInButton>
        </div>
      )}
      {visibleState === "disabled" && (
        <p className="profile-address-message" role="status">
          Saved-address storage is disabled in this development preview. No address can be saved or retrieved.
        </p>
      )}
      {visibleState === "unverified" && (
        <p className="profile-address-message" role="status">
          Verify an email address on your account before managing saved addresses.
        </p>
      )}
      {visibleState === "error" && (
        <div className="profile-addresses__state">
          {error && <p className="profile-address-message profile-address-message--error" role="alert">{error}</p>}
          <button type="button" className="btn btn-outline" onClick={reload}>Try again</button>
        </div>
      )}
      {visibleState === "ready" && (
        <>
          {notice && <p className="profile-address-message" role="status">{notice}</p>}
          {error && !editing && <p className="profile-address-message profile-address-message--error" role="alert">{error}</p>}
          {editing !== null ? (
            <AddressForm
              key={editing === "new" ? "new" : editing.id}
              initial={editing === "new" ? emptyForm : formFromAddress(editing)}
              busy={busy}
              error={error}
              onCancel={() => { setEditing(null); setError(""); }}
              onSave={value => void save(value)}
            />
          ) : addresses.length ? (
            <div className="profile-addresses__list">
              {addresses.map(address => (
                <article className="profile-addresses__item" key={address.id} data-testid="profile-saved-address">
                  <div>
                    <h3>{address.label}{address.isPreferred && <span className="profile-address-preferred-badge">Preferred</span>}</h3>
                    <address>{formatAddress(address.address).map((line, index) => <span key={`${address.id}-${index}`}>{line}</span>)}</address>
                    {address.address.instructions && <p className="profile-addresses__instructions">Instructions: {address.address.instructions}</p>}
                  </div>
                  <div className="profile-addresses__item-actions">
                    <button type="button" className="btn btn-outline" disabled={busy} onClick={() => { setError(""); setEditing(address); }}>Edit</button>
                    <button type="button" className="btn btn-outline" disabled={busy} onClick={() => void remove(address)}>Delete</button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="profile-addresses__state">
              <p>No saved addresses yet.</p>
              <button type="button" className="btn btn-outline" onClick={() => { setError(""); setEditing("new"); }}>Add your first address</button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
