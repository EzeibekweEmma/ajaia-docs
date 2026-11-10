"use client";

import { CheckCircle2, CircleAlert, Cloud, LoaderCircle, RotateCw } from "lucide-react";

import type { SaveStatus } from "@/hooks/use-document-autosave";

type SaveStatusIndicatorProps = {
  status: SaveStatus;
  error: string | null;
  onRetry: () => void;
};

export function SaveStatusIndicator({
  status,
  error,
  onRetry,
}: SaveStatusIndicatorProps) {
  return (
    <div className="flex min-w-0 items-center justify-end gap-2 text-xs" aria-live="polite">
      {status === "saving" ? (
        <span className="inline-flex items-center gap-1.5 font-medium text-slate-500">
          <LoaderCircle aria-hidden="true" className="size-3.5 animate-spin" />
          Saving…
        </span>
      ) : null}
      {status === "saved" ? (
        <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
          <CheckCircle2 aria-hidden="true" className="size-3.5" />
          Saved
        </span>
      ) : null}
      {status === "unsaved" ? (
        <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
          <Cloud aria-hidden="true" className="size-3.5" />
          Unsaved changes
        </span>
      ) : null}
      {status === "error" ? (
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex min-w-0 items-center gap-1.5 font-medium text-rose-700" title={error ?? undefined}>
            <CircleAlert aria-hidden="true" className="size-3.5 shrink-0" />
            <span className="hidden max-w-52 truncate sm:inline">
              {error ?? "Save failed"}
            </span>
            <span className="sm:hidden">Save failed</span>
          </span>
          <button
            className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-1 font-semibold text-rose-700 transition hover:bg-rose-100 focus:outline-none focus:ring-2 focus:ring-rose-200"
            onClick={onRetry}
            type="button"
          >
            <RotateCw aria-hidden="true" className="size-3" />
            Retry
          </button>
        </div>
      ) : null}
    </div>
  );
}
