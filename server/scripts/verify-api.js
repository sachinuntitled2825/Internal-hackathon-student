require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const BASE = process.env.API_BASE || "http://localhost:5000/api";
let passed = 0;
let failed = 0;

function log(ok, label, detail = "") {
  const tag = ok ? "PASS" : "FAIL";
  if (ok) passed++;
  else failed++;
  console.log(`  ${tag}  ${label}${detail ? "  -> " + detail : ""}`);
}

async function call(path, { method = "GET", token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

async function run() {
  console.log("=== API verification ===\n");

  // Auth
  const reg = await call("/auth/login", {
    method: "POST",
    body: { email: "ananya@school.edu", password: "password123" },
  });
  log(reg.status === 200 && reg.json.user.role === "teacher", "Teacher login", reg.json.user.name);
  const teacherToken = reg.json.token;

  const sreg = await call("/auth/login", {
    method: "POST",
    body: { email: "aarav@school.edu", password: "password123" },
  });
  log(sreg.status === 200, "Student login", sreg.json.user.name);
  const studentToken = sreg.json.token;
  const studentId = sreg.json.user._id;

  const bad = await call("/auth/login", {
    method: "POST",
    body: { email: "ananya@school.edu", password: "wrongpass" },
  });
  log(bad.status === 401, "Reject bad password", bad.json.message);

  // Classes
  const classes = await call(`/classes?teacherId=${reg.json.user._id}`, { token: teacherToken });
  log(classes.status === 200 && classes.json.length >= 2, "List teacher classes", `${classes.json.length} classes`);
  const classA = classes.json.find((c) => c.name.includes("Mathematics"));
  log(!!classA, "Found Mathematics class", classA ? `${classA.studentCount} students` : "");

  // Session lifecycle
  const start = await call("/sessions/start", {
    method: "POST",
    token: teacherToken,
    body: { classId: classA._id, durationMinutes: 10 },
  });
  log(start.status === 201, "Start session", `id=${start.json._id}`);
  const sessionId = start.json._id;

  const tok = await call(`/sessions/${sessionId}/token`, { token: teacherToken });
  log(tok.status === 200 && tok.json.token.length === 64, "Get QR token", `len=${tok.json.token.length}`);
  log(!!tok.json.qrPayload, "QR payload (sessionId+token) included", `len=${(tok.json.qrPayload || "").length}`);

  // Mark attendance
  const mark = await call("/attendance/mark", {
    method: "POST",
    token: studentToken,
    body: { sessionId, token: tok.json.token, deviceId: "verify-dev-001" },
  });
  log(mark.status === 201 && mark.json.status === "present", "Student marks present", mark.json.status);

  const dup = await call("/attendance/mark", {
    method: "POST",
    token: studentToken,
    body: { sessionId, token: tok.json.token, deviceId: "verify-dev-001" },
  });
  log(dup.status === 409, "Duplicate mark rejected", dup.json.message);

  const staleTok = await call(`/sessions/${sessionId}/token`, { token: teacherToken });
  const s2 = await call("/auth/login", { method: "POST", body: { email: "ishita@school.edu", password: "password123" } });
  const proxy = await call("/attendance/mark", {
    method: "POST",
    token: s2.json.token,
    body: { sessionId, token: tok.json.token, deviceId: "verify-dev-001" },
  });
  log(proxy.status === 403, "Same-device proxy blocked", proxy.json.message);

  // Roster
  const det = await call(`/sessions/${sessionId}`, { token: teacherToken });
  log(det.status === 200 && det.json.roster.length >= 5, "Session roster", `${det.json.roster.length} students`);

  // Timetable / free periods / suggestions
  const tt = await call(`/timetable/${studentId}`, { token: studentToken });
  log(tt.status === 200 && tt.json.subject === "Mathematics", "Student timetable", `${tt.json.className} / ${tt.json.subject}`);

  const fp = await call(`/freeperiods/${studentId}`, { token: studentToken });
  log(fp.status === 200 && fp.json.freePeriods.length > 0, "Free periods computed", `${fp.json.freePeriods.length} gaps`);

  const sg = await call(`/suggestions/${studentId}`, { token: studentToken });
  const hasWeak = sg.json.some((x) => x.source === "weak-subject");
  log(sg.status === 200 && hasWeak, "Non-generic suggestion from real data", sg.json.map((x) => `[${x.source}]`).join(", "));

  // Analytics
  const sa = await call(`/analytics/student/${studentId}`, { token: studentToken });
  log(sa.status === 200 && typeof sa.json.overall === "number", "Student analytics", `overall=${sa.json.overall}%`);

  const ca = await call(`/analytics/class/${classA._id}`, { token: teacherToken });
  log(ca.status === 200 && ca.json.sessions.length >= 5, "Class analytics", `avg=${ca.json.avgPct}%, ${ca.json.sessions.length} sessions`);

  // End session
  const end = await call(`/sessions/${sessionId}/end`, { method: "POST", token: teacherToken });
  log(end.status === 200 && end.json.session.endedAt, "End session", `roster=${end.json.roster.length}`);

  console.log(`\n=== RESULT: ${passed} passed, ${failed} failed ===`);
  process.exit(failed ? 1 : 0);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
