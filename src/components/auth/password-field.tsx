"use client";

import { useState, type InputHTMLAttributes } from "react";
import { field, input } from "./styles";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "className"> & {
  label: string;
  show: string;
  hide: string;
  // Takes a share of a wrapping row, like the other "wide" fields.
  wide?: boolean;
};

// A password input with a Show / Hide button. The button sits outside the <label>, so the
// field's accessible name stays just the label. Passwords are always typed left to right, so the
// button is on the right in every language.
export function PasswordField({ label, show, hide, wide, ...rest }: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <div className={`relative flex flex-col ${wide ? "flex-[1_1_240px]" : ""}`}>
      <label className={field}>
        {label}
        <input {...rest} type={visible ? "text" : "password"} dir="ltr" autoCapitalize="none" spellCheck={false} className={`${input} pr-20`} />
      </label>
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-1 bottom-0 h-[46px] cursor-pointer rounded-full px-3 text-sm font-semibold text-navy"
      >
        {visible ? hide : show}
      </button>
    </div>
  );
}
