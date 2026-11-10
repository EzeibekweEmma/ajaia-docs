"use client";

import { LoaderCircle, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

const MAX_FILE_SIZE = 1024 * 1024;
const SUPPORTED_EXTENSIONS = ["txt", "md", "docx"];

type ImportResponse = {
  document?: { id: string };
  message?: string;
};

export function ImportDocumentButton() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function importFile(file: File) {
    const extension = file.name.split(".").at(-1)?.toLowerCase();
    setError(null);

    if (!extension || !SUPPORTED_EXTENSIONS.includes(extension)) {
      setError("Choose a .txt, .md, or .docx file.");
      return;
    }

    if (file.size === 0) {
      setError("The selected file is empty.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError("Files must be 1 MB or smaller.");
      return;
    }

    setIsImporting(true);
    const formData = new FormData();
    formData.set("file", file);

    try {
      const response = await fetch("/api/import", {
        method: "POST",
        body: formData,
      });
      const result = (await response.json().catch(() => null)) as
        | ImportResponse
        | null;

      if (!response.ok || !result?.document) {
        setError(result?.message ?? "The file could not be imported.");
        return;
      }

      router.push(`/documents/${result.document.id}`);
      router.refresh();
    } catch {
      setError("Unable to reach Ajaia Docs. Try again.");
    } finally {
      setIsImporting(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <input
        accept=".txt,.md,.docx,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        aria-label="Choose a document to import"
        className="sr-only"
        disabled={isImporting}
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.currentTarget.value = "";
          if (file) {
            void importFile(file);
          }
        }}
        ref={inputRef}
        type="file"
      />
      <button
        aria-busy={isImporting}
        aria-describedby="import-document-feedback"
        className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={isImporting}
        onClick={() => inputRef.current?.click()}
        title="Import TXT, Markdown, or DOCX (maximum 1 MB)"
        type="button"
      >
        {isImporting ? (
          <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
        ) : (
          <Upload aria-hidden="true" className="size-4" />
        )}
        {isImporting ? "Importing…" : "Import"}
      </button>
      <p
        aria-live="polite"
        className={`min-h-5 max-w-64 text-right text-xs font-medium ${
          error ? "text-rose-600" : "text-slate-500"
        }`}
        id="import-document-feedback"
      >
        {error ?? "TXT, MD, DOCX · 1 MB max"}
      </p>
    </div>
  );
}
