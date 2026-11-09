import { createContext } from "react";

// Components can still be server-rendered in isolation for content tests.
// Clerk hooks/components are only mounted under the authenticated app root.
export const ClerkUiReadyContext = createContext(false);
export const ClerkSignedInContext = createContext(false);
export const ClerkUserIdContext = createContext<string | null>(null);
