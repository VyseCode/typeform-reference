import { Types } from "mongoose";
import { Form } from "@/models/Form";
import { Question } from "@/models/Question";
import { Response } from "@/models/Response";
import { Notification } from "@/models/Notification";
import { displayAnswer } from "@/lib/forms";
import type { AnswerValue } from "@/models/Response";
import type {
  AnalyticsDTO,
  FormDTO,
  FormDetailDTO,
  NotificationDTO,
  PageResult,
  PublicFormDTO,
  QuestionDTO,
  ResponseDTO,
} from "@/lib/types";

type LeanForm = {
  _id: Types.ObjectId;
  title: string;
  description: string;
  theme: { accent: string; display: "serif" | "sans" };
  settings: {
    oneQuestionAtATime: boolean;
    progressBar: boolean;
    showQuestionNumbers: boolean;
  };
  status: FormDTO["status"];
  publicSlug: string;
  viewsCount?: number;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

type LeanQuestion = {
  _id: Types.ObjectId;
  type: QuestionDTO["type"];
  title: string;
  description: string;
  required: boolean;
  options: string[];
  ratingMax: number;
  order: number;
  logic: QuestionDTO["logic"];
};

type LeanResponse = {
  _id: Types.ObjectId;
  sessionId: string;
  status: "partial" | "complete";
  startedAt: Date;
  completedAt: Date | null;
  answers: Array<{ questionId: string; value: unknown; answeredAt: Date }>;
};

function serializeForm(form: LeanForm, questionCount: number): FormDTO {
  return {
    id: form._id.toString(),
    title: form.title,
    description: form.description ?? "",
    theme: {
      accent: form.theme?.accent || "#e4573d",
      display: form.theme?.display === "sans" ? "sans" : "serif",
    },
    settings: {
      oneQuestionAtATime: form.settings?.oneQuestionAtATime !== false,
      progressBar: form.settings?.progressBar !== false,
      showQuestionNumbers: form.settings?.showQuestionNumbers === true,
    },
    status: form.status,
    publicSlug: form.publicSlug,
    viewsCount: form.viewsCount ?? 0,
    publishedAt: form.publishedAt ? form.publishedAt.toISOString() : null,
    questionCount,
    createdAt: form.createdAt.toISOString(),
    updatedAt: form.updatedAt.toISOString(),
  };
}

export function toQuestionDTO(question: LeanQuestion): QuestionDTO {
  return {
    id: question._id.toString(),
    type: question.type,
    title: question.title,
    description: question.description ?? "",
    required: question.required === true,
    options: question.options ?? [],
    ratingMax: question.ratingMax || 5,
    order: question.order,
    logic: question.logic ?? null,
  };
}

export function toResponseDTO(response: LeanResponse): ResponseDTO {
  return {
    id: response._id.toString(),
    sessionId: response.sessionId,
    status: response.status,
    startedAt: response.startedAt.toISOString(),
    completedAt: response.completedAt ? response.completedAt.toISOString() : null,
    answers: (response.answers ?? []).map((answer) => ({
      questionId: answer.questionId,
      value: answer.value as ResponseDTO["answers"][number]["value"],
      answeredAt: answer.answeredAt.toISOString(),
    })),
  };
}

export async function listForms(
  ownerId: string,
  options: {
    page: number;
    limit: number;
    q?: string;
    status?: FormDTO["status"];
    sort?: "updated" | "created" | "title";
  },
): Promise<PageResult<FormDTO>> {
  const filter: Record<string, unknown> = { owner: new Types.ObjectId(ownerId) };
  if (options.status) filter.status = options.status;
  if (options.q) {
    const escaped = options.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { title: new RegExp(escaped, "i") },
      { description: new RegExp(escaped, "i") },
    ];
  }

  const sort: Record<string, 1 | -1> =
    options.sort === "title"
      ? { title: 1 }
      : options.sort === "created"
        ? { createdAt: -1 }
        : { updatedAt: -1 };

  const [docs, total, counts] = await Promise.all([
    Form.find(filter)
      .sort(sort)
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean() as unknown as Promise<LeanForm[]>,
    Form.countDocuments(filter),
    Question.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $group: { _id: "$form", count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(counts.map((row) => [row._id.toString(), row.count]));
  return {
    items: docs.map((doc) => serializeForm(doc, countMap.get(doc._id.toString()) ?? 0)),
    page: options.page,
    limit: options.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / options.limit)),
  };
}

export async function getOwnedForm(formId: string, ownerId: string): Promise<LeanForm | null> {
  if (!Types.ObjectId.isValid(formId)) return null;
  const doc = (await Form.findOne({ _id: formId, owner: ownerId }).lean()) as
    | LeanForm
    | null;
  return doc;
}

export async function getFormDetail(
  formId: string,
  ownerId: string,
): Promise<FormDetailDTO | null> {
  const form = await getOwnedForm(formId, ownerId);
  if (!form) return null;
  const questions = (await Question.find({ form: formId })
    .sort({ order: 1 })
    .lean()) as unknown as LeanQuestion[];
  return {
    ...serializeForm(form, questions.length),
    questions: questions.map(toQuestionDTO),
  };
}

export async function getPublicForm(slug: string): Promise<PublicFormDTO | null> {
  const form = (await Form.findOne({ publicSlug: slug }).lean()) as LeanForm | null;
  if (!form) return null;
  const questions = (await Question.find({ form: form._id })
    .sort({ order: 1 })
    .lean()) as unknown as LeanQuestion[];
  return {
    id: form._id.toString(),
    title: form.title,
    description: form.description ?? "",
    status: form.status,
    publicSlug: form.publicSlug,
    theme: {
      accent: form.theme?.accent || "#e4573d",
      display: form.theme?.display === "sans" ? "sans" : "serif",
    },
    settings: {
      oneQuestionAtATime: form.settings?.oneQuestionAtATime !== false,
      progressBar: form.settings?.progressBar !== false,
      showQuestionNumbers: form.settings?.showQuestionNumbers === true,
    },
    questions: questions.map(toQuestionDTO),
  };
}

export async function listResponses(
  formId: string,
  options: { page: number; limit: number; status?: "partial" | "complete" },
): Promise<PageResult<ResponseDTO>> {
  const filter: Record<string, unknown> = { form: new Types.ObjectId(formId) };
  if (options.status) filter.status = options.status;
  const [docs, total] = await Promise.all([
    Response.find(filter)
      .sort({ startedAt: -1 })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean() as unknown as Promise<LeanResponse[]>,
    Response.countDocuments(filter),
  ]);
  return {
    items: docs.map(toResponseDTO),
    page: options.page,
    limit: options.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / options.limit)),
  };
}

