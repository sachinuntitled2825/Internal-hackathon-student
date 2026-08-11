require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });

const BASE = process.env.API_BASE || "http://localhost:5000/api";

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

function decodeQr(text) {
  const raw = Buffer.from(text, "base64url").toString("utf8");
  return JSON.parse(raw);
}

async function run() {
  console.log("=== End-to-end scan simulation ===\n");

  const t = await call("/auth/login", { method: "POST", body: { email: "ananya@school.edu", password: "password123" } });
  const s = await call("/auth/login", { method: "POST", body: { email: "sneha@school.edu", password: "password123" } });

  const classes = await call(`/classes?teacherId=${t.json.user._id}`, { token: t.json.token });
  const classA = classes.json.find((c) => c.name.includes("Mathematics"));

  const started = await call("/sessions/start", { method: "POST", token: t.json.token, body: { classId: classA._id, durationMinutes: 5 } });
  const sessionId = started.json._id;

  const tok = await call(`/sessions/${sessionId}/token`, { token: t.json.token });

  // Simulate the student's camera scanning the QR
  const qr = decodeQr(tok.json.qrPayload);
  console.log(`QR payload decoded -> sessionId=${qr.sessionId === sessionId} token=${qr.token === tok.json.token}`);

  const mark = await call("/attendance/mark", {
    method: "POST",
    token: s.json.token,
    body: { sessionId: qr.sessionId, token: qr.token, deviceId: "e2e-scan-dev" },
  });
  console.log(`Student scans & marks -> ${mark.status === 201 ? "PASS" : "FAIL"} (${mark.status}, ${mark.json.status || mark.json.message})`);

  const roster = await call(`/sessions/${sessionId}`, { token: t.json.token });
  const snehaRow = roster.json.roster.find((r) => r.studentId === s.json.user._id);
  console.log(`Roster reflects mark -> ${snehaRow && snehaRow.status === "present" ? "PASS" : "FAIL"}`);

  const passed = mark.status === 201 && snehaRow?.status === "present";
  console.log(`\n=== ${passed ? "E2E SCAN PATH PASSED" : "E2E SCAN PATH FAILED"} ===`);
  process.exit(passed ? 0 : 1);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
