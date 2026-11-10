import type { Prisma } from "@/generated/prisma/client";

export const EMPTY_DOCUMENT_CONTENT = {
  type: "doc",
  content: [{ type: "paragraph" }],
} satisfies Prisma.InputJsonObject;
