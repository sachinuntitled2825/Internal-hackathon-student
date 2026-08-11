require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const bcrypt = require("bcryptjs");
const { connect, disconnect } = require("../src/db");
const User = require("../src/models/User");
const Class = require("../src/models/Class");
const Session = require("../src/models/Session");
const { markAttendance } = require("../src/controllers/attendanceController");
const { issueToken } = require("../src/utils/qrToken");

/**
 * Simulates two students using the SAME device to mark attendance for one
 * session. The second attempt must be blocked (anti-proxy protection).
 */
async function run() {
  await connect();
  console.log("=== Anti-proxy QR test ===\n");

  const teacher = await User.create({
    name: "Test Teacher",
    email: `proxy-teacher-${Date.now()}@test.edu`,
    passwordHash: await bcrypt.hash("password123", 10),
    role: "teacher",
  });
  const studentA = await User.create({
    name: "Student A",
    email: `proxy-a-${Date.now()}@test.edu`,
    passwordHash: await bcrypt.hash("password123", 10),
    role: "student",
  });
  const studentB = await User.create({
    name: "Student B",
    email: `proxy-b-${Date.now()}@test.edu`,
    passwordHash: await bcrypt.hash("password123", 10),
    role: "student",
  });

  const klass = await Class.create({
    name: "Proxy Test Class",
    teacherId: teacher._id,
    subject: "Testing",
    schedule: [],
  });
  studentA.classId = klass._id;
  studentB.classId = klass._id;
  await studentA.save();
  await studentB.save();

  const now = Date.now();
  const session = await Session.create({
    classId: klass._id,
    date: new Date().toISOString().slice(0, 10),
    startedAt: new Date(now),
    endedAt: new Date(now + 10 * 60000),
    durationMinutes: 10,
  });

  const token = issueToken(klass._id.toString(), now).token;
  const sharedDeviceId = "SHARED-DEVICE-001";

  const first = await markAttendance({
    sessionId: session._id,
    token,
    studentId: studentA._id,
    deviceId: sharedDeviceId,
  });
  console.log("1. Student A marks with device SHARED-DEVICE-001:");
  console.log("   ->", first.ok ? "PASS (marked present)" : `FAIL (${first.message})`);

  const second = await markAttendance({
    sessionId: session._id,
    token,
    studentId: studentB._id,
    deviceId: sharedDeviceId,
  });
  console.log("2. Student B tries with the SAME device:");
  console.log("   ->", second.ok ? "FAIL (was NOT blocked)" : `PASS (blocked: ${second.message})`);

  const double = await markAttendance({
    sessionId: session._id,
    token,
    studentId: studentA._id,
    deviceId: "ANOTHER-DEVICE-002",
  });
  console.log("3. Student A tries to mark twice:");
  console.log("   ->", double.ok ? "FAIL (duplicate allowed)" : `PASS (blocked: ${double.message})`);

  const stale = await markAttendance({
    sessionId: session._id,
    token: issueToken(klass._id.toString(), now - 25000).token, // two windows in the past
    studentId: studentB._id,
    deviceId: "STALE-DEVICE",
  });
  console.log("4. Student A uses a stale (2 windows old) token:");
  console.log("   ->", stale.ok ? "FAIL (stale accepted)" : `PASS (rejected: ${stale.message})`);

  const passed = first.ok && !second.ok && !double.ok && !stale.ok;
  console.log(`\n=== ${passed ? "ALL CHECKS PASSED" : "SOME CHECKS FAILED"} ===`);

  await User.deleteMany({ email: /@test\.edu$/ });
  await Class.deleteMany({ _id: klass._id });
  await Session.deleteMany({ _id: session._id });
  await disconnect();
  process.exit(passed ? 0 : 1);
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
