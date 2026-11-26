import { Notification } from "@/models/Notification";

export type FormEvent = {
  type: "form.published" | "form.closed" | "response.completed";
  formId: string;
  formTitle: string;
  at: string;
};

/**
 * Boundary for outbound webhooks. The local implementation stores the event
 * verbatim so the workflow is observable without any external network call.
 */
export interface WebhookDispatcher {
  dispatch(event: FormEvent): Promise<void>;
}

export class LocalWebhookDispatcher implements WebhookDispatcher {
  async dispatch(event: FormEvent): Promise<void> {
    await Notification.create({
      form: event.formId,
      kind: "webhook",
      label: `${event.type} (local)`,
      message: `Webhook event “${event.type}” queued for “${event.formTitle}”`,
      detail: JSON.stringify(event),
    });
  }
}

export const webhooks: WebhookDispatcher = new LocalWebhookDispatcher();
