const router = require("express").Router();
const { protect, allow } = require("../middleware/authMiddleware");
const c = require("../controllers/portalController");

router.get("/me", protect, allow("student"), c.getMyData);

module.exports = router;
