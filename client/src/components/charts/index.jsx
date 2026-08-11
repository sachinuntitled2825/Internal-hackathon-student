import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

export const PALETTE = {
  indigo: "#6366f1",
  violet: "#8b5cf6",
  emerald: "#10b981",
  rose: "#f43f5e",
  amber: "#f59e0b",
  sky: "#0ea5e9",
  slate: "#94a3b8",
};

const AXIS = {
  tick: { fontSize: 11, fill: "#94a3b8" },
  tickLine: false,
  axisLine: false,
};

const GRID = {
  strokeDasharray: "3 3",
  stroke: "rgba(148,163,184,0.2)",
  vertical: false,
};

function ChartTooltip({ active, payload, label, unit = "" }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-lg backdrop-blur dark:border-slate-700 dark:bg-slate-900/95">
      {label && <p className="mb-1 font-semibold text-slate-700 dark:text-slate-200">{label}</p>}
      {payload.map((p) => (
        <p key={p.name} className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.fill }} />
          {p.name}: <span className="font-bold text-slate-900 dark:text-white">{p.value}{unit}</span>
        </p>
      ))}
    </div>
  );
}

export function ChartCard({ title, subtitle, children }) {
  return (
    <div className="card p-5">
      <div className="mb-4">
        <h3 className="font-bold text-slate-900 dark:text-white">{title}</h3>
        {subtitle && <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}

export function TrendLine({ data, dataKey = "pct", name = "Attendance", color = PALETTE.indigo }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <LineChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid {...GRID} />
        <XAxis dataKey="label" {...AXIS} interval="preserveStartEnd" />
        <YAxis {...AXIS} domain={[0, 100]} unit="%" />
        <Tooltip content={<ChartTooltip unit="%" />} />
        <Line type="monotone" dataKey={dataKey} name={name} stroke={color} strokeWidth={2.5} dot={{ r: 3, fill: color }} activeDot={{ r: 5 }} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function SubjectBars({ data, dataKey = "pct", color = PALETTE.violet, unit = "%" }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid {...GRID} />
        <XAxis dataKey="label" {...AXIS} interval={0} />
        <YAxis {...AXIS} domain={[0, 100]} unit={unit} />
        <Tooltip content={<ChartTooltip unit={unit} />} cursor={{ fill: "rgba(148,163,184,0.08)" }} />
        <Bar dataKey={dataKey} name="Rate" radius={[8, 8, 0, 0]}>
          {data.map((_, i) => (
            <Cell key={i} fill={i % 2 === 0 ? color : PALETTE.indigo} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function SessionBars({ data, colorPresent = PALETTE.emerald, colorAbsent = PALETTE.rose }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid {...GRID} />
        <XAxis dataKey="label" {...AXIS} interval={0} />
        <YAxis {...AXIS} allowDecimals={false} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(148,163,184,0.08)" }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="present" name="Present" stackId="a" fill={colorPresent} radius={[6, 6, 0, 0]} />
        <Bar dataKey="absent" name="Absent" stackId="a" fill={colorAbsent} radius={[0, 0, 6, 6]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function AttendanceDonut({ present, absent, centerLabel, centerValue }) {
  const data = [
    { name: "Present", value: present, color: PALETTE.emerald },
    { name: "Absent", value: absent, color: PALETTE.rose },
  ];
  return (
    <div className="relative mx-auto" style={{ width: 260, height: 260 }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={78} outerRadius={110} paddingAngle={3} strokeWidth={0}>
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Pie>
          <Tooltip content={<ChartTooltip />} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-extrabold text-slate-900 dark:text-white">{centerValue}</span>
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">{centerLabel}</span>
      </div>
    </div>
  );
}
