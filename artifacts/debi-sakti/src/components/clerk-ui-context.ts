import { createContext, useContext } from "react";

// Components can still be server-rendered in isolation for content tests.
// Clerk hooks/components are only mounted under the authenticated app root.
// null identifies isolated component renders that are not inside the app's
// ClerkProvider; real app routes receive the provider's loaded state.
export const ClerkUiReadyContext = createContext<boolean | null>(null);
export const ClerkSignedInContext = createContext(false);

/**
 * Clerk's subject remains the internal owner/authentication reference. It is
 * not a public DEBI SAKTI ID and must not be rendered in ordinary UI.
 */
export type PlatformUserId = string;
export const PlatformUserIdContext = createContext<PlatformUserId | null>(null);

// Compatibility alias for existing components. Both names resolve to the
// same context and cannot represent separate user identities.
export const ClerkUserIdContext = PlatformUserIdContext;

export function usePlatformUserId() {
  return useContext(PlatformUserIdContext);
}

export type PublicPlatformIdentity = {
  dsId: string;
  profileName: string | null;
};

export type PlatformIdentityState = "idle" | "loading" | "ready" | "unavailable";

export type PlatformIdentityContextValue = {
  identity: PublicPlatformIdentity | null;
  status: PlatformIdentityState;
  error: string;
  refresh: () => Promise<void>;
  saveProfileName: (profileName: string) => Promise<PublicPlatformIdentity>;
};

const unavailableIdentityContext: PlatformIdentityContextValue = {
  identity: null,
  status: "idle",
  error: "",
  refresh: async () => undefined,
  saveProfileName: async () => {
    throw new Error("DEBI SAKTI identity is not available.");
  },
};

export const PlatformIdentityContext = createContext<PlatformIdentityContextValue>(unavailableIdentityContext);

export function usePlatformIdentity() {
  return useContext(PlatformIdentityContext);
}
