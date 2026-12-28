const Admin = require("../models/Admin");
const Student = require("../models/Student");
const User = require("../models/User");
const { isEmail } = require("./helpers");

// Pichle version (username wala login) ke accounts ko email login ke liye tayyar karta hai
async function prepareUsers() {
  await User.init().catch(() => {}); // index ki ghalti neeche theek hoti hai

  const rank = (u) => (u.role === "admin" ? 3 : u.role === "coadmin" ? 2 : 0) + (u.emailVerified ? 1 : 0);
  const users = await User.find().sort({ createdAt: 1 });
  users.sort((a, b) => rank(b) - rank(a)); // email takrao mein bara role / verified pehle
  const taken = new Set();

  for (const user of users) {
    const before = user.email;
    let email = String(user.email || "").toLowerCase();
    if (!email && user.student) {
      const student = await Student.findById(user.student);
      email = String(student?.email || "").trim().toLowerCase();
    }
    if (!isEmail(email) || taken.has(email)) email = undefined;
    else taken.add(email);

    if (before !== email) {
      if (before && !email) console.log(`${user.name}: email (${before}) kisi aur account mein hai, is account se hata di.`);
      user.email = email;
      if (!email) user.emailVerified = false;
      await user.save();
    }
  }
  // purana "username" index hatata hai aur email index banata hai
  await User.syncIndexes();
}

// Sab se purane version ke admin accounts naye User model mein le aata hai.
// Sab se purana admin = main admin, baqi co-admin. Email aur password wahi rehte hain.
async function migrateOldAdmins() {
  await prepareUsers();
  if (await User.exists({ role: "admin" })) return 0;
  const old = await Admin.find().sort({ createdAt: 1 });
  let count = 0;
  for (const admin of old) {
    const email = admin.email.toLowerCase();
    if (await User.exists({ email })) continue;
    await User.create({
      _id: admin._id,
      name: admin.name,
      email,
      password: admin.password,
      role: count === 0 ? "admin" : "coadmin",
    });
    count += 1;
  }
  if (count) console.log(`${count} purana admin account naye system mein shift ho gaya. Login: purani email + purana password.`);
  return count;
}

module.exports = migrateOldAdmins;
