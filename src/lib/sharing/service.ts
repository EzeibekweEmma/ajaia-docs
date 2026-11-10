import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";

const collaboratorSelect = {
  id: true,
  createdAt: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
} satisfies Prisma.DocumentShareSelect;

type SharingAccess = "owner" | "editor" | "not_found";

async function getSharingAccess(documentId: string, userId: string) {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    select: {
      ownerId: true,
      shares: {
        where: { userId },
        select: { id: true },
        take: 1,
      },
    },
  });

  if (!document) {
    return "not_found" satisfies SharingAccess;
  }

  if (document.ownerId === userId) {
    return "owner" satisfies SharingAccess;
  }

  return document.shares.length > 0
    ? ("editor" satisfies SharingAccess)
    : ("not_found" satisfies SharingAccess);
}

export async function listShareableUsers(currentUserId: string) {
  return prisma.user.findMany({
    where: { id: { not: currentUserId } },
    orderBy: [{ name: "asc" }, { email: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
    },
  });
}

export async function listDocumentCollaborators(
  documentId: string,
  requestingUserId: string,
) {
  const access = await getSharingAccess(documentId, requestingUserId);

  if (access !== "owner") {
    return { status: access } as const;
  }

  const collaborators = await prisma.documentShare.findMany({
    where: { documentId },
    orderBy: { createdAt: "asc" },
    select: collaboratorSelect,
  });

  return { status: "ok", collaborators } as const;
}

export async function grantDocumentAccess(
  documentId: string,
  requestingUserId: string,
  targetUserId: string,
) {
  const access = await getSharingAccess(documentId, requestingUserId);

  if (access !== "owner") {
    return { status: access } as const;
  }

  if (requestingUserId === targetUserId) {
    return { status: "self_share" } as const;
  }

  const targetUser = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true },
  });

  if (!targetUser) {
    return { status: "user_not_found" } as const;
  }

  const existingShare = await prisma.documentShare.findUnique({
    where: {
      documentId_userId: {
        documentId,
        userId: targetUserId,
      },
    },
    select: { id: true },
  });

  if (existingShare) {
    return { status: "duplicate" } as const;
  }

  try {
    const collaborator = await prisma.documentShare.create({
      data: {
        documentId,
        userId: targetUserId,
      },
      select: collaboratorSelect,
    });

    return { status: "created", collaborator } as const;
  } catch (error) {
    // The database constraint is the final guard against two simultaneous grants.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return { status: "duplicate" } as const;
    }

    throw error;
  }
}
