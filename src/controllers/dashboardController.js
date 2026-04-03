const DashboardService = require("../services/dashboardService");
const { ok, serverError } = require("../utils/response");

const DashboardController = {
  summary(req, res) {
    try {
      const data = DashboardService.getSummary(req.query);
      return ok(res, data);
    } catch (err) {
      return serverError(res, err.message);
    }
  },

  categories(req, res) {
    try {
      const data = DashboardService.getCategoryBreakdown(req.query);
      return ok(res, data);
    } catch (err) {
      return serverError(res, err.message);
    }
  },

  trends(req, res) {
    try {
      const data = DashboardService.getMonthlyTrends(req.query);
      return ok(res, data);
    } catch (err) {
      return serverError(res, err.message);
    }
  },

  recentActivity(req, res) {
    try {
      const data = DashboardService.getRecentActivity(req.query.limit);
      return ok(res, data);
    } catch (err) {
      return serverError(res, err.message);
    }
  },
};

module.exports = DashboardController;
