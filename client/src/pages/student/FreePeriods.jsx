import { useEffect, useMemo, useState } from "react";
import { Plus, Check, Coffee, Clock } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getTimetable, getFreePeriods, getSuggestions, getTasks, createTask, toggleTask } from "../../api/timetable";
import { extractError } from "../../api/axios";
import Badge from "../../components/Badge";
import Spinner from "../../components/Spinner";
import EmptyState from "../../components/EmptyState";
import Modal from "../../components/Modal";
import { useToast } from "../../components/Toast";

const todayName = new Date().toLocaleDateString("en-US", { weekday: "long" });

export default function StudentFreePeriods() {
  const { user } = useAuth();
  const toast = useToast();
  const [free, setFree] = useState(null);
  const [suggestions, setSuggestions] = useState(null);
  const [tasks, setTasks] = useState(null);
  const [tt, setTt] = useState(null);
  const [open, setOpen] = useState(false);
  const [taskText, setTaskText] = useState("");
  const [subject, setSubject] = useState("General");
  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    const [f, s, t, timetable] = await Promise.all([
      getFreePeriods(user._id),
      getSuggestions(user._id),
      getTasks(user._id),
      getTimetable(user._id),
    ]);
    setFree(f);
    setSuggestions(s);
    setTasks(t);
    setTt(timetable);
  };

  useEffect(() => {
    loadAll().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user._id]);

  const timeline = useMemo(() => {
    if (!free || !tt) return [];
    const periods = tt.scheduleByDay[todayName] || [];
    const items = [
      ...periods.map((p) => ({ kind: "class", startTime: p.startTime, endTime: p.endTime, label: `Period ${p.period} · ${tt.subject}` })),
      ...free.freePeriods.map((f) => ({ kind: "free", startTime: f.startTime, endTime: f.endTime, label: "Free period" })),
    ].sort((a, b) => a.startTime.localeCompare(b.startTime));
    return items;
  }, [free, tt]);

  const submitTask = async (e) => {
    e.preventDefault();
    if (!taskText.trim()) return;
    setSaving(true);
    try {
      await createTask({ subject, taskText: taskText.trim() });
      toast.success("Task logged — it will feed your suggestions!");
      setOpen(false);
      setTaskText("");
      setSubject("General");
      loadAll();
    } catch (err) {
      toast.error(extractError(err, "Could not save task"));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (id) => {
    await toggleTask(id).catch(() => {});
    loadAll();
  };

  if (!free || !suggestions || !tasks) {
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
          <h1 className="text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">Free Periods &amp; Suggestions</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Gaps in your schedule, matched with smart things to do.
          </p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Log a task
        </button>
      </header>

      <div className="grid gap-6 lg:grid-cols-5">
        {/* Timeline */}
        <section className="card animate-fade-in-up p-5 lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <Clock className="h-4 w-4 text-brand-500" />
            <h2 className="font-bold text-slate-900 dark:text-white">Today · {todayName}</h2>
          </div>
          <ol className="relative space-y-3 border-l-2 border-slate-200 pl-5 dark:border-slate-700">
            {timeline.map((item, i) => (
              <li key={i} className="relative">
                <span
                  className={`absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ${
                    item.kind === "class" ? "bg-brand-500 ring-brand-500/20" : "bg-emerald-400 ring-emerald-400/20"
                  }`}
                />
                <div
                  className={`rounded-xl border px-3 py-2.5 ${
                    item.kind === "free"
                      ? "border-emerald-500/30 bg-emerald-500/5"
                      : "border-slate-200/70 dark:border-slate-800"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{item.label}</p>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {item.startTime}–{item.endTime}
                    </span>
                  </div>
                  {item.kind === "free" && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                      <Coffee className="h-3 w-3" /> {toMin(item.endTime) - toMin(item.startTime)} min free
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Suggestions + tasks */}
        <div className="space-y-6 lg:col-span-3">
          <section className="card animate-fade-in-up p-5">
            <h2 className="mb-4 font-bold text-slate-900 dark:text-white">Suggestions for your free time</h2>
            {suggestions.length === 0 ? (
              <EmptyState title="No suggestions right now" message="Log a pending task to unlock personalized ideas." />
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {suggestions.map((s, i) => (
                  <div key={i} className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-4 transition hover:shadow-md dark:border-slate-800 dark:bg-slate-800/40">
                    <div className="flex items-center justify-between">
                      <Badge variant={s.source === "weak-subject" ? "weak" : s.source === "pending" ? "pendingTask" : "generic"}>
                        {s.source === "weak-subject" ? "Weak subject" : s.source === "pending" ? "Pending task" : "Study tip"}
                      </Badge>
                      {s.durationMinutes && (
                        <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          Fits {s.durationMinutes} min
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm font-semibold text-slate-800 dark:text-slate-100">{s.taskText}</p>
                    <p className="mt-1 text-xs text-slate-400">{s.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="card animate-fade-in-up p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold text-slate-900 dark:text-white">My Pending Tasks</h2>
              <button onClick={() => setOpen(true)} className="text-sm font-semibold text-brand-600 hover:underline dark:text-brand-400">
                + Add
              </button>
            </div>
            {tasks.filter((t) => !t.done).length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 py-6 text-center text-sm text-slate-400 dark:border-slate-700">
                No pending tasks — add one and it may appear in your suggestions.
              </p>
            ) : (
              <ul className="space-y-2">
                {tasks
                  .filter((t) => !t.done)
                  .map((t) => (
                    <li key={t._id} className="flex items-center justify-between rounded-xl border border-slate-200/70 px-3 py-2.5 dark:border-slate-800">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => toggle(t._id)}
                          className="flex h-6 w-6 items-center justify-center rounded-lg border-2 border-slate-300 text-transparent transition hover:border-emerald-500 dark:border-slate-600"
                          title="Mark done"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <div>
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{t.taskText}</p>
                          <p className="text-[11px] text-slate-400">{t.subject}</p>
                        </div>
                      </div>
                      <Badge variant="pendingTask">{t.source}</Badge>
                    </li>
                  ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Log a pending task">
        <form onSubmit={submitTask} className="space-y-4">
          <div>
            <label className="label">Subject</label>
            <input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Mathematics" />
          </div>
          <div>
            <label className="label">Task</label>
            <textarea
              className="input min-h-24 resize-none"
              value={taskText}
              onChange={(e) => setTaskText(e.target.value)}
              placeholder="e.g. Finish the quadratic equations worksheet"
            />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button type="button" className="btn-ghost" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <Spinner size={16} /> : <Plus className="h-4 w-4" />} Save task
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function toMin(t) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}
