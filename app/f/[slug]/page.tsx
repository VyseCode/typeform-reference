import { notFound } from "next/navigation";
import { connectDB } from "@/lib/db";
import { getPublicForm } from "@/lib/queries";
import { FormFiller } from "@/components/FormFiller";

export default async function PublicFormPage(props: PageProps<"/f/[slug]">) {
  const { slug } = await props.params;
  await connectDB();
  const form = await getPublicForm(slug);
  if (!form) notFound();
  return <FormFiller form={form} />;
}
