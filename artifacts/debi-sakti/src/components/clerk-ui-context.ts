import { createContext, useContext } from "react";

// Components can still be server-rendered in isolation for content tests.
// Clerk hooks/components are only mounted under the authenticated app root.
// null identifies isolated component renders that are not inside the app's
// ClerkProvider; real app routes receive the provider's loaded state.
export const ClerkUiReadyContext = createContext<boolean | null>(null);
export const ClerkSignedInContext = createContext(false);

/**
 * Clerk's immutable subject ID is DEBI SAKTI's single internal account key.
 * Feature records remain in their own domains; they share this owner identity
 * rather than creating a second application-level user record.
 */
export type PlatformUserId = string;
export const PlatformUserIdContext = createContext<PlatformUserId | null>(null);

// Compatibility alias for existing components. Both names resolve to the
// same context and cannot represent separate user identities.
export const ClerkUserIdContext = PlatformUserIdContext;

export function usePlatformUserId() {
  return useContext(PlatformUserIdContext);
}
