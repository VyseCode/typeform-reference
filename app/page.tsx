import Link from "next/link";
import { Icon } from "@/components/Icons";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col bg-[var(--paper)]">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-lg font-semibold">
          <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--accent)] text-white">
            <Icon name="logo" size={19} />
          </span>
          Forma
        </Link>
        <nav className="flex items-center gap-3 text-sm font-medium">
          <Link href="/login" className="px-2 text-[var(--ink-soft)] hover:text-[var(--ink)]">
            Sign in
          </Link>
          <Link href="/register" className="btn-primary">
            Start building
          </Link>
        </nav>
      </header>

      <section className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-start px-5 pb-14 pt-12 sm:px-8 sm:pt-20">
        <p className="eyebrow">A form builder with better manners</p>
        <h1 className="font-display mt-6 max-w-4xl text-5xl leading-[1.05] tracking-tight sm:text-7xl">
          Ask one question.
          <br />
          <span className="text-[var(--accent)]">Get a real answer.</span>
        </h1>
        <p className="mt-7 max-w-xl text-lg leading-8 text-[var(--ink-soft)]">
          Forma turns a list of questions into a conversation — with conditional
          paths, thoughtful validation, and analytics that tell you what people
          actually said.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <Link href="/register" className="btn-primary px-5 py-3">
            Build your first form <Icon name="arrow" size={16} />
          </Link>
          <Link
            href="/f/customer-feedback-q3-2026-a1b2c3"
            className="btn-quiet px-5 py-3"
          >
            <Icon name="eye" size={16} /> Try a live form
          </Link>
        </div>

        <div className="mt-16 grid w-full gap-4 sm:grid-cols-3">
          {[
            {
              icon: "spark" as const,
              title: "Conversational by default",
              copy: "One question at a time, a quiet progress bar, and logic that follows the answers people give.",
            },
            {
              icon: "chart" as const,
              title: "Answers you can read",
              copy: "Completion rates, per-question breakdowns and CSV exports, ready the moment responses arrive.",
            },
            {
              icon: "activity" as const,
              title: "Workflows you can swap",
              copy: "Notifications and webhooks run locally out of the box, behind interfaces built for real providers.",
            },
          ].map((feature) => (
            <div key={feature.title} className="surface p-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#f7e6e1] text-[var(--accent-dark)]">
                <Icon name={feature.icon} size={19} />
              </span>
              <h2 className="mt-4 font-display text-xl">{feature.title}</h2>
              <p className="mt-2 text-sm leading-6 text-[var(--ink-soft)]">{feature.copy}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-[var(--line)] px-5 py-6 text-xs text-[var(--ink-soft)] sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
          <span>Forma · reference implementation inspired by Typeform</span>
          <span>Local demo · no external services connected</span>
        </div>
      </footer>
    </main>
  );
}
