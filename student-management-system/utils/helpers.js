const crypto = require("crypto");
const mongoose = require("mongoose");

// async controller ke errors central error handler tak pohnchane ke liye
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

// Request ki value ko hamesha string banao (object injection se bachao)
const str = (value, max = 200) => (typeof value === "string" || typeof value === "number" ? String(value).trim().slice(0, max) : "");

function requireId(value, label = "ID") {
  if (typeof value !== "string" || !mongoose.isValidObjectId(value)) throw fail(400, `Invalid ${label}`);
  return value;
}

const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(new Date(`${v}T12:00:00`).getTime());

const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 120;

// Password ke rules
function checkPassword(password) {
  if (typeof password !== "string" || password.length < 8) return "Password kam az kam 8 characters ka ho";
  if (password.length > 72) return "Password 72 characters se chhota ho";
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return "Password mein letters aur number dono hon";
  return null;
}

// Admin ke liye random temporary password (0/O, 1/l jaise confusing characters nahi)
function tempPassword(length = 10) {
  const letters = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ";
  const digits = "23456789";
  const all = letters + digits;
  const chars = [letters[crypto.randomInt(letters.length)], digits[crypto.randomInt(digits.length)]];
  while (chars.length < length) chars.push(all[crypto.randomInt(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

module.exports = { wrap, fail, str, requireId, isDate, isEmail, checkPassword, tempPassword };
