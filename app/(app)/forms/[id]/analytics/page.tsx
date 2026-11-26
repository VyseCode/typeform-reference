import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { AppShell } from "@/components/AppShell";
import { connectDB } from "@/lib/db";
import { getAnalytics, getFormDetail, listNotifications } from "@/lib/queries";
import { Icon } from "@/components/Icons";

export default async function AnalyticsPage(props: PageProps<"/forms/[id]/analytics">) {
  const { id } = await props.params;
  const session = await getSession();
  if (!session) redirect("/login");
  await connectDB();
  const [detail, analytics, activity] = await Promise.all([
    getFormDetail(id, session.userId),
    getAnalytics(id),
    listNotifications(id, 12),
  ]);
  if (!detail) notFound();

  const maxCount = Math.max(
    1,
    ...analytics.questions.flatMap((question) =>
      question.distribution.map((entry) => entry.count),
    ),
  );

  return (
    <AppShell>
    <div className="mx-auto w-full max-w-6xl px-5 py-9 sm:px-9 sm:py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/forms" className="flex items-center gap-1 text-xs font-medium text-[var(--ink-soft)] hover:text-[var(--ink)]">
            <Icon name="left" size={13} /> All forms
          </Link>
          <p className="eyebrow mt-3">Results</p>
          <h1 className="font-display mt-2 text-4xl tracking-tight">{detail.title}</h1>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">
            A readable view of every answer collected so far.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/forms/${detail.id}`} className="btn-quiet px-4 py-2.5">
            <Icon name="edit" size={15} /> Edit form
          </Link>
          <a href={`/api/forms/${detail.id}/export`} className="btn-primary px-4 py-2.5">
            <Icon name="download" size={15} /> Export CSV
          </a>
        </div>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Form views", value: detail.viewsCount, icon: "eye" as const },
          { label: "Sessions started", value: analytics.totalSessions, icon: "user" as const },
          { label: "Completion rate", value: `${analytics.completionRate}%`, icon: "check" as const },
          { label: "Completed", value: analytics.completed, icon: "chart" as const },
          { label: "Partial", value: analytics.partial, icon: "clock" as const },
        ].map((stat) => (
          <div key={stat.label} className="surface p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-soft)]">
                {stat.label}
              </p>
              <Icon name={stat.icon} size={16} className="text-[var(--accent)]" />
            </div>
            <p className="font-display mt-3 text-4xl">{stat.value}</p>
          </div>
        ))}
      </div>

      {analytics.removedAnswers > 0 && (
        <p className="mt-4 rounded-[10px] border border-[#e7d9b9] bg-[#fffaf0] px-4 py-3 text-sm text-[#8a6418]">
          {analytics.removedAnswers} answer{analytics.removedAnswers === 1 ? "" : "s"} remain from
          questions that were deleted. They are excluded from the breakdown below but stay in
          the CSV export.
        </p>
      )}

      <section className="mt-9">
        <p className="eyebrow">Question breakdown</p>
        {analytics.questions.length === 0 ? (
          <div className="surface mt-3 px-6 py-14 text-center">
            <h2 className="font-display text-2xl">Nothing to analyse yet</h2>
            <p className="mt-2 text-sm text-[var(--ink-soft)]">
              Add a question to this form, then responses will appear here.
            </p>
          </div>
        ) : (
          <div className="mt-3 grid gap-4 lg:grid-cols-2">
            {analytics.questions.map((question) => (
              <article key={question.questionId} className="surface p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold leading-5">{question.title}</h2>
                    <p className="mt-1 text-[11px] uppercase tracking-wide text-[var(--ink-soft)]">
                      {question.type.replace("_", " ")}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#f2ece3] px-2.5 py-1 text-xs font-semibold">
                    {question.answered} answered
                  </span>
                </div>
                <p className="mt-3 text-xs text-[var(--ink-soft)]">
                  {question.skipped} skipped
                  {question.average !== null && ` · average ${question.average}`}
                </p>
                <div className="mt-4 space-y-2.5">
                  {question.distribution.length === 0 ? (
                    <p className="text-xs text-[var(--ink-soft)]">No answers yet.</p>
                  ) : (
                    question.distribution.map((entry) => (
                      <div key={entry.value}>
                        <div className="flex justify-between gap-3 text-xs">
                          <span className="truncate">{entry.value}</span>
                          <span className="shrink-0 font-semibold">{entry.count}</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-[#efe9e0]">
                          <div
                            className="h-full rounded-full bg-[var(--moss)]"
                            style={{ width: `${(entry.count / maxCount) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="surface p-5">
          <h2 className="font-display text-xl">Responses</h2>
          <p className="mt-1 text-sm text-[var(--ink-soft)]">
            Browse individual sessions or download everything as CSV.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href={`/forms/${detail.id}/responses`} className="btn-quiet px-4 py-2.5">
              <Icon name="inbox" size={15} /> View responses
            </Link>
            <a href={`/api/forms/${detail.id}/export`} className="btn-quiet px-4 py-2.5">
              <Icon name="download" size={15} /> CSV
            </a>
          </div>
        </div>

        <div className="surface p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl">Activity</h2>
            <span className="rounded-full bg-[#f2ece3] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--ink-soft)]">
              Local simulation
            </span>
          </div>
          <p className="mt-1 text-xs leading-5 text-[var(--ink-soft)]">
            Notification and webhook deliveries are recorded locally. No external
            service is contacted.
          </p>
          {activity.length === 0 ? (
            <p className="mt-4 text-xs text-[var(--ink-soft)]">No deliveries yet.</p>
          ) : (
            <ul className="mt-4 space-y-3 border-t border-[var(--line)] pt-4">
              {activity.map((item) => (
                <li key={item.id} className="flex gap-2.5">
                  <Icon
                    name={item.kind === "email" ? "mail" : "webhook"}
                    size={15}
                    className="mt-0.5 shrink-0 text-[var(--moss)]"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold leading-5">{item.label}</p>
                    <p className="text-[11px] leading-5 text-[var(--ink-soft)]">
                      {item.createdAt.slice(0, 16).replace("T", " ")}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
    </AppShell>
  );
}
