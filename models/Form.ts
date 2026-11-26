import { Schema, model, models, type Model, type Types } from "mongoose";
import { FORM_STATUSES, type FormStatus } from "@/lib/constants";

export type { FormStatus } from "@/lib/constants";
export { FORM_STATUSES };

export interface IFormSettings {
  oneQuestionAtATime: boolean;
  progressBar: boolean;
  showQuestionNumbers: boolean;
}

export interface IFormTheme {
  accent: string;
  display: "serif" | "sans";
}

export interface IForm {
  _id: Types.ObjectId;
  owner: Types.ObjectId;
  title: string;
  description: string;
  theme: IFormTheme;
  settings: IFormSettings;
  status: FormStatus;
  publicSlug: string;
  viewsCount: number;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const formSchema = new Schema<IForm>(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: "", maxlength: 1000 },
    theme: {
      accent: { type: String, default: "#e4573d" },
      display: { type: String, enum: ["serif", "sans"], default: "serif" },
    },
    settings: {
      oneQuestionAtATime: { type: Boolean, default: true },
      progressBar: { type: Boolean, default: true },
      showQuestionNumbers: { type: Boolean, default: false },
    },
    status: {
      type: String,
      enum: FORM_STATUSES,
      default: "draft",
    },
    publicSlug: { type: String, required: true, unique: true, trim: true },
    viewsCount: { type: Number, default: 0, min: 0 },
    publishedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

formSchema.index({ owner: 1, updatedAt: -1 });
formSchema.index({ status: 1 });
formSchema.index({ title: "text", description: "text" });

export const Form: Model<IForm> =
  (models.Form as Model<IForm>) || model<IForm>("Form", formSchema);
