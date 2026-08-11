import { useEffect, useMemo, useState } from "react";
import { QrCode } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { listClasses } from "../../api/classes";
import { attendanceForClass } from "../../api/attendance";
import Badge from "../../components/Badge";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";

export default function TeacherAttendance() {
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
    attendanceForClass(selected)
      .then(setData)
      .catch(() => setData({ sessions: [], rows: [] }));
  }, [selected]);

  const sessions = useMemo(() => {
    if (!data) return [];
    return [...data.sessions].sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt));
  }, [data]);

  const countFor = (sessionId, status) =>
    data ? data.rows.filter((r) => (r.sessionId?._id || r.sessionId) === sessionId && r.status === status).length : 0;

  return (
    <div className="space-y-6">
      <header className="animate-fade-in-up">
        <h1 className="text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">Attendance History</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Review every session's marks for your classes.</p>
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

      {!data ? (
        <div className="flex justify-center py-20">
          <Spinner size={32} />
        </div>
      ) : sessions.length === 0 ? (
        <EmptyState title="No attendance recorded" message="Sessions you start will show up here with per-student marks." />
      ) : (
        <div className="card animate-fade-in-up overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Present</th>
                  <th className="px-4 py-3">Absent</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {sessions.map((s) => {
                  const present = countFor(s._id, "present");
                  const absent = countFor(s._id, "absent");
                  const isClosed = new Date(s.endedAt).getTime() <= Date.now();
                  return (
                    <tr key={s._id} className="border-b border-slate-100 transition hover:bg-slate-50/60 dark:border-slate-800/60 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3 font-semibold text-slate-800 dark:text-slate-100">{s.date}</td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{new Date(s.startedAt).toLocaleTimeString()}</td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{s.durationMinutes} min</td>
                      <td className="px-4 py-3 font-semibold text-emerald-600 dark:text-emerald-400">{present}</td>
                      <td className="px-4 py-3 font-semibold text-rose-600 dark:text-rose-400">{absent}</td>
                      <td className="px-4 py-3">
                        <Badge variant={isClosed ? "closed" : "live"}>{isClosed ? "Closed" : "Active"}</Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {sessions.length > 0 && (
        <div className="card animate-fade-in-up flex items-center gap-3 p-4 text-sm text-slate-500 dark:text-slate-400">
          <QrCode className="h-5 w-5 text-brand-500" />
          Tip: open a class and hit <strong>Start Session</strong> to run a live QR attendance round.
        </div>
      )}
    </div>
  );
}
