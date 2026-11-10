"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { TiptapNode } from "@/lib/validation/documents";

export type SaveStatus = "saved" | "unsaved" | "saving" | "error";

type DocumentDraft = {
  title: string;
  content: TiptapNode;
};

type UpdateDocumentResponse = {
  message?: string;
  errors?: Record<string, string[]>;
};

type UseDocumentAutosaveOptions = {
  documentId: string;
  initialTitle: string;
  initialContent: TiptapNode;
};

const AUTOSAVE_DELAY_MS = 850;

function responseErrorMessage(response: UpdateDocumentResponse) {
  const validationMessage = Object.values(response.errors ?? {}).flat()[0];
  return validationMessage ?? response.message ?? "Your changes could not be saved.";
}

export function useDocumentAutosave({
  documentId,
  initialTitle,
  initialContent,
}: UseDocumentAutosaveOptions) {
  const [title, setTitle] = useState(initialTitle);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [error, setError] = useState<string | null>(null);

  const latestDraftRef = useRef<DocumentDraft>({
    title: initialTitle,
    content: initialContent,
  });
  const revisionRef = useRef(0);
  const lastSavedRevisionRef = useRef(0);
  const isSavingRef = useRef(false);
  const savePendingRef = useRef(false);
  const hasUnsavedChangesRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const flushSaveRef = useRef<() => void>(() => undefined);

  const scheduleSave = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      flushSaveRef.current();
    }, AUTOSAVE_DELAY_MS);
  }, []);

  const markDraftChanged = useCallback(
    (nextDraft: DocumentDraft) => {
      latestDraftRef.current = nextDraft;
      revisionRef.current += 1;
      hasUnsavedChangesRef.current = true;
      setError(null);
      setStatus("unsaved");
      scheduleSave();
    },
    [scheduleSave],
  );

  const flushSave = useCallback(async () => {
    if (isSavingRef.current) {
      savePendingRef.current = true;
      return;
    }

    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    const requestRevision = revisionRef.current;
    const requestDraft = latestDraftRef.current;
    const normalizedTitle = requestDraft.title.trim();

    if (!normalizedTitle) {
      if (mountedRef.current) {
        setStatus("error");
        setError("Document title cannot be empty.");
      }
      return;
    }

    isSavingRef.current = true;
    savePendingRef.current = false;
    if (mountedRef.current) {
      setStatus("saving");
      setError(null);
    }

    try {
      const response = await fetch(`/api/documents/${documentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: normalizedTitle,
          content: requestDraft.content,
        }),
      });
      const result = (await response.json().catch(() => ({}))) as UpdateDocumentResponse;

      if (!response.ok) {
        throw new Error(responseErrorMessage(result));
      }

      lastSavedRevisionRef.current = Math.max(
        lastSavedRevisionRef.current,
        requestRevision,
      );

      if (!mountedRef.current) {
        return;
      }

      if (revisionRef.current === requestRevision) {
        latestDraftRef.current = {
          ...requestDraft,
          title: normalizedTitle,
        };
        hasUnsavedChangesRef.current = false;
        setTitle(normalizedTitle);
        setStatus("saved");
      } else {
        // A response for an older revision must never mark newer edits as saved.
        hasUnsavedChangesRef.current = true;
        setStatus("unsaved");
      }
    } catch (saveError) {
      if (!mountedRef.current) {
        return;
      }

      if (revisionRef.current === requestRevision) {
        hasUnsavedChangesRef.current = true;
        setStatus("error");
        setError(
          saveError instanceof Error
            ? saveError.message
            : "Your changes could not be saved.",
        );
      } else {
        // A newer complete draft is still queued and may save successfully.
        setStatus("unsaved");
      }
    } finally {
      isSavingRef.current = false;

      if (savePendingRef.current) {
        savePendingRef.current = false;
        setTimeout(() => flushSaveRef.current(), 0);
      }
    }
  }, [documentId]);

  useEffect(() => {
    flushSaveRef.current = () => {
      void flushSave();
    };
  }, [flushSave]);

  const changeTitle = useCallback(
    (nextTitle: string) => {
      setTitle(nextTitle);
      markDraftChanged({
        ...latestDraftRef.current,
        title: nextTitle,
      });
    },
    [markDraftChanged],
  );

  const changeContent = useCallback(
    (nextContent: TiptapNode) => {
      markDraftChanged({
        ...latestDraftRef.current,
        content: nextContent,
      });
    },
    [markDraftChanged],
  );

  const retry = useCallback(() => {
    setError(null);
    void flushSave();
  }, [flushSave]);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
      // Intentionally keep a queued or in-flight request alive during client-side
      // navigation. Full page exits are guarded below by beforeunload.
    };
  }, []);

  useEffect(() => {
    function warnAboutUnsavedChanges(event: BeforeUnloadEvent) {
      if (!hasUnsavedChangesRef.current) {
        return;
      }

      event.preventDefault();
    }

    window.addEventListener("beforeunload", warnAboutUnsavedChanges);
    return () => window.removeEventListener("beforeunload", warnAboutUnsavedChanges);
  }, []);

  return {
    title,
    status,
    error,
    changeTitle,
    changeContent,
    retry,
  };
}
