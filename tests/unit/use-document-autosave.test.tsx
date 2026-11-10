import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentAutosave } from "@/hooks/use-document-autosave";
import type { TiptapNode } from "@/lib/validation/documents";

const initialContent: TiptapNode = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

function successfulResponse() {
  return new Response(JSON.stringify({ document: { id: "document-1" } }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });

  return { promise, resolve, reject };
}

describe("useDocumentAutosave", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("serializes saves and never marks a newer revision saved from an older response", async () => {
    const firstRequest = deferred<Response>();
    const secondRequest = deferred<Response>();
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockImplementationOnce(() => firstRequest.promise)
      .mockImplementationOnce(() => secondRequest.promise);
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() =>
      useDocumentAutosave({
        documentId: "document-1",
        initialTitle: "Initial title",
        initialContent,
      }),
    );

    act(() => result.current.changeTitle("First revision"));
    expect(result.current.status).toBe("unsaved");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(850);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe("saving");

    act(() => result.current.changeTitle("Newest revision"));
    expect(result.current.status).toBe("unsaved");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(850);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await act(async () => {
      firstRequest.resolve(successfulResponse());
      await vi.advanceTimersByTimeAsync(0);
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.current.status).toBe("saving");

    await act(async () => {
      secondRequest.resolve(successfulResponse());
      await Promise.resolve();
    });

    expect(result.current.status).toBe("saved");
    expect(result.current.title).toBe("Newest revision");

    const secondRequestBody = JSON.parse(
      String(fetchMock.mock.calls[1]?.[1]?.body),
    ) as { title: string };
    expect(secondRequestBody.title).toBe("Newest revision");
  });

  it("keeps the latest content after failure and sends it again on retry", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new Error("Network unavailable"))
      .mockResolvedValueOnce(successfulResponse());
    vi.stubGlobal("fetch", fetchMock);

    const { result } = renderHook(() =>
      useDocumentAutosave({
        documentId: "document-1",
        initialTitle: "Initial title",
        initialContent,
      }),
    );
    const formattedContent: TiptapNode = {
      type: "doc",
      content: [
        {
          type: "heading",
          attrs: { level: 1 },
          content: [{ type: "text", text: "Persist me" }],
        },
      ],
    };

    act(() => result.current.changeContent(formattedContent));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(850);
    });

    expect(result.current.status).toBe("error");
    expect(result.current.error).toBe("Network unavailable");

    await act(async () => {
      result.current.retry();
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(result.current.status).toBe("saved");

    const retryBody = JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body)) as {
      content: TiptapNode;
    };
    expect(retryBody.content).toEqual(formattedContent);
  });
});
