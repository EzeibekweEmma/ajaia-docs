import { z } from "zod";

export const shareRoleSchema = z.enum(["viewer", "editor"]);

export const shareDocumentSchema = z
  .object({
    userId: z.string().trim().min(1).max(64),
    role: shareRoleSchema,
  })
  .strict();

export const updateShareSchema = z
  .object({
    role: shareRoleSchema,
  })
  .strict();

export const transferOwnershipSchema = z
  .object({
    shareId: z.string().trim().min(1).max(64),
  })
  .strict();

export type ShareRole = z.infer<typeof shareRoleSchema>;
