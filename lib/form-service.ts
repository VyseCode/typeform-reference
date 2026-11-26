import { Question } from "@/models/Question";
import type { QuestionDTO } from "@/lib/types";

export function logicTargetError(questions: QuestionDTO[]): string | null {
  const byId = new Map(questions.map((question) => [question.id, question]));
  for (const question of questions) {
    if (!question.logic) continue;
    const target = byId.get(question.logic.questionId);
    if (!target) {
      return `“${question.title}” has logic that references a missing question.`;
    }
    if (target.order >= question.order) {
      return `“${question.title}” has logic that references a question that comes after it.`;
    }
  }
  return null;
}

export async function setQuestionOrders(formId: string, ids: string[]): Promise<void> {
  await Question.updateMany(
    { form: formId },
    [{ $set: { order: { $add: ["$order", 10000] } } }],
    { updatePipeline: true },
  );
  await Promise.all(
    ids.map((id, index) =>
      Question.updateOne({ _id: id, form: formId }, { $set: { order: index } }),
    ),
  );
}

export async function reindexQuestions(formId: string): Promise<string[]> {
  const docs = await Question.find({ form: formId })
    .sort({ order: 1 })
    .select("_id")
    .lean();
  const ids = docs.map((doc) => doc._id.toString());
  await setQuestionOrders(formId, ids);
  return ids;
}
