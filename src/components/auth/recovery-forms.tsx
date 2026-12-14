"use client";

import Link from "next/link";
import { useActionState } from "react";
import { forgotPasswordAction, resendVerificationAction, resetPasswordAction, verifyEmailAction } from "@/lib/actions/auth";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { useFormAction } from "../use-form-action";
import { SubmitButton } from "../submit-button";
import { field, input } from "./styles";

type T = Dictionary["auth"];

function ErrorNote({ t, error }: { t: T; error?: string }) {
  if (!error) return null;
  return (
    <p role="alert" className="m-0 rounded-xl bg-danger-tint p-3 text-sm text-danger">
      {t.errors[error as keyof typeof t.errors] ?? t.errors.generic}
    </p>
  );
}

const done = "m-0 rounded-xl bg-mist p-4 text-[15px] leading-relaxed text-navy";
const linkCls = "font-semibold text-navy underline";

export function ForgotPasswordForm({ lang, t }: { lang: string; t: T }) {
  const { state, onSubmit, pending } = useFormAction(forgotPasswordAction);
  if (state?.ok) {
    return (
      <>
        <p role="status" className={done}>
          {t.forgot.sent}
        </p>
        <Link href={`/${lang}/login`} className={linkCls}>
          {t.forgot.backToLogin}
        </Link>
      </>
    );
  }
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <label className={field}>
        {t.email}
        <input type="email" name="email" required autoComplete="username" dir="ltr" className={input} />
      </label>
      <ErrorNote t={t} error={state?.error} />
      <SubmitButton pending={pending} className="min-h-12 bg-navy text-white">
        {t.forgot.button}
      </SubmitButton>
    </form>
  );
}

export function ResetPasswordForm({ lang, t, token }: { lang: string; t: T; token: string }) {
  const { state, onSubmit, pending } = useFormAction(resetPasswordAction);
  if (state?.ok) {
    return (
      <>
        <p role="status" className={done}>
          {t.reset.done}
        </p>
        <Link href={`/${lang}/login`} className="flex min-h-12 items-center justify-center rounded-full bg-navy font-semibold text-white">
          {t.loginButton}
        </Link>
      </>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        const f = e.currentTarget;
        const confirm = f.elements.namedItem("confirm") as HTMLInputElement;
        const password = f.elements.namedItem("password") as HTMLInputElement;
        confirm.setCustomValidity(confirm.value === password.value ? "" : t.errors.passwordMismatch);
        if (!f.reportValidity()) return e.preventDefault();
        onSubmit(e);
      }}
      className="flex flex-col gap-4"
    >
      <input type="hidden" name="token" value={token} />
      <p className="m-0 text-[15px] text-slate">{t.reset.intro}</p>
      <label className={field}>
        {t.reset.newPassword}
        <input type="password" name="password" required minLength={10} maxLength={200} autoComplete="new-password" dir="ltr" className={input} />
      </label>
      <label className={field}>
        {t.reset.confirmPassword}
        <input
          type="password"
          name="confirm"
          required
          minLength={10}
          maxLength={200}
          autoComplete="new-password"
          dir="ltr"
          className={input}
          onInput={(e) => e.currentTarget.setCustomValidity("")}
        />
      </label>
      <ErrorNote t={t} error={state?.error} />
      {state?.error === "tokenInvalid" && (
        <Link href={`/${lang}/forgot-password`} className={linkCls}>
          {t.reset.requestNew}
        </Link>
      )}
      <SubmitButton pending={pending} className="min-h-12 bg-navy text-white">
        {t.reset.button}
      </SubmitButton>
    </form>
  );
}

export function VerifyEmailForm({ lang, t, token }: { lang: string; t: T; token: string }) {
  const [state, action, pending] = useActionState(verifyEmailAction, undefined);
  if (state?.ok) {
    return (
      <>
        <p role="status" className={done}>
          {t.verify.done}
        </p>
        <Link href={`/${lang}/dashboard`} className={linkCls}>
          {t.verify.goDashboard}
        </Link>
      </>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />
      <p className="m-0 text-[15px] text-slate">{t.verify.intro}</p>
      <ErrorNote t={t} error={state?.error} />
      <SubmitButton pending={pending} className="min-h-12 bg-navy text-white">
        {t.verify.button}
      </SubmitButton>
    </form>
  );
}

// Dashboard banner button: sends the confirmation link again.
export function ResendVerificationButton({ label, sent, rateLimited }: { label: string; sent: string; rateLimited: string }) {
  const [state, action, pending] = useActionState(resendVerificationAction, undefined);
  if (state?.ok) return <span role="status">{sent}</span>;
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <SubmitButton pending={pending} className="border border-navy bg-white text-navy">
        {label}
      </SubmitButton>
      {state?.error && <span role="alert">{rateLimited}</span>}
    </form>
  );
}
