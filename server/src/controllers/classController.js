const Class = require("../models/Class");
const User = require("../models/User");

async function createClass(req, res) {
  try {
    const { name, subject, schedule } = req.body;
    if (!name || !subject) return res.status(400).json({ message: "name and subject are required" });
    const klass = await Class.create({
      name,
      subject,
      teacherId: req.user._id,
      schedule: schedule || [],
    });
    res.status(201).json(klass);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function listByTeacher(req, res) {
  try {
    const teacherId = req.query.teacherId || req.user._id;
    const classes = await Class.find({ teacherId }).sort({ createdAt: -1 });
    const withCounts = await Promise.all(
      classes.map(async (c) => {
        const studentCount = await User.countDocuments({ classId: c._id });
        return { ...c.toObject(), studentCount };
      })
    );
    res.json(withCounts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

module.exports = { createClass, listByTeacher };
