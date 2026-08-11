import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, Link, Navigate } from "react-router-dom";
import { CheckCircle2, XCircle, Loader2, ScanLine, LayoutDashboard } from "lucide-react";
import { useAuth, getDeviceId } from "../context/AuthContext";
import { markAttendance } from "../api/attendance";
import { extractError } from "../api/axios";
import Spinner from "../components/Spinner";

export function decodeQr(text) {
  try {
    let raw = (text || "").trim();
    const idx = raw.lastIndexOf("/scan/");
    if (idx !== -1) raw = raw.slice(idx + 6);
    const decoded = atob(raw.replace(/-/g, "+").replace(/_/g, "/"));
    const parsed = JSON.parse(decoded);
    if (parsed.sessionId && parsed.token) return parsed;
  } catch {
    /* fall through */
  }
  return null;
}

export default function ScanLink() {
  const { user, loading } = useAuth();
  const { payload } = useParams();
  const navigate = useNavigate();
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);

  const parsed = useMemo(() => decodeQr(payload || ""), [payload]);

  useEffect(() => {
    if (loading || !user || result) return;
    if (!parsed) {
      setResult({ ok: false, message: "This is not a Smart Curriculum attendance QR." });
      return;
    }
    let active = true;
    setBusy(true);
    markAttendance({ sessionId: parsed.sessionId, token: parsed.token, deviceId: getDeviceId() })
      .then(() => {
        if (active) setResult({ ok: true });
      })
      .catch((err) => {
        if (active) setResult({ ok: false, message: extractError(err, "Scan could not be processed") });
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [loading, user, parsed, result]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950">
        <Spinner size={40} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(`/scan/${payload}`)}`} replace />;
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6">
      <div className="w-full max-w-md">
        {!result ? (
          <div className="card p-10 text-center">
            <Loader2 className="mx-auto h-10 w-10 animate-spin text-brand-500" />
            <h1 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">
              {busy ? "Marking your attendance…" : "Checking QR…"}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {user.name} · verifying your session token
            </p>
          </div>
        ) : result.ok ? (
          <div className="card animate-pop-in border-emerald-500/40 p-10 text-center">
            <span className="mx-auto flex h-20 w-20 animate-pulse-ring items-center justify-center rounded-full bg-emerald-500/15">
              <CheckCircle2 className="h-11 w-11 text-emerald-500" />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white">You're marked present!</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {user.name} · {new Date().toLocaleTimeString()}
            </p>
            <div className="mt-6 space-y-2">
              <button onClick={() => navigate("/student/scanner")} className="btn-primary w-full py-3">
                <ScanLine className="h-4 w-4" /> Open Scanner
              </button>
              <button onClick={() => navigate("/student")} className="btn-ghost w-full py-3">
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </button>
            </div>
          </div>
        ) : (
          <div className="card animate-shake border-rose-500/40 p-10 text-center">
            <span className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-rose-500/15">
              <XCircle className="h-11 w-11 text-rose-500" />
            </span>
            <h1 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white">Scan rejected</h1>
            <p className="mt-1 text-sm text-rose-500">{result.message}</p>
            <button onClick={() => navigate("/student/scanner")} className="btn-primary mt-6 w-full py-3">
              <ScanLine className="h-4 w-4" /> Try scanner instead
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
