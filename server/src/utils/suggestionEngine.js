const Task = require("../models/Task");
const Session = require("../models/Session");
const Attendance = require("../models/Attendance");
const { computeFreePeriods } = require("./freePeriods");

const GENERIC_POOL = [
  { subject: "Study Skills", taskText: "Use the Pomodoro technique: 25 min focus, 5 min break." },
  { subject: "Study Skills", taskText: "Review today's notes before going to bed to boost memory." },
  { subject: "Study Skills", taskText: "Solve two extra practice problems from yesterday's lesson." },
  { subject: "Study Skills", taskText: "Create a quick mind-map of this week's key concepts." },
  { subject: "Study Skills", taskText: "Form a small study group and quiz each other on recent topics." },
  { subject: "Study Skills", taskText: "Redo one classwork problem without looking at the solution." },
];

const WEAK_THRESHOLD = 75;
const MIN_FIT_MINUTES = 30;

async function attendancePerSubject(studentId) {
  const User = require("../models/User");
  const user = await User.findById(studentId).populate("classId");
  if (!user || !user.classId) return [];

  const klass = user.classId;
  const subjects = {};
  const sessions = await Session.find({ classId: klass._id });
  for (const s of sessions) {
    if (!subjects[klass.subject]) subjects[klass.subject] = { subject: klass.subject, present: 0, total: 0 };
    const rec = await Attendance.findOne({ sessionId: s._id, studentId });
    subjects[klass.subject].total += 1;
    if (rec && rec.status === "present") subjects[klass.subject].present += 1;
  }
  return Object.values(subjects).map((s) => ({
    ...s,
    pct: s.total ? Math.round((s.present / s.total) * 100) : 0,
  }));
}

/**
 * Rule-based suggestion engine.
 * @param {string} studentId
 * @returns {Promise<Array<{ taskText, subject, source, reason, durationMinutes? }>>}
 */
async function generateSuggestions(studentId) {
  const User = require("../models/User");
  const user = await User.findById(studentId).populate("classId");
  const day = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const suggestions = [];

  if (!user) return suggestions;

  // Input 1: today's free periods
  const freePeriods = user.classId
    ? computeFreePeriods(user.classId.schedule, day)
    : [];

  const anyFreeFit = freePeriods.some((f) => f.durationMinutes >= MIN_FIT_MINUTES);

  // Rule 1: pending task that fits a free period
  if (anyFreeFit) {
    const pending = await Task.find({ studentId, done: false }).sort({ createdAt: 1 });
    const fit = pending.find((t) => t.source === "pending") || pending[0];
    if (fit) {
      suggestions.push({
        taskText: fit.taskText,
        subject: fit.subject,
        source: "pending",
        reason: "You have a pending task that fits your free period",
        durationMinutes: freePeriods.find((f) => f.durationMinutes >= MIN_FIT_MINUTES).durationMinutes,
      });
    }
  }

  // Rule 2: weak subject by attendance < 75% OR self-tagged weak subject
  const perSubject = await attendancePerSubject(studentId);
  const weakByAttendance = perSubject.find((s) => s.pct < WEAK_THRESHOLD && s.total >= 2);
  if (weakByAttendance) {
    suggestions.push({
      taskText: `Review notes for ${weakByAttendance.subject}`,
      subject: weakByAttendance.subject,
      source: "weak-subject",
      reason: `Attendance in ${weakByAttendance.subject} is ${weakByAttendance.pct}% (below 75%)`,
    });
  } else if (user.weakSubjects && user.weakSubjects.length) {
    suggestions.push({
      taskText: `Review notes for ${user.weakSubjects[0]}`,
      subject: user.weakSubjects[0],
      source: "weak-subject",
      reason: `${user.weakSubjects[0]} is marked as a weak subject on your profile`,
    });
  }

  // Rule 3: rotating generic pool
  if (suggestions.length === 0) {
    const count = await Task.countDocuments({ studentId, source: "generic" });
    const item = GENERIC_POOL[count % GENERIC_POOL.length];
    suggestions.push({ ...item, source: "generic", reason: "A general study tip for your free time" });
  }

  return suggestions;
}

async function persistSuggestions(studentId) {
  const suggestions = await generateSuggestions(studentId);
  for (const s of suggestions) {
    const exists = await Task.findOne({ studentId, source: s.source, taskText: s.taskText, done: false });
    if (!exists) {
      await Task.create({
        studentId,
        subject: s.subject,
        taskText: s.taskText,
        source: s.source,
      });
    }
  }
  return suggestions;
}

module.exports = { generateSuggestions, persistSuggestions, WEAK_THRESHOLD };
