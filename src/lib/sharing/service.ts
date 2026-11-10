import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";
import type { ShareRole } from "@/lib/validation/sharing";

const collaboratorSelect = {
  id: true,
  role: true,
  createdAt: true,
  user: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
} satisfies Prisma.DocumentShareSelect;

type SharingAccess = "owner" | ShareRole | "not_found";

async function getSharingAccess(documentId: string, userId: string) {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    select: {
      ownerId: true,
      shares: {
        where: { userId },
        select: { role: true },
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

  return document.shares[0]?.role ?? ("not_found" satisfies SharingAccess);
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
  role: ShareRole,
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
        role,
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

export async function updateDocumentAccess(
  documentId: string,
  requestingUserId: string,
  shareId: string,
  role: ShareRole,
) {
  const access = await getSharingAccess(documentId, requestingUserId);

  if (access !== "owner") {
    return { status: access } as const;
  }

  const existingShare = await prisma.documentShare.findFirst({
    where: { id: shareId, documentId },
    select: { id: true },
  });

  if (!existingShare) {
    return { status: "collaborator_not_found" } as const;
  }

  const collaborator = await prisma.documentShare.update({
    where: { id: existingShare.id },
    data: { role },
    select: collaboratorSelect,
  });

  return { status: "updated", collaborator } as const;
}

export async function revokeDocumentAccess(
  documentId: string,
  requestingUserId: string,
  shareId: string,
) {
  const access = await getSharingAccess(documentId, requestingUserId);

  if (access !== "owner") {
    return { status: access } as const;
  }

  const existingShare = await prisma.documentShare.findFirst({
    where: { id: shareId, documentId },
    select: { id: true },
  });

  if (!existingShare) {
    return { status: "collaborator_not_found" } as const;
  }

  await prisma.documentShare.delete({ where: { id: existingShare.id } });
  return { status: "removed" } as const;
}

export async function transferDocumentOwnership(
  documentId: string,
  requestingUserId: string,
  targetShareId: string,
) {
  const access = await getSharingAccess(documentId, requestingUserId);

  if (access !== "owner") {
    return { status: access } as const;
  }

  return prisma.$transaction(async (transaction) => {
    const targetShare = await transaction.documentShare.findFirst({
      where: { id: targetShareId, documentId },
      select: {
        id: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!targetShare) {
      return { status: "collaborator_not_found" } as const;
    }

    // Updating conditionally keeps a concurrent transfer from succeeding twice.
    const updatedDocument = await transaction.document.updateMany({
      where: { id: documentId, ownerId: requestingUserId },
      data: { ownerId: targetShare.user.id },
    });

    if (updatedDocument.count !== 1) {
      return { status: "ownership_changed" } as const;
    }

    await transaction.documentShare.delete({ where: { id: targetShare.id } });
    await transaction.documentShare.upsert({
      where: {
        documentId_userId: {
          documentId,
          userId: requestingUserId,
        },
      },
      create: {
        documentId,
        userId: requestingUserId,
        role: "editor",
      },
      update: { role: "editor" },
    });

    return {
      status: "transferred",
      newOwner: targetShare.user,
    } as const;
  });
}
