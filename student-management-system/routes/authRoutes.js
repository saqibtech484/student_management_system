const router = require("express").Router();
const c = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const { rateLimit } = require("../middleware/security");

const byEmail = (req) => String(req.body.email || "").trim().toLowerCase();

router.get("/setup-status", c.setupStatus);
router.post("/setup", rateLimit({ max: 10, minutes: 15 }), c.setupAdmin);

router.post("/login",
  rateLimit({ max: 200, minutes: 15 }),
  rateLimit({ max: 10, minutes: 15, key: byEmail }),
  c.login);
router.post("/forgot", rateLimit({ max: 30, minutes: 15 }), rateLimit({ max: 3, minutes: 15, key: byEmail }), c.forgotPassword);
router.post("/reset", rateLimit({ max: 50, minutes: 15 }), rateLimit({ max: 10, minutes: 15, key: byEmail }), c.resetPassword);

// >>> SELF-REGISTRATION
// router.post("/register", rateLimit({ max: 10, minutes: 60 }), c.register);
// <<< SELF-REGISTRATION

router.use(protect);
router.get("/me", c.me);
const perUser = rateLimit({ max: 20, minutes: 15, key: (req) => String(req.user._id) });
router.post("/email/request", perUser, c.requestEmailCode);
router.post("/email/verify", perUser, c.verifyEmail);
router.post("/change-password", perUser, c.changePassword);

module.exports = router;
