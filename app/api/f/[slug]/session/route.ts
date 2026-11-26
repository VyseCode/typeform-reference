import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { getPublicForm, toResponseDTO } from "@/lib/queries";
import { Response } from "@/models/Response";

type Ctx = RouteContext<"/api/f/[slug]/session">;

export async function GET(request: Request, context: Ctx) {
  try {
    const { slug } = await context.params;
    const sessionId = new URL(request.url).searchParams.get("sessionId") ?? "";
    if (sessionId.length < 3 || sessionId.length > 80) {
      return fail("Invalid session id", 400);
    }
    await connectDB();
    const form = await getPublicForm(slug);
    if (!form) return fail("This form could not be found", 404);

    const response = await Response.findOne({ form: form.id, sessionId }).lean();
    return ok({ response: response ? toResponseDTO(response) : null });
  } catch (error) {
    return handleError(error);
  }
}
