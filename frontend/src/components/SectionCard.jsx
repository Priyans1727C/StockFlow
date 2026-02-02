function SectionCard({ title, action, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        {action ? (
          <button
            type="button"
            className="text-sm font-medium text-slate-500 transition hover:text-slate-900"
          >
            {action}
          </button>
        ) : null}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}

export default SectionCard
