import { useEffect, useMemo, useState } from "react";
import { TrendingUp, CalendarCheck2, CalendarX2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { studentAnalytics } from "../../api/analytics";
import StatCard from "../../components/StatCard";
import Spinner from "../../components/Spinner";
import { ChartCard, AttendanceDonut, SubjectBars, TrendLine } from "../../components/charts";

export default function StudentAnalytics() {
  const { user } = useAuth();
  const [data, setData] = useState(null);

  useEffect(() => {
    studentAnalytics(user._id).then(setData).catch(() => setData(null));
  }, [user._id]);

  const subjectData = useMemo(() => {
    if (!data) return [];
    return data.perSubject.map((s) => ({ label: s.subject, pct: s.pct }));
  }, [data]);

  const trendData = useMemo(() => {
    if (!data) return [];
    return data.trend.map((t) => ({ label: t.date.slice(5), pct: t.pct }));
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
        <h1 className="text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">My Analytics</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Your attendance record, powered by live data.</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={TrendingUp} label="Overall" value={`${data.overall}%`} accent="emerald" delay={0} />
        <StatCard icon={CalendarCheck2} label="Present" value={data.present} accent="indigo" delay={80} />
        <StatCard icon={CalendarX2} label="Absent" value={data.absent} accent="rose" delay={160} />
        <StatCard label="Sessions Tracked" value={data.total} accent="amber" delay={240} />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="card animate-fade-in-up p-5 lg:col-span-2">
          <h2 className="mb-2 font-bold text-slate-900 dark:text-white">Attendance Split</h2>
          <AttendanceDonut present={data.present} absent={data.absent} centerValue={`${data.overall}%`} centerLabel="overall" />
        </section>

        <div className="space-y-6 lg:col-span-3">
          <ChartCard title="14-Day Attendance Trend" subtitle="Percentage of sessions attended per day">
            <TrendLine data={trendData} dataKey="pct" name="Attendance" />
          </ChartCard>

          <ChartCard title="Attendance by Subject" subtitle="Your rate per subject">
            <SubjectBars data={subjectData} dataKey="pct" />
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
