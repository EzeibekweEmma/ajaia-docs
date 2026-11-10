import { beforeEach, describe, expect, it, vi } from "vitest";

const { authMock, documentServiceMock } = vi.hoisted(() => ({
  authMock: {
    getCurrentUser: vi.fn(),
  },
  documentServiceMock: {
    deleteOwnedDocument: vi.fn(),
    getAccessibleDocument: vi.fn(),
    updateAccessibleDocument: vi.fn(),
  },
}));

vi.mock("@/lib/auth/current-user", () => authMock);
vi.mock("@/lib/documents/service", () => documentServiceMock);

import { GET, PATCH } from "@/app/api/documents/[id]/route";

function routeContext(id = "document-1") {
  return { params: Promise.resolve({ id }) };
}

function jsonPatch(body: unknown) {
  return new Request("http://localhost/api/documents/document-1", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("document route authorization and validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 before looking up a document without a session", async () => {
    authMock.getCurrentUser.mockResolvedValue(null);

    const response = await GET(
      new Request("http://localhost/api/documents/document-1"),
      routeContext(),
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toEqual({
      message: "Authentication required.",
    });
    expect(documentServiceMock.getAccessibleDocument).not.toHaveBeenCalled();
  });

  it("returns an accessible owner or collaborator document", async () => {
    authMock.getCurrentUser.mockResolvedValue({
      id: "bob",
      name: "Bob",
      email: "bob@ajaia.dev",
    });
    documentServiceMock.getAccessibleDocument.mockResolvedValue({
      id: "document-1",
      title: "Shared plan",
      content: { type: "doc", content: [{ type: "paragraph" }] },
      ownerId: "alice",
      owner: { id: "alice", name: "Alice", email: "alice@ajaia.dev" },
      access: "editor",
    });

    const response = await GET(
      new Request("http://localhost/api/documents/document-1"),
      routeContext(),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      document: { id: "document-1", access: "editor" },
    });
    expect(documentServiceMock.getAccessibleDocument).toHaveBeenCalledWith(
      "document-1",
      "bob",
    );
  });

  it("returns the same safe 404 for an unrelated user", async () => {
    authMock.getCurrentUser.mockResolvedValue({
      id: "charlie",
      name: "Charlie",
      email: "charlie@ajaia.dev",
    });
    documentServiceMock.getAccessibleDocument.mockResolvedValue(null);

    const response = await GET(
      new Request("http://localhost/api/documents/document-1"),
      routeContext(),
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      message: "Document not found.",
    });
  });

  it.each([
    ["an empty body", {}],
    ["an empty title", { title: "   " }],
    ["an unknown field", { title: "Valid", ownerId: "attacker" }],
    ["raw HTML instead of Tiptap JSON", { content: "<script>alert(1)</script>" }],
  ])("rejects %s before the update service runs", async (_label, body) => {
    authMock.getCurrentUser.mockResolvedValue({
      id: "alice",
      name: "Alice",
      email: "alice@ajaia.dev",
    });

    const response = await PATCH(jsonPatch(body), routeContext());

    expect(response.status).toBe(400);
    expect(documentServiceMock.updateAccessibleDocument).not.toHaveBeenCalled();
  });

  it("returns 403 when a viewer tries to update", async () => {
    authMock.getCurrentUser.mockResolvedValue({
      id: "bob",
      name: "Bob",
      email: "bob@ajaia.dev",
    });
    documentServiceMock.updateAccessibleDocument.mockResolvedValue({
      status: "forbidden",
    });

    const response = await PATCH(
      jsonPatch({ title: "Not allowed" }),
      routeContext(),
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      message: "View-only access does not allow document changes.",
    });
  });
});
