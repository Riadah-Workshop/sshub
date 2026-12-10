// Helpers for reading FormData into plain values before validation.

export function str(fd: FormData, key: string): string | undefined {
  const v = fd.get(key);
  return typeof v === "string" ? v : undefined;
}

export function list(fd: FormData, key: string): string[] {
  return fd.getAll(key).filter((v): v is string => typeof v === "string" && v.length > 0);
}

export function bool(fd: FormData, key: string): boolean {
  return fd.get(key) === "on";
}

export function optNum(fd: FormData, key: string): string | undefined {
  const v = str(fd, key)?.trim();
  return v ? v : undefined;
}

export type FormState = { error?: string; ok?: boolean } | undefined;
