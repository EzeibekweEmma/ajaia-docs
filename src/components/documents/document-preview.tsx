import { FileText } from "lucide-react";
import type { ReactNode } from "react";

import {
  tiptapDocumentSchema,
  type TiptapNode,
} from "@/lib/validation/documents";

type DocumentPreviewProps = {
  content: unknown;
};

function renderInline(nodes: TiptapNode[] | undefined) {
  return nodes?.slice(0, 40).map((node, index) => {
    const text = node.text?.slice(0, 280) ?? "";
    const markTypes = new Set(node.marks?.map((mark) => mark.type));

    return (
      <span
        className={`${markTypes.has("bold") ? "font-bold" : ""} ${
          markTypes.has("italic") ? "italic" : ""
        } ${markTypes.has("underline") ? "underline" : ""}`}
        key={`${index}-${text.slice(0, 12)}`}
      >
        {text}
      </span>
    );
  });
}

function renderBlock(node: TiptapNode, index: number): ReactNode {
  if (node.type === "heading") {
    const level = node.attrs?.level === 1 ? 1 : 2;
    return (
      <p
        className={
          level === 1
            ? "mb-2 mt-3 text-[10px] font-bold leading-tight"
            : "mb-1.5 mt-2.5 text-[8px] font-bold leading-tight"
        }
        key={index}
      >
        {renderInline(node.content)}
      </p>
    );
  }

  if (node.type === "bulletList" || node.type === "orderedList") {
    const List = node.type === "bulletList" ? "ul" : "ol";
    return (
      <List
        className={`my-1.5 space-y-0.5 pl-4 ${
          node.type === "bulletList" ? "list-disc" : "list-decimal"
        }`}
        key={index}
      >
        {node.content?.slice(0, 8).map((item, itemIndex) => (
          <li key={itemIndex}>
            {renderInline(item.content?.[0]?.content)}
          </li>
        ))}
      </List>
    );
  }

  return (
    <p className="my-1.5 min-h-[0.45rem]" key={index}>
      {renderInline(node.content)}
    </p>
  );
}

export function DocumentPreview({ content }: DocumentPreviewProps) {
  const parsed = tiptapDocumentSchema.safeParse(content);
  const blocks = parsed.success ? parsed.data.content ?? [] : [];
  const hasText = blocks.some((block) =>
    block.content?.some((child) => Boolean(child.text || child.content?.length)),
  );

  return (
    <div className="relative h-64 overflow-hidden bg-slate-100 p-4 sm:h-72">
      <div className="mx-auto h-[140%] w-full max-w-[18rem] overflow-hidden rounded-sm border border-slate-200 bg-white px-7 py-8 text-[6.5px] leading-[1.45] text-slate-700 shadow-sm sm:px-9 sm:py-10">
        {hasText ? (
          blocks.slice(0, 24).map(renderBlock)
        ) : (
          <div className="flex h-44 flex-col items-center justify-center text-slate-300">
            <FileText aria-hidden="true" className="size-8" />
            <span className="mt-2 text-[8px] font-medium">Blank document</span>
          </div>
        )}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-slate-100 to-transparent" />
    </div>
  );
}
