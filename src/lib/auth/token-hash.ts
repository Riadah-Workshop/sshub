import { createHash, randomBytes } from "node:crypto";

// Shared by sessions and emailed links. Kept free of Next.js and database imports so it can be
// unit tested with plain Node (see tests/).

// Tokens are 32 random bytes in base64url (43 characters). Anything else is rejected before a lookup.
export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,200}$/;

export function hashToken(token: string, secret = process.env.SESSION_SECRET): string {
  // The secret makes stolen database rows useless without the server secret.
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return createHash("sha256").update(secret).update(token).digest("hex");
}

export function newToken(secret?: string): { token: string; hash: string } {
  const token = randomBytes(32).toString("base64url");
  return { token, hash: hashToken(token, secret) };
}
