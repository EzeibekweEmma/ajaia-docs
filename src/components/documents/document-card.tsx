"use client";

import {
  Clock3,
  FileText,
  LoaderCircle,
  MoreVertical,
  Pencil,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { DocumentPreview } from "@/components/documents/document-preview";
import { ShareDialog } from "@/components/sharing/share-dialog";

export type DashboardDocument = {
  id: string;
  title: string;
  content: unknown;
  updatedAt: Date;
  owner: {
    name: string;
  };
  access: "owner" | "editor" | "viewer";
};

type DocumentCardProps = {
  document: DashboardDocument;
};

const dateFormatter = new Intl.DateTimeFormat("en", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

async function getResponseMessage(response: Response, fallback: string) {
  const body: unknown = await response.json().catch(() => null);
  if (
    body &&
    typeof body === "object" &&
    "message" in body &&
    typeof body.message === "string"
  ) {
    return body.message;
  }
  return fallback;
}

export function DocumentCard({ document: documentItem }: DocumentCardProps) {
  const router = useRouter();
  const menuRef = useRef<HTMLDivElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState(documentItem.title);
  const [draftTitle, setDraftTitle] = useState(documentItem.title);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRemoved, setIsRemoved] = useState(false);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const canRename = documentItem.access !== "viewer";
  const isOwner = documentItem.access === "owner";

  useEffect(() => {
    if (!isMenuOpen) {
      return;
    }

    function closeMenu(event: PointerEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    }

    function closeWithEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    }

    document.addEventListener("pointerdown", closeMenu);
    document.addEventListener("keydown", closeWithEscape);
    return () => {
      document.removeEventListener("pointerdown", closeMenu);
      document.removeEventListener("keydown", closeWithEscape);
    };
  }, [isMenuOpen]);

  useEffect(() => {
    if (isRenameOpen) {
      requestAnimationFrame(() => renameInputRef.current?.select());
    }
  }, [isRenameOpen]);

  useEffect(() => {
    if (!isRenameOpen && !isDeleteOpen) {
      return;
    }

    function closeDialogWithEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || isSaving || isDeleting) {
        return;
      }
      setIsRenameOpen(false);
      setIsDeleteOpen(false);
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", closeDialogWithEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", closeDialogWithEscape);
    };
  }, [isDeleteOpen, isDeleting, isRenameOpen, isSaving]);

  async function renameDocument(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextTitle = draftTitle.trim();
    if (!nextTitle) {
      setDialogError("Enter a document title.");
      return;
    }

    setIsSaving(true);
    setDialogError(null);
    try {
      const response = await fetch(`/api/documents/${documentItem.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: nextTitle }),
      });

      if (!response.ok) {
        throw new Error(await getResponseMessage(response, "Could not rename document."));
      }

      setTitle(nextTitle);
      setIsRenameOpen(false);
      router.refresh();
    } catch (error) {
      setDialogError(
        error instanceof Error ? error.message : "Could not rename document.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function deleteDocument() {
    setIsDeleting(true);
    setDialogError(null);
    try {
      const response = await fetch(`/api/documents/${documentItem.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error(await getResponseMessage(response, "Could not delete document."));
      }

      setIsRemoved(true);
      setIsDeleteOpen(false);
      router.refresh();
    } catch (error) {
      setDialogError(
        error instanceof Error ? error.message : "Could not delete document.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  function openRename() {
    setDraftTitle(title);
    setDialogError(null);
    setIsMenuOpen(false);
    setIsRenameOpen(true);
  }

  function openDelete() {
    setDialogError(null);
    setIsMenuOpen(false);
    setIsDeleteOpen(true);
  }

  if (isRemoved) {
    return null;
  }

  return (
    <>
      <article className="group overflow-hidden rounded-xl border border-slate-300 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg hover:shadow-slate-200/70">
        <Link
          aria-label={`Open ${title}`}
          className="block border-b border-slate-300 outline-none focus:ring-4 focus:ring-inset focus:ring-indigo-100"
          href={`/documents/${documentItem.id}`}
        >
          <DocumentPreview content={documentItem.content} />
        </Link>

        <div className="relative min-h-28 px-5 py-4 pr-14">
          <Link
            className="block truncate text-lg font-semibold text-slate-800 outline-none hover:text-indigo-700 focus:text-indigo-700"
            href={`/documents/${documentItem.id}`}
          >
            {title}
          </Link>
          <div className="mt-2 flex min-w-0 items-center gap-2 text-sm text-slate-600">
            <span className="grid size-7 shrink-0 place-items-center rounded-md bg-blue-500 text-white">
              <FileText aria-hidden="true" className="size-4" />
            </span>
            <Clock3 aria-hidden="true" className="size-4 shrink-0" />
            <span className="truncate">
              Updated {dateFormatter.format(new Date(documentItem.updatedAt))}
            </span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
            {documentItem.access === "owner" ? (
              <span className="font-semibold text-slate-600">Owned by you</span>
            ) : (
              <>
                <UserRound aria-hidden="true" className="size-3.5" />
                <span className="truncate">{documentItem.owner.name}</span>
                <span aria-hidden="true">·</span>
                <span className="font-semibold capitalize">{documentItem.access}</span>
              </>
            )}
          </div>

          {(canRename || isOwner) && (
            <div className="absolute bottom-4 right-3" ref={menuRef}>
              <button
                aria-expanded={isMenuOpen}
                aria-haspopup="menu"
                aria-label={`Actions for ${title}`}
                className="grid size-10 place-items-center rounded-lg text-slate-600 transition hover:bg-slate-100 hover:text-slate-950 focus:outline-none focus:ring-4 focus:ring-indigo-100"
                onClick={() => setIsMenuOpen((current) => !current)}
                type="button"
              >
                <MoreVertical aria-hidden="true" className="size-5" />
              </button>

              <div
                className={`${
                  isMenuOpen ? "" : "hidden "
                }absolute bottom-11 right-0 z-20 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl`}
                role="menu"
              >
                  {canRename && (
                    <button
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-950 focus:bg-slate-50 focus:outline-none"
                      onClick={openRename}
                      role="menuitem"
                      type="button"
                    >
                      <Pencil aria-hidden="true" className="size-4" />
                      Rename
                    </button>
                  )}
                  {isOwner && (
                    <div onClick={() => setIsMenuOpen(false)} role="none">
                      <ShareDialog
                        documentId={documentItem.id}
                        documentTitle={title}
                        triggerVariant="menu"
                      />
                    </div>
                  )}
                  {isOwner && (
                    <button
                      className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 focus:bg-red-50 focus:outline-none"
                      onClick={openDelete}
                      role="menuitem"
                      type="button"
                    >
                      <Trash2 aria-hidden="true" className="size-4" />
                      Delete
                    </button>
                  )}
              </div>
            </div>
          )}
        </div>
      </article>

      {isRenameOpen &&
        createPortal(
          <div
            aria-labelledby={`rename-${documentItem.id}`}
            aria-modal="true"
            className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !isSaving) {
                setIsRenameOpen(false);
              }
            }}
            role="dialog"
          >
            <form
              className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
              onSubmit={(event) => void renameDocument(event)}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-950" id={`rename-${documentItem.id}`}>
                    Rename document
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Choose a short, recognizable title.
                  </p>
                </div>
                <button
                  aria-label="Close rename dialog"
                  className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100"
                  disabled={isSaving}
                  onClick={() => setIsRenameOpen(false)}
                  type="button"
                >
                  <X aria-hidden="true" className="size-5" />
                </button>
              </div>
              <label className="mt-5 block text-sm font-semibold text-slate-800" htmlFor={`title-${documentItem.id}`}>
                Document title
              </label>
              <input
                className="mt-2 h-11 w-full rounded-xl border border-slate-300 px-3 text-slate-950 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                id={`title-${documentItem.id}`}
                maxLength={120}
                onChange={(event) => setDraftTitle(event.target.value)}
                ref={renameInputRef}
                value={draftTitle}
              />
              {dialogError && (
                <p className="mt-2 text-sm font-medium text-red-600" role="alert">
                  {dialogError}
                </p>
              )}
              <div className="mt-6 flex justify-end gap-3">
                <button
                  className="h-10 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  disabled={isSaving}
                  onClick={() => setIsRenameOpen(false)}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  disabled={isSaving}
                  type="submit"
                >
                  {isSaving && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
                  {isSaving ? "Saving…" : "Save"}
                </button>
              </div>
            </form>
          </div>,
          document.body,
        )}

      {isDeleteOpen &&
        createPortal(
          <div
            aria-labelledby={`delete-${documentItem.id}`}
            aria-modal="true"
            className="fixed inset-0 z-50 grid place-items-center bg-slate-950/45 p-4 backdrop-blur-[2px]"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !isDeleting) {
                setIsDeleteOpen(false);
              }
            }}
            role="dialog"
          >
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
              <span className="grid size-11 place-items-center rounded-xl bg-red-50 text-red-600">
                <Trash2 aria-hidden="true" className="size-5" />
              </span>
              <h2 className="mt-4 text-lg font-bold text-slate-950" id={`delete-${documentItem.id}`}>
                Delete “{title}”?
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                This permanently removes the document and everyone’s access to it.
              </p>
              {dialogError && (
                <p className="mt-3 text-sm font-medium text-red-600" role="alert">
                  {dialogError}
                </p>
              )}
              <div className="mt-6 flex justify-end gap-3">
                <button
                  className="h-10 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  disabled={isDeleting}
                  onClick={() => setIsDeleteOpen(false)}
                  type="button"
                >
                  Cancel
                </button>
                <button
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                  disabled={isDeleting}
                  onClick={() => void deleteDocument()}
                  type="button"
                >
                  {isDeleting && <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />}
                  {isDeleting ? "Deleting…" : "Delete document"}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
