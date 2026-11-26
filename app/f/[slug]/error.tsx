"use client";

import { useEffect } from "react";

export default function FormError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[form] render error:", error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#fbf8f3] px-5">
      <div className="surface max-w-md p-8 text-center">
        <h1 className="font-display text-3xl">This form could not load</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">
          Something went wrong while preparing this page. Your answers are safe —
          try again in a moment.
        </p>
        <button type="button" onClick={reset} className="btn-primary mt-6 px-5 py-2.5">
          Try again
        </button>
      </div>
    </main>
  );
}
