const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const Result = require("../models/Result");
const Fee = require("../models/Fee");
const User = require("../models/User");
const { wrap, str, isDate } = require("../utils/helpers");

// Sirf totals bhejte hain, poora data browser mein load nahi hota
exports.getSummary = wrap(async (req, res) => {
  const date = isDate(str(req.query.date)) ? str(req.query.date) : new Date().toISOString().slice(0, 10);
  const [totalStudents, activeStudents, teachers, staff, resultsCount, fees, records, recent] = await Promise.all([
    Student.countDocuments(),
    Student.countDocuments({ status: "Active" }),
    User.countDocuments({ role: "teacher" }),
    User.countDocuments({ role: "staff" }),
    Result.countDocuments(),
    Fee.find().select("totalAmount paidAmount"),
    Attendance.find({ date: { $gte: new Date(`${date}T00:00:00`), $lte: new Date(`${date}T23:59:59.999`) } }).select("status"),
    Student.find().sort({ createdAt: -1 }).limit(5).select("name rollNumber className email status"),
  ]);
  const today = { Present: 0, Absent: 0, Leave: 0 };
  records.forEach((r) => { today[r.status] += 1; });
  const feeCollected = fees.reduce((n, f) => n + f.paidAmount, 0);
  const feeOutstanding = fees.reduce((n, f) => n + (f.totalAmount - f.paidAmount), 0);
  res.json({ totalStudents, activeStudents, teachers, staff, resultsCount, feeCollected, feeOutstanding, today, recent });
});
