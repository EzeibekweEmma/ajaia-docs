"use client";

import { ArrowRight, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

import { DEMO_USERS } from "@/lib/auth/demo-credentials";

type LoginResponse = {
  message?: string;
};

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState<string>(DEMO_USERS[0].email);
  const [password, setPassword] = useState<string>(DEMO_USERS[0].password);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const result = (await response.json()) as LoginResponse;

      if (!response.ok) {
        setError(result.message ?? "Unable to sign in. Please try again.");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Unable to reach Ajaia Docs. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  function selectDemoAccount(index: number) {
    const user = DEMO_USERS[index];
    setEmail(user.email);
    setPassword(user.password);
    setError(null);
  }

  return (
    <div className="w-full max-w-md">
      <div className="mb-8">
        <div className="mb-8 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-indigo-600 text-xl font-bold text-white shadow-lg shadow-indigo-200">
            A
          </span>
          <span className="text-lg font-semibold tracking-tight text-slate-900">
            Ajaia Docs
          </span>
        </div>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-indigo-600">
          Welcome back
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
          Sign in to your workspace
        </h1>
        <p className="mt-3 leading-7 text-slate-600">
          Use a demo account to review ownership and collaboration flows.
        </p>
      </div>

      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-800" htmlFor="email">
            Email address
          </label>
          <input
            autoComplete="email"
            autoFocus
            className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-950 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            id="email"
            name="email"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold text-slate-800" htmlFor="password">
            Password
          </label>
          <input
            autoComplete="current-password"
            className="h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-slate-950 outline-none transition focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
            id="password"
            minLength={8}
            name="password"
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </div>

        <div aria-live="polite" className="min-h-6 text-sm font-medium text-rose-600">
          {error}
        </div>

        <button
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? (
            <>
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
              Signing in…
            </>
          ) : (
            <>
              Sign in
              <ArrowRight aria-hidden="true" className="size-4" />
            </>
          )}
        </button>
      </form>

      <div className="mt-8 border-t border-slate-200 pt-6">
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
          Demo credentials
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {DEMO_USERS.map((user, index) => (
            <button
              aria-pressed={email === user.email && password === user.password}
              className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-indigo-300 hover:bg-indigo-50 focus:outline-none focus:ring-4 focus:ring-indigo-100"
              key={user.email}
              onClick={() => selectDemoAccount(index)}
              type="button"
            >
              <span className="block text-sm font-semibold text-slate-900">{user.name}</span>
              <span className="mt-1 block text-xs text-slate-600">{user.email}</span>
              <span className="block text-xs text-slate-600">{user.password}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
