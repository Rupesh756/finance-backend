const TransactionModel = require("../models/transactionModel");

const DashboardService = {
  /**
   * Overview: total income, expenses, net balance, record count.
   * Optional filters: date_from, date_to
   */
  getSummary(query = {}) {
    return TransactionModel.getSummary(query);
  },

  /**
   * Category-wise breakdown of totals.
   * Optional filters: type, date_from, date_to
   */
  getCategoryBreakdown(query = {}) {
    const rows = TransactionModel.getCategoryTotals(query);
    // Group into { income: [...], expense: [...] }
    return rows.reduce(
      (acc, row) => {
        const key = row.type === "income" ? "income" : "expense";
        acc[key].push({ category: row.category, total: row.total, count: row.count });
        return acc;
      },
      { income: [], expense: [] }
    );
  },

  /**
   * Monthly income vs expense trend for a given year.
   */
  getMonthlyTrends(query = {}) {
    return TransactionModel.getMonthlyTrends(query);
  },

  /**
   * Most recent N transactions across all users.
   */
  getRecentActivity(limit = 10) {
    const n = Math.min(50, Math.max(1, parseInt(limit) || 10));
    return TransactionModel.getRecentActivity(n);
  },
};

module.exports = DashboardService;
