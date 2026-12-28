const router = require("express").Router();
const { protect, allow } = require("../middleware/authMiddleware");
const c = require("../controllers/attendanceController");

router.use(protect, allow("admin", "coadmin", "teacher"));
router.get("/", c.getAttendance);
router.get("/report", c.getReport);
router.post("/", c.saveAttendance);

module.exports = router;
