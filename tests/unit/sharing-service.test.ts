import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    $transaction: vi.fn(),
    document: {
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
    documentShare: {
      create: vi.fn(),
      delete: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
      upsert: vi.fn(),
      update: vi.fn(),
    },
    user: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
  },
}));

vi.mock("@/lib/db/prisma", () => ({ prisma: prismaMock }));

import {
  grantDocumentAccess,
  listDocumentCollaborators,
  listShareableUsers,
  revokeDocumentAccess,
  transferDocumentOwnership,
  updateDocumentAccess,
} from "@/lib/sharing/service";

describe("sharing service permissions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.$transaction.mockImplementation(
      async (callback: (transaction: typeof prismaMock) => Promise<unknown>) =>
        callback(prismaMock),
    );
  });

  it("allows an owner to grant editor access", async () => {
    prismaMock.document.findUnique.mockResolvedValue({
      ownerId: "alice",
      shares: [],
    });
    prismaMock.user.findUnique.mockResolvedValue({ id: "bob" });
    prismaMock.documentShare.findUnique.mockResolvedValue(null);
    prismaMock.documentShare.create.mockResolvedValue({
      id: "share-1",
      role: "editor",
      createdAt: new Date("2026-11-10T00:00:00.000Z"),
      user: { id: "bob", name: "Bob", email: "bob@ajaia.dev" },
    });

    const result = await grantDocumentAccess(
      "document-1",
      "alice",
      "bob",
      "editor",
    );

    expect(result).toMatchObject({
      status: "created",
      collaborator: { id: "share-1", role: "editor", user: { id: "bob" } },
    });
    expect(prismaMock.documentShare.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { documentId: "document-1", userId: "bob", role: "editor" },
      }),
    );
  });

  it("lists only public fields for other registered users", async () => {
    prismaMock.user.findMany.mockResolvedValue([
      { id: "bob", name: "Bob", email: "bob@ajaia.dev" },
    ]);

    await expect(listShareableUsers("alice")).resolves.toEqual([
      { id: "bob", name: "Bob", email: "bob@ajaia.dev" },
    ]);
    expect(prismaMock.user.findMany).toHaveBeenCalledWith({
      where: { id: { not: "alice" } },
      orderBy: [{ name: "asc" }, { email: "asc" }],
      select: { id: true, name: true, email: true },
    });
  });

  it("rejects self-sharing and an existing grant", async () => {
    prismaMock.document.findUnique.mockResolvedValue({
      ownerId: "alice",
      shares: [],
    });

    await expect(
      grantDocumentAccess("document-1", "alice", "alice", "viewer"),
    ).resolves.toEqual({ status: "self_share" });

    prismaMock.user.findUnique.mockResolvedValue({ id: "bob" });
    prismaMock.documentShare.findUnique.mockResolvedValue({ id: "share-1" });

    await expect(
      grantDocumentAccess("document-1", "alice", "bob", "editor"),
    ).resolves.toEqual({ status: "duplicate" });
    expect(prismaMock.documentShare.create).not.toHaveBeenCalled();
  });

  it("prevents a collaborator from viewing or granting shares", async () => {
    prismaMock.document.findUnique.mockResolvedValue({
      ownerId: "alice",
      shares: [{ role: "editor" }],
    });

    await expect(
      listDocumentCollaborators("document-1", "bob"),
    ).resolves.toEqual({ status: "editor" });
    await expect(
      grantDocumentAccess("document-1", "bob", "charlie", "editor"),
    ).resolves.toEqual({ status: "editor" });
    expect(prismaMock.documentShare.findMany).not.toHaveBeenCalled();
    expect(prismaMock.documentShare.create).not.toHaveBeenCalled();
  });

  it("does not reveal a private document to an unrelated user", async () => {
    prismaMock.document.findUnique.mockResolvedValue({
      ownerId: "alice",
      shares: [],
    });

    await expect(
      listDocumentCollaborators("document-1", "charlie"),
    ).resolves.toEqual({ status: "not_found" });
    await expect(
      grantDocumentAccess("document-1", "charlie", "bob", "viewer"),
    ).resolves.toEqual({ status: "not_found" });
  });

  it("lets the owner change a collaborator to view-only and remove access", async () => {
    prismaMock.document.findUnique.mockResolvedValue({
      ownerId: "alice",
      shares: [],
    });
    prismaMock.documentShare.findFirst.mockResolvedValue({ id: "share-1" });
    prismaMock.documentShare.update.mockResolvedValue({
      id: "share-1",
      role: "viewer",
      createdAt: new Date("2026-11-10T00:00:00.000Z"),
      user: { id: "bob", name: "Bob", email: "bob@ajaia.dev" },
    });

    await expect(
      updateDocumentAccess("document-1", "alice", "share-1", "viewer"),
    ).resolves.toMatchObject({
      status: "updated",
      collaborator: { id: "share-1", role: "viewer" },
    });
    expect(prismaMock.documentShare.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { role: "viewer" } }),
    );

    await expect(
      revokeDocumentAccess("document-1", "alice", "share-1"),
    ).resolves.toEqual({ status: "removed" });
    expect(prismaMock.documentShare.delete).toHaveBeenCalledWith({
      where: { id: "share-1" },
    });
  });

  it("atomically transfers ownership and keeps the previous owner as an editor", async () => {
    prismaMock.document.findUnique.mockResolvedValue({
      ownerId: "alice",
      shares: [],
    });
    prismaMock.documentShare.findFirst.mockResolvedValue({
      id: "share-1",
      user: { id: "bob", name: "Bob", email: "bob@ajaia.dev" },
    });
    prismaMock.document.updateMany.mockResolvedValue({ count: 1 });
    prismaMock.documentShare.delete.mockResolvedValue({ id: "share-1" });
    prismaMock.documentShare.upsert.mockResolvedValue({ id: "share-alice" });

    await expect(
      transferDocumentOwnership("document-1", "alice", "share-1"),
    ).resolves.toEqual({
      status: "transferred",
      newOwner: { id: "bob", name: "Bob", email: "bob@ajaia.dev" },
    });

    expect(prismaMock.document.updateMany).toHaveBeenCalledWith({
      where: { id: "document-1", ownerId: "alice" },
      data: { ownerId: "bob" },
    });
    expect(prismaMock.documentShare.delete).toHaveBeenCalledWith({
      where: { id: "share-1" },
    });
    expect(prismaMock.documentShare.upsert).toHaveBeenCalledWith({
      where: {
        documentId_userId: { documentId: "document-1", userId: "alice" },
      },
      create: {
        documentId: "document-1",
        userId: "alice",
        role: "editor",
      },
      update: { role: "editor" },
    });
  });

  it("prevents a collaborator from transferring ownership", async () => {
    prismaMock.document.findUnique.mockResolvedValue({
      ownerId: "alice",
      shares: [{ role: "editor" }],
    });

    await expect(
      transferDocumentOwnership("document-1", "bob", "share-1"),
    ).resolves.toEqual({ status: "editor" });
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });
});
