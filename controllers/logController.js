const Log = require("../models/Log");
const { wrap } = require("../utils/helpers");

exports.getLogs = wrap(async (req, res) => {
  res.json(await Log.find().sort({ createdAt: -1 }).limit(300));
});
