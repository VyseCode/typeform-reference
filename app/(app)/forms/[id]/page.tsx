import { notFound, redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { connectDB } from "@/lib/db";
import { getFormDetail } from "@/lib/queries";
import { FormBuilder } from "@/components/FormBuilder";
import { AppShell } from "@/components/AppShell";

export default async function BuilderPage(props: PageProps<"/forms/[id]">) {
  const { id } = await props.params;
  const session = await getSession();
  if (!session) redirect("/login");
  await connectDB();
  const detail = await getFormDetail(id, session.userId);
  if (!detail) notFound();
  return (
    <AppShell>
      <FormBuilder key={JSON.stringify(detail)} initial={detail} />
    </AppShell>
  );
}
