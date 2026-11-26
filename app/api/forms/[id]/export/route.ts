import { Types } from "mongoose";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { fail, handleError } from "@/lib/api";
import { connectDB } from "@/lib/db";
import { csvCell, displayAnswer } from "@/lib/forms";
import { getFormDetail, getOwnedForm, toResponseDTO } from "@/lib/queries";
import { Response } from "@/models/Response";

type Ctx = RouteContext<"/api/forms/[id]/export">;

export async function GET(_request: Request, context: Ctx) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const { id } = await context.params;
    if (!Types.ObjectId.isValid(id)) return fail("Invalid form id", 400);
    await connectDB();
    if (!(await getOwnedForm(id, session.userId))) return fail("Form not found", 404);

    const detail = await getFormDetail(id, session.userId);
    const docs = await Response.find({ form: id })
      .sort({ startedAt: -1 })
      .limit(5000)
      .lean();
    const responses = docs.map(toResponseDTO);
    const titles = detail?.questions.map((question) => question.title) ?? [];
    const ids = detail?.questions.map((question) => question.id) ?? [];

    const lines = [
      ["Session ID", "Status", "Started at", "Completed at", ...titles]
        .map(csvCell)
        .join(","),
      ...responses.map((response) => {
        const byQuestion = new Map(response.answers.map((answer) => [answer.questionId, answer.value]));
        return [
          response.sessionId,
          response.status,
          response.startedAt,
          response.completedAt ?? "",
          ...ids.map((questionId) => displayAnswer(byQuestion.get(questionId))),
        ]
          .map(csvCell)
          .join(",");
      }),
    ];

    const filename = `${(detail?.title ?? "form").replace(/[^a-z0-9-]+/gi, "-").toLowerCase()}.csv`;
    return new NextResponse(lines.join("\r\n") + "\r\n", {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleError(error);
  }
}
