import Link from "next/link";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getPublicForm } from "@/lib/queries";
import { Icon } from "@/components/Icons";

export default async function DonePage(props: PageProps<"/f/[slug]/done">) {
  const { slug } = await props.params;
  await connectDB();
  const form = await getPublicForm(slug);
  if (!form) notFound();

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#fbf8f3] px-5">
      <div className="surface max-w-lg p-9 text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#e5f1ea] text-[#2a6a55]">
          <Icon name="check" size={26} />
        </span>
        <p className="eyebrow mt-6">Response recorded</p>
        <h1 className="font-display mt-2 text-4xl tracking-tight">You are all set.</h1>
        <p className="mt-3 text-sm leading-7 text-[var(--ink-soft)]">
          Your answers to “{form.title}” were saved.
          {form.status === "closed" ? " This form is now closed to new responses." : ""}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={`/f/${slug}`} className="btn-primary px-5 py-2.5">
            Fill it again <Icon name="arrow" size={15} />
          </Link>
          <Link href="/" className="btn-quiet px-5 py-2.5">
            About Forma
          </Link>
        </div>
      </div>
    </main>
  );
}
