import { FileText } from "lucide-react";

import {
  DocumentCard,
  type DashboardDocument,
} from "@/components/documents/document-card";

type DocumentSectionProps = {
  title: string;
  description: string;
  documents: DashboardDocument[];
  emptyTitle: string;
  emptyDescription: string;
};

export function DocumentSection({
  title,
  description,
  documents,
  emptyTitle,
  emptyDescription,
}: DocumentSectionProps) {
  return (
    <section className="mt-10" aria-labelledby={`${title.replaceAll(" ", "-").toLowerCase()}-title`}>
      <div>
        <h2
          className="text-lg font-bold tracking-tight text-slate-950"
          id={`${title.replaceAll(" ", "-").toLowerCase()}-title`}
        >
          {title}
        </h2>
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      </div>

      {documents.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <span className="mx-auto grid size-11 place-items-center rounded-2xl bg-slate-100 text-slate-500">
            <FileText aria-hidden="true" className="size-5" />
          </span>
          <h3 className="mt-4 font-semibold text-slate-900">{emptyTitle}</h3>
          <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">
            {emptyDescription}
          </p>
        </div>
      ) : (
        <div className="mt-5 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {documents.map((document) => (
            <DocumentCard document={document} key={document.id} />
          ))}
        </div>
      )}
    </section>
  );
}
