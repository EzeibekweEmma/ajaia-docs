"use client";

import { CircleAlert, RefreshCw } from "lucide-react";

export default function DashboardError({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-rose-200 bg-white px-6 py-12 text-center shadow-sm">
        <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-rose-50 text-rose-600">
          <CircleAlert aria-hidden="true" className="size-6" />
        </span>
        <h1 className="mt-4 text-xl font-bold text-slate-950">Documents could not be loaded</h1>
        <p className="mt-2 text-sm text-slate-600">
          Check your connection and try loading the workspace again.
        </p>
        <button
          className="mx-auto mt-6 inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white focus:outline-none focus:ring-4 focus:ring-indigo-200"
          onClick={reset}
          type="button"
        >
          <RefreshCw aria-hidden="true" className="size-4" />
          Try again
        </button>
      </div>
    </main>
  );
}
