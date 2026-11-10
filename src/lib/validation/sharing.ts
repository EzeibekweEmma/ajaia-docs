import { z } from "zod";

export const shareDocumentSchema = z
  .object({
    userId: z.string().trim().min(1).max(64),
  })
  .strict();
