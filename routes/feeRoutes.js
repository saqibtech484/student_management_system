const router = require("express").Router();
const { protect, allow } = require("../middleware/authMiddleware");
const c = require("../controllers/feeController");

const managers = allow("admin", "coadmin");

router.use(protect, allow("admin", "coadmin", "staff"));
router.get("/", c.getFees);
router.post("/", c.createFee);
router.patch("/:id/pay", c.payFee);
router.put("/:id", managers, c.updateFee);
router.delete("/:id", managers, c.deleteFee);

module.exports = router;
