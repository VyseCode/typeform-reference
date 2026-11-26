import Link from "next/link";
import { Icon } from "@/components/Icons";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col lg:flex-row">
      <section className="relative hidden flex-1 flex-col justify-between overflow-hidden bg-[#1b2430] p-12 text-white lg:flex">
        <div className="pointer-events-none absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-40 -left-24 h-[28rem] w-[28rem] rounded-full border border-white/10" />
        <Link href="/" className="relative flex items-center gap-2.5 text-lg font-semibold">
          <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#e4573d]">
            <Icon name="logo" size={19} />
          </span>
          Forma
        </Link>
        <div className="relative max-w-md">
          <p className="eyebrow !text-[#f3a792]">A calmer way to ask</p>
          <h2 className="font-display mt-4 text-5xl leading-[1.1] tracking-tight">
            One question at a time.
            <br />
            <span className="text-[#f3a792]">A better answer every time.</span>
          </h2>
          <p className="mt-6 text-sm leading-7 text-white/65">
            Build forms that feel like a conversation, then watch the answers
            turn into something you can actually use.
          </p>
        </div>
        <p className="relative text-xs text-white/40">
          Forma · reference implementation · local demo
        </p>
      </section>

      <section className="flex flex-1 flex-col bg-[var(--paper)] px-5 py-8 sm:px-10">
        <Link
          href="/"
          className="flex items-center gap-2 self-start text-sm font-semibold lg:hidden"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#e4573d] text-white">
            <Icon name="logo" size={17} />
          </span>
          Forma
        </Link>
        <div className="flex flex-1 items-center justify-center py-10">{children}</div>
      </section>
    </main>
  );
}
