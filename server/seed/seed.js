require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const bcrypt = require("bcryptjs");
const { connect, disconnect } = require("../src/db");
const User = require("../src/models/User");
const Class = require("../src/models/Class");
const Session = require("../src/models/Session");
const Attendance = require("../src/models/Attendance");
const Task = require("../src/models/Task");

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

function toHHMM(mins) {
  const h = String(Math.floor(mins / 60)).padStart(2, "0");
  const m = String(mins % 60).padStart(2, "0");
  return `${h}:${m}`;
}

function scheduleFor(times) {
  return times.map(([startM, endM], i) => ({
    day: "Monday",
    period: i + 1,
    startTime: toHHMM(startM),
    endTime: toHHMM(endM),
  }));
}

const CLASS_A_SCHEDULE = {
  Monday: [
    [510, 555],
    [600, 645],
    [690, 735],
    [810, 855],
  ],
  Tuesday: [
    [540, 585],
    [630, 675],
    [720, 765],
    [840, 885],
  ],
  Wednesday: [
    [510, 555],
    [570, 615],
    [660, 705],
    [780, 825],
  ],
  Thursday: [
    [540, 585],
    [600, 645],
    [690, 735],
    [810, 855],
  ],
  Friday: [
    [510, 555],
    [600, 645],
    [690, 735],
    [780, 825],
  ],
};

function classScheduleFor(classScheduleMap) {
  const out = [];
  for (const day of DAYS) {
    const times = classScheduleMap[day] || [];
    times.forEach(([startM, endM], i) => {
      out.push({ day, period: i + 1, startTime: toHHMM(startM), endTime: toHHMM(endM) });
    });
  }
  return out;
}

function recentWeekdays() {
  const dates = [];
  const d = new Date();
  while (dates.length < 5) {
    d.setDate(d.getDate() - 1);
    const day = d.getDay();
    if (day >= 1 && day <= 5) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      dates.push({ iso: `${y}-${m}-${dd}`, date: new Date(y, d.getMonth(), d.getDate()) });
    }
  }
  return dates.reverse();
}

function nameToIndex(name) {
  const map = { "Aarav Mehta": 0, "Ishita Nair": 1, "Rohan Gupta": 2, "Sneha Kulkarni": 3, "Kabir Singh": 4 };
  return map[name] ?? 0;
}

async function seed() {
  const force = process.argv.includes("--force");

  if (!force && (await User.countDocuments()) > 0) {
    console.log("Database already seeded — skipping (use `npm run seed` to force re-seed).");
    return;
  }

  await Promise.all([
    User.deleteMany({}),
    Class.deleteMany({}),
    Session.deleteMany({}),
    Attendance.deleteMany({}),
    Task.deleteMany({}),
  ]);

  const hash = await bcrypt.hash("password123", 10);

  // 2 teachers
  const [t1, t2] = await User.create([
    { name: "Dr. Ananya Sharma", email: "ananya@school.edu", passwordHash: hash, role: "teacher" },
    { name: "Mr. Raj Verma", email: "raj@school.edu", passwordHash: hash, role: "teacher" },
  ]);

  // 3 classes
  const [classA, classB, classC] = await Class.create([
    {
      name: "Mathematics — Grade 10A",
      teacherId: t1._id,
      subject: "Mathematics",
      schedule: classScheduleFor(CLASS_A_SCHEDULE),
    },
    {
      name: "Physics — Grade 10A",
      teacherId: t2._id,
      subject: "Physics",
      schedule: scheduleFor([
        [570, 615],
        [630, 675],
        [720, 765],
      ]),
    },
    {
      name: "English Literature — Grade 10B",
      teacherId: t1._id,
      subject: "English",
      schedule: scheduleFor([
        [540, 585],
        [660, 705],
        [750, 795],
      ]),
    },
  ]);

  // 5 students (all in class A, sharing the class timetable)
  const students = await User.create([
    { name: "Aarav Mehta", email: "aarav@school.edu", passwordHash: hash, role: "student", classId: classA._id, weakSubjects: ["Mathematics"] },
    { name: "Ishita Nair", email: "ishita@school.edu", passwordHash: hash, role: "student", classId: classA._id },
    { name: "Rohan Gupta", email: "rohan@school.edu", passwordHash: hash, role: "student", classId: classA._id },
    { name: "Sneha Kulkarni", email: "sneha@school.edu", passwordHash: hash, role: "student", classId: classA._id },
    { name: "Kabir Singh", email: "kabir@school.edu", passwordHash: hash, role: "student", classId: classA._id },
  ]);

  // Pending tasks for some students
  await Task.create([
    { studentId: students[0]._id, subject: "Mathematics", taskText: "Complete the quadratic equations worksheet", done: false, source: "pending" },
    { studentId: students[1]._id, subject: "Science", taskText: "Finish the physics lab report draft", done: false, source: "pending" },
    { studentId: students[2]._id, subject: "English", taskText: "Read chapters 4–5 of the novel", done: false, source: "pending" },
  ]);

  // A week of sessions + attendance for all 3 classes
  const weekdays = recentWeekdays();
  let sessionCount = 0;
  let attendanceCount = 0;

  for (const cls of [classA, classB, classC]) {
    for (const day of weekdays) {
      const startedAt = new Date(day.date);
      startedAt.setHours(9, 0, 0, 0);
      const endedAt = new Date(startedAt.getTime() + 10 * 60000);

      const session = await Session.create({
        classId: cls._id,
        date: day.iso,
        startedAt,
        endedAt,
        durationMinutes: 10,
      });
      sessionCount++;

      for (const student of students) {
        // Deterministic, bias-friendly pattern: Aarav attends ~60%, others ~80-100%
        const idx = nameToIndex(student.name);
        let present;
        if (idx === 0) present = sessionCount % 3 === 0;
        else present = (sessionCount + idx) % 5 !== 0;
        await Attendance.create({
          sessionId: session._id,
          studentId: student._id,
          status: present ? "present" : "absent",
          deviceId: `seed-dev-${student._id}`,
        });
        attendanceCount++;
      }
    }
  }

  console.log(`Seed complete: ${students.length} students, ${sessionCount} sessions, ${attendanceCount} attendance records.`);
}

async function seedIfEmpty() {
  if ((await User.countDocuments()) > 0) {
    console.log("Seed data already present.");
    return;
  }
  await seed();
}

async function main() {
  await connect();
  await seed();
  await disconnect();
  console.log("Done.");
}

if (require.main === module) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

module.exports = { seedIfEmpty };
