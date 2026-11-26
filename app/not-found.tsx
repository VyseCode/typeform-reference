import Link from "next/link";
import { Icon } from "@/components/Icons";

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#fbf8f3] px-5">
      <div className="surface max-w-md p-9 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#f7e6e1] text-[var(--accent-dark)]">
          <Icon name="alert" size={26} />
        </span>
        <p className="eyebrow mt-6">404</p>
        <h1 className="font-display mt-2 text-4xl tracking-tight">Nothing lives here.</h1>
        <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
          The page or form you were looking for could not be found. It may have
          been deleted or the link may be incomplete.
        </p>
        <Link href="/" className="btn-primary mt-8 px-5 py-2.5">
          Go home <Icon name="arrow" size={15} />
        </Link>
      </div>
    </main>
  );
}
