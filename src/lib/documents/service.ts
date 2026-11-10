import type { Prisma } from "@/generated/prisma/client";
import { EMPTY_DOCUMENT_CONTENT } from "@/lib/documents/content";
import { prisma } from "@/lib/db/prisma";
import {
  accessibleDocumentWhere,
  getDocumentPermission,
} from "@/lib/permissions/documents";
import type { DocumentUpdateInput } from "@/lib/validation/documents";

const documentCardSelect = {
  id: true,
  title: true,
  content: true,
  createdAt: true,
  updatedAt: true,
  owner: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
} satisfies Prisma.DocumentSelect;

const documentDetailSelect = {
  id: true,
  title: true,
  content: true,
  ownerId: true,
  createdAt: true,
  updatedAt: true,
  owner: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
} satisfies Prisma.DocumentSelect;

export async function listAccessibleDocuments(userId: string) {
  const [ownedDocuments, sharedDocuments] = await Promise.all([
    prisma.document.findMany({
      where: { ownerId: userId },
      orderBy: { updatedAt: "desc" },
      select: documentCardSelect,
    }),
    prisma.document.findMany({
      where: {
        ownerId: { not: userId },
        shares: { some: { userId } },
      },
      orderBy: { updatedAt: "desc" },
      select: {
        ...documentCardSelect,
        shares: {
          where: { userId },
          select: { role: true },
          take: 1,
        },
      },
    }),
  ]);

  return {
    owned: ownedDocuments.map((document) => ({
      ...document,
      access: "owner" as const,
    })),
    shared: sharedDocuments.map(({ shares, ...document }) => ({
      ...document,
      access: shares[0]?.role ?? ("viewer" as const),
    })),
  };
}

export async function createBlankDocument(userId: string) {
  return prisma.document.create({
    data: {
      title: "Untitled document",
      content: EMPTY_DOCUMENT_CONTENT,
      ownerId: userId,
    },
    select: documentDetailSelect,
  });
}

export async function createImportedDocument(
  userId: string,
  title: string,
  content: NonNullable<DocumentUpdateInput["content"]>,
) {
  return prisma.document.create({
    data: {
      title,
      content: content as Prisma.InputJsonObject,
      ownerId: userId,
    },
    select: documentDetailSelect,
  });
}

export async function getAccessibleDocument(documentId: string, userId: string) {
  const [document, permission] = await Promise.all([
    prisma.document.findFirst({
      where: accessibleDocumentWhere(userId, documentId),
      select: documentDetailSelect,
    }),
    getDocumentPermission(documentId, userId),
  ]);

  if (!document || !permission) {
    return null;
  }

  return { ...document, access: permission };
}

export async function updateAccessibleDocument(
  documentId: string,
  userId: string,
  input: DocumentUpdateInput,
) {
  const permission = await getDocumentPermission(documentId, userId);

  if (!permission) {
    return { status: "not_found" } as const;
  }

  if (permission === "viewer") {
    return { status: "forbidden" } as const;
  }

  const document = await prisma.document.update({
    where: { id: documentId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.content !== undefined
        ? { content: input.content as Prisma.InputJsonObject }
        : {}),
    },
    select: documentDetailSelect,
  });

  return { status: "ok", document: { ...document, access: permission } } as const;
}

export async function deleteOwnedDocument(documentId: string, userId: string) {
  const permission = await getDocumentPermission(documentId, userId);

  if (!permission) {
    return { status: "not_found" } as const;
  }

  if (permission !== "owner") {
    return { status: "forbidden" } as const;
  }

  await prisma.document.delete({ where: { id: documentId } });
  return { status: "deleted" } as const;
}
