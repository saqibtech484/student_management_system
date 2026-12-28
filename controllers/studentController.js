const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const Result = require("../models/Result");
const Fee = require("../models/Fee");
const User = require("../models/User");
const writeLog = require("../utils/log");
const { wrap, fail, requireId, isEmail } = require("../utils/helpers");

// Sirf ye fields request se accept hongi
const FIELDS = ["name", "rollNumber", "email", "phone", "gender", "className", "address", "admissionDate", "status"];
const pick = (body) => Object.fromEntries(FIELDS.filter((k) => body[k] !== undefined).map((k) => [k, body[k]]));

exports.getStudents = wrap(async (req, res) => {
  const { role, classes } = req.user;
  const filter = role === "teacher" ? { className: { $in: classes } } : {};
  let query = Student.find(filter).sort({ createdAt: -1 });
  // Har role ko sirf zaroori maloomat
  if (role === "teacher") query = query.select("name rollNumber className status");
  if (role === "staff") query = query.select("name rollNumber className phone status");
  const students = await query;

  if (role === "admin" || role === "coadmin") {
    const accounts = await User.find({ role: "student" }).select("student");
    const have = new Set(accounts.map((a) => String(a.student)));
    return res.json(students.map((s) => ({ ...s.toObject(), hasAccount: have.has(String(s._id)) })));
  }
  res.json(students);
});

// Teacher ko classes dene ke liye class list
exports.getClasses = wrap(async (req, res) => {
  const classes = await Student.distinct("className");
  res.json(classes.sort());
});

exports.createStudent = wrap(async (req, res) => {
  try {
    const student = await Student.create(pick(req.body));
    await writeLog(req.user, "Student add", `${student.name} (${student.rollNumber})`);
    res.status(201).json(student);
  } catch (error) {
    if (error.code === 11000) throw fail(409, "Roll number already exists");
    if (error.name === "ValidationError") throw fail(400, error.message);
    throw error;
  }
});

exports.updateStudent = wrap(async (req, res) => {
  const id = requireId(req.params.id, "student ID");
  const data = pick(req.body);
  const before = await Student.findById(id);
  if (!before) throw fail(404, "Student not found");
  const account = await User.findOne({ student: before._id });

  // Record ki email badle to login email bhi badalti hai; pehle check karo
  let newEmail = null;
  if (account && data.email !== undefined) {
    const value = String(data.email).trim().toLowerCase();
    if (value !== String(before.email || "").toLowerCase() && value !== account.email) {
      if (!isEmail(value)) throw fail(400, "Is student ka login hai, is liye sahi email zaroori hai");
      if (await User.exists({ email: value })) throw fail(409, "Yeh email kisi aur account mein hai");
      newEmail = value;
    }
  }

  let student;
  try {
    student = await Student.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  } catch (error) {
    if (error.code === 11000) throw fail(409, "Roll number already exists");
    if (error.name === "ValidationError") throw fail(400, error.message);
    throw error;
  }
  if (account) {
    account.name = student.name;
    if (newEmail) {
      account.email = newEmail;
      account.emailVerified = false;
      account.otp = undefined;
    }
    await account.save();
  }
  await writeLog(req.user, "Student update", `${student.name} (${student.rollNumber})`);
  res.json(student);
});

exports.deleteStudent = wrap(async (req, res) => {
  const student = await Student.findByIdAndDelete(requireId(req.params.id, "student ID"));
  if (!student) throw fail(404, "Student not found");
  // Student ke saare records aur login bhi delete (orphan data na rahe)
  await Promise.all([Attendance, Result, Fee, User].map((M) => M.deleteMany({ student: student._id })));
  await writeLog(req.user, "Student delete", `${student.name} (${student.rollNumber})`);
  res.json({ message: "Student deleted successfully" });
});
