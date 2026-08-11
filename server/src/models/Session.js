const mongoose = require("mongoose");

const sessionSchema = new mongoose.Schema(
  {
    classId: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
    date: { type: String, required: true },
    activeToken: { type: String },
    tokenExpiresAt: { type: Date },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date },
    durationMinutes: { type: Number, default: 10 },
  },
  { timestamps: true }
);

sessionSchema.index({ classId: 1, date: 1 });

module.exports = mongoose.model("Session", sessionSchema);
