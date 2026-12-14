"use client";

import Link from "next/link";
import { useActionState } from "react";
import { confirmEmailChangeAction } from "@/lib/actions/account";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { SubmitButton } from "../submit-button";

export function ConfirmEmailChangeForm({ lang, t, token }: { lang: string; t: Dictionary["auth"]; token: string }) {
  const [state, action, pending] = useActionState(confirmEmailChangeAction, undefined);
  if (state?.ok) {
    return (
      <>
        <p role="status" className="m-0 rounded-xl bg-mist p-4 text-[15px] leading-relaxed text-navy">
          {t.confirmEmail.done}
        </p>
        <Link href={`/${lang}/login`} className="font-semibold text-navy underline">
          {t.loginButton}
        </Link>
      </>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <p className="m-0 text-[15px] text-slate">{t.confirmEmail.intro}</p>
      {state?.error && (
        <p role="alert" className="m-0 rounded-xl bg-danger-tint p-3 text-sm text-danger">
          {t.errors[state.error as keyof typeof t.errors] ?? t.errors.generic}
        </p>
      )}
      <SubmitButton pending={pending} className="min-h-12 bg-navy text-white">
        {t.confirmEmail.button}
      </SubmitButton>
    </form>
  );
}
