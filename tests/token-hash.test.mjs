// Run with: npm test (plain Node, nothing to install).
import assert from "node:assert/strict";
import test from "node:test";
import { hashToken, newToken, TOKEN_PATTERN } from "../src/lib/auth/token-hash.ts";

const SECRET = "x".repeat(64);

test("new tokens are 32 random bytes in base64url and match the accepted pattern", () => {
  const a = newToken(SECRET);
  const b = newToken(SECRET);
  assert.equal(a.token.length, 43);
  assert.match(a.token, TOKEN_PATTERN);
  assert.notEqual(a.token, b.token);
});

test("only the hash is stored, and it depends on the server secret", () => {
  const { token, hash } = newToken(SECRET);
  assert.equal(hash, hashToken(token, SECRET));
  assert.notEqual(hash, token);
  assert.notEqual(hashToken(token, "y".repeat(64)), hash);
  assert.match(hash, /^[0-9a-f]{64}$/);
});

test("a missing or short secret is refused", () => {
  assert.throws(() => hashToken("abc", ""), /SESSION_SECRET/);
  assert.throws(() => hashToken("abc", "short"), /SESSION_SECRET/);
});

test("the pattern rejects anything that isn't a token", () => {
  for (const bad of ["", "short", "has space in it 1234567890", "a/b+c=".repeat(5), "x".repeat(201)]) assert.doesNotMatch(bad, TOKEN_PATTERN);
});
