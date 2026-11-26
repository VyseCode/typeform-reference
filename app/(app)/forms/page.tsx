import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { AppShell } from "@/components/AppShell";
import { connectDB } from "@/lib/db";
import { listForms } from "@/lib/queries";
import { FormsTable } from "@/components/FormsTable";
import { Icon } from "@/components/Icons";

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export const metadata = { title: "Your forms" };

export default async function FormsPage(props: PageProps<"/forms">) {
  const search = await props.searchParams;
  const session = await getSession();
  if (!session) redirect("/login");
  await connectDB();

  const page = Math.max(1, Number(first(search.page)) || 1);
  const statusRaw = first(search.status);
  const status =
    statusRaw === "draft" || statusRaw === "published" || statusRaw === "closed"
      ? statusRaw
      : undefined;
  const sortRaw = first(search.sort);
  const sort = sortRaw === "title" || sortRaw === "created" ? sortRaw : "updated";
  const q = first(search.q).trim();

  const result = await listForms(session.userId, { page, limit: 8, q, status, sort });
  const query = new URLSearchParams();
  if (q) query.set("q", q);
  if (status) query.set("status", status);
  if (sort !== "updated") query.set("sort", sort);

  return (
    <AppShell>
    <div className="mx-auto w-full max-w-6xl px-5 py-9 sm:px-9 sm:py-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Workspace</p>
          <h1 className="font-display mt-2 text-4xl tracking-tight sm:text-5xl">
            Your forms
          </h1>
          <p className="mt-2 text-sm text-[var(--ink-soft)]">
            {result.total} {result.total === 1 ? "form" : "forms"} in this workspace
            {q ? ` matching “${q}”` : ""}.
          </p>
        </div>
        <Link href="/forms/new" className="btn-primary px-4 py-3">
          <Icon name="plus" size={17} /> New form
        </Link>
      </header>

      <form method="get" className="mt-8 flex flex-wrap items-end gap-3" role="search">
        <div className="min-w-[220px] flex-1">
          <label className="label" htmlFor="q">
            Search forms
          </label>
          <input
            id="q"
            name="q"
            className="field"
            defaultValue={q}
            placeholder="Search by title or description"
          />
        </div>
        <div>
          <label className="label" htmlFor="status">
            Status
          </label>
          <select id="status" name="status" className="field" defaultValue={status ?? ""}>
            <option value="">All statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="closed">Closed</option>
          </select>
        </div>
        <div>
          <label className="label" htmlFor="sort">
            Sort by
          </label>
          <select id="sort" name="sort" className="field" defaultValue={sort}>
            <option value="updated">Recently updated</option>
            <option value="created">Recently created</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>
        <button type="submit" className="btn-quiet px-4 py-2.5">
          Filter
        </button>
      </form>

      <div className="mt-6">
        <FormsTable forms={result.items} />
      </div>

      {result.totalPages > 1 && (
        <nav className="mt-6 flex items-center justify-center gap-2" aria-label="Pagination">
          {Array.from({ length: result.totalPages }, (_, index) => index + 1).map(
            (pageNumber) => {
              const params = new URLSearchParams(query);
              params.set("page", String(pageNumber));
              return (
                <Link
                  key={pageNumber}
                  href={`/forms?${params.toString()}`}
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
            },
          )}
        </nav>
      )}
    </div>
    </AppShell>
  );
}
