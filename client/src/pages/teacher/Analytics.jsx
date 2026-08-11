import { useEffect, useMemo, useState } from "react";
import { TrendingUp, AlertTriangle } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { listClasses } from "../../api/classes";
import { classAnalytics } from "../../api/analytics";
import StatCard from "../../components/StatCard";
import Badge from "../../components/Badge";
import Spinner from "../../components/Spinner";
import { ChartCard, SessionBars } from "../../components/charts";

export default function TeacherAnalytics() {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [selected, setSelected] = useState("");
  const [data, setData] = useState(null);

  useEffect(() => {
    listClasses(user._id)
      .then((list) => {
        setClasses(list);
        if (list[0]) setSelected(list[0]._id);
      })
      .catch(() => setClasses([]));
  }, [user._id]);

  useEffect(() => {
    if (!selected) return;
    setData(null);
    classAnalytics(selected).then(setData).catch(() => setData(null));
  }, [selected]);

  const chartData = useMemo(() => {
    if (!data) return [];
    return data.sessions.map((s) => ({
      label: s.date.slice(5),
      present: s.present,
      absent: s.absent,
    }));
  }, [data]);

  if (!data) {
    return (
      <div className="flex justify-center py-24">
        <Spinner size={36} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="animate-fade-in-up">
        <h1 className="text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">Class Analytics</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Attendance trends computed from live database records.</p>
      </header>

      <div className="card animate-fade-in-up p-4">
        <label className="label">Select class</label>
        <select className="input max-w-md" value={selected} onChange={(e) => setSelected(e.target.value)}>
          {classes.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={TrendingUp} label="Average Attendance" value={`${data.avgPct}%`} accent="indigo" delay={0} />
        <StatCard label="Students" value={data.totalStudents} accent="sky" delay={80} />
        <StatCard label="Sessions Logged" value={data.sessions.length} accent="amber" delay={160} />
      </div>

      <ChartCard title="Present vs Absent per Session" subtitle={data.className}>
        <SessionBars data={chartData} />
      </ChartCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Student Attendance Breakdown" subtitle="Who's keeping up, who needs help">
          <ul className="space-y-2">
            {[...data.students]
              .sort((a, b) => b.pct - a.pct)
              .map((s) => (
                <li key={s.name} className="flex items-center justify-between rounded-xl border border-slate-200/70 px-3 py-2.5 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-accent-500 text-xs font-bold text-white">
                      {s.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{s.name}</p>
                      <p className="text-[11px] text-slate-400">{s.present}/{s.total} sessions</p>
                    </div>
                  </div>
                  <Badge variant={s.pct >= 75 ? "present" : "weak"}>{s.pct}%</Badge>
                </li>
              ))}
          </ul>
        </ChartCard>

        <ChartCard title="Needs Attention" subtitle="Students below 75% attendance">
          {data.lowAttendance.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-10 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-500">
                <TrendingUp className="h-6 w-6" />
              </span>
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">All students are above the threshold</p>
              <p className="text-xs text-slate-400">Great job keeping engagement high!</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {data.lowAttendance.map((s) => (
                <li key={s.name} className="flex items-center justify-between rounded-xl border border-rose-500/30 bg-rose-500/5 px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-500 text-xs font-bold text-white">
                      <AlertTriangle className="h-4 w-4" />
                    </span>
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{s.name}</p>
                  </div>
                  <Badge variant="weak">{s.pct}%</Badge>
                </li>
              ))}
            </ul>
          )}
        </ChartCard>
      </div>
    </div>
  );
}
