export const FORM_STATUSES = ["draft", "published", "closed"] as const;
export type FormStatus = (typeof FORM_STATUSES)[number];

export const QUESTION_TYPES = [
  "short_text",
  "long_text",
  "email",
  "number",
  "single_choice",
  "multiple_choice",
  "rating",
  "date",
] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const LOGIC_OPERATORS = [
  "equals",
  "not_equals",
  "contains",
  "is_answered",
  "greater_than",
  "less_than",
] as const;
export type LogicOperator = (typeof LOGIC_OPERATORS)[number];

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  short_text: "Short text",
  long_text: "Long text",
  email: "Email",
  number: "Number",
  single_choice: "Single choice",
  multiple_choice: "Multiple choice",
  rating: "Rating",
  date: "Date",
};

export const LOGIC_OPERATOR_LABELS: Record<LogicOperator, string> = {
  equals: "is",
  not_equals: "is not",
  contains: "contains",
  is_answered: "is answered",
  greater_than: "is greater than",
  less_than: "is less than",
};

export const CHOICE_TYPES: QuestionType[] = ["single_choice", "multiple_choice"];
