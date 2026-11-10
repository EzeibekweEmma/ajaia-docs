import mammoth from "mammoth";

import type { TiptapNode } from "@/lib/validation/documents";

export const MAX_IMPORT_FILE_SIZE = 1024 * 1024;
export const SUPPORTED_IMPORT_EXTENSIONS = ["txt", "md", "docx"] as const;

type ImportExtension = (typeof SUPPORTED_IMPORT_EXTENSIONS)[number];

export class ImportFileError extends Error {
  constructor(
    message: string,
    readonly status: number = 400,
  ) {
    super(message);
    this.name = "ImportFileError";
  }
}

function textNode(text: string, mark?: "bold" | "italic"): TiptapNode {
  return {
    type: "text",
    text,
    ...(mark ? { marks: [{ type: mark }] } : {}),
  };
}

function inlineMarkdownToNodes(value: string): TiptapNode[] | undefined {
  if (!value) {
    return undefined;
  }

  const nodes: TiptapNode[] = [];
  const pattern = /(\*\*([^*]+)\*\*|__([^_]+)__|\*([^*]+)\*|_([^_]+)_)/g;
  let cursor = 0;

  for (const match of value.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > cursor) {
      nodes.push(textNode(value.slice(cursor, index)));
    }

    const boldText = match[2] ?? match[3];
    const italicText = match[4] ?? match[5];
    nodes.push(textNode(boldText ?? italicText, boldText ? "bold" : "italic"));
    cursor = index + match[0].length;
  }

  if (cursor < value.length) {
    nodes.push(textNode(value.slice(cursor)));
  }

  return nodes.length > 0 ? nodes : undefined;
}

function paragraphNode(value: string): TiptapNode {
  const content = value ? [textNode(value)] : undefined;
  return { type: "paragraph", ...(content ? { content } : {}) };
}

export function plainTextToTiptap(value: string): TiptapNode {
  const lines = value.replace(/\r\n?/g, "\n").split("\n");

  while (lines.length > 1 && lines.at(-1) === "") {
    lines.pop();
  }

  return {
    type: "doc",
    content: lines.map(paragraphNode),
  };
}

function listNode(type: "bulletList" | "orderedList", items: string[]): TiptapNode {
  return {
    type,
    content: items.map((item) => ({
      type: "listItem",
      content: [
        {
          type: "paragraph",
          ...(inlineMarkdownToNodes(item)
            ? { content: inlineMarkdownToNodes(item) }
            : {}),
        },
      ],
    })),
  };
}

export function markdownToTiptap(value: string): TiptapNode {
  const lines = value.replace(/\r\n?/g, "\n").split("\n");
  const content: TiptapNode[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    const heading = /^(#{1,2})\s+(.+)$/.exec(line);
    if (heading) {
      content.push({
        type: "heading",
        attrs: { level: heading[1].length },
        content: inlineMarkdownToNodes(heading[2]),
      });
      continue;
    }

    const bullet = /^\s*[-+*]\s+(.+)$/.exec(line);
    if (bullet) {
      const items = [bullet[1]];
      while (index + 1 < lines.length) {
        const next = /^\s*[-+*]\s+(.+)$/.exec(lines[index + 1] ?? "");
        if (!next) {
          break;
        }
        items.push(next[1]);
        index += 1;
      }
      content.push(listNode("bulletList", items));
      continue;
    }

    const ordered = /^\s*\d+[.)]\s+(.+)$/.exec(line);
    if (ordered) {
      const items = [ordered[1]];
      while (index + 1 < lines.length) {
        const next = /^\s*\d+[.)]\s+(.+)$/.exec(lines[index + 1] ?? "");
        if (!next) {
          break;
        }
        items.push(next[1]);
        index += 1;
      }
      content.push(listNode("orderedList", items));
      continue;
    }

    const inlineContent = inlineMarkdownToNodes(line);
    content.push({
      type: "paragraph",
      ...(inlineContent ? { content: inlineContent } : {}),
    });
  }

  while (content.length > 1 && !content.at(-1)?.content) {
    content.pop();
  }

  return { type: "doc", content };
}

export function sanitizeImportedTitle(filename: string) {
  const basename = filename.split(/[\\/]/).at(-1) ?? filename;
  const withoutExtension = basename.replace(/\.[^.]+$/, "");
  const sanitized = withoutExtension
    .normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120)
    .trim();

  return sanitized || "Imported document";
}

function getExtension(filename: string): ImportExtension | null {
  const extension = filename.split(".").at(-1)?.toLowerCase();
  return SUPPORTED_IMPORT_EXTENSIONS.includes(extension as ImportExtension)
    ? (extension as ImportExtension)
    : null;
}

function decodeUtf8(buffer: ArrayBuffer) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(buffer).replace(/^\uFEFF/, "");
  } catch {
    throw new ImportFileError("The text file must use UTF-8 encoding.");
  }
}

function assertUsableText(value: string) {
  if (!value.trim()) {
    throw new ImportFileError("The selected file is empty.");
  }

  if (value.includes("\u0000")) {
    throw new ImportFileError("The selected file does not contain valid text.");
  }
}

function assertContentSize(content: TiptapNode) {
  if (JSON.stringify(content).length > 1_000_000) {
    throw new ImportFileError(
      "The imported document is too large after conversion.",
      413,
    );
  }
}

export async function parseImportedFile(file: File) {
  const extension = getExtension(file.name);
  if (!extension) {
    throw new ImportFileError("Choose a .txt, .md, or .docx file.", 415);
  }

  if (file.size === 0) {
    throw new ImportFileError("The selected file is empty.");
  }

  if (file.size > MAX_IMPORT_FILE_SIZE) {
    throw new ImportFileError("Files must be 1 MB or smaller.", 413);
  }

  const arrayBuffer = await file.arrayBuffer();
  let content: TiptapNode;

  if (extension === "docx") {
    try {
      const result = await mammoth.extractRawText({ buffer: Buffer.from(arrayBuffer) });
      assertUsableText(result.value);
      content = plainTextToTiptap(result.value.replace(/\n{2,}/g, "\n"));
    } catch (error) {
      if (error instanceof ImportFileError) {
        throw error;
      }
      throw new ImportFileError("The DOCX file could not be read.");
    }
  } else {
    const text = decodeUtf8(arrayBuffer);
    assertUsableText(text);
    content = extension === "md" ? markdownToTiptap(text) : plainTextToTiptap(text);
  }

  assertContentSize(content);

  return {
    title: sanitizeImportedTitle(file.name),
    content,
    format: extension,
  };
}
