import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Clock } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getTimetable } from "../../api/timetable";
import Badge from "../../components/Badge";
import Spinner from "../../components/Spinner";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });

function toMinutes(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

export default function StudentTimetable() {
  const { user } = useAuth();
  const [tt, setTt] = useState(null);

  useEffect(() => {
    getTimetable(user._id).then(setTt).catch(() => setTt(null));
  }, [user._id]);

  const nowMinutes = new Date().getHours() * 60 + new Date().getMinutes();

  const nowPeriod = useMemo(() => {
    if (!tt) return null;
    const todays = tt.scheduleByDay[todayName] || [];
    return todays.find((p) => nowMinutes >= toMinutes(p.startTime) && nowMinutes < toMinutes(p.endTime));
  }, [tt, nowMinutes]);

  if (!tt) {
    return (
      <div className="flex justify-center py-24">
        <Spinner size={36} />
      </div>
    );
  }

  if (!tt.className) {
    return (
      <div className="card flex flex-col items-center gap-3 p-10 text-center">
        <CalendarDays className="h-8 w-8 text-slate-400" />
        <p className="font-semibold">You're not assigned to a class yet</p>
        <p className="text-sm text-slate-500">Ask your teacher to add you to a class to see a timetable.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex animate-fade-in-up flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">Weekly Timetable</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{tt.className} · {tt.subject}</p>
        </div>
        {nowPeriod && <Badge variant="live" dot="pulse">Now: Period {nowPeriod.period}</Badge>}
      </header>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {DAYS.map((day, di) => {
          const periods = tt.scheduleByDay[day] || [];
          const isToday = day === todayName;
          return (
            <section
              key={day}
              className={`card animate-fade-in-up p-4 ${isToday ? "border-brand-500/50 ring-2 ring-brand-500/20" : ""}`}
              style={{ animationDelay: `${di * 60}ms` }}
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className={`text-sm font-extrabold uppercase tracking-wide ${isToday ? "text-brand-600 dark:text-brand-400" : "text-slate-500 dark:text-slate-400"}`}>
                  {day}
                </h2>
                {isToday && <Badge variant="live" dot>Today</Badge>}
              </div>
              {periods.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 py-6 text-center text-xs text-slate-400 dark:border-slate-700">
                  No classes
                </p>
              ) : (
                <ol className="space-y-2">
                  {periods.map((p) => {
                    const active = isToday && nowMinutes >= toMinutes(p.startTime) && nowMinutes < toMinutes(p.endTime);
                    return (
                      <li
                        key={p.period}
                        className={`rounded-xl border px-3 py-2 transition ${
                          active
                            ? "border-brand-500/50 bg-brand-500/10"
                            : "border-slate-200/70 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-800/40"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">P{p.period}</span>
                          {active && <span className="h-2 w-2 animate-pulse rounded-full bg-brand-500" />}
                        </div>
                        <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {p.startTime}–{p.endTime}
                        </p>
                      </li>
                    );
                  })}
                </ol>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
