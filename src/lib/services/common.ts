// Shared by the web server actions and the mobile API (/api/v1).

export type Result<T extends object = object> = ({ ok: true } & T) | { ok: false; error: ErrorCode };

export type ErrorCode =
  | "invalid"
  | "required"
  | "passwordShort"
  | "passwordWeak"
  | "consents"
  | "emailTaken"
  | "usernameTaken"
  | "rateLimited"
  | "unauthorized"
  | "forbidden"
  | "needsVerification"
  | "notFound"
  | "milestonesSum"
  | "debts"
  | "tokenInvalid"
  | "passwordMismatch"
  | "wrongPassword"
  | "sameEmail"
  | "adminDelete"
  | "advisorOff"
  | "advisorIncomplete"
  | "advisorBusy"
  | "advisorLimit"
  | "aiConsent"
  | "generic";

export const fail = (error: ErrorCode): { ok: false; error: ErrorCode } => ({ ok: false, error });

// Lenient readers so the same service accepts FormData-derived objects and JSON bodies.
export const s = (v: unknown): string | undefined =>
  typeof v === "string" ? v : typeof v === "number" ? String(v) : undefined;

export const arr = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.length > 0) : typeof v === "string" && v ? [v] : [];

export const b = (v: unknown): boolean => v === true || v === "on" || v === "true";

export const optNumStr = (v: unknown): string | undefined => {
  const t = s(v)?.trim();
  return t ? t : undefined;
};
