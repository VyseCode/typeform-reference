import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { getPublicForm } from "@/lib/queries";
import { Form } from "@/models/Form";

type Ctx = RouteContext<"/api/f/[slug]">;

export async function GET(_request: Request, context: Ctx) {
  try {
    const { slug } = await context.params;
    await connectDB();
    const form = await getPublicForm(slug);
    if (!form) return fail("This form could not be found", 404);
    await Form.updateOne({ _id: form.id }, { $inc: { viewsCount: 1 } });
    return ok(form);
  } catch (error) {
    return handleError(error);
  }
}
