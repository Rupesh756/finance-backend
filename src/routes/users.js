const router = require("express").Router();
const UserController = require("../controllers/userController");
const { authenticate, authorize } = require("../middleware/auth");
const { validate, updateUserRules } = require("../middleware/validate");

// All user management routes require authentication
router.use(authenticate);

// GET  /api/users          – admin only: list all users
router.get("/", authorize("admin"), UserController.list);

// GET  /api/users/:id      – admin only: get single user
router.get("/:id", authorize("admin"), UserController.getOne);

// PATCH /api/users/:id     – admin only: update role / status / name
router.patch("/:id", authorize("admin"), validate(updateUserRules), UserController.update);

// DELETE /api/users/:id    – admin only: permanently remove user
router.delete("/:id", authorize("admin"), UserController.remove);

module.exports = router;
