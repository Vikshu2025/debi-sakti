import { createContext } from "react";

// Components can still be server-rendered in isolation for content tests.
// Clerk hooks/components are only mounted under the authenticated app root.
// null identifies isolated component renders that are not inside the app's
// ClerkProvider; real app routes receive the provider's loaded state.
export const ClerkUiReadyContext = createContext<boolean | null>(null);
export const ClerkSignedInContext = createContext(false);
export const ClerkUserIdContext = createContext<string | null>(null);
