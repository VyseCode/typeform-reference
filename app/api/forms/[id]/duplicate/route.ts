import { Types } from "mongoose";
import { getSession } from "@/lib/session";
import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { makePublicSlug } from "@/lib/forms";
import { getFormDetail, getOwnedForm } from "@/lib/queries";
import { Form } from "@/models/Form";
import { Question } from "@/models/Question";

type Ctx = RouteContext<"/api/forms/[id]/duplicate">;

export async function POST(_request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid form id", 400);
    await connectDB();

    const form = await getOwnedForm(id, session.userId);
    if (!form) return fail("Form not found", 404);

    const copy = await Form.create({
      owner: session.userId,
      title: `${form.title.slice(0, 112)} (copy)`,
      description: form.description,
      theme: form.theme,
      settings: form.settings,
      status: "draft",
      publicSlug: makePublicSlug(form.title),
      publishedAt: null,
    });

    const originals = await Question.find({ form: id }).sort({ order: 1 }).lean();
    const idMap = new Map<string, string>();
    for (const question of originals) {
      idMap.set(question._id.toString(), new Types.ObjectId().toString());
    }

    await Question.insertMany(
      originals.map((question, index) => {
        const newId = idMap.get(question._id.toString())!;
        const logic = question.logic
          ? {
              questionId: idMap.get(question.logic.questionId) ?? question.logic.questionId,
              operator: question.logic.operator,
              value: question.logic.value,
              action: question.logic.action,
            }
          : null;
        return {
          _id: new Types.ObjectId(newId),
          form: copy._id,
          type: question.type,
          title: question.title,
          description: question.description,
          required: question.required,
          options: question.options,
          ratingMax: question.ratingMax,
          order: index,
          logic: idMap.has(question.logic?.questionId ?? "") ? logic : null,
        };
      }),
    );

    return ok(await getFormDetail(copy._id.toString(), session.userId), 201);
  } catch (error) {
    return handleError(error);
  }
}
