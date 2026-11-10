import type { Prisma } from "@/generated/prisma/client";
import { EMPTY_DOCUMENT_CONTENT } from "@/lib/documents/content";
import { prisma } from "@/lib/db/prisma";
import { accessibleDocumentWhere } from "@/lib/permissions/documents";
import type { DocumentUpdateInput } from "@/lib/validation/documents";

const documentCardSelect = {
  id: true,
  title: true,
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
      select: documentCardSelect,
    }),
  ]);

  return {
    owned: ownedDocuments.map((document) => ({
      ...document,
      access: "owner" as const,
    })),
    shared: sharedDocuments.map((document) => ({
      ...document,
      access: "editor" as const,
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

export async function getAccessibleDocument(documentId: string, userId: string) {
  return prisma.document.findFirst({
    where: accessibleDocumentWhere(userId, documentId),
    select: documentDetailSelect,
  });
}

export async function updateAccessibleDocument(
  documentId: string,
  userId: string,
  input: DocumentUpdateInput,
) {
  const accessibleDocument = await prisma.document.findFirst({
    where: accessibleDocumentWhere(userId, documentId),
    select: { id: true },
  });

  if (!accessibleDocument) {
    return null;
  }

  return prisma.document.update({
    where: { id: accessibleDocument.id },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.content !== undefined
        ? { content: input.content as Prisma.InputJsonObject }
        : {}),
    },
    select: documentDetailSelect,
  });
}
