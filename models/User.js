const mongoose = require("mongoose");

const ROLES = ["admin", "coadmin", "teacher", "student", "staff"];

// Tamam login accounts isi model mein hain; role se portal decide hota hai
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ROLES, required: true },
  active: { type: Boolean, default: true },
  email: { type: String, trim: true, lowercase: true }, // login isi se hota hai
  emailVerified: { type: Boolean, default: false },
  student: { type: mongoose.Schema.Types.ObjectId, ref: "Student" }, // sirf student accounts
  classes: { type: [String], default: [] }, // sirf teacher accounts
  tokenVersion: { type: Number, default: 0 }, // barhane se purane login khatam
  failedLogins: { type: Number, default: 0 },
  lockUntil: { type: Date },
  lastLogin: { type: Date },
  otp: {
    hash: String,
    purpose: String,
    email: String,
    attempts: Number,
    sentAt: Date,
    expiresAt: Date,
  },
}, { timestamps: true });

// Har email sirf aik account ki; aur main admin sirf aik
userSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: "string" } } });
userSchema.index({ role: 1 }, { unique: true, partialFilterExpression: { role: "admin" } });

const User = mongoose.model("User", userSchema);
User.ROLES = ROLES;

module.exports = User;
