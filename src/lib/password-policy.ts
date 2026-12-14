// Password rules shared by sign-up, reset and change password. No imports, so it can be unit
// tested with plain Node (see tests/). Follows NIST SP 800-63B: a minimum length and a check
// against easily guessed passwords, with no forced mix of character types.

export const PASSWORD_MIN = 10;
export const PASSWORD_MAX = 200;

// Common passwords of 10 or more characters (shorter ones already fail the length rule).
const COMMON = new Set([
  "1234567890", "12345678910", "0123456789", "0987654321", "1111111111", "1234512345", "123456789a", "a123456789",
  "1q2w3e4r5t", "1qaz2wsx3edc", "qwertyuiop", "qwerty12345", "qwerty123456", "asdfghjkl1", "zxcvbnm123", "password12",
  "password123", "password1234", "passw0rd123", "iloveyou12", "abcdefghij", "abc1234567", "aa12345678", "princess12",
  "football12", "sunshine12", "welcome123", "admin12345", "letmein123", "1234567890a", "qwer123456", "q1w2e3r4t5",
  "11223344556", "1122334455", "sshub12345", "sshub2026", "syria12345", "damascus123", "aleppo12345",
]);

export type PasswordProblem = "passwordShort" | "passwordWeak";

// Returns why a new password is refused, or null if it is fine.
export function passwordProblem(password: string, context: { email?: string; username?: string } = {}): PasswordProblem | null {
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) return "passwordShort";
  const p = password.toLowerCase();
  if (COMMON.has(p)) return "passwordWeak";
  // One repeated character, or a run of the same short pattern ("abcabcabca").
  if (/^(.{1,3})\1+.{0,2}$/.test(p)) return "passwordWeak";
  // Contains the email's name part or the username.
  const local = context.email?.split("@")[0]?.toLowerCase() ?? "";
  const user = context.username?.toLowerCase() ?? "";
  for (const part of [local, user]) if (part.length >= 4 && p.includes(part)) return "passwordWeak";
  return null;
}
