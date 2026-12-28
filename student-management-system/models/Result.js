const mongoose = require("mongoose");

const resultSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
  subject: { type: String, required: true, trim: true },
  totalMarks: { type: Number, required: true, min: 1 },
  obtainedMarks: { type: Number, required: true, min: 0 },
  examName: { type: String, default: "Final Exam", trim: true }
}, { timestamps: true });

module.exports = mongoose.model("Result", resultSchema);
