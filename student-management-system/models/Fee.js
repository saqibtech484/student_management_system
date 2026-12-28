const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema({
  amount: { type: Number, required: true },
  date: { type: Date, default: Date.now },
  receivedBy: { type: String, default: "" },
  note: { type: String, default: "" }
});

const feeSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
  month: { type: String, required: true, trim: true },
  totalAmount: { type: Number, required: true, min: 0 },
  paidAmount: { type: Number, required: true, min: 0, default: 0 },
  dueDate: { type: Date },
  notes: { type: String, default: "" },
  payments: { type: [paymentSchema], default: [] }
}, { timestamps: true });

module.exports = mongoose.model("Fee", feeSchema);
