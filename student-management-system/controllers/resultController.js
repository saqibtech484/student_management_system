const Result = require("../models/Result");
const writeLog = require("../utils/log");
const { wrap, fail, str, requireId } = require("../utils/helpers");
const { allowedStudentIds, assertStudent } = require("../utils/scope");

function readMarks(body) {
  const subject = str(body.subject, 80);
  const examName = str(body.examName, 80) || "Final Exam";
  const totalMarks = Number(body.totalMarks);
  const obtainedMarks = Number(body.obtainedMarks);
  if (!subject) throw fail(400, "Subject zaroori hai");
  if (!(totalMarks >= 1) || !(obtainedMarks >= 0) || body.obtainedMarks === "") throw fail(400, "Marks sahi likhein");
  if (obtainedMarks > totalMarks) throw fail(400, "Obtained marks cannot exceed total marks");
  return { subject, examName, totalMarks, obtainedMarks };
}

exports.getResults = wrap(async (req, res) => {
  const ids = await allowedStudentIds(req.user);
  const results = await Result.find(ids ? { student: { $in: ids } } : {})
    .populate("student", "name rollNumber className").sort({ createdAt: -1 });
  res.json(results);
});

exports.createResult = wrap(async (req, res) => {
  const student = requireId(req.body.student, "student");
  const data = readMarks(req.body);
  const record = await assertStudent(req.user, student);
  // Duplicate record rokne ke liye
  if (await Result.exists({ student, subject: data.subject, examName: data.examName })) {
    throw fail(409, "Result for this subject and exam already exists");
  }
  const result = await Result.create({ student, ...data });
  await writeLog(req.user, "Result add", `${record.rollNumber}: ${data.subject} ${data.obtainedMarks}/${data.totalMarks}`);
  res.status(201).json(result);
});

exports.updateResult = wrap(async (req, res) => {
  const result = await Result.findById(requireId(req.params.id, "result ID"));
  if (!result) throw fail(404, "Result not found");
  const record = await assertStudent(req.user, result.student);
  const data = readMarks(req.body);
  const duplicate = await Result.findOne({ student: result.student, subject: data.subject, examName: data.examName });
  if (duplicate && String(duplicate._id) !== String(result._id)) throw fail(409, "Is subject aur exam ka result pehle se hai");
  const before = `${result.obtainedMarks}/${result.totalMarks}`;
  Object.assign(result, data);
  await result.save();
  await writeLog(req.user, "Result edit", `${record.rollNumber}: ${data.subject} ${before} -> ${data.obtainedMarks}/${data.totalMarks}`);
  res.json(result);
});

exports.deleteResult = wrap(async (req, res) => {
  const result = await Result.findByIdAndDelete(requireId(req.params.id, "result ID"));
  if (!result) throw fail(404, "Result not found");
  await writeLog(req.user, "Result delete", `${result.subject} (${result.examName})`);
  res.json({ message: "Result deleted" });
});
