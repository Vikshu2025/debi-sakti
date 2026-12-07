import { useState, type FormEvent } from "react";
import { Link } from "wouter";
import type { PujaDeliveryAddress } from "@workspace/api-client-react";
import "./puja-checkout-delivery-address.css";

type AddressField = keyof PujaDeliveryAddress;
type FieldErrors = Partial<Record<AddressField, string>>;

const fieldDefinitions: Array<{
  key: AddressField;
  label: string;
  maxLength: number;
  autoComplete?: string;
  type?: "text" | "tel";
  inputMode?: "text" | "tel" | "numeric";
  optional?: boolean;
  multiline?: boolean;
}> = [
  { key: "recipientName", label: "Recipient name", maxLength: 120, autoComplete: "name" },
  { key: "mobile", label: "Contact mobile number", maxLength: 24, autoComplete: "tel", type: "tel", inputMode: "tel" },
  { key: "houseNumber", label: "Flat/house number", maxLength: 100, autoComplete: "address-line1" },
  { key: "streetAddress", label: "Street address", maxLength: 160, autoComplete: "address-line2" },
  { key: "locality", label: "Locality/area", maxLength: 120, autoComplete: "address-level3" },
  { key: "landmark", label: "Landmark (optional)", maxLength: 120, optional: true },
  { key: "city", label: "City", maxLength: 100, autoComplete: "address-level2" },
  { key: "state", label: "State", maxLength: 100, autoComplete: "address-level1" },
  { key: "pinCode", label: "PIN code", maxLength: 6, autoComplete: "postal-code", inputMode: "numeric" },
  { key: "instructions", label: "Additional delivery instructions (optional)", maxLength: 500, optional: true, multiline: true },
];

