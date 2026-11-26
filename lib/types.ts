import type { FormStatus, LogicOperator, QuestionType } from "@/lib/constants";
import type { AnswerValue } from "@/models/Response";

export type { AnswerValue, FormStatus, LogicOperator, QuestionType };

export type LogicDTO = {
  questionId: string;
  operator: LogicOperator;
  value: string;
  action: "show" | "hide";
};

export type QuestionDTO = {
  id: string;
  type: QuestionType;
  title: string;
  description: string;
  required: boolean;
  options: string[];
  ratingMax: number;
  order: number;
  logic: LogicDTO | null;
};

export type FormDTO = {
  id: string;
  title: string;
  description: string;
  theme: { accent: string; display: "serif" | "sans" };
  settings: {
    oneQuestionAtATime: boolean;
    progressBar: boolean;
    showQuestionNumbers: boolean;
  };
  status: FormStatus;
  publicSlug: string;
  viewsCount: number;
  publishedAt: string | null;
  questionCount: number;
  createdAt: string;
  updatedAt: string;
};

export type FormDetailDTO = FormDTO & { questions: QuestionDTO[] };

export type PublicFormDTO = {
  id: string;
  title: string;
  description: string;
  status: FormStatus;
  publicSlug: string;
  theme: { accent: string; display: "serif" | "sans" };
  settings: {
    oneQuestionAtATime: boolean;
    progressBar: boolean;
    showQuestionNumbers: boolean;
  };
  questions: QuestionDTO[];
};

export type AnswerDTO = {
  questionId: string;
  value: AnswerValue;
  answeredAt: string;
};

export type ResponseDTO = {
  id: string;
  sessionId: string;
  status: "partial" | "complete";
  startedAt: string;
  completedAt: string | null;
  answers: AnswerDTO[];
};

export type PageResult<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type QuestionAnalytics = {
  questionId: string;
  title: string;
  type: QuestionType;
  answered: number;
  skipped: number;
  distribution: Array<{ value: string; count: number }>;
  average: number | null;
};

export type AnalyticsDTO = {
  totalSessions: number;
  completed: number;
  partial: number;
  completionRate: number;
  questions: QuestionAnalytics[];
  removedAnswers: number;
};

export type NotificationDTO = {
  id: string;
  kind: "email" | "webhook";
  label: string;
  message: string;
  detail: string;
  createdAt: string;
};
