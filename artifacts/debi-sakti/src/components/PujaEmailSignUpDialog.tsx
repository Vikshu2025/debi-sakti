import { useState, type FormEvent } from "react";
import { useSignUp } from "@clerk/react/legacy";
import {
  beginPujaEmailSignUp,
  finishPujaEmailSignUp,
  pujaEmailSignUpErrorMessage,
} from "./puja-email-signup";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "./ui/dialog";

type PujaEmailSignUpDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function PujaEmailSignUpDialog({
  open,
  onOpenChange,
}: PujaEmailSignUpDialogProps) {
  const { isLoaded, signUp, setActive } = useSignUp();
  const [stage, setStage] = useState<"email" | "verification">("email");
  const [emailAddress, setEmailAddress] = useState("");
  const [password, setPassword] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const changeOpenState = (nextOpen: boolean) => {
    if (!nextOpen && submitting) return;
    if (!nextOpen) {
      setPassword("");
      setVerificationCode("");
      setError("");
      setNotice("");
      setStage("email");
    }
    onOpenChange(nextOpen);
  };

  const closeAfterSuccess = () => {
    setPassword("");
    setVerificationCode("");
    setError("");
    setNotice("");
    setStage("email");
    onOpenChange(false);
  };

  const handleCreateAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!isLoaded || !signUp || !setActive) {
      setError("Account sign-up is still loading. Please try again.");
      return;
    }

    setSubmitting(true);
    try {
      const outcome = await beginPujaEmailSignUp(signUp, emailAddress, password);
      setPassword("");
      if (outcome.kind === "verification-required") {
        setEmailAddress(outcome.emailAddress);
        setStage("verification");
        setNotice("Enter the verification code sent to this email address.");
        return;
      }
      await setActive({ session: outcome.sessionId });
      closeAfterSuccess();
    } catch (cause) {
      setError(pujaEmailSignUpErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyEmail = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!isLoaded || !signUp || !setActive) {
      setError("Email verification is still loading. Please try again.");
      return;
    }

    setSubmitting(true);
    try {
      const sessionId = await finishPujaEmailSignUp(signUp, verificationCode);
      await setActive({ session: sessionId });
      closeAfterSuccess();
    } catch (cause) {
      setError(pujaEmailSignUpErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  };

  const resendEmailCode = async () => {
    setError("");
    setNotice("");
    if (!isLoaded || !signUp) {
      setError("Email verification is still loading. Please try again.");
      return;
    }

    setSubmitting(true);
    try {
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      setNotice("A new verification code was requested for this email address.");
    } catch (cause) {
      setError(pujaEmailSignUpErrorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={changeOpenState}>
      <DialogContent
        className="puja-email-signup"
        data-testid="puja-email-signup-dialog"
      >
        <div className="puja-email-signup__header">
          <DialogTitle>Create your DEBI SAKTI account</DialogTitle>
          <DialogDescription>
            Verify your email to save this puja draft. This flow does not use a
            mobile number or SMS.
          </DialogDescription>
        </div>

        {stage === "email" ? (
          <form
            className="puja-email-signup__form"
            onSubmit={event => void handleCreateAccount(event)}
          >
            <label className="puja-email-signup__field">
              <span>Email address</span>
              <input
                className="field"
                type="email"
                autoComplete="email"
                autoFocus
                required
                value={emailAddress}
                onChange={event => setEmailAddress(event.target.value)}
                data-testid="puja-email-signup-email"
              />
            </label>
            <label className="puja-email-signup__field">
              <span>Password</span>
              <input
                className="field"
                type="password"
                autoComplete="new-password"
                required
                value={password}
                onChange={event => setPassword(event.target.value)}
                data-testid="puja-email-signup-password"
              />
            </label>
            <div className="puja-email-signup__actions">
              <button
                className="btn"
                type="submit"
                disabled={!isLoaded || submitting}
                data-testid="puja-email-signup-send-code"
              >
                {submitting ? "Sending verification code…" : "Continue with email"}
              </button>
              <button
                className="btn btn-outline"
                type="button"
                disabled={submitting}
                onClick={() => changeOpenState(false)}
                data-testid="puja-email-signup-cancel"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <form
            className="puja-email-signup__form"
            onSubmit={event => void handleVerifyEmail(event)}
          >
            <p className="puja-email-signup__address">{emailAddress}</p>
            <label className="puja-email-signup__field">
              <span>Email verification code</span>
              <input
                className="field"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                required
                value={verificationCode}
                onChange={event => setVerificationCode(event.target.value)}
                data-testid="puja-email-signup-code"
              />
            </label>
            <div className="puja-email-signup__actions">
              <button
                className="btn"
                type="submit"
                disabled={!isLoaded || submitting}
                data-testid="puja-email-signup-verify"
              >
                {submitting ? "Verifying…" : "Verify email and continue"}
              </button>
              <button
                className="btn btn-outline"
                type="button"
                disabled={submitting}
                onClick={() => void resendEmailCode()}
                data-testid="puja-email-signup-resend"
              >
                Resend code
              </button>
              <button
                className="btn-quiet"
                type="button"
                disabled={submitting}
                onClick={() => {
                  setStage("email");
                  setVerificationCode("");
                  setError("");
                  setNotice("");
                }}
              >
                Change email address
              </button>
            </div>
          </form>
        )}

        {notice && (
          <p
            className="puja-email-signup__notice"
            role="status"
            aria-live="polite"
            data-testid="puja-email-signup-status"
          >
            {notice}
          </p>
        )}
        {error && (
          <p
            className="puja-email-signup__error"
            role="alert"
            aria-live="assertive"
            data-testid="puja-email-signup-error"
          >
            {error}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
