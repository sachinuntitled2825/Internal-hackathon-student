const mongoose = require("mongoose");

const periodSchema = new mongoose.Schema(
  {
    day: { type: String, enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], required: true },
    period: { type: Number, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
  },
  { _id: false }
);

const classSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    subject: { type: String, required: true, trim: true },
    schedule: { type: [periodSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Class", classSchema);
