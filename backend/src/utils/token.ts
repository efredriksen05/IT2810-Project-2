import jwt from "jsonwebtoken";

// Reads the secret used to sign tokens from backend/.env. Stops with an error
// instead of signing tokens with a missing secret.
function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return secret;
}

// Creates a signed token that identifies the user for seven days
export function createToken(userId: string): string {
  return jwt.sign({ userId }, getJwtSecret(), {
    expiresIn: "7d",
  });
}

// Returns the user ID from a valid token. Throws if the token has expired,
// has been changed or was signed with another secret.
export function verifyToken(token: string): string {
  const decoded = jwt.verify(token, getJwtSecret());

  if (typeof decoded === "string" || typeof decoded.userId !== "string") {
    throw new Error("Invalid token");
  }

  return decoded.userId;
}
