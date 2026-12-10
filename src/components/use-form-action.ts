"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import type { FormState } from "@/lib/forms";

// React clears a <form action={...}> after every submission. For long forms that can
// come back with a validation error, submit through onSubmit instead so the user's
// input stays in place.
export function useFormAction(action: (prev: FormState, fd: FormData) => Promise<FormState>) {
  const [state, dispatch, pending] = useActionState(action, undefined);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(() => dispatch(fd));
  };
  return { state, onSubmit, pending };
}