export function createEmptyPujaDeliveryAddress(): PujaDeliveryAddress {
  return {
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
}

export function validatePujaDeliveryAddress(address: PujaDeliveryAddress): FieldErrors {
  const errors: FieldErrors = {};
  if (!address.recipientName.trim()) errors.recipientName = "Enter the recipient name.";
  const mobileDigits = address.mobile.replace(/\D/g, "").length;
  if (!/^\+?[0-9][0-9\s().-]{6,19}$/.test(address.mobile.trim())
    || mobileDigits < 8
    || mobileDigits > 15) {
    errors.mobile = "Enter a valid mobile number with 8 to 15 digits.";
  }
  if (!address.houseNumber.trim()) errors.houseNumber = "Enter a flat or house number.";
  if (!address.streetAddress.trim()) errors.streetAddress = "Enter a street address.";
  if (!address.locality.trim()) errors.locality = "Enter a locality or area.";
  if (!address.city.trim()) errors.city = "Enter a city.";
  if (!address.state.trim()) errors.state = "Enter a state.";
  if (!/^\d{6}$/.test(address.pinCode.trim())) errors.pinCode = "Enter a valid 6-digit PIN code.";
  return errors;
}

export function PujaCheckoutDeliveryAddressForm({
  initialAddress,
  onContinue,
  onCancel,
  continueLabel = "Continue",
}: {
  initialAddress?: PujaDeliveryAddress;
  onContinue: (address: PujaDeliveryAddress) => void | Promise<void>;
  onCancel: () => void;
  continueLabel?: string;
}) {
  const [address, setAddress] = useState<PujaDeliveryAddress>(
    () => initialAddress ? { ...createEmptyPujaDeliveryAddress(), ...initialAddress } : createEmptyPujaDeliveryAddress(),
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [attempted, setAttempted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const updateField = (field: AddressField, value: string) => {
    setAddress(current => ({ ...current, [field]: value }));
    setErrors(current => ({ ...current, [field]: undefined }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAttempted(true);
    setSubmitError("");
    const nextErrors = validatePujaDeliveryAddress(address);
    setErrors(nextErrors);
    const firstInvalid = fieldDefinitions.find(field => nextErrors[field.key]);
    if (firstInvalid) {
      document.getElementById(`puja-checkout-delivery-${firstInvalid.key}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      await onContinue({
        countryCode: "IN",
        recipientName: address.recipientName.trim(),
        mobile: address.mobile.trim(),
        houseNumber: address.houseNumber.trim(),
        streetAddress: address.streetAddress.trim(),
        locality: address.locality.trim(),
        landmark: (address.landmark ?? "").trim(),
        city: address.city.trim(),
        state: address.state.trim(),
        pinCode: address.pinCode.trim(),
        instructions: (address.instructions ?? "").trim(),
      });
    } catch {
      setSubmitError("Delivery details could not be saved. Please try again; no payment or fulfilment action was started.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="puja-checkout-address"
      noValidate
      onSubmit={event => { void submit(event); }}
      data-testid="puja-checkout-delivery-address-form"
    >
      <p className="puja-checkout-address__required-note">Fields marked * are required.</p>
      {attempted && Object.values(errors).some(Boolean) && (
        <p className="puja-checkout-address__alert" role="alert">
          Complete the required address fields and correct the highlighted entries before continuing.
        </p>
      )}
      {submitError && <p className="puja-checkout-address__alert" role="alert">{submitError}</p>}
      <div className="puja-checkout-address__fields">
        {fieldDefinitions.map(field => {
          const id = `puja-checkout-delivery-${field.key}`;
          const error = errors[field.key];
          const errorId = `${id}-error`;
          const label = (
            <span>
              {field.label}
              {!field.optional && <strong aria-hidden="true"> *</strong>}
            </span>
          );
          return (
            <label
              className={`puja-checkout-address__field${field.multiline ? " puja-checkout-address__field--wide" : ""}`}
              key={field.key}
              htmlFor={id}
            >
              {label}
              {field.multiline ? (
                <textarea
                  id={id}
                  value={address[field.key] ?? ""}
                  maxLength={field.maxLength}
                  autoComplete={field.autoComplete}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? errorId : undefined}
                  onChange={event => updateField(field.key, event.currentTarget.value)}
                  rows={3}
                />
              ) : (
                <input
                  id={id}
                  type={field.type ?? "text"}
                  inputMode={field.inputMode}
                  value={address[field.key] ?? ""}
                  maxLength={field.maxLength}
                  autoComplete={field.autoComplete}
                  required={!field.optional}
                  aria-required={!field.optional}
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? errorId : undefined}
                  onChange={event => updateField(field.key, event.currentTarget.value)}
                />
              )}
              {error && <small id={errorId} className="puja-checkout-address__field-error">{error}</small>}
            </label>
          );
        })}
      </div>
      <div className="puja-checkout-address__actions">
        <button type="button" className="btn btn-outline" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="submit" className="btn" disabled={busy}>
          {busy ? "Checking…" : continueLabel}
        </button>
      </div>
    </form>
  );
}

/** Development-only form preview; never sends or persists the entered test values. */
export function PujaDeliveryAddressPreviewPage() {
  const [feedback, setFeedback] = useState("");
  return (
    <main className="puja-delivery-address-preview">
      <section className="puja-delivery-address-preview__intro">
        <span className="eyebrow">Development preview · synthetic fixture</span>
        <h1 className="serif">Delivery Destination Details</h1>
        <p>
          This checkout-only form is shown for a synthetic eligible-booking fixture.
          It does not submit a booking, start payment, or initiate fulfilment.
        </p>
      </section>
      <div className="puja-delivery-address-preview__notice" role="note">
        Use synthetic values only. This preview validates in this tab and does not send or save any address.
        No delivery fee is calculated.
      </div>
      <PujaCheckoutDeliveryAddressForm
        onContinue={() => setFeedback(
          "Preview validation passed. The synthetic values stayed in this tab only; nothing was sent or saved.",
        )}
        onCancel={() => {
          setFeedback("");
          window.location.assign("/");
        }}
      />
      {feedback && <p className="puja-delivery-address-preview__feedback" role="status">{feedback}</p>}
      <Link className="puja-delivery-address-preview__back" href="/">Return to the public site</Link>
    </main>
  );
}
