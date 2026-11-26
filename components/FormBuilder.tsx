"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icons";
import {
  CHOICE_TYPES,
  LOGIC_OPERATORS,
  LOGIC_OPERATOR_LABELS,
  QUESTION_TYPES,
  QUESTION_TYPE_LABELS,
  type LogicOperator,
  type QuestionType,
} from "@/lib/constants";
import type { FormDetailDTO, QuestionDTO } from "@/lib/types";

type ApiResult = { ok: boolean; data: Record<string, unknown> };

function defaultQuestion(type: QuestionType): Omit<QuestionDTO, "id" | "order"> {
  return {
    type,
    title: "Untitled question",
    description: "",
    required: false,
    options:
      type === "single_choice" || type === "multiple_choice"
        ? ["Option 1", "Option 2"]
        : [],
    ratingMax: type === "rating" ? 5 : 5,
    logic: null,
  };
}

function QuestionCard({
  question,
  index,
  total,
  earlier,
  busy,
  onSave,
  onDelete,
  onMove,
}: {
  question: QuestionDTO;
  index: number;
  total: number;
  earlier: QuestionDTO[];
  busy: boolean;
  onSave: (patch: Partial<QuestionDTO>) => Promise<void>;
  onDelete: () => Promise<void>;
  onMove: (direction: -1 | 1) => Promise<void>;
}) {
  const [draft, setDraft] = useState<QuestionDTO>(question);
  const [localError, setLocalError] = useState("");

  const dirty = JSON.stringify(draft) !== JSON.stringify(question);
  const isChoice = CHOICE_TYPES.includes(draft.type);

  function set<K extends keyof QuestionDTO>(key: K, value: QuestionDTO[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  async function save() {
    setLocalError("");
    if (!draft.title.trim()) {
      setLocalError("Add a title for this question.");
      return;
    }
    if (isChoice) {
      const normalized = draft.options.map((option) => option.trim().toLowerCase());
      if (draft.options.length < 2 || normalized.some((option) => !option)) {
        setLocalError("Choice questions need at least two non-empty options.");
        return;
      }
      if (new Set(normalized).size !== normalized.length) {
        setLocalError("Each option must be unique.");
        return;
      }
    }
    if (draft.logic && draft.logic.operator !== "is_answered" && !draft.logic.value.trim()) {
      setLocalError("Add a value for this logic rule.");
      return;
    }
    await onSave({
      type: draft.type,
      title: draft.title.trim(),
      description: draft.description,
      required: draft.required,
      options: draft.options,
      ratingMax: draft.ratingMax,
      logic: draft.logic,
    });
  }

  return (
    <article className="surface p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#f2ece3] text-xs font-bold text-[var(--ink-soft)]">
          {index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <input
            aria-label={`Question ${index + 1} title`}
            className="w-full border-0 bg-transparent text-lg font-semibold outline-none placeholder:text-[#a6a9ae]"
            value={draft.title}
            onChange={(event) => set("title", event.target.value)}
            placeholder="Ask your question"
          />
          <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-soft)]">
            {QUESTION_TYPE_LABELS[draft.type]}
            {draft.required ? " · required" : ""}
          </p>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0 || busy}
            aria-label="Move question up"
            className="rounded-lg p-1.5 text-[var(--ink-soft)] hover:bg-[#f4efe8] disabled:opacity-30"
          >
            <Icon name="left" size={16} className="-rotate-90" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === total - 1 || busy}
            aria-label="Move question down"
            className="rounded-lg p-1.5 text-[var(--ink-soft)] hover:bg-[#f4efe8] disabled:opacity-30"
          >
            <Icon name="right" size={16} className="-rotate-90" />
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor={`type-${question.id}`}>
            Answer type
          </label>
          <select
            id={`type-${question.id}`}
            className="field"
            value={draft.type}
            onChange={(event) => {
              const type = event.target.value as QuestionType;
              setDraft((current) => ({ ...current, type, options: CHOICE_TYPES.includes(type) ? current.options.length ? current.options : ["Option 1", "Option 2"] : [] }));
            }}
          >
            {QUESTION_TYPES.map((type) => (
              <option key={type} value={type}>
                {QUESTION_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor={`help-${question.id}`}>
            Helper text
          </label>
          <input
            id={`help-${question.id}`}
            className="field"
            value={draft.description}
            onChange={(event) => set("description", event.target.value)}
            placeholder="Optional guidance for this question"
            maxLength={500}
          />
        </div>
      </div>

      {isChoice && (
        <div className="mt-4">
          <p className="label">Options</p>
          <div className="space-y-2">
            {draft.options.map((option, optionIndex) => (
              <div key={optionIndex} className="flex items-center gap-2">
                <span className="w-5 text-center text-xs text-[var(--ink-soft)]">
                  {optionIndex + 1}
                </span>
                <input
                  aria-label={`Option ${optionIndex + 1}`}
                  className="field"
                  value={option}
                  onChange={(event) => {
                    const options = [...draft.options];
                    options[optionIndex] = event.target.value;
                    set("options", options);
                  }}
                />
                <button
                  type="button"
                  aria-label={`Remove option ${optionIndex + 1}`}
                  onClick={() => set("options", draft.options.filter((_, i) => i !== optionIndex))}
                  className="rounded-lg p-2 text-[var(--ink-soft)] hover:bg-[#fdece7] hover:text-[var(--accent-dark)]"
                >
                  <Icon name="close" size={15} />
                </button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => set("options", [...draft.options, `Option ${draft.options.length + 1}`])}
            className="mt-2 text-xs font-semibold text-[var(--accent-dark)] hover:underline"
          >
            + Add option
          </button>
        </div>
      )}

      {draft.type === "rating" && (
        <div className="mt-4">
          <label className="label" htmlFor={`rating-${question.id}`}>
            Rating scale
          </label>
          <select
            id={`rating-${question.id}`}
            className="field max-w-[180px]"
            value={draft.ratingMax}
            onChange={(event) => set("ratingMax", Number(event.target.value))}
          >
            {[5, 7, 10].map((value) => (
              <option key={value} value={value}>
                1 to {value}
              </option>
            ))}
          </select>
        </div>
      )}

      <label className="mt-5 flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={draft.required}
          onChange={(event) => set("required", event.target.checked)}
          className="h-4 w-4 accent-[var(--accent)]"
        />
        This question must be answered
      </label>

      <div className="mt-5 rounded-[12px] border border-dashed border-[var(--line)] bg-[#fdfbf7] p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="spark" size={16} className="text-[var(--accent)]" />
            Conditional logic
          </p>
          {earlier.length === 0 ? (
            <span className="hint">Add an earlier question first</span>
          ) : (
            <button
              type="button"
              onClick={() =>
                set(
                  "logic",
                  draft.logic
                    ? null
                    : {
                        questionId: earlier[earlier.length - 1].id,
                        operator: "equals",
                        value: "",
                        action: "show",
                      },
                )
              }
              className="text-xs font-semibold text-[var(--accent-dark)] hover:underline"
            >
              {draft.logic ? "Remove rule" : "Add rule"}
            </button>
          )}
        </div>
        {draft.logic && earlier.length > 0 && (
          <div className="mt-3 grid gap-2 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
            <select
              aria-label="Logic depends on question"
              className="field"
              value={draft.logic.questionId}
              onChange={(event) =>
                set("logic", { ...draft.logic!, questionId: event.target.value })
              }
            >
              {earlier.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.title}
                </option>
              ))}
            </select>
            <select
              aria-label="Logic operator"
              className="field"
              value={draft.logic.operator}
              onChange={(event) =>
                set("logic", {
                  ...draft.logic!,
                  operator: event.target.value as LogicOperator,
                })
              }
            >
              {LOGIC_OPERATORS.map((operator) => (
                <option key={operator} value={operator}>
                  {LOGIC_OPERATOR_LABELS[operator]}
                </option>
              ))}
            </select>
            {draft.logic.operator !== "is_answered" && (
              <input
                aria-label="Logic value"
                className="field"
                value={draft.logic.value}
                onChange={(event) =>
                  set("logic", { ...draft.logic!, value: event.target.value })
                }
                placeholder="value"
              />
            )}
            <select
              aria-label="Logic action"
              className="field"
              value={draft.logic.action}
              onChange={(event) =>
                set("logic", {
                  ...draft.logic!,
                  action: event.target.value as "show" | "hide",
                })
              }
            >
              <option value="show">Show</option>
              <option value="hide">Hide</option>
            </select>
            <p className="hint sm:col-span-4">
              {draft.logic.action === "show" ? "Show" : "Hide"} this question when the
              selected answer {LOGIC_OPERATOR_LABELS[draft.logic.operator]}{" "}
              {draft.logic.operator === "is_answered" ? "" : `“${draft.logic.value || "…"}”`}.
            </p>
          </div>
        )}
      </div>

      {localError && (
        <p role="alert" className="mt-4 text-sm text-[#9c3521]">
          {localError}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
        <button
          type="button"
          onClick={onDelete}
          disabled={busy}
          className="flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-dark)] hover:underline disabled:opacity-50"
        >
          <Icon name="trash" size={14} /> Delete question
        </button>
        <button
          type="button"
          onClick={save}
          disabled={!dirty || busy}
          className="btn-primary px-4 py-2"
        >
          {busy ? "Saving..." : dirty ? "Save changes" : "Saved"}
        </button>
      </div>
    </article>
  );
}

export function FormBuilder({ initial }: { initial: FormDetailDTO }) {
  const router = useRouter();
  const [detail, setDetail] = useState(initial);
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description);
  const [accent, setAccent] = useState(initial.theme.accent);
  const [display, setDisplay] = useState(initial.theme.display);
  const [settings, setSettings] = useState(initial.settings);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showTypes, setShowTypes] = useState(false);

  async function request(path: string, method: string, body?: unknown): Promise<ApiResult> {
    const response = await fetch(path, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = (await response.json()) as Record<string, unknown>;
    return { ok: response.ok, data };
  }

  async function refresh() {
    const result = await request(`/api/forms/${detail.id}`, "GET");
    if (result.ok) setDetail(result.data as unknown as FormDetailDTO);
    return result;
  }

  async function run(
    action: () => Promise<ApiResult>,
    success: (data: Record<string, unknown>) => string,
  ) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await action();
      if (!result.ok) {
        setError(String(result.data.error ?? "That action could not be completed."));
        return;
      }
      await refresh();
      setMessage(success(result.data));
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function saveFormDetails() {
    await run(
      () =>
        request(`/api/forms/${detail.id}`, "PATCH", {
          title: title.trim() || detail.title,
          description,
          theme: { accent, display },
          settings,
        }),
      () => "Form settings saved.",
    );
  }

  async function addQuestion(type: QuestionType) {
    setShowTypes(false);
    await run(
      () => request(`/api/forms/${detail.id}/questions`, "POST", defaultQuestion(type)),
      () => `${QUESTION_TYPE_LABELS[type]} question added.`,
    );
  }

  const base = `/api/forms/${detail.id}`;

  return (
    <div className="min-h-screen">
      <div className="border-b border-[var(--line)] bg-[#f6f2eb] px-5 py-4 sm:px-9">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <Link href="/forms" className="flex items-center gap-1 text-xs font-medium text-[var(--ink-soft)] hover:text-[var(--ink)]">
              <Icon name="left" size={13} /> All forms
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h1 className="truncate font-display text-2xl tracking-tight">{detail.title}</h1>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                detail.status === "published"
                  ? "bg-[#e5f1ea] text-[#2a6a55]"
                  : detail.status === "closed"
                    ? "bg-[#ecebe9] text-[#6b6b6b]"
                    : "bg-[#fbeccd] text-[#8a6418]"
              }`}>
                {detail.status}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/f/${detail.publicSlug}`} target="_blank" className="btn-quiet px-3 py-2">
              <Icon name="eye" size={15} /> Preview
            </Link>
            <button
              type="button"
              disabled={busy}
              onClick={() => run(() => request(`${base}/duplicate`, "POST"), () => "Form duplicated as a new draft.")}
              className="btn-quiet px-3 py-2"
              title="Duplicate form"
            >
              <Icon name="copy" size={15} /> <span className="hidden sm:inline">Duplicate</span>
            </button>
            {detail.status === "published" ? (
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => request(`${base}/close`, "POST"), () => "Form closed — no new responses accepted.")}
                className="btn-quiet px-3 py-2"
              >
                <Icon name="pause" size={15} /> Close
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => run(() => request(`${base}/publish`, "POST"), () => "Form published and ready to share.")}
                className="btn-primary px-4 py-2"
              >
                <Icon name="play" size={15} /> {detail.status === "closed" ? "Reopen" : "Publish"}
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-6xl gap-7 px-5 py-9 sm:px-9 lg:grid-cols-[minmax(0,1fr)_290px]">
        <div>
          {message && (
            <p role="status" className="mb-4 rounded-[10px] bg-[#e8f1ec] px-4 py-2.5 text-sm text-[#2a5c4f]">
              {message}
            </p>
          )}
          {error && (
            <p role="alert" className="mb-4 flex items-start gap-2 rounded-[10px] bg-[#fdece7] px-4 py-2.5 text-sm text-[#9c3521]">
              <Icon name="alert" size={16} className="mt-0.5 shrink-0" /> {error}
            </p>
          )}

          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="eyebrow">Questions</p>
              <p className="mt-1 text-sm text-[var(--ink-soft)]">
                {detail.questions.length} {detail.questions.length === 1 ? "question" : "questions"} in this form
              </p>
            </div>
            <button type="button" onClick={() => setShowTypes((value) => !value)} className="btn-primary px-4 py-2.5">
              <Icon name={showTypes ? "close" : "plus"} size={16} /> Add question
            </button>
          </div>

          {showTypes && (
            <div className="surface mb-5 p-4">
              <p className="label">Choose an answer type</p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {QUESTION_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => addQuestion(type)}
                    className="rounded-[10px] border border-[var(--line)] bg-white px-3 py-3 text-left text-xs font-semibold transition hover:border-[var(--accent)] hover:bg-[#fff8f5]"
                  >
                    {QUESTION_TYPE_LABELS[type]}
                  </button>
                ))}
              </div>
            </div>
          )}

          {detail.questions.length === 0 ? (
            <div className="surface flex flex-col items-center px-8 py-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#f7e6e1] text-[var(--accent-dark)]">
                <Icon name="spark" size={22} />
              </span>
              <h2 className="font-display mt-4 text-2xl">A blank page is a good start</h2>
              <p className="mt-2 max-w-sm text-sm leading-6 text-[var(--ink-soft)]">
                Add your first question. You cannot publish a form until it has at
                least one.
              </p>
              <button type="button" onClick={() => setShowTypes(true)} className="btn-primary mt-6">
                <Icon name="plus" size={16} /> Add a question
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {detail.questions.map((question, index) => (
                <QuestionCard
                  key={`${question.id}-${JSON.stringify(question)}`}
                  question={question}
                  index={index}
                  total={detail.questions.length}
                  earlier={detail.questions.slice(0, index)}
                  busy={busy}
                  onSave={async (patch) => {
                    await run(
                      () => request(`${base}/questions/${question.id}`, "PATCH", patch),
                      () => "Question saved.",
                    );
                  }}
                  onDelete={async () => {
                    if (!window.confirm("Delete this question? Answers already collected are kept.")) return;
                    await run(
                      () => request(`${base}/questions/${question.id}`, "DELETE"),
                      () => "Question deleted. Collected answers were kept.",
                    );
                  }}
                  onMove={async (direction) => {
                    const ids = detail.questions.map((item) => item.id);
                    const target = index + direction;
                    [ids[index], ids[target]] = [ids[target], ids[index]];
                    await run(
                      () => request(`${base}/questions/reorder`, "POST", { ids }),
                      () => "Question order updated.",
                    );
                  }}
                />
              ))}
            </div>
          )}
        </div>

        <aside className="space-y-4">
          <div className="surface p-5">
            <p className="eyebrow">Form details</p>
            <label className="label mt-4" htmlFor="builder-title">
              Title
            </label>
            <input id="builder-title" className="field" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} />
            <label className="label mt-4" htmlFor="builder-description">
              Description
            </label>
            <textarea id="builder-description" className="field min-h-20 resize-y" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={1000} />
            <p className="label mt-4">Accent colour</p>
            <div className="flex flex-wrap items-center gap-2">
              {["#e4573d", "#2f6f62", "#3b6ea8", "#8a6418", "#7a4f8a"].map((colour) => (
                <button
                  key={colour}
                  type="button"
                  aria-label={`Use accent colour ${colour}`}
                  onClick={() => setAccent(colour)}
                  className={`h-7 w-7 rounded-full border-2 ${accent === colour ? "border-[var(--ink)]" : "border-white"}`}
                  style={{ background: colour }}
                />
              ))}
              <input
                aria-label="Custom accent colour"
                type="color"
                value={accent}
                onChange={(event) => setAccent(event.target.value)}
                className="h-7 w-9 cursor-pointer border-0 bg-transparent"
              />
            </div>
            <label className="label mt-4" htmlFor="builder-font">
              Display font
            </label>
            <select id="builder-font" className="field" value={display} onChange={(event) => setDisplay(event.target.value as "serif" | "sans")}>
              <option value="serif">Editorial serif</option>
              <option value="sans">Clean sans</option>
            </select>
            <div className="mt-5 space-y-3 border-t border-[var(--line)] pt-4">
              {[
                { key: "oneQuestionAtATime" as const, label: "One question at a time" },
                { key: "progressBar" as const, label: "Show progress bar" },
                { key: "showQuestionNumbers" as const, label: "Show question numbers" },
              ].map((option) => (
                <label key={option.key} className="flex items-center justify-between gap-3 text-sm">
                  <span>{option.label}</span>
                  <input
                    type="checkbox"
                    checked={settings[option.key]}
                    onChange={(event) => setSettings({ ...settings, [option.key]: event.target.checked })}
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                </label>
              ))}
            </div>
            <button type="button" onClick={saveFormDetails} disabled={busy} className="btn-quiet mt-5 w-full py-2.5">
              Save form details
            </button>
          </div>

          <div className="surface p-5">
            <p className="eyebrow">Share</p>
            <p className="hint mt-2 leading-5">
              {detail.status === "published"
                ? "Anyone with this link can fill in your form."
                : detail.status === "closed"
                  ? "This form is closed. Reopen it to accept responses."
                  : "Publish the form to share this link."}
            </p>
            <div className="mt-3 flex gap-2">
              <input
                readOnly
                aria-label="Public form link"
                className="field text-xs"
                value={`/f/${detail.publicSlug}`}
              />
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(`${window.location.origin}/f/${detail.publicSlug}`);
                    setMessage("Public link copied.");
                  } catch {
                    setError("Copy is unavailable in this browser.");
                  }
                }}
                className="btn-quiet shrink-0 px-3"
                aria-label="Copy public link"
              >
                <Icon name="copy" size={15} />
              </button>
            </div>
            <div className="mt-4 flex gap-2">
              <Link href={`/forms/${detail.id}/analytics`} className="btn-quiet flex-1 px-3 py-2">
                <Icon name="chart" size={15} /> Results
              </Link>
              <Link href={`/forms/${detail.id}/responses`} className="btn-quiet flex-1 px-3 py-2">
                <Icon name="inbox" size={15} /> Responses
              </Link>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={async () => {
              if (!window.confirm(`Delete “${detail.title}” and all responses?`)) return;
              await run(
                () => request(base, "DELETE"),
                () => "Form deleted.",
              );
              router.push("/forms");
            }}
            className="flex w-full items-center justify-center gap-2 rounded-[10px] px-4 py-2.5 text-xs font-semibold text-[var(--accent-dark)] hover:bg-[#fdece7]"
          >
            <Icon name="trash" size={14} /> Delete this form
          </button>
        </aside>
      </div>
    </div>
  );
}
