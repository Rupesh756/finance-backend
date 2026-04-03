const router = require("express").Router();
const DashboardController = require("../controllers/dashboardController");
const { authenticate, authorize } = require("../middleware/auth");

router.use(authenticate);

// All dashboard endpoints: analyst + admin can access full data; viewer gets summary only

// GET /api/dashboard/summary        – all roles
router.get(
  "/summary",
  authorize("viewer", "analyst", "admin"),
  DashboardController.summary
);

// GET /api/dashboard/categories     – analyst, admin
router.get(
  "/categories",
  authorize("analyst", "admin"),
  DashboardController.categories
);

// GET /api/dashboard/trends         – analyst, admin
router.get(
  "/trends",
  authorize("analyst", "admin"),
  DashboardController.trends
);

// GET /api/dashboard/recent         – analyst, admin
router.get(
  "/recent",
  authorize("analyst", "admin"),
  DashboardController.recentActivity
);

module.exports = router;
