"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icons";

type RecentForm = { id: string; title: string };

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [userName, setUserName] = useState("Your workspace");
  const [userEmail, setUserEmail] = useState("");
  const [recent, setRecent] = useState<RecentForm[]>([]);

  useEffect(() => {
    Promise.all([fetch("/api/auth/me"), fetch("/api/forms?limit=5")])
      .then(async ([meResponse, formsResponse]) => {
        const me = (await meResponse.json()) as { user?: { name: string; email: string } };
        const forms = (await formsResponse.json()) as {
          items?: Array<{ id: string; title: string }>;
        };
        if (me.user) {
          setUserName(me.user.name);
          setUserEmail(me.user.email);
        }
        setRecent(forms.items ?? []);
      })
      .catch(() => setRecent([]));
  }, []);

  async function signOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  const nav = [
    { href: "/forms", label: "All forms", icon: "grid" as const },
    { href: "/forms/new", label: "New form", icon: "plus" as const },
  ];

  return (
    <>
      <div className="flex items-center justify-between border-b border-[var(--line)] bg-[var(--paper)] px-4 py-3 lg:hidden">
        <Link href="/forms" className="flex items-center gap-2 font-semibold">
          <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[var(--accent)] text-white">
            <Icon name="logo" size={17} />
          </span>
          Forma
        </Link>
        <button
          type="button"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="btn-quiet px-2.5 py-2"
        >
          <Icon name={open ? "close" : "menu"} size={18} />
        </button>
      </div>

      {open && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-20 bg-black/25 lg:hidden"
        />
      )}

      <aside
        className={`fixed bottom-0 left-0 top-0 z-30 flex w-[260px] shrink-0 flex-col border-r border-[var(--line)] bg-[#f6f2eb] px-4 py-6 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Link
          href="/forms"
          onClick={() => setOpen(false)}
          className="mb-9 flex items-center gap-2.5 px-2 text-lg font-semibold tracking-tight"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--accent)] text-white">
            <Icon name="logo" size={19} />
          </span>
          Forma
        </Link>

        <p className="eyebrow mb-2 px-3">Workspace</p>
        <nav className="space-y-1" aria-label="Main navigation">
          {nav.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-white text-[var(--ink)] shadow-[0_1px_2px_rgba(27,36,48,.06)]"
                    : "text-[var(--ink-soft)] hover:bg-white/70 hover:text-[var(--ink)]"
                }`}
              >
                <Icon name={item.icon} size={17} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-9 min-h-0 flex-1">
          <p className="eyebrow mb-2 px-3">Recent</p>
          {recent.length === 0 ? (
            <p className="px-3 text-xs leading-5 text-[var(--ink-soft)]">
              Forms you open will show up here.
            </p>
          ) : (
            <div className="space-y-0.5">
              {recent.map((form) => (
                <Link
                  key={form.id}
                  href={`/forms/${form.id}`}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-[var(--ink-soft)] transition hover:bg-white/70 hover:text-[var(--ink)]"
                >
                  <Icon name="form" size={14} className="shrink-0 opacity-70" />
                  <span className="truncate">{form.title}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-[var(--line)] pt-4">
          <div className="flex items-center gap-2.5 rounded-[10px] px-2 py-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#e6ded2] text-xs font-bold text-[#6b5b47]">
              {userName.slice(0, 1)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-semibold">{userName}</span>
              <span className="block truncate text-[11px] text-[var(--ink-soft)]">
                {userEmail}
              </span>
            </span>
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              aria-label="Sign out"
              title="Sign out"
              className="rounded-lg p-1.5 text-[var(--ink-soft)] transition hover:bg-white hover:text-[var(--accent-dark)] disabled:opacity-50"
            >
              <Icon name="logout" size={17} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
