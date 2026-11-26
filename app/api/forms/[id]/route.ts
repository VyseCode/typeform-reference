import { Types } from "mongoose";
import { getSession } from "@/lib/session";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { getFormDetail, getOwnedForm } from "@/lib/queries";
import { formPatchSchema } from "@/lib/schemas";
import { Form } from "@/models/Form";
import { Notification } from "@/models/Notification";
import { Question } from "@/models/Question";
import { Response } from "@/models/Response";

type Ctx = RouteContext<"/api/forms/[id]">;

export async function GET(_request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid form id", 400);
    await connectDB();

    const detail = await getFormDetail(id, session.userId);
    if (!detail) return fail("Form not found", 404);
    return ok(detail);
  } catch (error) {
    return handleError(error);
  }
}

export async function PATCH(request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid form id", 400);
    const body = formPatchSchema.parse(await readJson(request));
    await connectDB();

    const form = await getOwnedForm(id, session.userId);
    if (!form) return fail("Form not found", 404);

    const update: Record<string, unknown> = {};
    if (body.title !== undefined) update.title = body.title;
    if (body.description !== undefined) update.description = body.description;
    if (body.theme) {
      update.theme = {
        accent: body.theme.accent ?? form.theme.accent,
        display: body.theme.display ?? form.theme.display,
      };
    }
    if (body.settings) {
      update.settings = {
        oneQuestionAtATime:
          body.settings.oneQuestionAtATime ?? form.settings.oneQuestionAtATime,
        progressBar: body.settings.progressBar ?? form.settings.progressBar,
        showQuestionNumbers:
          body.settings.showQuestionNumbers ?? form.settings.showQuestionNumbers,
      };
    }

    await Form.updateOne({ _id: id, owner: session.userId }, { $set: update });
    const detail = await getFormDetail(id, session.userId);
    return ok(detail);
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(_request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid form id", 400);
    await connectDB();

    const form = await getOwnedForm(id, session.userId);
    if (!form) return fail("Form not found", 404);

    await Promise.all([
      Question.deleteMany({ form: id }),
      Response.deleteMany({ form: id }),
      Notification.deleteMany({ form: id }),
    ]);
    await Form.deleteOne({ _id: id, owner: session.userId });
    return ok({ ok: true, id });
  } catch (error) {
    return handleError(error);
  }
}
