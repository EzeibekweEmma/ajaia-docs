import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/auth/login-form";
import { getCurrentUser } from "@/lib/auth/current-user";

export const metadata: Metadata = {
  title: "Sign in",
};

export default async function LoginPage() {
  const user = await getCurrentUser();

  if (user) {
    redirect("/dashboard");
  }

  return (
    <main className="relative grid min-h-screen overflow-hidden bg-slate-50 lg:grid-cols-[1fr_0.9fr]">
      <section className="flex items-center justify-center px-6 py-12 sm:px-10 lg:px-16">
        <LoginForm />
      </section>

      <aside className="relative hidden overflow-hidden bg-slate-950 p-12 text-white lg:flex lg:flex-col lg:pb-28 lg:justify-end">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-20 size-96 rounded-full bg-indigo-500/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-32 -left-20 size-96 rounded-full bg-cyan-400/20 blur-3xl"
        />
        <div className="relative max-w-lg">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-300">
            A focused writing space
          </p>
          <p className="mt-5 text-4xl font-semibold leading-tight tracking-tight">
            Create polished documents and share the work that matters.
          </p>
          <div className="mt-10 grid grid-cols-3 gap-3 text-sm text-slate-300">
            <span className="rounded-xl border border-white/10 bg-white/5 p-3">
              Rich text
            </span>
            <span className="rounded-xl border border-white/10 bg-white/5 p-3">
              Autosave
            </span>
            <span className="rounded-xl border border-white/10 bg-white/5 p-3">
              Sharing
            </span>
          </div>
        </div>
      </aside>
    </main>
  );
}
