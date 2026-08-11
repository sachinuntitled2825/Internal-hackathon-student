import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Users, Trash2, CalendarDays, ArrowRight, BookOpen } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { listClasses, createClass } from "../../api/classes";
import { extractError } from "../../api/axios";
import Modal from "../../components/Modal";
import Badge from "../../components/Badge";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import { useToast } from "../../components/Toast";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export default function TeacherClasses() {
  const { user } = useAuth();
  const toast = useToast();
  const [classes, setClasses] = useState(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // form state
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [schedule, setSchedule] = useState([]);
  const [pickDay, setPickDay] = useState("Monday");
  const [pickStart, setPickStart] = useState("09:00");
  const [pickEnd, setPickEnd] = useState("09:45");

  const load = async () => {
    const list = await listClasses(user._id);
    setClasses(list);
  };

  useEffect(() => {
    load().catch(() => setClasses([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user._id]);

  const addPeriod = () => {
    if (pickStart >= pickEnd) {
      toast.error("End time must be after start time");
      return;
    }
    const period = schedule.filter((p) => p.day === pickDay).length + 1;
    setSchedule([...schedule, { day: pickDay, period, startTime: pickStart, endTime: pickEnd }]);
  };

  const removePeriod = (idx) => {
    const next = schedule.filter((_, i) => i !== idx);
    // renumber periods per day
    DAYS.forEach((d) => {
      let n = 1;
      next.forEach((p) => {
        if (p.day === d) p.period = n++;
      });
    });
    setSchedule(next);
  };

  const resetForm = () => {
    setName("");
    setSubject("");
    setSchedule([]);
    setPickDay("Monday");
    setPickStart("09:00");
    setPickEnd("09:45");
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!name || !subject) {
      toast.error("Class name and subject are required");
      return;
    }
    setSaving(true);
    try {
      await createClass({ name, subject, schedule });
      toast.success("Class created successfully");
      setOpen(false);
      resetForm();
      load();
    } catch (err) {
      toast.error(extractError(err, "Could not create class"));
    } finally {
      setSaving(false);
    }
  };

  if (!classes) {
    return (
      <div className="flex justify-center py-24">
        <Spinner size={36} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex animate-fade-in-up flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">My Classes</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manage classes and their weekly schedules.</p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> New Class
        </button>
      </header>

      {classes.length === 0 ? (
        <EmptyState title="No classes yet" message="Create your first class to build schedules and run attendance sessions." action={<button onClick={() => setOpen(true)} className="btn-primary mt-2">Create class</button>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c, i) => (
            <Link
              key={c._id}
              to={`/teacher/classes/${c._id}`}
              className="card animate-fade-in-up group p-5 transition duration-300 hover:-translate-y-1 hover:shadow-xl"
              style={{ animationDelay: `${i * 70}ms` }}
            >
              <div className="flex items-start justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 text-white shadow-glow">
                  <BookOpen className="h-5 w-5" />
                </span>
                <Badge variant="info">{c.subject}</Badge>
              </div>
              <h3 className="mt-4 font-bold text-slate-900 dark:text-white">{c.name}</h3>
              <div className="mt-2 flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" /> {c.studentCount} students
                </span>
                <span className="flex items-center gap-1">
                  <CalendarDays className="h-3.5 w-3.5" /> {c.schedule.length} periods
                </span>
              </div>
              <p className="mt-3 flex items-center gap-1 text-sm font-semibold text-brand-600 dark:text-brand-400">
                Open class <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
              </p>
            </Link>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Create a new class" wide>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Class name</label>
              <input className="input" placeholder="e.g. Mathematics — Grade 10A" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="label">Subject</label>
              <input className="input" placeholder="e.g. Mathematics" value={subject} onChange={(e) => setSubject(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="label">Weekly schedule</label>
            <div className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              <div>
                <label className="label">Day</label>
                <select className="input w-36" value={pickDay} onChange={(e) => setPickDay(e.target.value)}>
                  {DAYS.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Start</label>
                <input type="time" className="input w-32" value={pickStart} onChange={(e) => setPickStart(e.target.value)} />
              </div>
              <div>
                <label className="label">End</label>
                <input type="time" className="input w-32" value={pickEnd} onChange={(e) => setPickEnd(e.target.value)} />
              </div>
              <button type="button" onClick={addPeriod} className="btn-primary">
                <Plus className="h-4 w-4" /> Add period
              </button>
            </div>
          </div>

          {schedule.length > 0 ? (
            <div className="max-h-48 space-y-2 overflow-y-auto rounded-xl border border-slate-200 p-3 dark:border-slate-700">
              {DAYS.map((d) => {
                const rows = schedule.filter((p) => p.day === d);
                if (!rows.length) return null;
                return (
                  <div key={d} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/50">
                    <span className="w-20 text-xs font-bold uppercase text-slate-500 dark:text-slate-400">{d}</span>
                    <div className="flex flex-1 flex-wrap gap-1.5">
                      {rows.map((p, i) => (
                        <span key={i} className="inline-flex items-center gap-1 rounded-lg bg-brand-500/10 px-2 py-1 text-xs font-semibold text-brand-600 dark:text-brand-300">
                          P{p.period} · {p.startTime}–{p.endTime}
                        </span>
                      ))}
                    </div>
                    <button type="button" onClick={() => removePeriod(schedule.indexOf(rows[0]))} className="ml-2 text-slate-400 hover:text-rose-500">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-400">No periods added yet — add a few so free-period detection works.</p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Spinner size={16} /> : <Plus className="h-4 w-4" />}
              Create class
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
