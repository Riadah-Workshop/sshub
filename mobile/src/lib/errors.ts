import { ApiError } from "./api";
import type { Dict } from "./i18n";

// The message to show for a failed API call, in the user's language.
export function errorText(t: Dict, e: unknown): string {
  const code = e instanceof ApiError ? e.code : "generic";
  if (code === "offline") return t.app.common.offline;
  return (t.auth.errors as Record<string, string>)[code] ?? t.auth.errors.generic;
}
