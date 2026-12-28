const router = require("express").Router();
const { protect, allow } = require("../middleware/authMiddleware");
const c = require("../controllers/logController");

router.get("/", protect, allow("admin"), c.getLogs);

module.exports = router;
