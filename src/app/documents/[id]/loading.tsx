export default function DocumentLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading document editor"
      className="min-h-screen animate-pulse bg-slate-100"
    >
      <p className="sr-only" role="status">
        Loading document editor…
      </p>
      <div className="h-16 border-b border-slate-200 bg-white" />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="min-h-[65vh] rounded-2xl border border-slate-200 bg-white p-14">
          <div className="h-4 w-32 rounded bg-slate-200" />
          <div className="mt-5 h-10 w-80 max-w-full rounded bg-slate-200" />
          <div className="mt-5 h-5 w-full max-w-xl rounded bg-slate-200" />
        </div>
      </main>
    </div>
  );
}
