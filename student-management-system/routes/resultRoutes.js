const router = require("express").Router();
const { protect, allow } = require("../middleware/authMiddleware");
const c = require("../controllers/resultController");

router.use(protect, allow("admin", "coadmin", "teacher"));
router.get("/", c.getResults);
router.post("/", c.createResult);
router.put("/:id", c.updateResult);
router.delete("/:id", allow("admin", "coadmin"), c.deleteResult);

module.exports = router;
