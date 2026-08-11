import { Navigate, Link } from "react-router-dom";
import {
  GraduationCap,
  QrCode,
  ShieldCheck,
  BarChart3,
  CalendarDays,
  Sparkles,
  ArrowRight,
  Clock,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const features = [
  {
    icon: QrCode,
    title: "Rotating QR Attendance",
    desc: "HMAC-signed QR tokens that refresh every 10 seconds — proxy scanning gets blocked instantly.",
    color: "from-brand-500 to-accent-500",
  },
  {
    icon: ShieldCheck,
    title: "Anti-Proxy Protection",
    desc: "One mark per student, one device per session. Reused devices are rejected automatically.",
    color: "from-emerald-500 to-teal-500",
  },
  {
    icon: CalendarDays,
    title: "Smart Timetable",
    desc: "Your full week schedule with live free-period detection between class blocks.",
    color: "from-sky-500 to-brand-500",
  },
  {
    icon: Sparkles,
    title: "Free-Period Suggestions",
    desc: "A rule-based engine suggests tasks from pending work, weak subjects & attendance trends.",
    color: "from-accent-500 to-fuchsia-500",
  },
  {
    icon: BarChart3,
    title: "Analytics Dashboards",
    desc: "Attendance trends, subject-wise breakdowns and class summaries powered by real data.",
    color: "from-amber-500 to-orange-500",
  },
  {
    icon: Clock,
    title: "Live Session Feed",
    desc: "Teachers watch the roster fill in real time while students scan from their seats.",
    color: "from-rose-500 to-pink-500",
  },
];

export default function Landing() {
  const { user } = useAuth();
  if (user) return <Navigate to={`/${user.role}`} replace />;

  return (
    <div className="min-h-screen bg-mesh-light dark:bg-mesh">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-6 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 text-white shadow-glow">
            <GraduationCap className="h-5 w-5" />
          </span>
          <span className="font-extrabold text-slate-900 dark:text-white">Smart Curriculum</span>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/login" className="btn-ghost">
            Sign in
          </Link>
          <Link to="/register" className="btn-primary">
            Get started
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <section className="py-14 text-center sm:py-20">
          <span className="inline-flex animate-fade-in-up items-center gap-2 rounded-full border border-brand-500/30 bg-brand-500/10 px-4 py-1.5 text-xs font-semibold text-brand-600 dark:text-brand-300">
            <Sparkles className="h-3.5 w-3.5" />
            Built for modern classrooms
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl animate-fade-in-up text-4xl font-black leading-tight tracking-tight text-slate-900 dark:text-white sm:text-6xl" style={{ animationDelay: "80ms" }}>
            Attendance, timetables &amp; insights, <span className="text-gradient">beautifully automated</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl animate-fade-in-up text-base text-slate-600 dark:text-slate-300 sm:text-lg" style={{ animationDelay: "160ms" }}>
            Smart Curriculum helps teachers run rotating QR attendance in seconds and helps students see their day — free periods, tasks and analytics — at a glance.
          </p>
          <div className="mt-8 flex animate-fade-in-up flex-wrap items-center justify-center gap-3" style={{ animationDelay: "240ms" }}>
            <Link to="/register" className="btn-primary px-6 py-3 text-base">
              Explore the demo <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/login" className="btn-ghost px-6 py-3 text-base">
              Sign in to an account
            </Link>
          </div>

          <div className="mx-auto mt-12 max-w-xl animate-fade-in-up rounded-2xl border border-slate-200/70 bg-white/70 p-5 text-left shadow-glass backdrop-blur dark:border-slate-800 dark:bg-slate-900/70" style={{ animationDelay: "320ms" }}>
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Demo accounts (seeded)</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <Link to="/login" className="rounded-xl border border-brand-500/30 bg-brand-500/5 p-4 transition hover:bg-brand-500/10">
                <p className="text-sm font-bold text-slate-900 dark:text-white">Teacher</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">ananya@school.edu</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">password123</p>
              </Link>
              <Link to="/login" className="rounded-xl border border-accent-500/30 bg-accent-500/5 p-4 transition hover:bg-accent-500/10">
                <p className="text-sm font-bold text-slate-900 dark:text-white">Student</p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">aarav@school.edu</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">password123</p>
              </Link>
            </div>
          </div>
        </section>

        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <div key={f.title} className="card animate-fade-in-up p-6 transition duration-300 hover:-translate-y-1 hover:shadow-xl" style={{ animationDelay: `${i * 70}ms` }}>
              <span className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br text-white ${f.color}`}>
                <f.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-bold text-slate-900 dark:text-white">{f.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{f.desc}</p>
            </div>
          ))}
        </section>

        <footer className="mt-16 border-t border-slate-200/60 pt-6 text-center text-xs text-slate-400 dark:border-slate-800">
          Smart Curriculum Activity &amp; Attendance App — IH-01 · React · Express · MongoDB
        </footer>
      </main>
    </div>
  );
}
