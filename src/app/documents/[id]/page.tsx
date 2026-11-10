import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { DocumentEditor } from "@/components/editor/document-editor";
import { requireUser } from "@/lib/auth/current-user";
import { EMPTY_DOCUMENT_CONTENT } from "@/lib/documents/content";
import { getAccessibleDocument } from "@/lib/documents/service";
import {
  documentIdSchema,
  tiptapDocumentSchema,
} from "@/lib/validation/documents";

type DocumentPageProps = {
  params: Promise<{ id: string }>;
};

export const metadata: Metadata = {
  title: "Document",
};

export default async function DocumentPage({ params }: DocumentPageProps) {
  const user = await requireUser();
  const parsedId = documentIdSchema.safeParse((await params).id);

  if (!parsedId.success) {
    notFound();
  }

  const document = await getAccessibleDocument(parsedId.data, user.id);
  if (!document) {
    notFound();
  }

  const parsedContent = tiptapDocumentSchema.safeParse(document.content);
  const initialContent = parsedContent.success
    ? parsedContent.data
    : EMPTY_DOCUMENT_CONTENT;

  return (
    <DocumentEditor
      access={
        document.access === "owner"
          ? "Owner"
          : document.access === "editor"
            ? "Editor"
            : "Viewer"
      }
      documentId={document.id}
      initialContent={initialContent}
      initialTitle={document.title}
      ownerName={document.owner.name}
    />
  );
}
