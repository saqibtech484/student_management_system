const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const writeLog = require("../utils/log");
const { wrap, fail, str, requireId, isDate } = require("../utils/helpers");
const { allowedStudentIds, assertStudent } = require("../utils/scope");

const STATUSES = ["Present", "Absent", "Leave"];
const dayRange = (date) => ({ $gte: new Date(`${date}T00:00:00`), $lte: new Date(`${date}T23:59:59.999`) });

exports.getAttendance = wrap(async (req, res) => {
  const date = str(req.query.date);
  if (!isDate(date)) throw fail(400, "Date zaroori hai");
  const filter = { date: dayRange(date) };
  const ids = await allowedStudentIds(req.user);
  if (ids) filter.student = { $in: ids };
  res.json(await Attendance.find(filter));
});

// Aik ya zyada students ki attendance aik request mein
exports.saveAttendance = wrap(async (req, res) => {
  const date = str(req.body.date);
  const records = req.body.records;
  if (!isDate(date)) throw fail(400, "Date sahi nahi hai");
  if (!Array.isArray(records) || !records.length || records.length > 2000) throw fail(400, "Attendance records zaroori hain");

  // Pehle sab check karo, phir save (adha save na ho)
  for (const r of records) {
    if (!STATUSES.includes(r?.status)) throw fail(400, "Status sahi nahi hai");
    requireId(r.student, "student");
    await assertStudent(req.user, r.student);
  }
  for (const r of records) {
    await Attendance.findOneAndUpdate(
      { student: r.student, date: dayRange(date) },
      { student: r.student, date: new Date(`${date}T12:00:00`), status: r.status, markedBy: req.user.name },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    );
  }
  await writeLog(req.user, "Attendance save", `${date}: ${records.length} student(s)`);
  res.status(201).json({ saved: records.length });
});

// Monthly report: ?month=2026-12&className=...
exports.getReport = wrap(async (req, res) => {
  const month = str(req.query.month);
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw fail(400, "Month sahi nahi hai");
  const className = str(req.query.className, 80);
  const { role, classes } = req.user;

  const filter = {};
  if (role === "teacher") {
    if (className && !classes.includes(className)) throw fail(403, "Yeh aap ki class nahi hai");
    filter.className = className || { $in: classes };
  } else if (className) filter.className = className;

  const students = await Student.find(filter).sort({ rollNumber: 1 });
  const start = new Date(`${month}-01T00:00:00`);
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
  const records = await Attendance.find({ student: { $in: students.map((s) => s._id) }, date: { $gte: start, $lt: end } });

  const counts = {};
  for (const r of records) {
    const key = String(r.student);
    counts[key] = counts[key] || { Present: 0, Absent: 0, Leave: 0 };
    counts[key][r.status] += 1;
  }
  res.json(students.map((s) => {
    const c = counts[String(s._id)] || { Present: 0, Absent: 0, Leave: 0 };
    const total = c.Present + c.Absent + c.Leave;
    return { _id: s._id, name: s.name, rollNumber: s.rollNumber, className: s.className, ...c, total, percentage: total ? Math.round((c.Present / total) * 1000) / 10 : null };
  }));
});
