import { Schema, model, models, type Model, type Types } from "mongoose";

export interface INotification {
  _id: Types.ObjectId;
  form: Types.ObjectId;
  kind: "email" | "webhook";
  label: string;
  message: string;
  detail: string;
  createdAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    form: {
      type: Schema.Types.ObjectId,
      ref: "Form",
      required: true,
      index: true,
    },
    kind: { type: String, enum: ["email", "webhook"], required: true },
    label: { type: String, required: true, maxlength: 120 },
    message: { type: String, required: true, maxlength: 1000 },
    detail: { type: String, default: "" },
  },
  { timestamps: true },
);

notificationSchema.index({ form: 1, createdAt: -1 });

export const Notification: Model<INotification> =
  (models.Notification as Model<INotification>) ||
  model<INotification>("Notification", notificationSchema);
