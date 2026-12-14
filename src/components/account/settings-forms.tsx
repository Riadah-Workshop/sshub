"use client";

import { useActionState, useState } from "react";
import {
  changePasswordAction,
  deleteAccountAction,
  requestEmailChangeAction,
  signOutOtherDevicesAction,
  updateProfileAction,
} from "@/lib/actions/account";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { fmt } from "@/lib/i18n/format";
import { field, fieldWide, input } from "../auth/styles";
import { SubmitButton } from "../submit-button";
import { useFormAction } from "../use-form-action";

type Auth = Dictionary["auth"];
type A = Dictionary["account"];

const primary = "min-h-12 self-start bg-navy px-6 text-white";

function Feedback({ errors, error, done }: { errors: Auth["errors"]; error?: string; done?: string | false }) {
  if (error) {
    return (
      <p role="alert" className="m-0 rounded-xl bg-danger-tint p-3 text-sm text-danger">
        {errors[error as keyof Auth["errors"]] ?? errors.generic}
      </p>
    );
  }
  return done ? (
    <p role="status" className="m-0 rounded-xl bg-ok-tint p-3 text-sm text-ok">
      {done}
    </p>
  ) : null;
}

type Profile = { username: string; phone: string; country: string; city: string };

export function ProfileForm({ t, auth, user }: { t: A; auth: Auth; user: Profile }) {
  const { state, onSubmit, pending } = useFormAction(updateProfileAction);
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3.5">
        <label className={fieldWide}>
          {auth.username}
          <input
            name="username"
            required
            minLength={3}
            maxLength={30}
            pattern="[\p{L}\p{N}_.\-]+"
            defaultValue={user.username}
            autoComplete="nickname"
            className={input}
          />
        </label>
        <label className={fieldWide}>
          {auth.phone}
          <input type="tel" name="phone" required pattern="\+?[0-9 ()\-]{7,20}" defaultValue={user.phone} autoComplete="tel" dir="ltr" className={input} />
        </label>
        <label className={fieldWide}>
          {auth.country}
          <input name="country" required maxLength={60} defaultValue={user.country} autoComplete="country-name" className={input} />
        </label>
        <label className={fieldWide}>
          {auth.city}
          <input name="city" required maxLength={60} defaultValue={user.city} autoComplete="address-level2" className={input} />
        </label>
      </div>
      <Feedback errors={auth.errors} error={state?.error} done={state?.ok && t.profile.saved} />
      <SubmitButton pending={pending} className={primary}>
        {t.profile.save}
      </SubmitButton>
    </form>
  );
}

export function EmailForm({ t, auth, email, verified }: { t: A; auth: Auth; email: string; verified: boolean }) {
  const { state, onSubmit, pending } = useFormAction(requestEmailChangeAction);
  // The address the link went to, for the confirmation message.
  const [sentTo, setSentTo] = useState("");
  return (
    <form
      onSubmit={(e) => {
        setSentTo(String(new FormData(e.currentTarget).get("email") ?? ""));
        onSubmit(e);
      }}
      className="flex flex-col gap-4"
    >
      <p className="m-0 text-[15px]">
        {t.email.current}: <strong dir="ltr">{email}</strong>{" "}
        <span className={`ms-1 rounded-xl px-2.5 py-0.5 text-[13px] ${verified ? "bg-ok-tint text-ok" : "bg-warn-tint text-warn"}`}>
          {verified ? t.email.verified : t.email.unverified}
        </span>
      </p>
      <div className="flex flex-wrap gap-3.5">
        <label className={fieldWide}>
          {t.email.newEmail}
          <input type="email" name="email" required maxLength={200} autoComplete="email" dir="ltr" className={input} />
        </label>
        <label className={fieldWide}>
          {t.email.password}
          <input type="password" name="password" required maxLength={200} autoComplete="current-password" dir="ltr" className={input} />
        </label>
      </div>
      <Feedback errors={auth.errors} error={state?.error} done={state?.ok && fmt(t.email.sent, { email: sentTo })} />
      <SubmitButton pending={pending} className={primary}>
        {t.email.button}
      </SubmitButton>
    </form>
  );
}

export function PasswordForm({ t, auth, email }: { t: A; auth: Auth; email: string }) {
  const { state, onSubmit, pending } = useFormAction(changePasswordAction);
  return (
    <form
      onSubmit={(e) => {
        const f = e.currentTarget;
        const confirm = f.elements.namedItem("confirm") as HTMLInputElement;
        const password = f.elements.namedItem("password") as HTMLInputElement;
        confirm.setCustomValidity(confirm.value === password.value ? "" : auth.errors.passwordMismatch);
        if (!f.reportValidity()) return e.preventDefault();
        onSubmit(e);
      }}
      className="flex flex-col gap-4"
    >
      {/* Tells password managers which saved log-in the new password belongs to. */}
      <input type="email" name="account" autoComplete="username" value={email} readOnly hidden />
      <label className={field}>
        {t.password.current}
        <input type="password" name="current" required maxLength={200} autoComplete="current-password" dir="ltr" className={input} />
      </label>
      <div className="flex flex-wrap gap-3.5">
        <label className={fieldWide}>
          {t.password.new}
          <input type="password" name="password" required minLength={10} maxLength={200} autoComplete="new-password" dir="ltr" className={input} />
        </label>
        <label className={fieldWide}>
          {t.password.confirm}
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
      </div>
      <Feedback errors={auth.errors} error={state?.error} done={state?.ok && t.password.done} />
      <SubmitButton pending={pending} className={primary}>
        {t.password.button}
      </SubmitButton>
    </form>
  );
}

export function SessionsForm({ t, auth }: { t: A; auth: Auth }) {
  const [state, action, pending] = useActionState(signOutOtherDevicesAction, undefined);
  return (
    <form action={action} className="flex flex-col gap-4">
      <p className="m-0 text-[15px] text-slate">{t.sessions.intro}</p>
      <Feedback errors={auth.errors} error={state?.error} done={state?.ok && fmt(t.sessions.done, { count: state.count ?? 0 })} />
      <SubmitButton pending={pending} className="min-h-12 self-start border border-navy bg-white px-6 text-navy">
        {t.sessions.button}
      </SubmitButton>
    </form>
  );
}

export function DeleteAccountForm({ lang, t, auth }: { lang: string; t: A; auth: Auth }) {
  const { state, onSubmit, pending } = useFormAction(deleteAccountAction.bind(null, lang));
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <p className="m-0 text-[15px] leading-relaxed">{t.delete.intro}</p>
      <label className={field}>
        {t.delete.password}
        <input type="password" name="password" required maxLength={200} autoComplete="current-password" dir="ltr" className={input} />
      </label>
      <label className="flex min-h-11 cursor-pointer items-start gap-2.5 text-[15px] leading-[1.7]">
        <input type="checkbox" name="confirm" required className="mt-1 size-5 shrink-0 accent-danger" />
        <span>{t.delete.confirm}</span>
      </label>
      <Feedback errors={auth.errors} error={state?.error} />
      <SubmitButton pending={pending} className="min-h-12 self-start bg-danger px-6 text-white">
        {t.delete.button}
      </SubmitButton>
    </form>
  );
}
