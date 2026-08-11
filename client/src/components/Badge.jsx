const styles = {
  present: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  absent: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
  pending: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  live: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  closed: "bg-slate-500/15 text-slate-600 dark:text-slate-400 border-slate-500/30",
  info: "bg-brand-500/15 text-brand-600 dark:text-brand-400 border-brand-500/30",
  weak: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
  generic: "bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/30",
  pendingTask: "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30",
};

export default function Badge({ children, variant = "info", dot, className = "" }) {
  const base = styles[variant] || styles.info;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${base} ${className}`}
    >
      {dot && <span className={`h-1.5 w-1.5 rounded-full ${dot === "pulse" ? "animate-ping bg-current" : "bg-current"}`} />}
      {children}
    </span>
  );
}
