const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Student = require("../models/Student");
const writeLog = require("../utils/log");
const { sendCode } = require("../utils/mailer");
const { createCode, checkCode, sentRecently } = require("../utils/otp");
const { wrap, fail, str, isEmail, checkPassword } = require("../utils/helpers");

const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

const makeToken = (user) =>
  jwt.sign({ id: String(user._id), tv: user.tokenVersion }, process.env.JWT_SECRET, { expiresIn: process.env.SESSION_HOURS ? `${Number(process.env.SESSION_HOURS)}h` : "12h" });

// Frontend ko sirf ye fields jati hain (password / code kabhi nahi)
const profile = (u) => ({ id: u._id, name: u.name, email: u.email || "", role: u.role, emailVerified: u.emailVerified, classes: u.classes });

const readEmail = (value) => str(value).toLowerCase();
const findByEmail = (email) => (email ? User.findOne({ email }) : null);

// Setup code sirf online (ya dusre computer se) zaroori hai
function needsSetupKey(req) {
  const local = ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.ip) && !req.headers["x-forwarded-for"];
  return process.env.NODE_ENV === "production" || !local;
}
const sameText = (a, b) => {
  const hash = (v) => crypto.createHash("sha256").update(v).digest();
  return crypto.timingSafeEqual(hash(a), hash(b));
};

// Website poochti hai: kya pehla admin banana baqi hai?
exports.setupStatus = wrap(async (req, res) => {
  const needsSetup = !(await User.exists({ role: "admin" }));
  res.json({ needsSetup, needsKey: needsSetup && needsSetupKey(req) });
});

// Pehla (main) admin account. Aik dafa ban jaye to yeh raasta band.
exports.setupAdmin = wrap(async (req, res) => {
  if (await User.exists({ role: "admin" })) throw fail(403, "Admin account pehle se ban chuka hai");
  if (needsSetupKey(req)) {
    const key = process.env.SETUP_KEY || "";
    if (!key) throw fail(403, "Server ki .env mein SETUP_KEY set karein, ya server par 'npm run admin' chalayein");
    if (!sameText(str(req.body.setupKey), key)) throw fail(403, "Setup code ghalat hai");
  }
  const name = str(req.body.name, 80);
  const email = readEmail(req.body.email);
  if (!name) throw fail(400, "Name zaroori hai");
  if (!isEmail(email)) throw fail(400, "Sahi email likhein");
  const problem = checkPassword(req.body.password);
  if (problem) throw fail(400, problem);
  if (await User.exists({ email })) throw fail(409, "Yeh email pehle se istemal mein hai");

  // unique index ki wajah se do admin aik saath bhi nahi ban sakte
  const user = await User.create({ name, email, role: "admin", password: await bcrypt.hash(req.body.password, 10) });
  await writeLog(user, "Pehla admin account banaya");
  res.status(201).json({ token: makeToken(user), user: profile(user) });
});

exports.login = wrap(async (req, res) => {
  const email = readEmail(req.body.email);
  const password = typeof req.body.password === "string" ? req.body.password : "";
  const user = await findByEmail(email);

  if (user?.lockUntil && user.lockUntil > new Date()) {
    throw fail(429, "Ghalat password bar bar dalne se account kuch der ke liye lock hai");
  }
  const ok = user && (await bcrypt.compare(password, user.password));
  if (!ok) {
    if (user) {
      user.failedLogins += 1;
      if (user.failedLogins >= MAX_FAILED) {
        user.lockUntil = new Date(Date.now() + LOCK_MINUTES * 60000);
        user.failedLogins = 0;
      }
      await user.save();
    }
    throw fail(401, "Email ya password ghalat hai");
  }
  if (!user.active) throw fail(403, "Yeh account band hai. Admin se rabta karein.");

  user.failedLogins = 0;
  user.lockUntil = undefined;
  user.lastLogin = new Date();
  await user.save();
  res.json({ token: makeToken(user), user: profile(user) });
});

exports.me = wrap(async (req, res) => {
  res.json({ user: profile(req.user) });
});

async function assertEmailFree(email, me) {
  const other = await User.findOne({ email });
  if (other && String(other._id) !== String(me._id)) throw fail(409, "Yeh email kisi aur account mein hai");
}

// Email verify (ya nayi email): us par code jata hai
exports.requestEmailCode = wrap(async (req, res) => {
  const email = str(req.body.email).toLowerCase();
  if (!isEmail(email)) throw fail(400, "Sahi email likhein");
  // Current password zaroori hai, warna khula chhora hua computer se email badli ja sakti hai
  if (!(await bcrypt.compare(String(req.body.password || ""), req.user.password))) throw fail(400, "Current password ghalat hai");
  await assertEmailFree(email, req.user);
  if (sentRecently(req.user.otp)) throw fail(429, "Code abhi bheja gaya hai, 1 minute baad dobara try karein");

  const { code, record } = createCode("email", email);
  const { devMode } = await sendCode(email, code, "Email verification code");
  req.user.otp = record;
  await req.user.save();
  res.json({ message: devMode ? "Email setup nahi hai: code server ke terminal mein print hua hai" : "Code aap ki email par bhej diya gaya hai" });
});

