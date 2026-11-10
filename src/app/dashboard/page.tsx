import { FileText, Upload } from "lucide-react";

export default function DashboardPage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-indigo-600">
            Your workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
            Documents
          </h1>
          <p className="mt-2 text-slate-600">
            Your document library will appear here in the next implementation phase.
          </p>
        </div>
        <div className="flex gap-3" aria-label="Document actions coming soon">
          <button className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-500" disabled>
            <Upload aria-hidden="true" className="size-4" />
            Import
          </button>
          <button className="inline-flex h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white opacity-60" disabled>
            <FileText aria-hidden="true" className="size-4" />
            New document
          </button>
        </div>
      </div>

      <section className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
          <FileText aria-hidden="true" className="size-6" />
        </span>
        <h2 className="mt-4 font-semibold text-slate-900">Authentication is ready</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
          This protected page confirms your signed session. Document creation and lists arrive in Phase 2.
        </p>
      </section>
    </main>
  );
}
