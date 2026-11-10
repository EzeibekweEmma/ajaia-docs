import { Clock3, FileText, UserRound } from "lucide-react";
import Link from "next/link";

type DocumentCard = {
  id: string;
  title: string;
  updatedAt: Date;
  owner: {
    name: string;
  };
  access: "owner" | "editor" | "viewer";
};

type DocumentSectionProps = {
  title: string;
  description: string;
  documents: DocumentCard[];
  emptyTitle: string;
  emptyDescription: string;
};

const dateFormatter = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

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
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {documents.map((document) => (
            <Link
              className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-lg hover:shadow-slate-200/70 focus:outline-none focus:ring-4 focus:ring-indigo-100"
              href={`/documents/${document.id}`}
              key={document.id}
            >
              <div className="flex items-start justify-between gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-100">
                  <FileText aria-hidden="true" className="size-5" />
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-600">
                  {document.access}
                </span>
              </div>
              <h3 className="mt-5 truncate font-semibold text-slate-950">
                {document.title}
              </h3>
              <div className="mt-4 space-y-2 text-xs text-slate-500">
                <p className="flex items-center gap-2">
                  <Clock3 aria-hidden="true" className="size-3.5" />
                  Updated {dateFormatter.format(document.updatedAt)}
                </p>
                {document.access !== "owner" ? (
                  <p className="flex items-center gap-2">
                    <UserRound aria-hidden="true" className="size-3.5" />
                    Owned by {document.owner.name}
                  </p>
                ) : null}
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
