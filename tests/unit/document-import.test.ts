import { describe, expect, it } from "vitest";

import {
  ImportFileError,
  markdownToTiptap,
  MAX_IMPORT_FILE_SIZE,
  parseImportedFile,
  plainTextToTiptap,
  sanitizeImportedTitle,
} from "@/lib/documents/import";

describe("document import", () => {
  it("converts text lines into editable Tiptap paragraphs", () => {
    expect(plainTextToTiptap("First line\r\nSecond line\n\nFourth line\n")).toEqual({
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "First line" }] },
        { type: "paragraph", content: [{ type: "text", text: "Second line" }] },
        { type: "paragraph" },
        { type: "paragraph", content: [{ type: "text", text: "Fourth line" }] },
      ],
    });
  });

  it("preserves supported Markdown headings, lists, and inline marks", () => {
    const content = markdownToTiptap(
      "# Project brief\nA **bold** idea\n- First\n- _Second_\n1. One\n2. Two",
    );

    expect(content.content?.map((node) => node.type)).toEqual([
      "heading",
      "paragraph",
      "bulletList",
      "orderedList",
    ]);
    expect(content.content?.[0]?.attrs).toEqual({ level: 1 });
    expect(content.content?.[1]?.content?.[1]?.marks).toEqual([{ type: "bold" }]);
    expect(
      content.content?.[2]?.content?.[1]?.content?.[0]?.content?.[0]?.marks,
    ).toEqual([{ type: "italic" }]);
  });

  it("sanitizes path fragments and unsafe filename characters", () => {
    expect(sanitizeImportedTitle("C:\\fakepath\\  Project: Notes?.txt")).toBe(
      "Project Notes",
    );
    expect(sanitizeImportedTitle(".txt")).toBe("Imported document");
  });

  it("parses a valid UTF-8 text file", async () => {
    const result = await parseImportedFile(
      new File(["Hello\nworld"], "Team notes.txt", { type: "text/plain" }),
    );

    expect(result.title).toBe("Team notes");
    expect(result.format).toBe("txt");
    expect(result.content.content).toHaveLength(2);
  });

  it("rejects unsupported, empty, and oversized files", async () => {
    await expect(
      parseImportedFile(new File(["data"], "notes.pdf")),
    ).rejects.toMatchObject<Partial<ImportFileError>>({ status: 415 });

    await expect(
      parseImportedFile(new File([], "notes.txt")),
    ).rejects.toThrow("empty");

    await expect(
      parseImportedFile(
        new File([new Uint8Array(MAX_IMPORT_FILE_SIZE + 1)], "large.txt"),
      ),
    ).rejects.toMatchObject<Partial<ImportFileError>>({ status: 413 });
  });
});
