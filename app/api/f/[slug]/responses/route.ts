import { NextResponse } from "next/server";
import { fail, handleError, ok, readJson } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { validateSubmission, visibleQuestions } from "@/lib/forms";
import { responseNotifier } from "@/lib/adapters/notifier";
import { webhooks } from "@/lib/adapters/webhooks";
import { getPublicForm, toResponseDTO } from "@/lib/queries";
import { responseSubmitSchema } from "@/lib/schemas";
import type { AnswerValue } from "@/models/Response";
import { Response } from "@/models/Response";

type Ctx = RouteContext<"/api/f/[slug]/responses">;

export async function POST(request: Request, context: Ctx) {
  try {
    const { slug } = await context.params;
    const body = responseSubmitSchema.parse(await readJson(request));
    await connectDB();

    const form = await getPublicForm(slug);
    if (!form) return fail("This form could not be found", 404);
    if (form.status === "closed") {
      return fail("This form is closed and is no longer accepting responses.", 403);
    }
    if (form.status !== "published") {
      return fail("This form is not published yet.", 403);
    }

    const questionIds = new Set(form.questions.map((question) => question.id));
    const seen = new Set<string>();
    for (const answer of body.answers) {
      if (seen.has(answer.questionId)) {
        return fail("Each question can only be answered once.", 400);
      }
      seen.add(answer.questionId);
    }

    const answersMap: Record<string, AnswerValue> = {};
    for (const answer of body.answers) answersMap[answer.questionId] = answer.value;

    const issues = validateSubmission(form.questions, answersMap, body.complete);
    if (issues.length) {
      return NextResponse.json(
        { error: issues[0].message, issues },
        { status: 400 },
      );
    }

    const visibleIds = new Set(
      visibleQuestions(form.questions, answersMap).map((question) => question.id),
    );
    const accepted = body.answers.filter(
      (answer) => questionIds.has(answer.questionId) && visibleIds.has(answer.questionId),
    );

    const existing = await Response.findOne({ form: form.id, sessionId: body.sessionId });
    const merged = new Map(existing?.answers.map((answer) => [answer.questionId, answer]) ?? []);
    const now = new Date();
    for (const answer of accepted) {
      merged.set(answer.questionId, {
        questionId: answer.questionId,
        value: answer.value,
        answeredAt: now,
      });
    }

    const status =
      body.complete || existing?.status === "complete" ? "complete" : "partial";
    let saved;
    if (existing) {
      existing.answers = [...merged.values()];
      existing.status = status;
      existing.completedAt =
        status === "complete" ? (existing.completedAt ?? now) : null;
      await existing.save();
      saved = existing;
    } else {
      saved = await Response.create({
        form: form.id,
        sessionId: body.sessionId,
        answers: [...merged.values()],
        status,
        startedAt: now,
        completedAt: status === "complete" ? now : null,
      });
    }

    const justCompleted = status === "complete" && existing?.status !== "complete";
    if (justCompleted) {
      await responseNotifier.deliver({
        formId: form.id,
        formTitle: form.title,
        sessionId: body.sessionId,
        completed: true,
        answerCount: saved.answers.length,
        submittedAt: now.toISOString(),
      });
      await webhooks.dispatch({
        type: "response.completed",
        formId: form.id,
        formTitle: form.title,
        at: now.toISOString(),
      });
    }

    return ok({ response: toResponseDTO(saved), completed: status === "complete" });
  } catch (error) {
    return handleError(error);
  }
}
