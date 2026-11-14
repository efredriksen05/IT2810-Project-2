import { verifyToken } from "../utils/token.js";

export type Context = { userId: string | null };

// Defines the authentication data available to GraphQL resolvers
export function createContext(authorization?: string): Context {
  // Returns no user ID if the Bearer token is missing
  if (!authorization?.startsWith("Bearer ")) return { userId: null };
  try {
    // Verifies the token and returns the authenticated user's ID
    return { userId: verifyToken(authorization.slice(7)) };
  } catch {
    // Treats invalid or expired tokens as unauthenticated requests
    return { userId: null };
  }
}
