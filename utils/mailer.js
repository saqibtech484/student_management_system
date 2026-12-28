const { fail } = require("./helpers");
const { EXPIRY_MINUTES } = require("./otp");

const configured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

// Code email karta hai. SMTP set na ho (development) to code server terminal par print hota hai.
async function sendCode(to, code, subject) {
  if (!configured()) {
    if (process.env.NODE_ENV === "production") throw fail(503, "Email service set nahi hai");
    console.log(`\n[EMAIL SETUP NAHI HAI] ${subject} -> ${to} | CODE: ${code}\n`);
    return { devMode: true };
  }
  const nodemailer = require("nodemailer");
  const port = Number(process.env.SMTP_PORT || 465);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  try {
    await transport.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to,
      subject,
      text: `Aap ka code: ${code}\nYeh ${EXPIRY_MINUTES} minute tak valid hai.\nAgar aap ne request nahi ki to is email ko ignore karein.`,
    });
  } catch (error) {
    console.error("SMTP error:", error.message);
    throw fail(502, "Email nahi bheji ja saki. SMTP settings check karein.");
  }
  return { devMode: false };
}

module.exports = { sendCode };
