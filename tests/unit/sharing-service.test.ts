import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    document: {
      findUnique: vi.fn(),
    },
    documentShare: {
      create: vi.fn(),
      findMany: vi.fn(),
      findUnique: vi.fn(),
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
} from "@/lib/sharing/service";

describe("sharing service permissions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
      createdAt: new Date("2026-11-10T00:00:00.000Z"),
      user: { id: "bob", name: "Bob", email: "bob@ajaia.dev" },
    });

    const result = await grantDocumentAccess("document-1", "alice", "bob");

    expect(result).toMatchObject({
      status: "created",
      collaborator: { id: "share-1", user: { id: "bob" } },
    });
    expect(prismaMock.documentShare.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { documentId: "document-1", userId: "bob" },
      }),
    );
  });

  it("rejects self-sharing and an existing grant", async () => {
    prismaMock.document.findUnique.mockResolvedValue({
      ownerId: "alice",
      shares: [],
    });

    await expect(
      grantDocumentAccess("document-1", "alice", "alice"),
    ).resolves.toEqual({ status: "self_share" });

    prismaMock.user.findUnique.mockResolvedValue({ id: "bob" });
    prismaMock.documentShare.findUnique.mockResolvedValue({ id: "share-1" });

    await expect(
      grantDocumentAccess("document-1", "alice", "bob"),
    ).resolves.toEqual({ status: "duplicate" });
    expect(prismaMock.documentShare.create).not.toHaveBeenCalled();
  });

  it("prevents a collaborator from viewing or granting shares", async () => {
    prismaMock.document.findUnique.mockResolvedValue({
      ownerId: "alice",
      shares: [{ id: "share-1" }],
    });

    await expect(
      listDocumentCollaborators("document-1", "bob"),
    ).resolves.toEqual({ status: "editor" });
    await expect(
      grantDocumentAccess("document-1", "bob", "charlie"),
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
      grantDocumentAccess("document-1", "charlie", "bob"),
    ).resolves.toEqual({ status: "not_found" });
  });
});
