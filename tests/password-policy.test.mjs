// Run with: npm test (plain Node, nothing to install).
import assert from "node:assert/strict";
import test from "node:test";
import { passwordProblem } from "../src/lib/password-policy.ts";

test("length: 10 to 200 characters", () => {
  assert.equal(passwordProblem("short1"), "passwordShort");
  assert.equal(passwordProblem("x".repeat(201)), "passwordShort");
  assert.equal(passwordProblem("olive-river-lamp"), null);
});

test("common and repeated passwords are refused", () => {
  for (const pw of ["1234567890", "Password123", "QWERTYUIOP", "aaaaaaaaaa", "abcabcabcabc", "1212121212"]) {
    assert.equal(passwordProblem(pw), "passwordWeak", pw);
  }
});

test("a password containing the email name or username is refused", () => {
  assert.equal(passwordProblem("mohammad2026!", { email: "Mohammad@example.com" }), "passwordWeak");
  assert.equal(passwordProblem("my-demo_owner-pass", { username: "demo_owner" }), "passwordWeak");
  // Very short names aren't checked, so they don't block ordinary passwords.
  assert.equal(passwordProblem("blue-ali-mountain", { email: "ali@example.com" }), null);
});

test("Arabic and mixed-script passwords are accepted", () => {
  assert.equal(passwordProblem("شمس الصباح 2026"), null);
});
