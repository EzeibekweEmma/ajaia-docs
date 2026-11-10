export default function HomePage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-16">
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-indigo-100/80 to-transparent"
      />
      <section className="relative w-full max-w-3xl rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/60 sm:p-14">
        <div className="mb-8 flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-indigo-600 text-xl font-bold text-white shadow-lg shadow-indigo-200">
            A
          </span>
          <span className="text-lg font-semibold tracking-tight text-slate-900">
            Ajaia Docs
          </span>
        </div>

        <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">
          Project foundation ready
        </p>
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight text-slate-950 sm:text-6xl">
          Write together, without the clutter.
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
          Ajaia Docs is being built as a focused workspace for creating, importing,
          editing, and sharing rich-text documents.
        </p>

        <div className="mt-10 grid gap-3 text-sm text-slate-600 sm:grid-cols-3">
          {[
            "Secure demo accounts",
            "Structured rich text",
            "Simple team sharing",
          ].map((feature) => (
            <div
              className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3"
              key={feature}
            >
              {feature}
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
