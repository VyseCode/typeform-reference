import { Types } from "mongoose";
import { getSession } from "@/lib/session";
import { fail, handleError, ok, paginationParams } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { getOwnedForm, listResponses } from "@/lib/queries";

type Ctx = RouteContext<"/api/forms/[id]/responses">;

export async function GET(request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid form id", 400);
    await connectDB();
    if (!(await getOwnedForm(id, session.userId))) return fail("Form not found", 404);

    const params = new URL(request.url).searchParams;
    const statusParam = params.get("status");
    const result = await listResponses(id, {
      ...paginationParams(params),
      status: statusParam === "complete" || statusParam === "partial" ? statusParam : undefined,
    });
    return ok(result);
  } catch (error) {
    return handleError(error);
  }
}
