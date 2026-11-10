import { ArrowLeft, FileText, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { requireUser } from "@/lib/auth/current-user";
import { getAccessibleDocument } from "@/lib/documents/service";
import { documentIdSchema } from "@/lib/validation/documents";

type DocumentPageProps = {
  params: Promise<{ id: string }>;
};

export const metadata: Metadata = {
  title: "Document",
};

export default async function DocumentPage({ params }: DocumentPageProps) {
  const user = await requireUser();
  const parsedId = documentIdSchema.safeParse((await params).id);

  if (!parsedId.success) {
    notFound();
  }

  const document = await getAccessibleDocument(parsedId.data, user.id);
  if (!document) {
    notFound();
  }

  const access = document.ownerId === user.id ? "Owner" : "Editor";

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              aria-label="Back to dashboard"
              className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-600 transition hover:bg-slate-100 focus:outline-none focus:ring-4 focus:ring-indigo-100"
              href="/dashboard"
            >
              <ArrowLeft aria-hidden="true" className="size-5" />
            </Link>
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
              <FileText aria-hidden="true" className="size-5" />
            </span>
            <div className="min-w-0">
              <h1 className="truncate font-semibold text-slate-950">{document.title}</h1>
              <p className="text-xs text-slate-500">Owned by {document.owner.name}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            <ShieldCheck aria-hidden="true" className="size-3.5" />
            {access}
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="min-h-[65vh] rounded-2xl border border-slate-200 bg-white px-8 py-14 shadow-sm sm:px-16">
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-indigo-600">
            Document ready
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
            {document.title}
          </h2>
          <p className="mt-4 max-w-xl leading-7 text-slate-600">
            This document is stored in PostgreSQL and can be reopened from your dashboard. Rich-text editing and autosave arrive in Phase 3.
          </p>
        </section>
      </main>
    </div>
  );
}
