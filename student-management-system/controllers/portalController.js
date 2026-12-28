const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const Result = require("../models/Result");
const Fee = require("../models/Fee");
const { wrap, fail } = require("../utils/helpers");

// Student portal: id token wale account se aati hai, request se nahi
exports.getMyData = wrap(async (req, res) => {
  const student = req.user.student ? await Student.findById(req.user.student) : null;
  if (!student) throw fail(404, "Aap ka student record nahi mila. Admin se rabta karein.");
  const [attendance, results, fees] = await Promise.all([
    Attendance.find({ student: student._id }).sort({ date: -1 }).select("date status"),
    Result.find({ student: student._id }).sort({ createdAt: -1 }),
    Fee.find({ student: student._id }).sort({ createdAt: -1 }),
  ]);
  res.json({ student, attendance, results, fees });
});
