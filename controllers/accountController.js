const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Student = require("../models/Student");
const writeLog = require("../utils/log");
const { wrap, fail, str, requireId, isEmail, checkPassword, tempPassword } = require("../utils/helpers");

// Kaun kis ke accounts manage kar sakta hai. Co-admin sirf admin banata hai.
const MANAGES = {
  admin: ["coadmin", "teacher", "student", "staff"],
  coadmin: ["teacher", "student", "staff"],
};
const canManage = (actor, role) => (MANAGES[actor.role] || []).includes(role);

const view = (u) => ({
  _id: u._id, name: u.name, role: u.role, active: u.active,
  email: u.email || "", emailVerified: u.emailVerified, classes: u.classes,
  student: u.student, lastLogin: u.lastLogin,
});

const cleanClasses = (value) => (Array.isArray(value) ? [...new Set(value.map((c) => str(c, 80)).filter(Boolean))] : []);

// Password diya ho to check karo, warna random bana do
function pickPassword(value) {
  if (!value) return tempPassword();
  const problem = checkPassword(value);
  if (problem) throw fail(400, problem);
  return value;
}

async function findManaged(req) {
  const user = await User.findById(requireId(req.params.id));
  if (!user) throw fail(404, "Account nahi mila");
  if (!canManage(req.user, user.role)) throw fail(403, "Aap is account ko manage nahi kar sakte");
  return user;
}

exports.list = wrap(async (req, res) => {
  const users = await User.find({ role: { $in: MANAGES[req.user.role] } }).sort({ createdAt: -1 });
  res.json(users.map(view));
});

// Email sahi ho aur kisi aur account mein na ho
async function freeEmail(value, userId) {
  const email = str(value).toLowerCase();
  if (!isEmail(email)) throw fail(400, "Sahi email zaroori hai");
  const other = await User.findOne({ email });
  if (other && String(other._id) !== String(userId)) throw fail(409, "Yeh email kisi aur account mein istemal ho rahi hai");
  return email;
}

exports.create = wrap(async (req, res) => {
  const role = str(req.body.role);
  if (!canManage(req.user, role)) throw fail(403, "Aap yeh account nahi bana sakte");
  const data = { role };
  let record;

  if (role === "student") {
    record = await Student.findById(requireId(req.body.studentId, "student"));
    if (!record) throw fail(404, "Student nahi mila");
    if (await User.exists({ student: record._id })) throw fail(409, "Is student ka account pehle se hai");
    data.student = record._id;
    data.name = record.name;
    const given = str(req.body.email) || record.email;
    if (!given) throw fail(400, "Is student ki email nahi hai. Pehle email add karein.");
    data.email = await freeEmail(given);
  } else {
    data.name = str(req.body.name, 80);
    if (!data.name) throw fail(400, "Name zaroori hai");
    data.email = await freeEmail(req.body.email);
    if (role === "teacher") data.classes = cleanClasses(req.body.classes);
  }

  const password = pickPassword(req.body.password);
  data.password = await bcrypt.hash(password, 10);
  const user = await User.create(data);
  if (record && record.email !== user.email) await Student.findByIdAndUpdate(record._id, { email: user.email });
  await writeLog(req.user, "Account banaya", `${role}: ${user.email}`);
  res.status(201).json({ user: view(user), password }); // password sirf aik dafa dikhaya jata hai
});

// Jin students ka login nahi hai un sab ka aik saath banao
exports.createStudentAccounts = wrap(async (req, res) => {
  const [students, users] = await Promise.all([
    Student.find({ status: "Active" }).sort({ rollNumber: 1 }),
    User.find().select("email student"),
  ]);
  const haveAccount = new Set(users.filter((u) => u.student).map((u) => String(u.student)));
  const usedEmails = new Set(users.map((u) => u.email));
  const created = [];
  const skipped = [];
  for (const s of students) {
    if (haveAccount.has(String(s._id))) continue;
    const email = String(s.email || "").trim().toLowerCase();
    const reason = !email ? "email nahi" : !isEmail(email) ? "email ghalat" : usedEmails.has(email) ? "email dusre account mein" : null;
    if (reason) { skipped.push({ name: s.name, rollNumber: s.rollNumber, reason }); continue; }
    const password = tempPassword();
    await User.create({ role: "student", name: s.name, email, student: s._id, password: await bcrypt.hash(password, 10) });
    usedEmails.add(email);
    created.push({ name: s.name, rollNumber: s.rollNumber, className: s.className, email, password });
  }
  if (created.length) await writeLog(req.user, "Student accounts banaye", `${created.length} accounts`);
  res.status(201).json({ created, skipped });
});

exports.update = wrap(async (req, res) => {
  const user = await findManaged(req);
  const changes = [];
  if (req.body.name !== undefined && user.role !== "student") {
    const name = str(req.body.name, 80);
    if (!name) throw fail(400, "Name zaroori hai");
    user.name = name;
    changes.push("name");
  }
  if (req.body.classes !== undefined && user.role === "teacher") {
    user.classes = cleanClasses(req.body.classes);
    changes.push("classes");
  }
  if (typeof req.body.active === "boolean") {
    user.active = req.body.active;
    if (!user.active) user.tokenVersion += 1;
    changes.push(user.active ? "active" : "band");
  }
  // Admin login email badal / add kar sakta hai; user ko dobara verify karni hogi
  if (req.body.email !== undefined && str(req.body.email).toLowerCase() !== (user.email || "")) {
    user.email = await freeEmail(req.body.email, user._id);
    user.emailVerified = false;
    user.otp = undefined;
    changes.push("email");
  }
  await user.save();
  if (user.student && changes.includes("email")) await Student.findByIdAndUpdate(user.student, { email: user.email });
  await writeLog(req.user, "Account update", `${user.email || user.name}: ${changes.join(", ")}`);
  res.json(view(user));
});

exports.resetPassword = wrap(async (req, res) => {
  const user = await findManaged(req);
  const password = pickPassword(req.body.password);
  user.password = await bcrypt.hash(password, 10);
  user.tokenVersion += 1;
  user.failedLogins = 0;
  user.lockUntil = undefined;
  user.otp = undefined;
  await user.save();
  await writeLog(req.user, "Password reset", user.email || user.name);
  res.json({ user: view(user), password });
});

exports.remove = wrap(async (req, res) => {
  const user = await findManaged(req);
  await User.findByIdAndDelete(user._id);
  await writeLog(req.user, "Account delete", `${user.role}: ${user.email || user.name}`);
  res.json({ message: "Account delete ho gaya" });
});
