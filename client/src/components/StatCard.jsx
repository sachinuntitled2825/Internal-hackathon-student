export default function StatCard({ icon: Icon, label, value, sub, accent = "indigo", delay = 0 }) {
  const accents = {
    indigo: "from-brand-500 to-accent-500 shadow-glow",
    emerald: "from-emerald-500 to-teal-500 shadow-[0_0_40px_rgba(16,185,129,0.3)]",
    rose: "from-rose-500 to-pink-500 shadow-[0_0_40px_rgba(244,63,94,0.3)]",
    amber: "from-amber-500 to-orange-500 shadow-[0_0_40px_rgba(245,158,11,0.3)]",
    violet: "from-accent-500 to-fuchsia-500 shadow-glow-violet",
    sky: "from-sky-500 to-brand-500 shadow-[0_0_40px_rgba(14,165,233,0.3)]",
  };
  return (
    <div
      className="card animate-fade-in-up p-5 transition duration-300 hover:-translate-y-0.5 hover:shadow-xl"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">{value}</p>
          {sub && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</p>}
        </div>
        {Icon && (
          <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br text-white ${accents[accent]}`}>
            <Icon className="h-5 w-5" />
          </span>
        )}
      </div>
    </div>
  );
}
