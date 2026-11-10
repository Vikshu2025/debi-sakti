import assert from "node:assert/strict";
import test from "node:test";
import {
  beginPujaEmailSignUp,
  finishPujaEmailSignUp,
  pujaEmailSignUpErrorMessage,
  type PujaEmailSignUpAttempt,
} from "./puja-email-signup";

function makeAttempt(overrides: Partial<PujaEmailSignUpAttempt> = {}): PujaEmailSignUpAttempt {
  return {
    status: "missing_requirements",
    createdSessionId: null,
    verifications: { emailAddress: { status: "unverified" } },
    prepareEmailAddressVerification: async () => makeAttempt(),
    attemptEmailAddressVerification: async () => makeAttempt(),
    ...overrides,
  };
}

test("Save Draft sign-up sends only email and explicitly requests an email code", async () => {
  let createParams: Record<string, unknown> | undefined;
  let preparedStrategy: string | undefined;
  const start = await beginPujaEmailSignUp({
    create: async params => {
      createParams = params;
      return makeAttempt({
        prepareEmailAddressVerification: async params => {
          preparedStrategy = params.strategy;
          return makeAttempt();
        },
      });
    },
  }, "  devotee@example.test ", "example-password");

  assert.deepEqual(createParams, {
    emailAddress: "devotee@example.test",
    password: "example-password",
  });
  assert.equal("phoneNumber" in (createParams ?? {}), false);
  assert.equal(preparedStrategy, "email_code");
  assert.deepEqual(start, {
    kind: "verification-required",
    emailAddress: "devotee@example.test",
  });
});

test("email verification must complete before an active Clerk session is returned", async () => {
  let receivedCode = "";
  const sessionId = await finishPujaEmailSignUp({
    attemptEmailAddressVerification: async params => {
      receivedCode = params.code;
      return makeAttempt({
        status: "complete",
        createdSessionId: "verified-session",
        verifications: { emailAddress: { status: "verified" } },
      });
    },
  }, "  123456 ");

  assert.equal(receivedCode, "123456");
  assert.equal(sessionId, "verified-session");
});

test("unverified or incomplete email attempts cannot activate a session", async () => {
  await assert.rejects(
    finishPujaEmailSignUp({
      attemptEmailAddressVerification: async () => makeAttempt({
        status: "complete",
        createdSessionId: "unverified-session",
      }),
    }, "123456"),
    /Email verification is required/,
  );

  await assert.rejects(
    finishPujaEmailSignUp({
      attemptEmailAddressVerification: async () => makeAttempt({
        status: "missing_requirements",
        createdSessionId: null,
        verifications: { emailAddress: { status: "verified" } },
      }),
    }, "123456"),
    /account could not be activated/,
  );
});

test("a Clerk-required phone field stops email-only sign-up without requesting SMS", async () => {
  let verificationRequested = false;
  await assert.rejects(
    beginPujaEmailSignUp({
      create: async () => makeAttempt({
        missingFields: ["phone_number"],
        prepareEmailAddressVerification: async () => {
          verificationRequested = true;
          return makeAttempt();
        },
      }),
    }, "devotee@example.test", "example-password"),
    /Email-only activation cannot proceed.*no SMS was requested/,
  );
  assert.equal(verificationRequested, false);
});

test("Clerk verification failures are shown as readable user-facing messages", () => {
  assert.equal(
    pujaEmailSignUpErrorMessage({
      errors: [{ longMessage: "The verification code is incorrect." }],
    }),
    "The verification code is incorrect.",
  );
  assert.match(
    pujaEmailSignUpErrorMessage(new Error("Network unavailable")),
    /Network unavailable/,
  );
});
