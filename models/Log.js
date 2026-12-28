const mongoose = require("mongoose");

const logSchema = new mongoose.Schema({
  actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  actorName: String,
  role: String,
  action: { type: String, required: true },
  details: { type: String, default: "" }
}, { timestamps: true });

module.exports = mongoose.model("Log", logSchema);
