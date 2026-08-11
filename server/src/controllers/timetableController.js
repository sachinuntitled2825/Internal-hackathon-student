const User = require("../models/User");
const { computeFreePeriods } = require("../utils/freePeriods");
const { generateSuggestions, persistSuggestions } = require("../utils/suggestionEngine");

async function timetable(req, res) {
  try {
    const user = await User.findById(req.params.studentId).populate("classId");
    if (!user) return res.status(404).json({ message: "Student not found" });
    if (!user.classId) {
      return res.json({ className: null, subject: null, scheduleByDay: {} });
    }

    const scheduleByDay = {};
    const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
    for (const d of days) {
      scheduleByDay[d] = user.classId.schedule
        .filter((p) => p.day === d)
        .sort((a, b) => a.period - b.period);
    }

    res.json({
      className: user.classId.name,
      subject: user.classId.subject,
      scheduleByDay,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function freePeriods(req, res) {
  try {
    const user = await User.findById(req.params.studentId).populate("classId");
    if (!user) return res.status(404).json({ message: "Student not found" });
    const day = new Date().toLocaleDateString("en-US", { weekday: "long" });
    const free = user.classId ? computeFreePeriods(user.classId.schedule, day) : [];
    res.json({ day, freePeriods: free });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function suggestions(req, res) {
  try {
    const user = await User.findById(req.params.studentId);
    if (!user) return res.status(404).json({ message: "Student not found" });
    const list = await persistSuggestions(req.params.studentId);
    res.json(list);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

module.exports = { timetable, freePeriods, suggestions };
