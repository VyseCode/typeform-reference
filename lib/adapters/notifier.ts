import { Notification } from "@/models/Notification";

export type ResponseNotification = {
  formId: string;
  formTitle: string;
  sessionId: string;
  completed: boolean;
  answerCount: number;
  submittedAt: string;
};

/**
 * Boundary for response notifications. The local implementation records a
 * delivery in the database; a production adapter can send real email/SMS.
 */
export interface ResponseNotifier {
  deliver(event: ResponseNotification): Promise<void>;
}

export class LocalResponseNotifier implements ResponseNotifier {
  async deliver(event: ResponseNotification): Promise<void> {
    await Notification.create({
      form: event.formId,
      kind: "email",
      label: "Response notification (local)",
      message: event.completed
        ? `New completed response for “${event.formTitle}”`
        : `Partial response saved for “${event.formTitle}”`,
      detail: `${event.answerCount} answers · session ${event.sessionId.slice(0, 8)} · ${event.submittedAt}`,
    });
  }
}

export const responseNotifier: ResponseNotifier = new LocalResponseNotifier();
