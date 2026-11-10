"use client";

import { FilePlus2, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

type CreateDocumentResponse = {
  document?: { id: string };
  message?: string;
};

export function CreateDocumentButton() {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createDocument() {
    setError(null);
    setIsCreating(true);

    try {
      const response = await fetch("/api/documents", { method: "POST" });
      const result = (await response.json()) as CreateDocumentResponse;

      if (!response.ok || !result.document) {
        setError(result.message ?? "Unable to create a document.");
        return;
      }

      router.push(`/documents/${result.document.id}`);
      router.refresh();
    } catch {
      setError("Unable to reach Ajaia Docs. Try again.");
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        aria-busy={isCreating}
        aria-describedby="create-document-feedback"
        className="inline-flex h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isCreating}
        onClick={createDocument}
        type="button"
      >
        {isCreating ? (
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
        ) : (
          <FilePlus2 aria-hidden="true" className="size-4" />
        )}
        {isCreating ? "Creating…" : "New document"}
      </button>
      <p
        aria-live="polite"
        className="min-h-5 text-sm font-medium text-rose-600"
        id="create-document-feedback"
      >
        {error}
      </p>
    </div>
  );
}
