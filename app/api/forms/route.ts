import { getSession } from "@/lib/session";
import {
  fail,
  handleError,
  ok,
  paginationParams,
  readJson,
} from "@/lib/api";
import { connectDB } from "@/lib/db";
import { makePublicSlug } from "@/lib/forms";
import { listForms } from "@/lib/queries";
import { formCreateSchema } from "@/lib/schemas";
import { Form } from "@/models/Form";

export async function GET(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    await connectDB();

    const params = new URL(request.url).searchParams;
    const statusParam = params.get("status");
    const status =
      statusParam === "draft" || statusParam === "published" || statusParam === "closed"
        ? statusParam
        : undefined;
    const sortParam = params.get("sort");
    const sort =
      sortParam === "title" || sortParam === "created" ? sortParam : "updated";

    const result = await listForms(session.userId, {
      ...paginationParams(params),
      q: params.get("q")?.trim() || undefined,
      status,
      sort,
    });
    return ok(result);
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) return fail("You must be signed in", 401);
    const body = formCreateSchema.parse(await readJson(request));
    await connectDB();

    const form = await Form.create({
      owner: session.userId,
      title: body.title,
      description: body.description ?? "",
      theme: {
        accent: body.theme?.accent ?? "#e4573d",
        display: body.theme?.display ?? "serif",
      },
      settings: {
        oneQuestionAtATime: body.settings?.oneQuestionAtATime ?? true,
        progressBar: body.settings?.progressBar ?? true,
        showQuestionNumbers: body.settings?.showQuestionNumbers ?? false,
      },
      status: "draft",
      publicSlug: makePublicSlug(body.title),
      publishedAt: null,
    });

    return ok(
      {
        id: form._id.toString(),
        title: form.title,
        description: form.description,
        status: form.status,
        publicSlug: form.publicSlug,
        questionCount: 0,
        questions: [],
      },
      201,
    );
  } catch (error) {
    return handleError(error);
  }
}
