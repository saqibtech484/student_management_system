const router = require("express").Router();
const { protect, allow } = require("../middleware/authMiddleware");
const c = require("../controllers/studentController");

const managers = allow("admin", "coadmin");

router.use(protect);
router.get("/", allow("admin", "coadmin", "teacher", "staff"), c.getStudents);
router.get("/classes", managers, c.getClasses);
router.post("/", managers, c.createStudent);
router.put("/:id", managers, c.updateStudent);
router.delete("/:id", managers, c.deleteStudent);

module.exports = router;
