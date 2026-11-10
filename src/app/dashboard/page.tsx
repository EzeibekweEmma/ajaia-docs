import { CreateDocumentButton } from "@/components/documents/create-document-button";
import { DocumentSection } from "@/components/documents/document-section";
import { ImportDocumentButton } from "@/components/documents/import-document-button";
import { requireUser } from "@/lib/auth/current-user";
import { listAccessibleDocuments } from "@/lib/documents/service";

export default async function DashboardPage() {
  const user = await requireUser();
  const documents = await listAccessibleDocuments(user.id);

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-indigo-600">
            Your workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
            Documents
          </h1>
          <p className="mt-2 text-slate-600">
            Create a document or continue where your team left off.
          </p>
        </div>
        <div
          aria-label="Document actions"
          className="flex w-full flex-wrap items-start gap-3 sm:w-auto"
        >
          <ImportDocumentButton />
          <CreateDocumentButton />
        </div>
      </div>

      <DocumentSection
        description="Documents you created and control."
        documents={documents.owned}
        emptyDescription="Create your first document to start writing."
        emptyTitle="No documents yet"
        title="Owned by me"
      />

      <DocumentSection
        description="Documents other people have invited you to view or edit."
        documents={documents.shared}
        emptyDescription="Documents shared with you will appear here."
        emptyTitle="Nothing shared yet"
        title="Shared with me"
      />
    </main>
  );
}
