"use client";

import type { JSONContent } from "@tiptap/core";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { ArrowLeft, FileText, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { EditorToolbar } from "@/components/editor/editor-toolbar";
import { SaveStatusIndicator } from "@/components/editor/save-status";
import { ShareDialog } from "@/components/sharing/share-dialog";
import { useDocumentAutosave } from "@/hooks/use-document-autosave";
import type { TiptapNode } from "@/lib/validation/documents";

type DocumentEditorProps = {
  documentId: string;
  initialTitle: string;
  initialContent: TiptapNode;
  ownerName: string;
  access: "Owner" | "Editor";
};

export function DocumentEditor({
  documentId,
  initialTitle,
  initialContent,
  ownerName,
  access,
}: DocumentEditorProps) {
  const autosave = useDocumentAutosave({
    documentId,
    initialTitle,
    initialContent,
  });

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2] },
        blockquote: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        link: false,
        strike: false,
      }),
    ],
    content: initialContent as JSONContent,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        "aria-label": "Document content",
        class: "tiptap",
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      autosave.changeContent(currentEditor.getJSON() as TiptapNode);
    },
  });

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex min-h-16 max-w-7xl items-center gap-3 px-3 py-2 sm:px-6 lg:px-8">
          <Link
            aria-label="Back to dashboard"
            className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-600 transition hover:bg-slate-100 focus:outline-none focus:ring-4 focus:ring-indigo-100"
            href="/dashboard"
          >
            <ArrowLeft aria-hidden="true" className="size-5" />
          </Link>
          <span className="hidden size-9 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600 sm:grid">
            <FileText aria-hidden="true" className="size-5" />
          </span>

          <div className="min-w-0 flex-1">
            <input
              aria-label="Document title"
              className="h-9 w-full max-w-xl rounded-lg border border-transparent bg-transparent px-2 font-semibold text-slate-950 outline-none transition hover:border-slate-200 focus:border-indigo-300 focus:bg-white focus:ring-4 focus:ring-indigo-100"
              maxLength={120}
              onChange={(event) => autosave.changeTitle(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.currentTarget.blur();
                }
              }}
              value={autosave.title}
            />
            <p className="hidden truncate px-2 text-xs text-slate-500 sm:block">
              Owned by {ownerName}
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row sm:items-center sm:gap-3">
            <SaveStatusIndicator
              error={autosave.error}
              onRetry={autosave.retry}
              status={autosave.status}
            />
            {access === "Owner" && <ShareDialog documentId={documentId} />}
            <span className="hidden items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 md:inline-flex">
              <ShieldCheck aria-hidden="true" className="size-3.5" />
              {access}
            </span>
          </div>
        </div>

        <div className="border-t border-slate-100 bg-white">
          {editor ? (
            <EditorToolbar editor={editor} />
          ) : (
            <div className="mx-auto my-2 h-9 w-80 max-w-[80%] animate-pulse rounded-lg bg-slate-100" />
          )}
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-3 py-5 sm:px-6 sm:py-10 lg:px-8">
        <section className="min-h-[calc(100vh-12rem)] rounded-xl border border-slate-200 bg-white px-6 py-10 shadow-sm sm:rounded-2xl sm:px-14 sm:py-14 lg:px-20">
          {editor ? (
            <EditorContent editor={editor} />
          ) : (
            <div className="animate-pulse space-y-4">
              <div className="h-8 w-2/3 rounded bg-slate-100" />
              <div className="h-4 w-full rounded bg-slate-100" />
              <div className="h-4 w-5/6 rounded bg-slate-100" />
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
