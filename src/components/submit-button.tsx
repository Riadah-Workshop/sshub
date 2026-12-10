"use client";

import { useFormStatus } from "react-dom";

export function SubmitButton({
  children,
  className = "",
  name,
  value,
  pending: pendingProp,
}: {
  children: React.ReactNode;
  className?: string;
  name?: string;
  value?: string;
  pending?: boolean;
}) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      aria-busy={pending}
      className={`min-h-11 cursor-pointer rounded-full px-5 font-semibold transition-opacity disabled:cursor-wait disabled:opacity-60 ${className}`}
    >
      {children}
    </button>
  );
}
