import { Types } from "mongoose";
import { getSession } from "@/lib/session";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { setQuestionOrders } from "@/lib/form-service";
import { getFormDetail, getOwnedForm } from "@/lib/queries";
import { reorderSchema } from "@/lib/schemas";

type Ctx = RouteContext<"/api/forms/[id]/questions/reorder">;

export async function POST(request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid form id", 400);
    const body = reorderSchema.parse(await readJson(request));
    await connectDB();

    const form = await getOwnedForm(id, session.userId);
    if (!form) return fail("Form not found", 404);

    const detail = await getFormDetail(id, session.userId);
    const existingIds = detail?.questions.map((question) => question.id) ?? [];
    const unique = new Set(body.ids);
    if (
      unique.size !== body.ids.length ||
      body.ids.length !== existingIds.length ||
      body.ids.some((questionId) => !existingIds.includes(questionId))
    ) {
      return fail("Provide every question id exactly once.", 400);
    }

    const newOrder = new Map(body.ids.map((questionId, index) => [questionId, index]));
    for (const question of detail?.questions ?? []) {
      if (!question.logic) continue;
      const targetOrder = newOrder.get(question.logic.questionId);
      if (targetOrder === undefined || targetOrder >= (newOrder.get(question.id) ?? 0)) {
        return fail(
          `Move “${question.title}” logic dependency before it, or clear the rule.`,
          400,
        );
      }
    }

    await setQuestionOrders(id, body.ids);
    return ok(await getFormDetail(id, session.userId));
  } catch (error) {
    return handleError(error);
  }
}
