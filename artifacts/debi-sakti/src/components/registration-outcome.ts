export type RegistrationOutcome =
  | { kind: 'persisted'; reference: string }
  | { kind: 'accepted'; message: string }
  | { kind: 'uncertain' };

// A local button click, accepted message, empty response, or network error is
// never a confirmation. Only the server's persistence receipt is accepted.
export function registrationOutcome(result: unknown): RegistrationOutcome {
  if (result && typeof result === 'object') {
    const value = result as Record<string, unknown>;
    if (value.status === 'persisted' && typeof value.reference === 'string' &&
        /^DS26-[A-Za-z0-9_-]{32}$/.test(value.reference)) {
      return { kind: 'persisted', reference: value.reference };
    }
    if (!('status' in value) && typeof value.message === 'string' && value.message) {
      return { kind: 'accepted', message: value.message };
    }
  }
  return { kind: 'uncertain' };
}
