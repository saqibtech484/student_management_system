const router = require("express").Router();
const { protect, allow } = require("../middleware/authMiddleware");
const c = require("../controllers/accountController");

router.use(protect, allow("admin", "coadmin"));
router.get("/", c.list);
router.post("/", c.create);
router.post("/students/bulk", c.createStudentAccounts);
router.put("/:id", c.update);
router.post("/:id/reset-password", c.resetPassword);
router.delete("/:id", c.remove);

module.exports = router;
