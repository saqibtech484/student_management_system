const router = require("express").Router();
const { protect, allow } = require("../middleware/authMiddleware");
const c = require("../controllers/dashboardController");

router.get("/", protect, allow("admin", "coadmin"), c.getSummary);

module.exports = router;
