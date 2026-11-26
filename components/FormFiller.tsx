"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { Icon } from "@/components/Icons";
import { answerError, hasAnswer, visibleQuestions } from "@/lib/forms";
import type { AnswerValue } from "@/models/Response";
import type { PublicFormDTO } from "@/lib/types";

export function FormFiller({ form }: { form: PublicFormDTO }) {
  const storageKey = `forma:session:${form.id}`;
  const [sessionId] = useState(() => {
    if (typeof window === "undefined") return "";
    let id = window.localStorage.getItem(storageKey) ?? "";
    if (!id) {
      id = globalThis.crypto.randomUUID();
      window.localStorage.setItem(storageKey, id);
    }
    return id;
  });
  const [answers, setAnswers] = useState<Record<string, AnswerValue>>({});
  const [index, setIndex] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [ready, setReady] = useState(true);

  useEffect(() => {
    if (!sessionId) return;
    fetch(`/api/f/${form.publicSlug}/session?sessionId=${encodeURIComponent(sessionId)}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((data: { response?: { status: string; answers: Array<{ questionId: string; value: AnswerValue }> } } | null) => {
        if (data?.response) {
          const restored: Record<string, AnswerValue> = {};
          for (const answer of data.response.answers) restored[answer.questionId] = answer.value;
          setAnswers(restored);
          if (data.response.status === "complete") setCompleted(true);
        }
      })
      .catch(() => setError("Your saved answers could not be restored. You can keep filling this form."))
      .finally(() => setReady(true));
  }, [sessionId, form.publicSlug]);

  const visible = visibleQuestions(form.questions, answers);
  const currentIndex = Math.min(index, Math.max(0, visible.length - 1));
  const current = visible[currentIndex];
  const progress = visible.length ? ((currentIndex + 1) / visible.length) * 100 : 0;

  function setAnswer(value: AnswerValue | undefined) {
    setAnswers((previous) => {
      const next = { ...previous };
      if (value === undefined || value === "" || (Array.isArray(value) && value.length === 0)) {
        delete next[current.id];
      } else {
        next[current.id] = value;
      }
      return next;
    });
    setError("");
  }

  async function submit(complete: boolean) {
    const value = answers[current?.id ?? ""];
    if (complete && error) return;
    if (complete && current?.required && !hasAnswer(value)) {
      setError("Please answer this question before you finish.");
      return;
    }
    if (current && hasAnswer(value)) {
      const problem = answerError(current, value);
      if (problem) {
        setError(problem);
        return;
      }
    }

    setSubmitting(true);
    setNotice("");
    setError("");
    try {
      const response = await fetch(`/api/f/${form.publicSlug}/responses`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          complete,
          answers: Object.entries(answers).map(([questionId, answerValue]) => ({
            questionId,
            value: answerValue,
          })),
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Your answers could not be saved.");
        return;
      }
      if (complete) {
        setCompleted(true);
      } else {
        setNotice("Progress saved. You can close this page and come back with the same link.");
      }
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function next(event?: React.FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    if (!current) return;
    const value = answers[current.id];
    if (current.required && !hasAnswer(value)) {
      setError("Please answer this question, or choose Save for later.");
      return;
    }
    if (hasAnswer(value)) {
      const problem = answerError(current, value);
      if (problem) {
        setError(problem);
        return;
      }
    }
    setError("");
    if (currentIndex < visible.length - 1) {
      setIndex(currentIndex + 1);
    } else {
      await submit(true);
    }
  }

  const accent = form.theme.accent;
  const displayClass = form.theme.display === "serif" ? "font-display" : "";

  return (
    <main className="min-h-screen bg-[#fbf8f3]" style={{ "--accent": accent } as CSSProperties}>
      <div className="h-1.5 w-full" style={{ background: form.settings.progressBar ? `linear-gradient(to right, ${accent} ${progress}%, #e7e1d7 ${progress}%)` : "#e7e1d7" }} />
      <div className="mx-auto flex min-h-[calc(100vh-6px)] w-full max-w-3xl flex-col px-5 py-8 sm:px-9">
        <header className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 text-sm font-semibold text-[var(--ink-soft)]">
            <span className="flex h-7 w-7 items-center justify-center rounded-[8px] text-white" style={{ background: accent }}>
              <Icon name="logo" size={15} />
            </span>
            Forma
          </Link>
          {form.status === "published" && (
            <span className="text-xs text-[var(--ink-soft)]">
              {visible.length ? `${currentIndex + 1} of ${visible.length}` : "0 questions"}
            </span>
          )}
        </header>

        {!ready ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="h-9 w-9 animate-spin rounded-full border-2 border-[var(--line)] border-t-[var(--accent)]" />
          </div>
        ) : form.status !== "published" ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#f2ece3] text-[var(--ink-soft)]">
              <Icon name="pause" size={24} />
            </span>
            <h1 className="font-display mt-6 text-4xl">{form.title}</h1>
            <p className="mt-3 max-w-md text-sm leading-7 text-[var(--ink-soft)]">
              {form.status === "closed"
                ? "This form is closed and is no longer accepting responses. Thank you to everyone who took part."
                : "This form is still a draft. The creator needs to publish it before answers can be submitted."}
            </p>
            <Link href="/" className="btn-quiet mt-8 px-4 py-2.5">
              Back to Forma
            </Link>
          </div>
        ) : completed ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-full text-white" style={{ background: accent }}>
              <Icon name="check" size={30} />
            </span>
            <h1 className="font-display mt-7 text-5xl tracking-tight">Thank you.</h1>
            <p className="mt-3 max-w-md text-sm leading-7 text-[var(--ink-soft)]">
              Your answers to “{form.title}” have been recorded. We appreciate the time you took.
            </p>
            <Link href={`/f/${form.publicSlug}/done`} className="btn-quiet mt-8 px-4 py-2.5">
              See what happens next <Icon name="arrow" size={15} />
            </Link>
          </div>
        ) : visible.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#f2ece3] text-[var(--ink-soft)]">
              <Icon name="form" size={24} />
            </span>
            <h1 className="font-display mt-6 text-4xl">{form.title}</h1>
            <p className="mt-3 text-sm text-[var(--ink-soft)]">
              This form has no questions yet. Please check back later.
            </p>
          </div>
        ) : (
          <form onSubmit={next} className="flex flex-1 flex-col justify-center py-10">
            {form.settings.showQuestionNumbers && (
              <p className="eyebrow mb-3">Question {currentIndex + 1}</p>
            )}
            <h1 className={`${displayClass} text-3xl leading-tight tracking-tight sm:text-4xl`}>
              {current.title}
              {current.required && <span className="ml-1" style={{ color: accent }}>*</span>}
            </h1>
            {current.description && (
              <p className="mt-3 text-sm leading-6 text-[var(--ink-soft)]">{current.description}</p>
            )}

            <div className="mt-8">
              {(current.type === "short_text" || current.type === "email") && (
                <input
                  autoFocus
                  type={current.type === "email" ? "email" : "text"}
                  aria-label={current.title}
                  className="w-full border-0 border-b-2 border-[var(--line)] bg-transparent pb-3 text-2xl outline-none focus:border-[var(--accent)]"
                  value={typeof answers[current.id] === "string" ? String(answers[current.id]) : ""}
                  onChange={(event) => setAnswer(event.target.value)}
                  placeholder={current.type === "email" ? "you@example.com" : "Type your answer"}
                />
              )}
              {current.type === "long_text" && (
                <textarea
                  autoFocus
                  aria-label={current.title}
                  className="min-h-32 w-full resize-y rounded-[12px] border border-[var(--line)] bg-white p-4 text-base outline-none focus:border-[var(--accent)]"
                  value={typeof answers[current.id] === "string" ? String(answers[current.id]) : ""}
                  onChange={(event) => setAnswer(event.target.value)}
                  placeholder="Write as much as you like"
                />
              )}
              {current.type === "number" && (
                <input
                  autoFocus
                  type="number"
                  aria-label={current.title}
                  className="w-full border-0 border-b-2 border-[var(--line)] bg-transparent pb-3 text-2xl outline-none focus:border-[var(--accent)]"
                  value={typeof answers[current.id] === "number" ? String(answers[current.id]) : ""}
                  onChange={(event) => setAnswer(event.target.value === "" ? undefined : Number(event.target.value))}
                  placeholder="0"
                />
              )}
              {current.type === "date" && (
                <input
                  autoFocus
                  type="date"
                  aria-label={current.title}
                  className="w-full max-w-xs rounded-[12px] border border-[var(--line)] bg-white p-3 text-base outline-none focus:border-[var(--accent)]"
                  value={typeof answers[current.id] === "string" ? String(answers[current.id]) : ""}
                  onChange={(event) => setAnswer(event.target.value)}
                />
              )}
              {current.type === "single_choice" && (
                <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label={current.title}>
                  {current.options.map((option) => {
                    const selected = answers[current.id] === option;
                    return (
                      <button
                        key={option}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setAnswer(option)}
                        className={`flex items-center gap-3 rounded-[12px] border px-4 py-3 text-left text-sm transition ${
                          selected ? "border-[var(--accent)] bg-white shadow-sm" : "border-[var(--line)] bg-white/60 hover:border-[var(--accent)]"
                        }`}
                      >
                        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${selected ? "border-[var(--accent)]" : "border-[#cbc5bb]"}`}>
                          {selected && <span className="h-2.5 w-2.5 rounded-full" style={{ background: accent }} />}
                        </span>
                        {option}
                      </button>
                    );
                  })}
                </div>
              )}
              {current.type === "multiple_choice" && (
                <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label={current.title}>
                  {current.options.map((option) => {
                    const selected = Array.isArray(answers[current.id]) && (answers[current.id] as string[]).includes(option);
                    const selectedValues = Array.isArray(answers[current.id]) ? (answers[current.id] as string[]) : [];
                    return (
                      <button
                        key={option}
                        type="button"
                        role="checkbox"
                        aria-checked={selected}
                        onClick={() =>
                          setAnswer(
                            selected
                              ? selectedValues.filter((value) => value !== option)
                              : [...selectedValues, option],
                          )
                        }
                        className={`flex items-center gap-3 rounded-[12px] border px-4 py-3 text-left text-sm transition ${
                          selected ? "border-[var(--accent)] bg-white shadow-sm" : "border-[var(--line)] bg-white/60 hover:border-[var(--accent)]"
                        }`}
                      >
                        <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border-2 text-white ${selected ? "border-[var(--accent)]" : "border-[#cbc5bb]"}`} style={selected ? { background: accent } : undefined}>
                          {selected && <Icon name="check" size={13} />}
                        </span>
                        {option}
                      </button>
                    );
                  })}
                </div>
              )}
              {current.type === "rating" && (
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={current.title}>
                  {Array.from({ length: current.ratingMax }, (_, value) => value + 1).map((value) => {
                    const selected = answers[current.id] === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setAnswer(value)}
                        className={`flex h-12 w-12 items-center justify-center rounded-[10px] border text-sm font-semibold transition ${
                          selected ? "border-[var(--accent)] text-white" : "border-[var(--line)] bg-white hover:border-[var(--accent)]"
                        }`}
                        style={selected ? { background: accent } : undefined}
                      >
                        {value}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {error && (
              <p role="alert" className="mt-6 flex items-center gap-2 rounded-[10px] bg-[#fdece7] px-4 py-2.5 text-sm text-[#9c3521]">
                <Icon name="alert" size={16} /> {error}
              </p>
            )}
            {notice && (
              <p role="status" className="mt-6 rounded-[10px] bg-[#e8f1ec] px-4 py-2.5 text-sm text-[#2a5c4f]">
                {notice}
              </p>
            )}

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <button type="submit" disabled={submitting} className="btn-primary px-5 py-3" style={{ background: accent }}>
                {submitting
                  ? "Saving..."
                  : currentIndex < visible.length - 1
                    ? "OK"
                    : "Submit"}
                {!submitting && <Icon name="right" size={16} />}
              </button>
              {currentIndex > 0 && (
                <button type="button" onClick={() => { setIndex(currentIndex - 1); setError(""); }} className="btn-quiet px-4 py-3">
                  <Icon name="left" size={15} /> Back
                </button>
              )}
              <button
                type="button"
                disabled={submitting}
                onClick={() => submit(false)}
                className="ml-auto text-xs font-semibold text-[var(--ink-soft)] hover:text-[var(--ink)] disabled:opacity-50"
              >
                Save for later
              </button>
            </div>
            <p className="mt-8 text-[11px] leading-5 text-[var(--ink-soft)]">
              Press Enter to continue. Your progress is saved to this browser.
            </p>
          </form>
        )}
      </div>
    </main>
  );
}