// Step 2: code se email verify
exports.verifyEmail = wrap(async (req, res) => {
  if (!(await checkCode(req.user, "email", str(req.body.code, 10)))) throw fail(400, "Code ghalat ya expire ho chuka hai");
  await assertEmailFree(req.user.otp.email, req.user);
  req.user.email = req.user.otp.email; // ab login isi email se hoga
  req.user.emailVerified = true;
  req.user.otp = undefined;
  await req.user.save();
  // student ke record mein bhi wahi email
  if (req.user.student) await Student.findByIdAndUpdate(req.user.student, { email: req.user.email });
  await writeLog(req.user, "Email verify ki");
  res.json({ message: "Email verify ho gayi", user: profile(req.user) });
});

// Step 3: verify ke baad password change
exports.changePassword = wrap(async (req, res) => {
  const user = req.user;
  if (!user.emailVerified) throw fail(403, "Pehle apni email verify karein");
  const current = String(req.body.currentPassword || "");
  const next = req.body.newPassword;
  if (!(await bcrypt.compare(current, user.password))) throw fail(400, "Current password ghalat hai");
  const problem = checkPassword(next);
  if (problem) throw fail(400, problem);
  if (next === current) throw fail(400, "Naya password purane se alag rakhein");

  user.password = await bcrypt.hash(next, 10);
  user.tokenVersion += 1; // dusri devices se logout
  await user.save();
  await writeLog(user, "Password change kiya");
  res.json({ message: "Password change ho gaya", token: makeToken(user) });
});

// Password bhool gaye: verified email par code
exports.forgotPassword = wrap(async (req, res) => {
  const user = await findByEmail(readEmail(req.body.email));
  if (user && user.active && user.emailVerified && !sentRecently(user.otp)) {
    const { code, record } = createCode("reset", user.email);
    user.otp = record;
    await user.save();
    sendCode(user.email, code, "Password reset code").catch((e) => console.error("Email nahi gayi:", e.message));
  }
  // Jawab hamesha same, taake koi email guess na kar sake
  res.json({ message: "Agar yeh email verify hai to code bhej diya gaya hai. Warna admin se password reset karwayein." });
});

exports.resetPassword = wrap(async (req, res) => {
  const next = req.body.newPassword;
  const problem = checkPassword(next);
  if (problem) throw fail(400, problem);
  const user = await findByEmail(readEmail(req.body.email));
  if (!user || !user.active || !(await checkCode(user, "reset", str(req.body.code, 10)))) throw fail(400, "Code ghalat ya expire ho chuka hai");

  user.password = await bcrypt.hash(next, 10);
  user.tokenVersion += 1;
  user.failedLogins = 0;
  user.lockUntil = undefined;
  user.otp = undefined;
  await user.save();
  await writeLog(user, "Email code se password reset kiya");
  res.json({ message: "Password reset ho gaya. Ab sign in karein." });
});

// ------------------------------------------------------------------------------------------
// SELF-REGISTRATION (abhi BAND hai). Chalu karne ke liye README dekhein.
// Naya account "inactive" banta hai; admin Accounts page se active karega.
// Admin / co-admin role yahan se kabhi nahi ban sakta.
// >>> SELF-REGISTRATION
// exports.register = wrap(async (req, res) => {
//   const role = str(req.body.role);
//   if (!["student", "teacher", "staff"].includes(role)) throw fail(400, "Role sahi nahi hai");
//   const problem = checkPassword(req.body.password);
//   if (problem) throw fail(400, problem);
//
//   const email = readEmail(req.body.email);
//   let name = str(req.body.name, 80);
//   let student;
//   if (!isEmail(email)) throw fail(400, "Sahi email likhein");
//   if (role === "student") {
//     // Student ka record (isi email ke saath) pehle se admin ne banaya hona chahiye
//     const all = await Student.find().select("name email");
//     const record = all.find((s) => (s.email || "").toLowerCase() === email);
//     if (!record || (await User.exists({ student: record._id }))) throw fail(400, "Registration nahi ho sakti. Admin se rabta karein.");
//     student = record._id;
//     name = record.name;
//   }
//   if (!name) throw fail(400, "Name zaroori hai");
//   if (await User.exists({ email })) throw fail(409, "Yeh email pehle se istemal mein hai");
//
//   const user = await User.create({ name, email, role, student, active: false, password: await bcrypt.hash(req.body.password, 10) });
//   await writeLog(user, "Khud account banaya (approval baqi)");
//   res.status(201).json({ message: "Account ban gaya. Admin ke approve karne ke baad sign in kar sakenge." });
// });
// <<< SELF-REGISTRATION
