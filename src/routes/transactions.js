const router = require("express").Router();
const TransactionController = require("../controllers/transactionController");
const { authenticate, authorize } = require("../middleware/auth");
const { validate, createTransactionRules, updateTransactionRules } = require("../middleware/validate");

router.use(authenticate);

// GET  /api/transactions          – viewer, analyst, admin: list with filters + pagination
router.get(
  "/",
  authorize("viewer", "analyst", "admin"),
  TransactionController.list
);

// GET  /api/transactions/:id      – viewer, analyst, admin
router.get(
  "/:id",
  authorize("viewer", "analyst", "admin"),
  TransactionController.getOne
);

// POST /api/transactions          – analyst, admin only
router.post(
  "/",
  authorize("analyst", "admin"),
  validate(createTransactionRules),
  TransactionController.create
);

// PATCH /api/transactions/:id     – analyst, admin only
router.patch(
  "/:id",
  authorize("analyst", "admin"),
  validate(updateTransactionRules),
  TransactionController.update
);

// DELETE /api/transactions/:id    – admin only (soft delete)
router.delete(
  "/:id",
  authorize("admin"),
  TransactionController.remove
);

module.exports = router;
