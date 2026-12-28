const Log = require("../models/Log");

// Kis ne kya kiya. Log fail ho to asal kaam na ruke.
async function writeLog(user, action, details = "") {
  try {
    await Log.create({ actor: user._id, actorName: user.name, role: user.role, action, details });
  } catch (error) {
    console.error("Log save nahi hua:", error.message);
  }
}

module.exports = writeLog;
