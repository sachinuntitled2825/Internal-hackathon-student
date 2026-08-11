const Session = require("../models/Session");
const Class = require("../models/Class");
const User = require("../models/User");
const Attendance = require("../models/Attendance");
const { issueToken, buildQrPayload } = require("../utils/qrToken");

function todayString(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function isClosed(session, now = Date.now()) {
  return session.endedAt && new Date(session.endedAt).getTime() <= now;
}

async function buildRoster(session) {
  const klass = await Class.findById(session.classId);
  const students = await User.find({ classId: session.classId, role: "student" }).sort({ name: 1 });
  const marks = await Attendance.find({ sessionId: session._id });

  const now = Date.now();
  const closed = isClosed(session, now);
  const markMap = new Map(marks.map((m) => [m.studentId.toString(), m]));

  const roster = [];
  for (const s of students) {
    let rec = markMap.get(s._id.toString());
    if (!rec && closed) {
      rec = await Attendance.create({
        sessionId: session._id,
        studentId: s._id,
        status: "absent",
        deviceId: null,
      });
    }
    roster.push({
      studentId: s._id,
      name: s.name,
      status: rec ? rec.status : "pending",
      markedAt: rec ? rec.markedAt : null,
    });
  }
  return roster;
}

async function start(req, res) {
  try {
    const { classId, durationMinutes = 10 } = req.body;
    const klass = await Class.findById(classId);
    if (!klass) return res.status(404).json({ message: "Class not found" });
    if (klass.teacherId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only start sessions for your own classes" });
    }

    const startedAt = new Date();
    const endedAt = new Date(startedAt.getTime() + durationMinutes * 60000);
    const token = issueToken(klass._id.toString(), startedAt.getTime());

    const session = await Session.create({
      classId: klass._id,
      date: todayString(startedAt),
      activeToken: token.token,
      tokenExpiresAt: token.expiresAt,
      startedAt,
      endedAt,
      durationMinutes,
    });

    res.status(201).json({ ...session.toObject(), qrPayload: buildQrPayload(session._id.toString(), token.token) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function getToken(req, res) {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: "Session not found" });
    if (isClosed(session)) return res.status(410).json({ message: "Session has closed" });
    const token = issueToken(session.classId.toString(), Date.now());
    session.activeToken = token.token;
    session.tokenExpiresAt = token.expiresAt;
    await session.save();
    res.json({ ...token, qrPayload: buildQrPayload(session._id.toString(), token.token) });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function detail(req, res) {
  try {
    const session = await Session.findById(req.params.id).populate("classId");
    if (!session) return res.status(404).json({ message: "Session not found" });
    const roster = await buildRoster(session);
    res.json({ session, roster });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function end(req, res) {
  try {
    const session = await Session.findById(req.params.id);
    if (!session) return res.status(404).json({ message: "Session not found" });
    session.endedAt = new Date();
    await session.save();
    const roster = await buildRoster(session);
    res.json({ session, roster });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

module.exports = { start, getToken, detail, end, buildRoster, isClosed, todayString };
