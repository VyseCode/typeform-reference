import type { QuestionDTO } from "@/lib/types";
import type { AnswerValue } from "@/models/Response";

export type SubmissionIssue = { questionId: string; message: string };

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function makePublicSlug(title: string): string {
  const base = slugify(title) || "form";
  return `${base}-${globalThis.crypto.randomUUID().slice(0, 6)}`;
}

export function hasAnswer(value: AnswerValue | undefined): boolean {
  if (value === undefined || value === null) return false;
  if (Array.isArray(value)) return value.length > 0;
  return String(value).trim().length > 0;
}

function matchesRule(
  operator: string,
  expected: string,
  actual: AnswerValue | undefined,
): boolean {
  if (operator === "is_answered") return hasAnswer(actual);
  if (!hasAnswer(actual)) return operator === "not_equals";

  if (Array.isArray(actual)) {
    const found = actual.includes(expected);
    if (operator === "equals" || operator === "contains") return found;
    if (operator === "not_equals") return !found;
    return false;
  }

  const actualText = String(actual);
  switch (operator) {
    case "equals":
      return actualText === expected;
    case "not_equals":
      return actualText !== expected;
    case "contains":
      return actualText.toLowerCase().includes(expected.toLowerCase());
    case "greater_than":
      return Number.isFinite(Number(actualText)) && Number(actualText) > Number(expected);
    case "less_than":
      return Number.isFinite(Number(actualText)) && Number(actualText) < Number(expected);
    default:
      return false;
  }
}

/** Questions the respondent should see, applying conditional show/hide in order. */
export function visibleQuestions(
  questions: QuestionDTO[],
  answers: Record<string, AnswerValue>,
): QuestionDTO[] {
  const visibility = new Map<string, boolean>();
  const visible: QuestionDTO[] = [];

  for (const question of questions) {
    let show = true;
    const logic = question.logic;
    if (logic) {
      const parent = visibility.get(logic.questionId);
      if (parent === false) {
        show = false;
      } else if (parent === true) {
        const matched = matchesRule(logic.operator, logic.value, answers[logic.questionId]);
        show = logic.action === "show" ? matched : !matched;
      }
    }
    visibility.set(question.id, show);
    if (show) visible.push(question);
  }

  return visible;
}

export function answerError(question: QuestionDTO, value: AnswerValue): string | null {
  switch (question.type) {
    case "short_text":
      if (typeof value !== "string") return "Enter a short text answer.";
      if (value.length > 2000) return "Keep this answer under 2,000 characters.";
      return null;
    case "long_text":
      if (typeof value !== "string") return "Enter a text answer.";
      if (value.length > 10000) return "Keep this answer under 10,000 characters.";
      return null;
    case "email":
      if (typeof value !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
        return "Enter a valid email address.";
      return null;
    case "number":
      if (typeof value !== "number" || !Number.isFinite(value))
        return "Enter a valid number.";
      return null;
    case "single_choice":
      if (typeof value !== "string" || !question.options.includes(value))
        return "Choose one of the available options.";
      return null;
    case "multiple_choice":
      if (
        !Array.isArray(value) ||
        value.length === 0 ||
        value.some((item) => typeof item !== "string" || !question.options.includes(item)) ||
        new Set(value).size !== value.length
      )
        return "Choose at least one available option, without repeats.";
      return null;
    case "rating":
      if (
        typeof value !== "number" ||
        !Number.isInteger(value) ||
        value < 1 ||
        value > question.ratingMax
      )
        return `Choose a rating between 1 and ${question.ratingMax}.`;
      return null;
    case "date":
      if (
        typeof value !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
        Number.isNaN(Date.parse(`${value}T00:00:00Z`))
      )
        return "Enter a date in YYYY-MM-DD format.";
      return null;
    default:
      return "Unsupported question type.";
  }
}

export function validateSubmission(
  questions: QuestionDTO[],
  answers: Record<string, AnswerValue>,
  complete: boolean,
): SubmissionIssue[] {
  const issues: SubmissionIssue[] = [];
  const known = new Map(questions.map((question) => [question.id, question]));

  for (const question of visibleQuestions(questions, answers)) {
    const value = answers[question.id];
    if (!hasAnswer(value)) {
      if (complete && question.required)
        issues.push({
          questionId: question.id,
          message: `“${question.title}” needs an answer before you finish.`,
        });
      continue;
    }
    const error = answerError(question, value);
    if (error) issues.push({ questionId: question.id, message: `${question.title}: ${error}` });
  }

  for (const id of Object.keys(answers)) {
    if (!known.has(id))
      issues.push({ questionId: id, message: "This question is no longer part of the form." });
  }

  return issues;
}

export function csvCell(value: string): string {
  if (/[",\r\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

export function displayAnswer(value: AnswerValue | undefined): string {
  if (value === undefined) return "";
  if (Array.isArray(value)) return value.join("; ");
  return String(value);
}
