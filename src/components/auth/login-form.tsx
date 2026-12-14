"use client";

import { loginAction } from "@/lib/actions/auth";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useFormAction } from "../use-form-action";
import { SubmitButton } from "../submit-button";
import { field, input } from "./styles";

export function LoginForm({ lang, t }: { lang: string; t: Dictionary["auth"] }) {
  const { state, onSubmit, pending } = useFormAction(loginAction.bind(null, lang));
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className={field}>
        {t.email}
        {/* "username" (not "email") is what password managers look for to pair the address with the password. */}
        <input type="email" name="email" required autoComplete="username" dir="ltr" className={input} />
      </label>
      <label className={field}>
        {t.password}
        <input type="password" name="password" required autoComplete="current-password" dir="ltr" className={input} />
      </label>
      {state?.error && (
        <p role="alert" className="m-0 rounded-xl bg-danger-tint p-3 text-sm text-danger">
          {t.errors[state.error as keyof typeof t.errors] ?? t.errors.generic}
        </p>
      )}
      <SubmitButton pending={pending} className="min-h-12 bg-navy text-white">{t.loginButton}</SubmitButton>
    </form>
  );
}
