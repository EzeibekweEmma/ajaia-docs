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

  it.each([
    {
      label: "owner",
      userId: "alice",
      permissionRecord: { ownerId: "alice", shares: [] },
      access: "owner",
    },
    {
      label: "shared editor",
      userId: "bob",
      permissionRecord: {
        ownerId: "alice",
        shares: [{ role: "editor" }],
      },
      access: "editor",
    },
  ])("allows a $label to update a document", async (scenario) => {
    prismaMock.document.findUnique.mockResolvedValue(
      scenario.permissionRecord,
    );
    prismaMock.document.update.mockResolvedValue({
      id: "document-1",
      title: "Updated title",
      content: { type: "doc", content: [{ type: "paragraph" }] },
      ownerId: "alice",
      createdAt: new Date("2026-11-10T00:00:00.000Z"),
      updatedAt: new Date("2026-11-10T01:00:00.000Z"),
      owner: { id: "alice", name: "Alice", email: "alice@ajaia.dev" },
    });

    await expect(
      updateAccessibleDocument("document-1", scenario.userId, {
        title: "Updated title",
      }),
    ).resolves.toMatchObject({
      status: "ok",
      document: { access: scenario.access, title: "Updated title" },
    });
    expect(prismaMock.document.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "document-1" },
        data: expect.objectContaining({ title: "Updated title" }),
      }),
    );
  });

  it("hides an unrelated document as not found and does not write", async () => {
    prismaMock.document.findUnique.mockResolvedValue({
      ownerId: "alice",
      shares: [],
    });

    await expect(
      updateAccessibleDocument("document-1", "charlie", {
        title: "Intrusion attempt",
      }),
    ).resolves.toEqual({ status: "not_found" });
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
