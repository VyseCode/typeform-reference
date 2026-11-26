import { Types } from "mongoose";
import { getSession } from "@/lib/session";
import { fail, handleError, ok } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { logicTargetError } from "@/lib/form-service";
import { getFormDetail, getOwnedForm } from "@/lib/queries";
import { webhooks } from "@/lib/adapters/webhooks";
import { Form } from "@/models/Form";

type Ctx = RouteContext<"/api/forms/[id]/publish">;

export async function POST(_request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid form id", 400);
    await connectDB();

    const form = await getOwnedForm(id, session.userId);
    if (!form) return fail("Form not found", 404);

    const detail = await getFormDetail(id, session.userId);
    if (!detail || detail.questions.length === 0) {
      return fail("Add at least one question before publishing this form.", 400);
    }
    const logicError = logicTargetError(detail.questions);
    if (logicError) return fail(logicError, 400);

    for (const question of detail.questions) {
      if (question.options.length) {
        const normalized = question.options.map((option) => option.trim().toLowerCase());
        if (new Set(normalized).size !== normalized.length) {
          return fail(`Remove duplicate options on “${question.title}”.`, 400);
        }
      }
    }

    await Form.updateOne(
      { _id: id, owner: session.userId },
      {
        $set: {
          status: "published",
          publishedAt: form.publishedAt ?? new Date(),
        },
      },
    );
    await webhooks.dispatch({
      type: "form.published",
      formId: id,
      formTitle: form.title,
      at: new Date().toISOString(),
    });

    return ok(await getFormDetail(id, session.userId));
  } catch (error) {
    return handleError(error);
  }
}
