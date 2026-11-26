"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/Icons";

type AuthFormProps = { mode: "login" | "register" };

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const form = new FormData(event.currentTarget);
    const payload =
      mode === "register"
        ? {
            name: String(form.get("name") ?? ""),
            email: String(form.get("email") ?? ""),
            password: String(form.get("password") ?? ""),
          }
        : {
            email: String(form.get("email") ?? ""),
            password: String(form.get("password") ?? ""),
          };

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(data.error ?? "Something went wrong");
        return;
      }
      router.push("/forms");
      router.refresh();
    } catch {
      setError("Unable to reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const isRegister = mode === "register";

  return (
    <div className="w-full max-w-[380px]">
      <h1 className="font-display text-4xl tracking-tight">
        {isRegister ? "Start with a blank page." : "Welcome back."}
      </h1>
      <p className="mt-2 text-sm text-[var(--ink-soft)]">
        {isRegister
          ? "Create your workspace and build your first form."
          : "Sign in to pick up where you left off."}
      </p>

      <form onSubmit={submit} className="mt-8 space-y-5">
        {isRegister && (
          <div>
            <label className="label" htmlFor="name">
              Full name
            </label>
            <input
              id="name"
              name="name"
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              className="field"
              placeholder="Maya Chen"
            />
          </div>
        )}

        <div>
          <label className="label" htmlFor="email">
            Email address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className="field"
            placeholder="you@company.com"
          />
        </div>

        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={isRegister ? 8 : 1}
            autoComplete={isRegister ? "new-password" : "current-password"}
            className="field"
            placeholder={isRegister ? "At least 8 characters" : "Your password"}
          />
        </div>

        {error && (
          <p role="alert" className="flex items-start gap-2 rounded-[10px] bg-[#fdece7] px-3 py-2.5 text-sm text-[#9c3521]">
            <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
            {error}
          </p>
        )}

        <button type="submit" disabled={loading} className="btn-primary w-full py-3">
          {loading
            ? "One moment..."
            : isRegister
              ? "Create workspace"
              : "Sign in"}
          {!loading && <Icon name="arrow" size={16} />}
        </button>
      </form>

      <p className="mt-6 text-sm text-[var(--ink-soft)]">
        {isRegister ? "Already have an account? " : "New to Forma? "}
        <Link
          href={isRegister ? "/login" : "/register"}
          className="font-semibold text-[var(--accent-dark)] hover:underline"
        >
          {isRegister ? "Sign in" : "Create one"}
        </Link>
      </p>

      <div className="mt-8 border-t border-[var(--line)] pt-5">
        <p className="hint leading-6">
          <strong className="text-[var(--ink)]">Demo account</strong>
          <br />
          maya@example.com · password123
          <br />
          Also available: jonas@example.com, priya@example.com
        </p>
      </div>
    </div>
  );
}
