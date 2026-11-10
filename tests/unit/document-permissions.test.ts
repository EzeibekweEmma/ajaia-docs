import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    document: {
      delete: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
  },
}));

vi.mock("@/lib/db/prisma", () => ({ prisma: prismaMock }));

import {
  deleteOwnedDocument,
  updateAccessibleDocument,
} from "@/lib/documents/service";
import { getDocumentPermission } from "@/lib/permissions/documents";

describe("document access roles", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("resolves owner, editor, viewer, and unrelated permissions", async () => {
    prismaMock.document.findUnique
      .mockResolvedValueOnce({ ownerId: "alice", shares: [] })
      .mockResolvedValueOnce({
        ownerId: "alice",
        shares: [{ role: "editor" }],
      })
      .mockResolvedValueOnce({
        ownerId: "alice",
        shares: [{ role: "viewer" }],
      })
      .mockResolvedValueOnce({ ownerId: "alice", shares: [] });

    await expect(getDocumentPermission("document-1", "alice")).resolves.toBe(
      "owner",
    );
    await expect(getDocumentPermission("document-1", "bob")).resolves.toBe(
      "editor",
    );
    await expect(getDocumentPermission("document-1", "bob")).resolves.toBe(
      "viewer",
    );
    await expect(
      getDocumentPermission("document-1", "charlie"),
    ).resolves.toBeNull();
  });

  it("rejects a document update from a viewer before writing", async () => {
    prismaMock.document.findUnique.mockResolvedValue({
      ownerId: "alice",
      shares: [{ role: "viewer" }],
    });

    await expect(
      updateAccessibleDocument("document-1", "bob", {
        title: "Not allowed",
      }),
    ).resolves.toEqual({ status: "forbidden" });
    expect(prismaMock.document.update).not.toHaveBeenCalled();
  });

  it("allows only the owner to delete a document", async () => {
    prismaMock.document.findUnique
      .mockResolvedValueOnce({
        ownerId: "alice",
        shares: [{ role: "editor" }],
      })
      .mockResolvedValueOnce({ ownerId: "alice", shares: [] });

    await expect(deleteOwnedDocument("document-1", "bob")).resolves.toEqual({
      status: "forbidden",
    });
    expect(prismaMock.document.delete).not.toHaveBeenCalled();

    await expect(
      deleteOwnedDocument("document-1", "alice"),
    ).resolves.toEqual({ status: "deleted" });
    expect(prismaMock.document.delete).toHaveBeenCalledWith({
      where: { id: "document-1" },
    });
  });
});
