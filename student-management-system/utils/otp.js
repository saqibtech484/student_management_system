const crypto = require("crypto");

const EXPIRY_MINUTES = 10;
const MAX_ATTEMPTS = 5;
const RESEND_SECONDS = 60;

const hashCode = (code) => crypto.createHmac("sha256", process.env.JWT_SECRET).update(String(code)).digest("hex");

// 6 digit code banata hai; database mein sirf hash save hota hai
function createCode(purpose, email) {
  const code = String(crypto.randomInt(100000, 1000000));
  const record = { hash: hashCode(code), purpose, email, attempts: 0, sentAt: new Date(), expiresAt: new Date(Date.now() + EXPIRY_MINUTES * 60000) };
  return { code, record };
}

const sentRecently = (otp) => Boolean(otp?.sentAt) && Date.now() - new Date(otp.sentAt).getTime() < RESEND_SECONDS * 1000;

// true = code sahi hai. Ghalat koshish gini jati hai.
async function checkCode(user, purpose, code) {
  const otp = user.otp;
  if (!otp?.hash || otp.purpose !== purpose) return false;
  if (new Date(otp.expiresAt).getTime() < Date.now() || otp.attempts >= MAX_ATTEMPTS) return false;
  if (otp.hash !== hashCode(code)) {
    user.otp.attempts += 1;
    await user.save();
    return false;
  }
  return true;
}

module.exports = { createCode, checkCode, sentRecently, EXPIRY_MINUTES };
