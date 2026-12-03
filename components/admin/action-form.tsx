"use client";

import { useTransition } from "react";

/**
 * A form that keeps what staff typed after it submits. React resets uncontrolled forms
 * after a form action; here the action is dispatched by hand, so an error ("say why the
 * price changed") never wipes the fields, and saved values stay on screen.
 */
export function ActionForm({ action, ...props }: Omit<React.ComponentProps<"form">, "action" | "onSubmit"> & { action: (data: FormData) => void }) {
  const [, start] = useTransition();
  return (
    <form
      {...props}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        start(() => action(data));
      }}
    />
  );
}
