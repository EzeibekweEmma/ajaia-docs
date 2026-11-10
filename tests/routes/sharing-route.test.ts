import { beforeEach, describe, expect, it, vi } from "vitest";

const { authMock, sharingServiceMock } = vi.hoisted(() => ({
  authMock: {
    getCurrentUser: vi.fn(),
  },
  sharingServiceMock: {
    grantDocumentAccess: vi.fn(),
    listDocumentCollaborators: vi.fn(),
  },
}));

vi.mock("@/lib/auth/current-user", () => authMock);
vi.mock("@/lib/sharing/service", () => sharingServiceMock);

import { POST } from "@/app/api/documents/[id]/shares/route";

function routeContext() {
  return { params: Promise.resolve({ id: "document-1" }) };
}

function shareRequest(body: unknown) {
  return new Request("http://localhost/api/documents/document-1/shares", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("sharing route authorization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMock.getCurrentUser.mockResolvedValue({
      id: "bob",
      name: "Bob",
      email: "bob@ajaia.dev",
    });
  });

  it("returns 403 when a collaborator tries to grant access", async () => {
    sharingServiceMock.grantDocumentAccess.mockResolvedValue({
      status: "editor",
    });

    const response = await POST(
      shareRequest({ userId: "charlie", role: "editor" }),
      routeContext(),
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({
      message: "Only the document owner can share this document.",
    });
    expect(sharingServiceMock.grantDocumentAccess).toHaveBeenCalledWith(
      "document-1",
      "bob",
      "charlie",
      "editor",
    );
  });

  it("rejects unsupported roles before calling the service", async () => {
    const response = await POST(
      shareRequest({ userId: "charlie", role: "commenter" }),
      routeContext(),
    );

    expect(response.status).toBe(400);
    expect(sharingServiceMock.grantDocumentAccess).not.toHaveBeenCalled();
  });
});
