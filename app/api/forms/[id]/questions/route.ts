import { Types } from "mongoose";
import { getSession } from "@/lib/session";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { toQuestionDTO } from "@/lib/queries";
import { questionCreateSchema } from "@/lib/schemas";
import { getOwnedForm } from "@/lib/queries";
import { Question } from "@/models/Question";

type Ctx = RouteContext<"/api/forms/[id]/questions">;

export async function POST(request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid form id", 400);
    const body = questionCreateSchema.parse(await readJson(request));
    await connectDB();

    const form = await getOwnedForm(id, session.userId);
    if (!form) return fail("Form not found", 404);

    const existing = await Question.find({ form: id })
      .select("_id order")
      .lean();
    const nextOrder = existing.reduce((max, question) => Math.max(max, question.order), -1) + 1;

    if (body.logic) {
      const target = existing.find(
        (question) => question._id.toString() === body.logic?.questionId,
      );
      if (!target) {
        return fail("Logic references a question that is not in this form.", 400);
      }
      if (target.order >= nextOrder) {
        return fail("Logic must reference a question that comes before this one.", 400);
      }
    }

    const question = await Question.create({
      form: id,
      type: body.type,
      title: body.title,
      description: body.description ?? "",
      required: body.required ?? false,
      options: body.options ?? [],
      ratingMax: body.ratingMax ?? 5,
      order: nextOrder,
      logic: body.logic ?? null,
    });

    return ok(toQuestionDTO(question), 201);
  } catch (error) {
    return handleError(error);
  }
}
