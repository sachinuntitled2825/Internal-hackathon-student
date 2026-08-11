import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { GraduationCap, LogIn, User, Users, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { extractError } from "../api/axios";
import { useToast } from "../components/Toast";

const demos = [
  { label: "Teacher", icon: User, email: "ananya@school.edu", hint: "Dr. Ananya Sharma" },
  { label: "Student", icon: Users, email: "aarav@school.edu", hint: "Aarav Mehta" },
];

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name.split(" ")[0]}!`);
      const next = searchParams.get("next");
      navigate(next ? decodeURIComponent(next) : `/${user.role}`);
    } catch (err) {
      toast.error(extractError(err, "Login failed"));
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword("password123");
  };

  return (
    <div className="flex min-h-screen bg-mesh-light dark:bg-mesh">
      <div className="hidden flex-1 items-center justify-center p-12 lg:flex">
        <div className="max-w-md animate-fade-in-up">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 text-white shadow-glow">
            <GraduationCap className="h-7 w-7" />
          </span>
          <h1 className="mt-6 text-4xl font-black leading-tight text-slate-900 dark:text-white">
            One dashboard for <span className="text-gradient">teachers</span> and <span className="text-gradient">students</span>.
          </h1>
          <p className="mt-4 text-slate-600 dark:text-slate-300">
            Run live rotating-QR sessions, scan in with your camera, and explore your attendance analytics — all in real time.
          </p>
          <div className="mt-8 space-y-3">
            {demos.map((d) => (
              <button
                key={d.label}
                onClick={() => fillDemo(d.email)}
                className="flex w-full items-center gap-4 rounded-2xl border border-slate-200/70 bg-white/70 p-4 text-left backdrop-blur transition hover:border-brand-500/40 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900/70"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500/10 text-brand-500">
                  <d.icon className="h-5 w-5" />
                </span>
                <div className="flex-1">
                  <p className="font-bold text-slate-900 dark:text-white">{d.label} demo</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{d.hint}</p>
                </div>
                <code className="rounded-lg bg-slate-100 px-2 py-1 text-xs text-slate-500 dark:bg-slate-800 dark:text-slate-400">{d.email}</code>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center p-6">
        <div className="w-full max-w-md animate-fade-in-up">
          <div className="card p-8">
            <div className="mb-6 flex items-center gap-3 lg:hidden">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 text-white shadow-glow">
                <GraduationCap className="h-5 w-5" />
              </span>
              <p className="font-extrabold text-slate-900 dark:text-white">Smart Curriculum</p>
            </div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Welcome back</h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Sign in to continue to your dashboard.</p>

            <form onSubmit={submit} className="mt-6 space-y-4">
              <div>
                <label className="label">Email</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="you@school.edu" />
              </div>
              <div>
                <label className="label">Password</label>
                <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="input" placeholder="••••••••" />
              </div>
              <button type="submit" disabled={busy} className="btn-primary w-full py-3">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
                {busy ? "Signing in..." : "Sign in"}
              </button>
            </form>

            <div className="mt-5 flex items-center gap-2 lg:hidden">
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
              <span className="text-xs font-medium text-slate-400">Quick fill</span>
              <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 lg:hidden">
              {demos.map((d) => (
                <button key={d.label} onClick={() => fillDemo(d.email)} className="btn-ghost py-2 text-xs">
                  {d.label}
                </button>
              ))}
            </div>

            <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
              New here?{" "}
              <Link to="/register" className="font-semibold text-brand-600 hover:underline dark:text-brand-400">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
