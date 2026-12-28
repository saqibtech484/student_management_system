const Student = require("../models/Student");
const { fail } = require("./helpers");

// Teacher sirf apni classes ke students dekh / change kar sakta hai.
// null ka matlab: koi pabandi nahi (admin, co-admin)
async function allowedStudentIds(user) {
  if (user.role !== "teacher") return null;
  const students = await Student.find({ className: { $in: user.classes } }).select("_id");
  return students.map((s) => String(s._id));
}

async function assertStudent(user, studentId) {
  const student = await Student.findById(studentId);
  if (!student) throw fail(404, "Student nahi mila");
  if (user.role === "teacher" && !user.classes.includes(student.className)) throw fail(403, "Yeh student aap ki class ka nahi hai");
  return student;
}

module.exports = { allowedStudentIds, assertStudent };
