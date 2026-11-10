export type PujaEmailSignUpAttempt = {
  status: string | null;
  createdSessionId: string | null;
  missingFields?: string[];
  verifications: {
    emailAddress: { status: string | null };
  };
  prepareEmailAddressVerification: (params: {
    strategy: "email_code";
  }) => Promise<PujaEmailSignUpAttempt>;
  attemptEmailAddressVerification: (params: {
    code: string;
  }) => Promise<PujaEmailSignUpAttempt>;
};

export type PujaEmailSignUpClient = {
  create: (params: {
    emailAddress: string;
    password: string;
  }) => Promise<PujaEmailSignUpAttempt>;
};

export type PujaEmailSignUpStartResult =
  | { kind: "verification-required"; emailAddress: string }
  | { kind: "complete"; sessionId: string };

const emailVerificationRequiredMessage =
  "Email verification is required to create an account. No mobile or SMS verification was used.";

export async function beginPujaEmailSignUp(
  signUp: PujaEmailSignUpClient,
  emailAddress: string,
  password: string,
): Promise<PujaEmailSignUpStartResult> {
  const normalizedEmail = emailAddress.trim();
  if (!normalizedEmail || !password) {
    throw new Error("Enter an email address and password to continue.");
  }

  const attempt = await signUp.create({
    emailAddress: normalizedEmail,
    password,
  });

  if (attempt.missingFields?.includes("phone_number")) {
    throw new Error(
      "Clerk currently requires a mobile number for sign-up. Email-only activation cannot proceed with this configuration; no SMS was requested.",
    );
  }

  if (attempt.verifications.emailAddress.status === "verified") {
    if (attempt.status === "complete" && attempt.createdSessionId) {
      return { kind: "complete", sessionId: attempt.createdSessionId };
    }
    throw new Error(
      "Email is verified, but the account still requires another setup step. No session was activated.",
    );
  }

  await attempt.prepareEmailAddressVerification({ strategy: "email_code" });
  return { kind: "verification-required", emailAddress: normalizedEmail };
}

export async function finishPujaEmailSignUp(
  signUp: Pick<PujaEmailSignUpAttempt, "attemptEmailAddressVerification">,
  code: string,
): Promise<string> {
  const normalizedCode = code.trim();
  if (!normalizedCode) throw new Error("Enter the verification code from your email.");

  const attempt = await signUp.attemptEmailAddressVerification({
    code: normalizedCode,
  });
  if (attempt.verifications.emailAddress.status !== "verified") {
    throw new Error(emailVerificationRequiredMessage);
  }
  if (attempt.status !== "complete" || !attempt.createdSessionId) {
    throw new Error(
      "Email was verified, but the account could not be activated. No session was started.",
    );
  }
  return attempt.createdSessionId;
}

export function pujaEmailSignUpErrorMessage(error: unknown): string {
  if (error && typeof error === "object") {
    const candidate = error as {
      errors?: Array<{ longMessage?: unknown; message?: unknown }>;
      message?: unknown;
    };
    const clerkError = Array.isArray(candidate.errors) ? candidate.errors.find(
      item => typeof item.longMessage === "string" || typeof item.message === "string",
    ) : undefined;
    if (typeof clerkError?.longMessage === "string") return clerkError.longMessage;
    if (typeof clerkError?.message === "string") return clerkError.message;
    if (typeof candidate.message === "string" && candidate.message.trim()) {
      return candidate.message;
    }
  }
  return "Email sign-up could not be completed. Check your details and try again.";
}
