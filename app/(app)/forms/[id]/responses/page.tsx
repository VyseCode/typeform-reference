import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { AppShell } from "@/components/AppShell";
import { connectDB } from "@/lib/db";
import { displayAnswer } from "@/lib/forms";
import { getFormDetail, listResponses } from "@/lib/queries";
import { Icon } from "@/components/Icons";

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function ResponsesPage(props: PageProps<"/forms/[id]/responses">) {
  const { id } = await props.params;
  const search = await props.searchParams;
  const session = await getSession();
  if (!session) redirect("/login");
  await connectDB();

  const statusRaw = first(search.status);
  const status = statusRaw === "complete" || statusRaw === "partial" ? statusRaw : undefined;
  const page = Math.max(1, Number(first(search.page)) || 1);

  const [detail, result] = await Promise.all([
    getFormDetail(id, session.userId),
    listResponses(id, { page, limit: 10, status }),
  ]);
  if (!detail) notFound();

  const titles = new Map(detail.questions.map((question) => [question.id, question.title]));

  return (
    <AppShell>
    <div className="mx-auto w-full max-w-6xl px-5 py-9 sm:px-9 sm:py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/forms" className="flex items-center gap-1 text-xs font-medium text-[var(--ink-soft)] hover:text-[var(--ink)]">
            <Icon name="left" size={13} /> All forms
          </Link>
          <p className="eyebrow mt-3">Individual responses</p>
          <h1 className="font-display mt-2 text-4xl tracking-tight">{detail.title}</h1>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">
            {result.total} {result.total === 1 ? "session" : "sessions"}
            {status ? ` with ${status} status` : ""}.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/forms/${detail.id}/analytics`} className="btn-quiet px-4 py-2.5">
            <Icon name="chart" size={15} /> Analytics
          </Link>
          <a href={`/api/forms/${detail.id}/export`} className="btn-primary px-4 py-2.5">
            <Icon name="download" size={15} /> Export CSV
          </a>
        </div>
      </div>

      <div className="mt-7 flex flex-wrap gap-2" role="tablist" aria-label="Response status">
        {[
          { value: "", label: "All" },
          { value: "complete", label: "Completed" },
          { value: "partial", label: "Partial" },
        ].map((tab) => (
          <Link
            key={tab.value}
            href={`/forms/${detail.id}/responses${tab.value ? `?status=${tab.value}` : ""}`}
            role="tab"
            aria-selected={(status ?? "") === tab.value}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              (status ?? "") === tab.value
                ? "bg-[var(--ink)] text-white"
                : "border border-[var(--line)] bg-white hover:border-[var(--accent)]"
            }`}
          >
            {tab.label}
          </Link>
        ))}
      </div>

      {result.items.length === 0 ? (
        <div className="surface mt-6 flex flex-col items-center px-8 py-16 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f7e6e1] text-[var(--accent-dark)]">
            <Icon name="inbox" size={22} />
          </span>
          <h2 className="font-display mt-4 text-2xl">No responses here</h2>
          <p className="mt-2 max-w-sm text-sm leading-6 text-[var(--ink-soft)]">
            Share the public link to start collecting answers. They will show up
            here the moment someone submits them.
          </p>
          <Link href={`/f/${detail.publicSlug}`} target="_blank" className="btn-primary mt-6">
            <Icon name="eye" size={16} /> Open public form
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {result.items.map((response) => (
            <article key={response.id} className="surface overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] bg-[#fdfbf7] px-5 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold">{response.sessionId}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    response.status === "complete"
                      ? "bg-[#e5f1ea] text-[#2a6a55]"
                      : "bg-[#fbeccd] text-[#8a6418]"
                  }`}>
                    {response.status}
                  </span>
                </div>
                <span className="text-[11px] text-[var(--ink-soft)]">
                  {response.startedAt.slice(0, 16).replace("T", " ")}
                  {response.completedAt ? ` → ${response.completedAt.slice(11, 16)}` : ""}
                </span>
              </div>
              <div className="divide-y divide-[var(--line)]">
                {response.answers.length === 0 ? (
                  <p className="px-5 py-4 text-xs text-[var(--ink-soft)]">
                    No answers were saved in this session.
                  </p>
                ) : (
                  response.answers.map((answer, index) => (
                    <div key={`${answer.questionId}-${index}`} className="grid gap-1 px-5 py-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] sm:gap-6">
                      <p className="text-xs font-medium text-[var(--ink-soft)]">
                        {titles.get(answer.questionId) ?? "Removed question"}
                      </p>
                      <p className="whitespace-pre-wrap break-words text-sm">
                        {displayAnswer(answer.value) || "—"}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {result.totalPages > 1 && (
        <nav className="mt-7 flex items-center justify-center gap-2" aria-label="Pagination">
          {Array.from({ length: result.totalPages }, (_, index) => index + 1).map((pageNumber) => {
            const params = new URLSearchParams();
            if (status) params.set("status", status);
            params.set("page", String(pageNumber));
            return (
              <Link
                key={pageNumber}
                href={`/forms/${detail.id}/responses?${params.toString()}`}
                aria-current={pageNumber === result.page ? "page" : undefined}
                className={`flex h-9 w-9 items-center justify-center rounded-[9px] text-sm font-semibold ${
                  pageNumber === result.page
                    ? "bg-[var(--ink)] text-white"
                    : "border border-[var(--line)] bg-white hover:border-[var(--accent)]"
                }`}
              >
                {pageNumber}
              </Link>
            );
          })}
        </nav>
      )}
    </div>
    </AppShell>
  );
}