export async function getAnalytics(formId: string): Promise<AnalyticsDTO> {
  const objectId = new Types.ObjectId(formId);
  const [totalSessions, completed, partial, questions, aggregations] = await Promise.all([
    Response.countDocuments({ form: objectId }),
    Response.countDocuments({ form: objectId, status: "complete" }),
    Response.countDocuments({ form: objectId, status: "partial" }),
    Question.find({ form: objectId })
      .sort({ order: 1 })
      .select("title type")
      .lean() as unknown as Promise<Array<{ _id: Types.ObjectId; title: string; type: QuestionDTO["type"] }>>,
    Response.aggregate<{
      _id: string;
      count: number;
      values: unknown[];
    }>([
      { $match: { form: objectId } },
      { $unwind: "$answers" },
      {
        $group: {
          _id: "$answers.questionId",
          count: { $sum: 1 },
          values: { $push: "$answers.value" },
        },
      },
    ]),
  ]);

  const byQuestion = new Map(aggregations.map((row) => [row._id, row]));
  const knownIds = new Set(questions.map((question) => question._id.toString()));
  let removedAnswers = 0;

  const breakdown = questions.map((question) => {
    const row = byQuestion.get(question._id.toString());
    const values = ((row?.values ?? []) as AnswerValue[]).map(displayAnswer);
    const counts = new Map<string, number>();
    for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
    const distribution = [...counts.entries()]
      .map(([value, count]) => ({ value: value || "(empty)", count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    const numeric = (row?.values ?? []).filter(
      (value): value is number => typeof value === "number" && Number.isFinite(value),
    );
    const average = numeric.length
      ? Math.round((numeric.reduce((sum, value) => sum + value, 0) / numeric.length) * 10) / 10
      : null;

    return {
      questionId: question._id.toString(),
      title: question.title,
      type: question.type,
      answered: row?.count ?? 0,
      skipped: Math.max(0, totalSessions - (row?.count ?? 0)),
      distribution,
      average,
    };
  });

  for (const row of aggregations) {
    if (!knownIds.has(row._id)) removedAnswers += row.count;
  }

  return {
    totalSessions,
    completed,
    partial,
    completionRate: totalSessions
      ? Math.round((completed / totalSessions) * 1000) / 10
      : 0,
    questions: breakdown,
    removedAnswers,
  };
}

export async function listNotifications(formId: string, limit = 30): Promise<NotificationDTO[]> {
  const docs = await Notification.find({ form: formId })
    .sort({ createdAt: -1 })
    .limit(Math.min(limit, 100))
    .lean();
  return docs.map((doc) => ({
    id: doc._id.toString(),
    kind: doc.kind,
    label: doc.label,
    message: doc.message,
    detail: doc.detail ?? "",
    createdAt: doc.createdAt.toISOString(),
  }));
}
