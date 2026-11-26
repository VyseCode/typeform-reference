"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon, type IconName } from "@/components/Icons";

type Template = {
  id: string;
  name: string;
  copy: string;
  icon: IconName;
  accent: string;
  description: string;
  questions: Array<{
    type: string;
    title: string;
    description?: string;
    required?: boolean;
    options?: string[];
    ratingMax?: number;
  }>;
};

const templates: Template[] = [
  {
    id: "blank",
    name: "Blank form",
    copy: "Start from an empty page and add questions one by one.",
    icon: "plus",
    accent: "#e4573d",
    description: "",
    questions: [],
  },
  {
    id: "feedback",
    name: "Customer feedback",
    copy: "A short survey with a rating and room for detail.",
    icon: "spark",
    accent: "#2f6f62",
    description: "Help us understand how the product is working for you.",
    questions: [
      { type: "single_choice", title: "How was your overall experience?", required: true, options: ["Excellent", "Good", "Fair", "Poor"] },
      { type: "long_text", title: "What worked well for you?" },
      { type: "email", title: "Can we follow up by email?" },
      { type: "rating", title: "How likely are you to recommend us?", ratingMax: 10, required: true },
    ],
  },
  {
    id: "event",
    name: "Event registration",
    copy: "Collect names, emails and session preferences.",
    icon: "user",
    accent: "#3b6ea8",
    description: "Reserve your seat and tell us what you would like to see.",
    questions: [
      { type: "short_text", title: "What should we call you?", required: true },
      { type: "email", title: "Email address", required: true },
      { type: "single_choice", title: "Any dietary requirements?", options: ["None", "Vegetarian", "Vegan", "Gluten-free"] },
      { type: "multiple_choice", title: "Which sessions interest you?", options: ["Design systems", "Prototyping", "Accessibility", "Careers"] },
    ],
  },
  {
    id: "pulse",
    name: "Team pulse",
    copy: "A thoughtful check-in with a conditional follow-up.",
    icon: "activity",
    accent: "#8a6418",
    description: "A quick, private check-in for the team.",
    questions: [
      { type: "single_choice", title: "How is your week going?", required: true, options: ["Great", "Okay", "Rough"] },
      { type: "long_text", title: "What is weighing on you?" },
      { type: "rating", title: "How supported do you feel?", ratingMax: 5 },
    ],
  },
];

export function NewFormPanel() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [templateId, setTemplateId] = useState("blank");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function selectTemplate(template: Template) {
    setTemplateId(template.id);
    if (template.id !== "blank") {
      if (!title || templates.some((item) => item.name === title)) {
        setTitle(template.name);
      }
      if (!description || templates.some((item) => item.description === description)) {
        setDescription(template.description);
      }
    }
  }

  async function create() {
    setError("");
    if (title.trim().length < 1) {
      setError("Give your form a title first.");
      return;
    }
    setLoading(true);
    try {
      const template = templates.find((item) => item.id === templateId)!;
      const response = await fetch("/api/forms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          theme: { accent: template.accent },
        }),
      });
      const data = (await response.json()) as { id?: string; error?: string };
      if (!response.ok || !data.id) {
        setError(data.error ?? "Unable to create the form.");
        return;
      }
      for (const question of template.questions) {
        const added = await fetch(`/api/forms/${data.id}/questions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(question),
        });
        if (!added.ok) {
          const payload = (await added.json()) as { error?: string };
          setError(payload.error ?? "A template question could not be added.");
          return;
        }
      }
      if (template.id === "pulse") {
        const detail = await (await fetch(`/api/forms/${data.id}`)).json() as {
          questions: Array<{ id: string }>;
        };
        const second = detail.questions[1];
        const first = detail.questions[0];
        if (second && first) {
          await fetch(`/api/forms/${data.id}/questions/${second.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              logic: { questionId: first.id, operator: "equals", value: "Rough", action: "show" },
            }),
          });
        }
      }
      router.push(`/forms/${data.id}`);
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-9 sm:px-9 sm:py-12">
      <p className="eyebrow">New form</p>
      <h1 className="font-display mt-2 text-4xl tracking-tight sm:text-5xl">
        Begin with a good question.
      </h1>
      <p className="mt-3 max-w-xl text-sm leading-6 text-[var(--ink-soft)]">
        Pick a starting point or begin blank. You can change every detail in the
        builder afterwards.
      </p>

      <div className="surface mt-8 p-6 sm:p-8">
        <label className="label" htmlFor="title">
          Form title
        </label>
        <input
          id="title"
          className="field text-lg"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="e.g. Customer feedback — October"
          maxLength={120}
        />
        <label className="label mt-5" htmlFor="description">
          Description
        </label>
        <textarea
          id="description"
          className="field min-h-20 resize-y"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="A sentence that tells people what to expect."
          maxLength={1000}
        />

        <p className="eyebrow mt-8">Starting point</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {templates.map((template) => {
            const selected = templateId === template.id;
            return (
              <button
                key={template.id}
                type="button"
                onClick={() => selectTemplate(template)}
                aria-pressed={selected}
                className={`flex items-start gap-3 rounded-[12px] border p-4 text-left transition ${
                  selected
                    ? "border-[var(--accent)] bg-[#fff8f5] shadow-[0_0_0_3px_rgba(228,87,61,.1)]"
                    : "border-[var(--line)] bg-white hover:border-[#cfc5b8]"
                }`}
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] text-white"
                  style={{ background: template.accent }}
                >
                  <Icon name={template.icon} size={17} />
                </span>
                <span>
                  <span className="block text-sm font-semibold">{template.name}</span>
                  <span className="mt-1 block text-xs leading-5 text-[var(--ink-soft)]">
                    {template.copy}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {error && (
          <p role="alert" className="mt-5 flex items-center gap-2 rounded-[10px] bg-[#fdece7] px-3 py-2.5 text-sm text-[#9c3521]">
            <Icon name="alert" size={16} /> {error}
          </p>
        )}

        <div className="mt-8 flex items-center justify-end gap-3">
          <Link href="/forms" className="btn-quiet px-4 py-2.5">
            Cancel
          </Link>
          <button type="button" onClick={create} disabled={loading} className="btn-primary px-5 py-2.5">
            {loading ? "Creating..." : "Create form"}
            {!loading && <Icon name="arrow" size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}
