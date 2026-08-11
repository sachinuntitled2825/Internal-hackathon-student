const Task = require("../models/Task");

async function create(req, res) {
  try {
    const { subject, taskText } = req.body;
    if (!taskText) return res.status(400).json({ message: "taskText is required" });
    const task = await Task.create({
      studentId: req.user._id,
      subject: subject || "General",
      taskText,
      source: "pending",
    });
    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function listForStudent(req, res) {
  try {
    const tasks = await Task.find({ studentId: req.params.studentId }).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

async function toggleDone(req, res) {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: "Task not found" });
    task.done = !task.done;
    await task.save();
    res.json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
}

module.exports = { create, listForStudent, toggleDone };
