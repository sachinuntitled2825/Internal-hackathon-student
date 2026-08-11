const User = require("../models/User");
const Session = require("../models/Session");
const Attendance = require("../models/Attendance");
const Class = require("../models/Class");
const { toMinutes } = require("../utils/freePeriods");

async function studentAnalytics(req, res) {
  try {
    const student = await User.findById(req.params.id).populate("classId");
    if (!student) return res.status(404).json({ message: "Student not found" });

    const rows = await Attendance.find({ studentId: student._id }).populate({
      path: "sessionId",
      populate: { path: "classId" },
    });

    const present = rows.filter((r) => r.status === "present").length;
    const absent = rows.length - present;
    const overall = rows.length ? Math.round((present / rows.length) * 100) : 0;

    const perSubjectMap = {};
    for (const r of rows) {
      const subject = r.sessionId && r.sessionId.classId ? r.sessionId.classId.subject : "Other";
      if (!perSubjectMap[subject]) perSubjectMap[subject] = { subject, present: 0, total: 0 };
      perSubjectMap[subject].total += 1;
      if (r.status === "present") perSubjectMap[subject].present += 1;
    }
    const perSubject = Object.values(perSubjectMap).map((s) => ({
      ...s,
      pct: s.total ? Math.round((s.present / s.total) * 100) : 0,
    }));

    // 14-day trend
    const trendMap = {};
    const days = [...Array(14)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (13 - i));
      const key = d.toISOString().slice(0, 10);
      trendMap[key] = { date: key, present: 0, total: 0, pct: 0 };
      return key;
    });
    for (const r of rows) {
      const d = new Date(r.sessionId ? r.sessionId.startedAt : r.markedAt).toISOString().slice(0, 10);
      if (trendMap[d]) {
        trendMap[d].total += 1;
        if (r.status === "present") trendMap[d].present += 1;
      }
    }
    const trend = days.map((k) => ({
      ...trendMap[k],
      pct: trendMap[k].total ? Math.round((trendMap[k].present / trendMap[k].total) * 100) : null,
    }));

    res.json({ overall, present, absent, total: rows.length, perSubject, trend, byDay: {} });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function classAnalytics(req, res) {
  try {
    const klass = await Class.findById(req.params.id);
    if (!klass) return res.status(404).json({ message: "Class not found" });

    const students = await User.find({ classId: klass._id, role: "student" }).sort({ name: 1 });
    const sessions = await Session.find({ classId: klass._id }).sort({ startedAt: 1 });
    const rows = await Attendance.find({ sessionId: { $in: sessions.map((s) => s._id) } });

    const perSession = sessions.map((s) => {
      const marks = rows.filter((r) => r.sessionId.toString() === s._id.toString());
      const p = marks.filter((m) => m.status === "present").length;
      const a = marks.filter((m) => m.status === "absent").length;
      return {
        date: s.date,
        startedAt: s.startedAt,
        present: p,
        absent: a,
        total: p + a,
        pct: p + a ? Math.round((p / (p + a)) * 100) : 0,
      };
    });

    const studentSummary = students.map((st) => {
      const marks = rows.filter((r) => r.studentId.toString() === st._id.toString());
      const p = marks.filter((m) => m.status === "present").length;
      const t = marks.length;
      return { name: st.name, present: p, total: t, pct: t ? Math.round((p / t) * 100) : 0 };
    });

    const avgPct = studentSummary.length
      ? Math.round(studentSummary.reduce((acc, s) => acc + s.pct, 0) / studentSummary.length)
      : 0;

    const lowAttendance = studentSummary
      .filter((s) => s.total >= 2 && s.pct < 75)
      .sort((a, b) => a.pct - b.pct);

    res.json({
      classId: klass._id,
      className: klass.name,
      subject: klass.subject,
      totalStudents: students.length,
      avgPct,
      sessions: perSession,
      students: studentSummary,
      lowAttendance,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

module.exports = { studentAnalytics, classAnalytics };
