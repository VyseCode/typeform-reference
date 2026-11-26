import { Schema, model, models, type Model, type Types } from "mongoose";

export type AnswerValue = string | number | string[];
export type ResponseStatus = "partial" | "complete";

export interface IAnswer {
  questionId: string;
  value: AnswerValue;
  answeredAt: Date;
}

export interface IResponse {
  _id: Types.ObjectId;
  form: Types.ObjectId;
  sessionId: string;
  answers: IAnswer[];
  status: ResponseStatus;
  startedAt: Date;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const answerSchema = new Schema<IAnswer>(
  {
    questionId: { type: String, required: true },
    value: { type: Schema.Types.Mixed, required: true },
    answeredAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const responseSchema = new Schema<IResponse>(
  {
    form: {
      type: Schema.Types.ObjectId,
      ref: "Form",
      required: true,
      index: true,
    },
    sessionId: { type: String, required: true, trim: true, maxlength: 80 },
    answers: { type: [answerSchema], default: [] },
    status: {
      type: String,
      enum: ["partial", "complete"],
      default: "partial",
    },
    startedAt: { type: Date, default: Date.now },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

responseSchema.index({ form: 1, sessionId: 1 }, { unique: true });
responseSchema.index({ form: 1, startedAt: -1 });
responseSchema.index({ form: 1, status: 1 });

export const Response: Model<IResponse> =
  (models.Response as Model<IResponse>) ||
  model<IResponse>("Response", responseSchema);
