import { beforeEach, describe, expect, it, vi } from "vitest";

const { authMock, documentServiceMock } = vi.hoisted(() => ({
  authMock: {
    getCurrentUser: vi.fn(),
  },
  documentServiceMock: {
    createImportedDocument: vi.fn(),
  },
}));

vi.mock("@/lib/auth/current-user", () => authMock);
vi.mock("@/lib/documents/service", () => documentServiceMock);

import { POST } from "@/app/api/import/route";
import { MAX_IMPORT_FILE_SIZE } from "@/lib/documents/import";

function importRequest(file?: File) {
  const formData = new FormData();
  if (file) {
    formData.set("file", file);
  }

  return {
    formData: async () => formData,
  } as Request;
}

describe("import route validation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 before parsing files without a session", async () => {
    authMock.getCurrentUser.mockResolvedValue(null);
    const request = importRequest(
      new File(["private"], "private.txt", { type: "text/plain" }),
    );
    const formDataSpy = vi.spyOn(request, "formData");

    const response = await POST(request);

    expect(response.status).toBe(401);
    expect(formDataSpy).not.toHaveBeenCalled();
    expect(documentServiceMock.createImportedDocument).not.toHaveBeenCalled();
  });

  it.each([
    {
      label: "a missing file",
      file: undefined,
      status: 400,
    },
    {
      label: "an unsupported PDF",
      file: new File(["%PDF"], "notes.pdf", { type: "application/pdf" }),
      status: 415,
    },
    {
      label: "an empty text file",
      file: new File([], "empty.txt", { type: "text/plain" }),
      status: 400,
    },
    {
      label: "a file larger than 1 MB",
      file: new File(
        [new Uint8Array(MAX_IMPORT_FILE_SIZE + 1)],
        "large.txt",
        { type: "text/plain" },
      ),
      status: 413,
    },
  ])("rejects $label", async ({ file, status }) => {
    authMock.getCurrentUser.mockResolvedValue({
      id: "alice",
      name: "Alice",
      email: "alice@ajaia.dev",
    });

    const response = await POST(importRequest(file));

    expect(response.status).toBe(status);
    expect(documentServiceMock.createImportedDocument).not.toHaveBeenCalled();
  });
});
