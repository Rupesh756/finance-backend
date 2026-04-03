const router = require("express").Router();
const AuthController = require("../controllers/authController");
const { authenticate } = require("../middleware/auth");
const { validate, loginRules, createUserRules } = require("../middleware/validate");

// POST /api/auth/register  – public; first admin may be created here or via seed
router.post("/register", validate(createUserRules), AuthController.register);

// POST /api/auth/login
router.post("/login", validate(loginRules), AuthController.login);

// GET  /api/auth/me – returns current user profile
router.get("/me", authenticate, AuthController.me);

module.exports = router;
