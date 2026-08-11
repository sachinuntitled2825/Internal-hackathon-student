import { useEffect, useState } from "react";

export default function CountdownRing({ windowMs = 10000, size = 96, stroke = 5, label = "refresh" }) {
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, []);

  const elapsed = now % windowMs;
  const secondsLeft = Math.max(0, Math.ceil((windowMs - elapsed) / 1000));
  const fraction = 1 - elapsed / windowMs;

  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-slate-200 dark:stroke-slate-700"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          className="stroke-brand-500 transition-[stroke-dashoffset] ease-linear"
          style={{
            strokeDasharray: c,
            strokeDashoffset: c * fraction,
            transitionDuration: "200ms",
          }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">{secondsLeft}</span>
        <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400">{label}</span>
      </div>
    </div>
  );
}
