"use client";

import type { Editor } from "@tiptap/react";
import { useEditorState } from "@tiptap/react";
import {
  Bold,
  Heading1,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Pilcrow,
  Redo2,
  Underline,
  Undo2,
} from "lucide-react";
import type { ReactNode } from "react";

type EditorToolbarProps = {
  editor: Editor;
};

type ToolbarButtonProps = {
  label: string;
  icon: ReactNode;
  isActive?: boolean;
  disabled?: boolean;
  onClick: () => void;
};

function ToolbarButton({
  label,
  icon,
  isActive = false,
  disabled = false,
  onClick,
}: ToolbarButtonProps) {
  return (
    <button
      aria-label={label}
      aria-pressed={isActive}
      className={`grid size-9 shrink-0 place-items-center rounded-lg transition focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:cursor-not-allowed disabled:opacity-35 ${
        isActive
          ? "bg-indigo-100 text-indigo-700"
          : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
      }`}
      disabled={disabled}
      onClick={onClick}
      title={label}
      type="button"
    >
      {icon}
    </button>
  );
}

function ToolbarDivider() {
  return <span aria-hidden="true" className="mx-1 h-6 w-px shrink-0 bg-slate-200" />;
}

export function EditorToolbar({ editor }: EditorToolbarProps) {
  const editorState = useEditorState({
    editor,
    selector: ({ editor: currentEditor }) => ({
      paragraph: currentEditor.isActive("paragraph"),
      heading1: currentEditor.isActive("heading", { level: 1 }),
      heading2: currentEditor.isActive("heading", { level: 2 }),
      bold: currentEditor.isActive("bold"),
      italic: currentEditor.isActive("italic"),
      underline: currentEditor.isActive("underline"),
      bulletList: currentEditor.isActive("bulletList"),
      orderedList: currentEditor.isActive("orderedList"),
      canUndo: currentEditor.can().chain().focus().undo().run(),
      canRedo: currentEditor.can().chain().focus().redo().run(),
    }),
  });

  return (
    <div
      aria-label="Document formatting"
      className="flex items-center overflow-x-auto px-3 py-2 sm:justify-center"
      role="toolbar"
    >
      <ToolbarButton
        disabled={!editorState.canUndo}
        icon={<Undo2 aria-hidden="true" className="size-4" />}
        label="Undo"
        onClick={() => editor.chain().focus().undo().run()}
      />
      <ToolbarButton
        disabled={!editorState.canRedo}
        icon={<Redo2 aria-hidden="true" className="size-4" />}
        label="Redo"
        onClick={() => editor.chain().focus().redo().run()}
      />
      <ToolbarDivider />
      <ToolbarButton
        icon={<Pilcrow aria-hidden="true" className="size-4" />}
        isActive={editorState.paragraph}
        label="Normal paragraph"
        onClick={() => editor.chain().focus().setParagraph().run()}
      />
      <ToolbarButton
        icon={<Heading1 aria-hidden="true" className="size-4" />}
        isActive={editorState.heading1}
        label="Heading 1"
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
      />
      <ToolbarButton
        icon={<Heading2 aria-hidden="true" className="size-4" />}
        isActive={editorState.heading2}
        label="Heading 2"
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
      />
      <ToolbarDivider />
      <ToolbarButton
        icon={<Bold aria-hidden="true" className="size-4" />}
        isActive={editorState.bold}
        label="Bold (Ctrl+B)"
        onClick={() => editor.chain().focus().toggleBold().run()}
      />
      <ToolbarButton
        icon={<Italic aria-hidden="true" className="size-4" />}
        isActive={editorState.italic}
        label="Italic (Ctrl+I)"
        onClick={() => editor.chain().focus().toggleItalic().run()}
      />
      <ToolbarButton
        icon={<Underline aria-hidden="true" className="size-4" />}
        isActive={editorState.underline}
        label="Underline (Ctrl+U)"
        onClick={() => editor.chain().focus().toggleUnderline().run()}
      />
      <ToolbarDivider />
      <ToolbarButton
        icon={<List aria-hidden="true" className="size-4" />}
        isActive={editorState.bulletList}
        label="Bullet list"
        onClick={() => editor.chain().focus().toggleBulletList().run()}
      />
      <ToolbarButton
        icon={<ListOrdered aria-hidden="true" className="size-4" />}
        isActive={editorState.orderedList}
        label="Numbered list"
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
      />
    </div>
  );
}
