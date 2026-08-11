import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Users, BookOpen, TrendingUp, CalendarDays, ArrowRight, Clock } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { listClasses } from "../../api/classes";
import { classAnalytics } from "../../api/analytics";
import StatCard from "../../components/StatCard";
import Badge from "../../components/Badge";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [classes, setClasses] = useState(null);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const list = await listClasses(user._id);
        if (!active) return;
        setClasses(list);
        const withAnalytics = await Promise.all(list.map((c) => classAnalytics(c._id).catch(() => null)));
        if (active) setAnalytics(withAnalytics);
      } catch {
        if (active) setClasses([]);
      }
    })();
    return () => {
      active = false;
    };
  }, [user._id]);

  const stats = useMemo(() => {
    if (!classes || !analytics) return null;
    const students = classes.reduce((a, c) => a + (c.studentCount || 0), 0);
    const avgs = analytics.filter(Boolean).map((a) => a.avgPct);
    const avgAttendance = avgs.length ? Math.round(avgs.reduce((a, b) => a + b, 0) / avgs.length) : 0;
    const todaySessions = classes.reduce(
      (a, c) => a + c.schedule.filter((p) => p.day === todayName).length,
      0
    );
    return { classes: classes.length, students, avgAttendance, todaySessions };
  }, [classes, analytics]);

  const todayTimeline = useMemo(() => {
    if (!classes) return [];
    const items = [];
    classes.forEach((c) => {
      c.schedule
        .filter((p) => p.day === todayName)
        .sort((a, b) => a.period - b.period)
        .forEach((p) => items.push({ ...p, className: c.name, subject: c.subject, classId: c._id }));
    });
    return items.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [classes]);

  if (!classes || !analytics || !stats) {
    return (
      <div className="flex justify-center py-24">
        <Spinner size={36} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="animate-fade-in-up">
        <h1 className="text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">
          Hello, {user.name.split(" ")[0]} 👋
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Here's your classroom snapshot for {todayName}.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={BookOpen} label="Classes" value={stats.classes} accent="indigo" delay={0} />
        <StatCard icon={Users} label="Students" value={stats.students} accent="sky" delay={80} />
        <StatCard icon={TrendingUp} label="Avg Attendance" value={`${stats.avgAttendance}%`} accent="emerald" delay={160} />
        <StatCard icon={CalendarDays} label="Sessions Today" value={stats.todaySessions} accent="amber" delay={240} />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="card animate-fade-in-up p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-white">Today's Schedule</h2>
            <Badge variant="info">{todayName}</Badge>
          </div>
          {todayTimeline.length === 0 ? (
            <EmptyState title="No classes today" message="Enjoy the free day!" />
          ) : (
            <ol className="relative space-y-4 border-l-2 border-brand-500/20 pl-5">
              {todayTimeline.map((p, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full bg-brand-500 ring-4 ring-brand-500/20" />
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-slate-900 dark:text-white">{p.subject}</p>
                    <span className="flex items-center gap-1 text-xs font-medium text-slate-400">
                      <Clock className="h-3 w-3" /> {p.startTime}–{p.endTime}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Period {p.period} · {p.className}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="card animate-fade-in-up p-5 lg:col-span-3" style={{ animationDelay: "80ms" }}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-white">Your Classes</h2>
            <Link to="/teacher/classes" className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400">
              View all
            </Link>
          </div>
          {classes.length === 0 ? (
            <EmptyState title="No classes yet" message="Create your first class to start taking attendance." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {classes.map((c, i) => {
                const a = analytics[i];
                return (
                  <Link
                    key={c._id}
                    to={`/teacher/classes/${c._id}`}
                    className="group rounded-xl border border-slate-200/70 bg-slate-50/60 p-4 transition hover:-translate-y-0.5 hover:border-brand-500/40 hover:shadow-lg dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-bold text-slate-900 dark:text-white">{c.subject}</p>
                        <p className="truncate text-xs text-slate-500 dark:text-slate-400">{c.name}</p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-brand-500" />
                    </div>
                    <div className="mt-3 flex items-center gap-3 text-xs">
                      <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                        <Users className="h-3.5 w-3.5" /> {c.studentCount} students
                      </span>
                      {a && (
                        <Badge variant={a.avgPct >= 75 ? "present" : "weak"}>{a.avgPct}% avg</Badge>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
