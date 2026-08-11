const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    subject: { type: String, default: "General" },
    taskText: { type: String, required: true },
    done: { type: Boolean, default: false },
    source: { type: String, enum: ["weak-subject", "pending", "generic"], default: "generic" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Task", taskSchema);
