export default function DashboardLoading() {
  return (
    <main
      aria-busy="true"
      aria-label="Loading documents"
      className="mx-auto max-w-7xl animate-pulse px-4 py-10 sm:px-6 lg:px-8"
    >
      <p className="sr-only" role="status">
        Loading documents…
      </p>
      <div className="h-4 w-28 rounded bg-slate-200" />
      <div className="mt-4 h-9 w-52 rounded bg-slate-200" />
      <div className="mt-3 h-5 w-80 max-w-full rounded bg-slate-200" />

      {["owned", "shared"].map((section) => (
        <section className="mt-12" key={section}>
          <div className="h-6 w-40 rounded bg-slate-200" />
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div className="h-44 rounded-2xl border border-slate-200 bg-white" key={item} />
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
