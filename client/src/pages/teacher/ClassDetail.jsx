import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Play, Square, Users, Clock, QrCode, CalendarDays, Loader2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { listClasses } from "../../api/classes";
import { startSession, getSessionToken, getSessionDetail, endSession } from "../../api/sessions";
import { attendanceForClass } from "../../api/attendance";
import { extractError } from "../../api/axios";
import Badge from "../../components/Badge";
import Spinner from "../../components/Spinner";
import Modal from "../../components/Modal";
import QRDisplay from "../../components/QRDisplay";
import CountdownRing from "../../components/CountdownRing";
import EmptyState from "../../components/EmptyState";
import { useToast } from "../../components/Toast";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const POLL_TOKEN_MS = 10000;
const POLL_ROSTER_MS = 5000;

export default function TeacherClassDetail() {
  const { classId } = useParams();
  const { user } = useAuth();
  const toast = useToast();
  const [klass, setKlass] = useState(null);
  const [history, setHistory] = useState(null); // { sessions, rows }
  const [activeSession, setActiveSession] = useState(null);
  const [token, setToken] = useState(null);
  const [roster, setRoster] = useState(null);
  const [closed, setClosed] = useState(false);
  const [showStart, setShowStart] = useState(false);
  const [duration, setDuration] = useState(10);
  const [starting, setStarting] = useState(false);
  const [ending, setEnding] = useState(false);
  const activeSessionRef = useRef(activeSession);

  useEffect(() => {
    activeSessionRef.current = activeSession;
  }, [activeSession]);

  const load = useCallback(async () => {
    const list = await listClasses(user._id);
    const found = list.find((c) => c._id === classId);
    setKlass(found || null);
    const hist = await attendanceForClass(classId);
    setHistory(hist);
    const today = new Date().toISOString().slice(0, 10);
    const open = hist.sessions.find((s) => s.date === today && new Date(s.endedAt).getTime() > Date.now());
    if (open) {
      setActiveSession(open);
      setClosed(false);
    }
  }, [classId, user._id]);

  useEffect(() => {
    load().catch(() => setKlass(null));
  }, [load]);

  // Poll token + roster while a session is active
  useEffect(() => {
    if (!activeSession) return;
    let cancelled = false;

    const fetchToken = async () => {
      try {
        const t = await getSessionToken(activeSession._id);
        if (!cancelled) setToken(t);
      } catch (err) {
        if (err?.response?.status === 410 && !cancelled) setClosed(true);
      }
    };
    const fetchRoster = async () => {
      try {
        const d = await getSessionDetail(activeSession._id);
        if (cancelled) return;
        setRoster(d.roster);
        if (new Date(d.session.endedAt).getTime() <= Date.now()) setClosed(true);
      } catch {
        /* session gone */
      }
    };

    fetchToken();
    fetchRoster();
    const ti = setInterval(fetchToken, POLL_TOKEN_MS);
    const ri = setInterval(fetchRoster, POLL_ROSTER_MS);
    return () => {
      cancelled = true;
      clearInterval(ti);
      clearInterval(ri);
    };
  }, [activeSession]);

  const handleStart = async () => {
    setStarting(true);
    try {
      const s = await startSession(classId, duration);
      setActiveSession(s);
      setClosed(false);
      setShowStart(false);
      setToken(null);
      toast.success("Session started — QR is live!");
    } catch (err) {
      toast.error(extractError(err, "Could not start session"));
    } finally {
      setStarting(false);
    }
  };

  const handleEnd = async () => {
    setEnding(true);
    try {
      const d = await endSession(activeSession._id);
      setRoster(d.roster);
      setClosed(true);
      toast.success("Session ended. Unmarked students marked absent.");
    } catch (err) {
      toast.error(extractError(err, "Could not end session"));
    } finally {
      setEnding(false);
    }
  };

  const scheduleByDay = useMemo(() => {
    if (!klass) return {};
    const out = {};
    DAYS.forEach((d) => {
      out[d] = klass.schedule.filter((p) => p.day === d).sort((a, b) => a.period - b.period);
    });
    return out;
  }, [klass]);

  const isLive = activeSession && !closed && new Date(activeSession.endedAt).getTime() > Date.now();

  const sessionHistory = useMemo(() => {
    if (!history) return [];
    return [...history.sessions].sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt)).slice(0, 8);
  }, [history]);

  if (!klass) {
    return (
      <div className="flex justify-center py-24">
        <Spinner size={36} />
      </div>
    );
  }

  const presentCount = roster ? roster.filter((r) => r.status === "present").length : 0;

  return (
    <div className="space-y-6">
      <Link to="/teacher/classes" className="inline-flex animate-fade-in-up items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-brand-600 dark:text-slate-400">
        <ArrowLeft className="h-4 w-4" /> My Classes
      </Link>

      <header className="flex animate-fade-in-up flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-slate-900 dark:text-white sm:text-3xl">{klass.name}</h1>
            <Badge variant="info">{klass.subject}</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{klass.studentCount} students · {klass.schedule.length} weekly periods</p>
        </div>
        {!isLive ? (
          <button onClick={() => setShowStart(true)} className="btn-primary">
            <Play className="h-4 w-4" /> Start Session
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <Badge variant="live" dot="pulse">LIVE</Badge>
            <button onClick={handleEnd} disabled={ending} className="btn-danger">
              {ending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Square className="h-4 w-4" />}
              End Session
            </button>
          </div>
        )}
      </header>

      {isLive && (
        <section className="card animate-fade-in-up overflow-hidden">
          <div className="grid lg:grid-cols-2">
            {/* QR panel */}
            <div className="flex flex-col items-center border-b border-slate-200/70 p-8 dark:border-slate-800 lg:border-b-0 lg:border-r">
              <div className="flex items-center gap-3">
                <Badge variant="live" dot="pulse">Scanning open</Badge>
                <Badge variant="info">
                  <Clock className="mr-1 h-3 w-3" />
                  {Math.max(0, Math.ceil((new Date(activeSession.endedAt).getTime() - Date.now()) / 60000))} min left
                </Badge>
              </div>

              <div className="relative mt-6 animate-pulse-ring-indigo rounded-3xl p-2">
                <QRDisplay value={token?.qrPayload ? `${window.location.origin}/scan/${token.qrPayload}` : ""} size={220} />
              </div>

              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                QR refreshes every 10 seconds — stale codes are rejected automatically.
              </p>
              <p className="mt-1 text-xs font-semibold text-brand-600 dark:text-brand-400">
                Students can scan this with their normal phone camera — it opens the app and marks them present.
              </p>

              <div className="mt-5 flex items-center gap-4">
                <CountdownRing windowMs={POLL_TOKEN_MS} size={88} />
                <div className="text-left text-sm text-slate-600 dark:text-slate-300">
                  <p className="font-semibold text-slate-900 dark:text-white">Auto-refresh</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">New token in <span className="font-bold text-brand-500">seconds</span></p>
                </div>
              </div>
            </div>

            {/* Roster panel */}
            <div className="p-6">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-bold text-slate-900 dark:text-white">
                  Live Roster
                  <span className="ml-2 rounded-full bg-brand-500/10 px-2 py-0.5 text-xs font-bold text-brand-600 dark:text-brand-300">
                    {presentCount}/{roster?.length || 0}
                  </span>
                </h3>
                <span className="flex items-center gap-1 text-xs text-emerald-500">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" /> updating
                </span>
              </div>
              {!roster ? (
                <div className="flex justify-center py-10"><Spinner size={24} /></div>
              ) : (
                <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {roster.map((r) => (
                    <li
                      key={r.studentId}
                      className="flex animate-fade-in items-center justify-between rounded-xl border border-slate-200/70 px-3 py-2.5 transition dark:border-slate-800"
                    >
                      <div className="flex items-center gap-3">
                        <span className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white ${r.status === "present" ? "bg-emerald-500" : r.status === "absent" ? "bg-rose-500" : "bg-slate-300 dark:bg-slate-700"}`}>
                          {r.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                        </span>
                        <div>
                          <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{r.name}</p>
                          {r.markedAt && <p className="text-[11px] text-slate-400">{new Date(r.markedAt).toLocaleTimeString()}</p>}
                        </div>
                      </div>
                      <Badge variant={r.status === "present" ? "present" : r.status === "absent" ? "absent" : "pending"}>
                        {r.status}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
              {closed && (
                <p className="mt-4 rounded-xl bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-600 dark:text-amber-400">
                  Session closed — all unmarked students have been recorded as absent.
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card animate-fade-in-up p-5" style={{ animationDelay: "80ms" }}>
          <div className="mb-4 flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-brand-500" />
            <h3 className="font-bold text-slate-900 dark:text-white">Weekly Schedule</h3>
          </div>
          <div className="space-y-3">
            {DAYS.map((d) => {
              const rows = scheduleByDay[d] || [];
              return (
                <div key={d} className="flex items-start gap-3">
                  <span className={`mt-0.5 w-20 shrink-0 text-xs font-bold uppercase ${d === new Date().toLocaleDateString("en-US", { weekday: "long" }) ? "text-brand-600 dark:text-brand-400" : "text-slate-400"}`}>
                    {d}
                  </span>
                  <div className="flex flex-1 flex-wrap gap-1.5">
                    {rows.length === 0 && <span className="text-xs text-slate-300 dark:text-slate-600">—</span>}
                    {rows.map((p) => (
                      <span key={p.period} className="rounded-lg bg-brand-500/10 px-2 py-1 text-xs font-semibold text-brand-600 dark:text-brand-300">
                        P{p.period} · {p.startTime}–{p.endTime}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card animate-fade-in-up p-5" style={{ animationDelay: "160ms" }}>
          <div className="mb-4 flex items-center gap-2">
            <Users className="h-4 w-4 text-brand-500" />
            <h3 className="font-bold text-slate-900 dark:text-white">Recent Sessions</h3>
          </div>
          {sessionHistory.length === 0 ? (
            <EmptyState title="No sessions yet" message="Start a session to see history here." />
          ) : (
            <ul className="space-y-2">
              {sessionHistory.map((s) => {
                const marks = history?.rows.filter((r) => r.sessionId?._id === s._id || r.sessionId === s._id) || [];
                const present = marks.filter((m) => m.status === "present").length;
                const absent = marks.filter((m) => m.status === "absent").length;
                const isClosed = new Date(s.endedAt).getTime() <= Date.now();
                return (
                  <li key={s._id} className="flex items-center justify-between rounded-xl border border-slate-200/70 px-3 py-2.5 dark:border-slate-800">
                    <div>
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{s.date}</p>
                      <p className="text-[11px] text-slate-400">{new Date(s.startedAt).toLocaleTimeString()} · {s.durationMinutes} min</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-emerald-500">{present} present</span>
                      <span className="text-xs font-semibold text-rose-500">{absent} absent</span>
                      <Badge variant={isClosed ? "closed" : "live"}>{isClosed ? "Closed" : "Active"}</Badge>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Start session modal */}
      <Modal open={showStart} onClose={() => setShowStart(false)} title="Start an attendance session">
        <div className="space-y-4">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            A rotating QR code will be shown to your class for the chosen duration. Students scan it with their camera.
          </p>
          <div>
            <label className="label">Session duration</label>
            <div className="grid grid-cols-3 gap-2">
              {[5, 10, 15].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDuration(m)}
                  className={`flex flex-col items-center rounded-xl border px-3 py-3 transition ${
                    duration === m
                      ? "border-transparent bg-gradient-to-br from-brand-600 to-accent-500 text-white shadow-glow"
                      : "border-slate-300 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <span className="flex items-center gap-1 text-lg font-extrabold">
                    <QrCode className="h-4 w-4" /> {m}
                  </span>
                  <span className="text-[11px] font-medium opacity-80">minutes</span>
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" className="btn-ghost" onClick={() => setShowStart(false)}>
              Cancel
            </button>
            <button type="button" disabled={starting} onClick={handleStart} className="btn-primary">
              {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
              Start now
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
