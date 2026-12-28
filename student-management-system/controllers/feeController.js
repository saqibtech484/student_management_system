const Fee = require("../models/Fee");
const Student = require("../models/Student");
const writeLog = require("../utils/log");
const { wrap, fail, str, requireId, isDate } = require("../utils/helpers");

const STUDENT_FIELDS = "name rollNumber className";

function readFee(body) {
  const month = str(body.month, 60);
  const totalAmount = Number(body.totalAmount);
  const paidAmount = Number(body.paidAmount || 0);
  const dueDate = str(body.dueDate).slice(0, 10);
  if (!month) throw fail(400, "Month / term zaroori hai");
  if (!(totalAmount >= 0) || !(paidAmount >= 0)) throw fail(400, "Amount sahi likhein");
  if (paidAmount > totalAmount) throw fail(400, "Paid amount cannot exceed total amount");
  if (dueDate && !isDate(dueDate)) throw fail(400, "Due date sahi nahi hai");
  return { month, totalAmount, paidAmount, dueDate: dueDate || null, notes: str(body.notes, 300) };
}

exports.getFees = wrap(async (req, res) => {
  res.json(await Fee.find().populate("student", STUDENT_FIELDS).sort({ createdAt: -1 }));
});

exports.createFee = wrap(async (req, res) => {
  const student = requireId(req.body.student, "student");
  const data = readFee(req.body);
  const record = await Student.findById(student);
  if (!record) throw fail(404, "Student nahi mila");
  if (await Fee.exists({ student, month: data.month })) throw fail(409, "Fee record for this month already exists");
  const payments = data.paidAmount > 0 ? [{ amount: data.paidAmount, receivedBy: req.user.name }] : [];
  const fee = await Fee.create({ student, ...data, payments });
  await writeLog(req.user, "Fee record add", `${record.rollNumber}: ${data.month}, total ${data.totalAmount}, paid ${data.paidAmount}`);
  res.status(201).json(fee);
});

exports.payFee = wrap(async (req, res) => {
  const amount = Number(req.body.amount);
  const fee = await Fee.findById(requireId(req.params.id, "fee ID"));
  if (!fee) throw fail(404, "Fee record not found");
  if (!(amount > 0) || amount > fee.totalAmount - fee.paidAmount) throw fail(400, "Enter a valid amount (not more than remaining)");
  // paidAmount condition: do log aik saath payment karein to double entry na ho
  const updated = await Fee.findOneAndUpdate(
    { _id: fee._id, paidAmount: fee.paidAmount },
    { $inc: { paidAmount: amount }, $push: { payments: { amount, receivedBy: req.user.name, date: new Date() } } },
    { new: true }
  );
  if (!updated) throw fail(409, "Record abhi badla hai, page refresh karke dobara try karein");
  await writeLog(req.user, "Fee payment", `${fee.month}: Rs. ${amount}`);
  res.json(updated);
});

exports.updateFee = wrap(async (req, res) => {
  const fee = await Fee.findById(requireId(req.params.id, "fee ID"));
  if (!fee) throw fail(404, "Fee record not found");
  const data = readFee(req.body);
  if (data.month !== fee.month && (await Fee.exists({ student: fee.student, month: data.month }))) {
    throw fail(409, "Fee record for this month already exists");
  }
  const difference = data.paidAmount - fee.paidAmount;
  if (difference) fee.payments.push({ amount: difference, receivedBy: req.user.name, note: "Correction" });
  const before = `total ${fee.totalAmount}, paid ${fee.paidAmount}`;
  Object.assign(fee, data);
  await fee.save();
  await writeLog(req.user, "Fee edit", `${fee.month}: ${before} -> total ${data.totalAmount}, paid ${data.paidAmount}`);
  res.json(fee);
});

exports.deleteFee = wrap(async (req, res) => {
  const fee = await Fee.findByIdAndDelete(requireId(req.params.id, "fee ID"));
  if (!fee) throw fail(404, "Fee record not found");
  await writeLog(req.user, "Fee delete", `${fee.month}: total ${fee.totalAmount}, paid ${fee.paidAmount}`);
  res.json({ message: "Fee record deleted" });
});
