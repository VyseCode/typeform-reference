import { Types } from "mongoose";
import { getSession } from "@/lib/session";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { reindexQuestions } from "@/lib/form-service";
import { getOwnedForm, toQuestionDTO } from "@/lib/queries";
import { questionPatchSchema, questionCreateSchema } from "@/lib/schemas";
import { Question } from "@/models/Question";
import { Response } from "@/models/Response";

type Ctx = RouteContext<"/api/forms/[id]/questions/[qid]">;

export async function PATCH(request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id, qid } = await context.params;
    if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(qid)) {
      return fail("Invalid question id", 400);
    }
    const patch = questionPatchSchema.parse(await readJson(request));
    await connectDB();

    const form = await getOwnedForm(id, session.userId);
    if (!form) return fail("Form not found", 404);

    const existing = await Question.findOne({ _id: qid, form: id }).lean();
    if (!existing) return fail("Question not found", 404);

    const merged = questionCreateSchema.parse({ ...existing, ...patch });
    if (merged.logic) {
      if (merged.logic.questionId === qid) {
        return fail("A question cannot depend on itself.", 400);
      }
      const target = await Question.findOne({ _id: merged.logic.questionId, form: id })
        .select("order")
        .lean();
      if (!target) {
        return fail("Logic references a question that is not in this form.", 400);
      }
      if (target.order >= existing.order) {
        return fail("Logic must reference a question that comes before this one.", 400);
      }
    }

    const updated = await Question.findOneAndUpdate(
      { _id: qid, form: id },
      {
        $set: {
          type: merged.type,
          title: merged.title,
          description: merged.description ?? "",
          required: merged.required ?? false,
          options: merged.options ?? [],
          ratingMax: merged.ratingMax ?? 5,
          logic: merged.logic ?? null,
        },
      },
      { returnDocument: "after" },
    );
    if (!updated) return fail("Question not found", 404);
    return ok(toQuestionDTO(updated));
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id, qid } = await context.params;
    if (!Types.ObjectId.isValid(id) || !Types.ObjectId.isValid(qid)) {
      return fail("Invalid question id", 400);
    }
    await connectDB();

    const form = await getOwnedForm(id, session.userId);
    if (!form) return fail("Form not found", 404);
    if (!(await Question.exists({ _id: qid, form: id }))) {
      return fail("Question not found", 404);
    }

    const answersRetained = await Response.countDocuments({
      form: id,
      "answers.questionId": qid,
    });
    const cleared = await Question.updateMany(
      { form: id, "logic.questionId": qid },
      { $set: { logic: null } },
    );
    await Question.deleteOne({ _id: qid, form: id });
    await reindexQuestions(id);

    return ok({
      ok: true,
      answersRetained,
      logicCleared: cleared.modifiedCount,
    });
  } catch (error) {
    return handleError(error);
  }
}
