import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db/prisma";

export function accessibleDocumentWhere(
  userId: string,
  documentId?: string,
): Prisma.DocumentWhereInput {
  return {
    ...(documentId ? { id: documentId } : {}),
    OR: [
      { ownerId: userId },
      {
        shares: {
          some: { userId },
        },
      },
    ],
  };
}

export async function getDocumentPermission(
  documentId: string,
  userId: string,
) {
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
    return null;
  }

  if (document.ownerId === userId) {
    return "owner" as const;
  }

  return document.shares.length > 0 ? ("editor" as const) : null;
}
