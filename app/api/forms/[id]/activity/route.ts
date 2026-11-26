import { Types } from "mongoose";
import { getSession } from "@/lib/session";
import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { getOwnedForm, listNotifications } from "@/lib/queries";

type Ctx = RouteContext<"/api/forms/[id]/activity">;

export async function GET(_request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid form id", 400);
    await connectDB();
    if (!(await getOwnedForm(id, session.userId))) return fail("Form not found", 404);
    return ok({ items: await listNotifications(id) });
  } catch (error) {
    return handleError(error);
  }
}
