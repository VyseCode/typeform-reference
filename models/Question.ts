import { Schema, model, models, type Model, type Types } from "mongoose";
import {
  LOGIC_OPERATORS,
  QUESTION_TYPES,
  type LogicOperator,
  type QuestionType,
} from "@/lib/constants";

export type { LogicOperator, QuestionType } from "@/lib/constants";
export { LOGIC_OPERATORS, QUESTION_TYPES };

export interface IQuestionLogic {
  questionId: string;
  operator: LogicOperator;
  value: string;
  action: "show" | "hide";
}

export interface IQuestion {
  _id: Types.ObjectId;
  form: Types.ObjectId;
  type: QuestionType;
  title: string;
  description: string;
  required: boolean;
  options: string[];
  ratingMax: number;
  order: number;
  logic: IQuestionLogic | null;
  createdAt: Date;
  updatedAt: Date;
}

const logicSchema = new Schema<IQuestionLogic>(
  {
    questionId: { type: String, required: true },
    operator: { type: String, enum: LOGIC_OPERATORS, required: true },
    value: { type: String, default: "" },
    action: { type: String, enum: ["show", "hide"], default: "show" },
  },
  { _id: false },
);

const questionSchema = new Schema<IQuestion>(
  {
    form: {
      type: Schema.Types.ObjectId,
      ref: "Form",
      required: true,
      index: true,
    },
    type: { type: String, enum: QUESTION_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 240 },
    description: { type: String, default: "", maxlength: 500 },
    required: { type: Boolean, default: false },
    options: { type: [String], default: [] },
    ratingMax: { type: Number, default: 5, min: 2, max: 10 },
    order: { type: Number, required: true, min: 0 },
    logic: { type: logicSchema, default: null },
  },
  { timestamps: true },
);

questionSchema.index({ form: 1, order: 1 }, { unique: true });

export const Question: Model<IQuestion> =
  (models.Question as Model<IQuestion>) ||
  model<IQuestion>("Question", questionSchema);
