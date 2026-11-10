import { z } from "zod";

type TiptapMark = {
  type: string;
  attrs?: Record<string, unknown>;
};

export type TiptapNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: TiptapNode[];
  marks?: TiptapMark[];
  text?: string;
};

const attributesSchema = z.record(z.string(), z.unknown());

const markSchema: z.ZodType<TiptapMark> = z
  .object({
    type: z.string().min(1).max(64),
    attrs: attributesSchema.optional(),
  })
  .strict();

const tiptapNodeSchema: z.ZodType<TiptapNode> = z.lazy(() =>
  z
    .object({
      type: z.string().min(1).max(64),
      attrs: attributesSchema.optional(),
      content: z.array(tiptapNodeSchema).max(10_000).optional(),
      marks: z.array(markSchema).max(100).optional(),
      text: z.string().max(100_000).optional(),
    })
    .strict(),
);

export const tiptapDocumentSchema = tiptapNodeSchema
  .refine((value) => value.type === "doc", "Content must be a Tiptap document.")
  .refine(
    (value) => JSON.stringify(value).length <= 1_000_000,
    "Document content cannot exceed 1 MB.",
  );

export const documentIdSchema = z.string().trim().min(1).max(64);

export const documentUpdateSchema = z
  .object({
    title: z.string().trim().min(1, "Title is required.").max(120).optional(),
    content: tiptapDocumentSchema.optional(),
  })
  .strict()
  .refine((value) => value.title !== undefined || value.content !== undefined, {
    message: "Provide a title or document content to update.",
  });

export type DocumentUpdateInput = z.infer<typeof documentUpdateSchema>;
