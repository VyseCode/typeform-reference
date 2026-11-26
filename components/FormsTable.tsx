"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icons";
import type { FormDTO } from "@/lib/types";

export function FormsTable({ forms }: { forms: FormDTO[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function remove(form: FormDTO) {
    if (!window.confirm(`Delete “${form.title}” and all of its responses?`)) return;
    setBusy(form.id);
    setMessage("");
    try {
      const response = await fetch(`/api/forms/${form.id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setMessage(data.error ?? "Unable to delete this form.");
        return;
      }
      router.refresh();
    } catch {
      setMessage("Unable to delete this form. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function copyLink(form: FormDTO) {
    const url = `${window.location.origin}/f/${form.publicSlug}`;
    try {
      await navigator.clipboard.writeText(url);
      setMessage(`Link copied for “${form.title}”.`);
    } catch {
      setMessage(url);
    }
  }

  if (forms.length === 0) {
    return (
      <div className="surface flex flex-col items-center px-8 py-16 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f7e6e1] text-[var(--accent-dark)]">
          <Icon name="form" size={22} />
        </span>
        <h2 className="font-display mt-4 text-2xl">No forms here yet</h2>
        <p className="mt-2 max-w-sm text-sm leading-6 text-[var(--ink-soft)]">
          Try a different filter, or start a new form and give your questions a
          place to live.
        </p>
        <Link href="/forms/new" className="btn-primary mt-6">
          <Icon name="plus" size={16} /> New form
        </Link>
      </div>
    );
  }

  return (
    <>
      {message && (
        <p role="status" className="mb-4 rounded-[10px] bg-[#e8f1ec] px-4 py-2.5 text-sm text-[#2a5c4f]">
          {message}
        </p>
      )}
      <div className="surface divide-y divide-[var(--line)] overflow-hidden">
        {forms.map((form) => (
          <article
            key={form.id}
            className="flex flex-col gap-4 px-5 py-4 transition hover:bg-[#fffdf9] sm:flex-row sm:items-center sm:gap-6"
          >
            <Link
              href={`/forms/${form.id}`}
              className="flex min-w-0 flex-1 items-start gap-3.5"
            >
              <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] bg-[#f2ece3] text-[var(--ink-soft)]">
                <Icon name="form" size={18} />
              </span>
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="truncate font-semibold">{form.title}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                      form.status === "published"
                        ? "bg-[#e5f1ea] text-[#2a6a55]"
                        : form.status === "closed"
                          ? "bg-[#ecebe9] text-[#6b6b6b]"
                          : "bg-[#fbeccd] text-[#8a6418]"
                    }`}
                  >
                    {form.status}
                  </span>
                </span>
                <span className="mt-1 block truncate text-[13px] text-[var(--ink-soft)]">
                  {form.description || "No description yet"}
                </span>
                <span className="mt-1.5 block text-[11px] text-[var(--ink-soft)]">
                  {form.questionCount} {form.questionCount === 1 ? "question" : "questions"} · updated {form.updatedAt.slice(0, 10)}
                </span>
              </span>
            </Link>

            <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
              <Link href={`/forms/${form.id}`} className="btn-quiet px-3 py-2" title="Edit form">
                <Icon name="edit" size={15} /> <span className="hidden sm:inline">Edit</span>
              </Link>
              <Link href={`/forms/${form.id}/analytics`} className="btn-quiet px-3 py-2" title="View analytics">
                <Icon name="chart" size={15} /> <span className="hidden sm:inline">Results</span>
              </Link>
              <button
                type="button"
                onClick={() => copyLink(form)}
                className="btn-quiet px-3 py-2"
                title="Copy public link"
              >
                <Icon name="copy" size={15} /> <span className="hidden sm:inline">Link</span>
              </button>
              <button
                type="button"
                onClick={() => remove(form)}
                disabled={busy === form.id}
                className="btn-quiet px-3 py-2 text-[var(--accent-dark)]"
                title="Delete form"
              >
                <Icon name="trash" size={15} />
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
