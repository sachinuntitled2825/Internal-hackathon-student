const Attendance = require("../models/Attendance");
const Session = require("../models/Session");
const Class = require("../models/Class");
const User = require("../models/User");
const { isValidToken } = require("../utils/qrToken");
const { isClosed } = require("./sessionController");

/**
 * Core anti-proxy mark logic. Extracted as a service so the proxy test can
 * exercise the exact same path as the HTTP endpoint.
 */
async function markAttendance({ sessionId, token, studentId, deviceId }) {
  const session = await Session.findById(sessionId);
  if (!session) return { ok: false, status: 404, message: "Session not found" };
  if (isClosed(session)) return { ok: false, status: 410, message: "This session has already closed" };

  if (!isValidToken(session.classId.toString(), token)) {
    return { ok: false, status: 400, message: "Invalid or expired QR token. Please scan the latest QR." };
  }
  const now = Date.now();
  if (new Date(session.tokenExpiresAt).getTime() < now) {
    return { ok: false, status: 400, message: "QR token expired. Scan the refreshed QR code." };
  }

  const already = await Attendance.findOne({ sessionId, studentId });
  if (already) {
    return { ok: false, status: 409, message: "Attendance already marked for this session" };
  }

  if (deviceId) {
    const other = await Attendance.findOne({
      sessionId,
      deviceId,
      studentId: { $ne: studentId },
    });
    if (other) {
      return { ok: false, status: 403, message: "This device was already used to mark another student (proxy attempt blocked)" };
    }
  }

  const rec = await Attendance.create({
    sessionId,
    studentId,
    status: "present",
    deviceId: deviceId || null,
  });
  return { ok: true, attendance: rec };
}

async function mark(req, res) {
  const { sessionId, token, deviceId } = req.body;
  if (!sessionId || !token) {
    return res.status(400).json({ message: "sessionId and token are required" });
  }
  const result = await markAttendance({
    sessionId,
    token,
    studentId: req.user._id,
    deviceId,
  });
  return res.status(result.status || 201).json(result.ok ? result.attendance : { message: result.message });
}

async function listForStudent(req, res) {
  try {
    const studentId = req.params.id;
    const rows = await Attendance.find({ studentId }).populate({
      path: "sessionId",
      populate: { path: "classId" },
    });
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function listForClass(req, res) {
  try {
    const klass = await Class.findById(req.params.id);
    if (!klass) return res.status(404).json({ message: "Class not found" });
    const sessions = await Session.find({ classId: klass._id }).sort({ startedAt: 1 });
    const rows = await Attendance.find({ sessionId: { $in: sessions.map((s) => s._id) } })
      .populate("studentId", "name email")
      .sort({ markedAt: 1 });
    res.json({ sessions, rows });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

module.exports = { markAttendance, mark, listForStudent, listForClass };
