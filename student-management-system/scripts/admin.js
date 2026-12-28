// Main admin banane ya us ka password reset karne ke liye:  npm run admin
// Sirf wahi chala sakta hai jis ke paas server / computer ki access hai.
const readline = require("readline");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const migrateOldAdmins = require("../utils/migrate");
const { checkPassword, isEmail } = require("../utils/helpers");

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
// Lines queue karte hain taake pipe se input dene par bhi chale
const lines = [];
const waiting = [];
rl.on("line", (line) => (waiting.length ? waiting.shift()(line) : lines.push(line)));
const ask = (question) => {
  process.stdout.write(question);
  return new Promise((resolve) => (lines.length ? resolve(lines.shift()) : waiting.push(resolve)));
};

async function askEmail() {
  for (;;) {
    const email = (await ask("Email: ")).trim().toLowerCase();
    if (isEmail(email) && !(await User.exists({ email }))) return email;
    console.log("Sahi email likhein jo kisi aur account mein na ho.");
  }
}

async function askPassword() {
  for (;;) {
    const password = await ask("Naya password (kam az kam 8, letters + number): ");
    const problem = checkPassword(password);
    if (!problem) return password;
    console.log(problem);
  }
}

async function main() {
  await connectDB();
  await migrateOldAdmins();
  const admin = await User.findOne({ role: "admin" });

  if (admin) {
    console.log(`Main admin mojood hai. Email: ${admin.email || "(set nahi)"}`);
    if (!admin.email) {
      admin.email = await askEmail();
      await admin.save();
      console.log("Email set ho gayi. Ab is email se login karein.");
    }
    const answer = (await ask("Password reset karna hai? (yes/no): ")).trim().toLowerCase();
    if (answer !== "yes") return;
    admin.password = await bcrypt.hash(await askPassword(), 10);
    admin.tokenVersion += 1;
    admin.failedLogins = 0;
    admin.lockUntil = undefined;
    admin.active = true;
    await admin.save();
    console.log("Password reset ho gaya.");
    return;
  }

  console.log("Pehla (main) admin banate hain.");
  const name = (await ask("Naam: ")).trim();
  if (!name) throw new Error("Naam zaroori hai");
  const email = await askEmail();
  const password = await bcrypt.hash(await askPassword(), 10);
  await User.create({ name, email, password, role: "admin" });
  console.log("Admin ban gaya. Ab website par sign in karein.");
}

main()
  .catch((error) => { console.error("Error:", error.message); process.exitCode = 1; })
  .finally(async () => { rl.close(); await mongoose.disconnect(); });
