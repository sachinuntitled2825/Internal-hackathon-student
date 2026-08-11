import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, Sparkles, QrCode, CalendarDays, TrendingUp } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getTimetable, getFreePeriods, getSuggestions } from "../../api/timetable";
import { studentAnalytics } from "../../api/analytics";
import StatCard from "../../components/StatCard";
import Badge from "../../components/Badge";
import Spinner from "../../components/Spinner";
import { AttendanceDonut } from "../../components/charts";
import EmptyState from "../../components/EmptyState";

const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });

function toMinutes(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [tt, setTt] = useState(null);
  const [free, setFree] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [suggestions, setSuggestions] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([getTimetable(user._id), getFreePeriods(user._id), studentAnalytics(user._id), getSuggestions(user._id)])
      .then(([t, f, a, s]) => {
        if (!active) return;
        setTt(t);
        setFree(f);
        setAnalytics(a);
        setSuggestions(s);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user._id]);

  const todayPeriods = useMemo(() => (tt ? (tt.scheduleByDay[todayName] || []) : []), [tt]);
  const freePeriods = useMemo(() => (free ? free.freePeriods : []), [free]);
  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();

  const timeline = useMemo(() => {
    const items = [
      ...todayPeriods.map((p) => ({ ...p, kind: "class" })),
      ...freePeriods.map((f) => ({ kind: "free", startTime: f.startTime, endTime: f.endTime, period: null })),
    ].sort((a, b) => a.startTime.localeCompare(b.startTime));
    return items;
  }, [todayPeriods, freePeriods]);

  if (!tt || !free || !analytics || !suggestions) {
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
          Hey, {user.name.split(" ")[0]}! 👋
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {tt.className} · {todayName}
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={TrendingUp} label="Attendance" value={`${analytics.overall}%`} accent="emerald" delay={0} />
        <StatCard icon={Clock} label="Free Periods Today" value={freePeriods.length} accent="amber" delay={80} />
        <StatCard icon={CalendarDays} label="Classes Today" value={todayPeriods.length} accent="indigo" delay={160} />
        <StatCard icon={Sparkles} label="Suggestions" value={suggestions.length} accent="violet" delay={240} />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="card animate-fade-in-up p-5 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-bold text-slate-900 dark:text-white">Today's Timeline</h2>
            <Link to="/student/timetable" className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400">
              Full timetable
            </Link>
          </div>
          <ol className="relative space-y-3 border-l-2 border-slate-200 pl-5 dark:border-slate-700">
            {timeline.map((p, i) => {
              const isNow = nowMinutes >= toMinutes(p.startTime) && nowMinutes < toMinutes(p.endTime);
              const isClass = p.kind === "class";
              return (
                <li key={i} className="relative">
                  <span
                    className={`absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ${
                      isClass
                        ? "bg-brand-500 ring-brand-500/20"
                        : "bg-emerald-400 ring-emerald-400/20"
                    }`}
                  />
                  <div
                    className={`flex items-center justify-between rounded-xl border px-3 py-2.5 ${
                      isNow
                        ? "border-brand-500/50 bg-brand-500/10"
                        : "border-slate-200/70 dark:border-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {isClass ? (
                        <span className="rounded-lg bg-brand-500/10 px-2 py-0.5 text-xs font-bold text-brand-600 dark:text-brand-300">
                          Period {p.period}
                        </span>
                      ) : (
                        <span className="rounded-lg bg-emerald-500/10 px-2 py-0.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          Free
                        </span>
                      )}
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {isClass ? tt.subject : "Free period"}
                      </p>
                      {isNow && <Badge variant="live" dot="pulse">Now</Badge>}
                    </div>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {p.startTime}–{p.endTime}
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>

          <Link to="/student/scanner" className="btn-primary mt-5 w-full py-3">
            <QrCode className="h-4 w-4" /> Scan attendance QR
          </Link>
        </section>

        <div className="space-y-6 lg:col-span-2">
          <section className="card animate-fade-in-up p-5">
            <h2 className="mb-2 font-bold text-slate-900 dark:text-white">My Attendance</h2>
            <AttendanceDonut
              present={analytics.present}
              absent={analytics.absent}
              centerValue={`${analytics.overall}%`}
              centerLabel="overall"
            />
          </section>

          <section className="card animate-fade-in-up p-5" style={{ animationDelay: "80ms" }}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold text-slate-900 dark:text-white">Smart Suggestions</h2>
              <Link to="/student/free-periods" className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400">
                View all
              </Link>
            </div>
            <ul className="space-y-2">
              {suggestions.slice(0, 2).map((s, i) => (
                <li key={i} className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-800/40">
                  <Badge variant={s.source === "weak-subject" ? "weak" : s.source === "pending" ? "pendingTask" : "generic"}>
                    {s.source === "weak-subject" ? "Weak subject" : s.source === "pending" ? "Pending task" : "Study tip"}
                  </Badge>
                  <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-100">{s.taskText}</p>
                  <p className="mt-1 text-xs text-slate-400">{s.reason}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
