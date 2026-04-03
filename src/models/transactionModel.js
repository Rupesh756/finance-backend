const db = require("./database");
const { v4: uuidv4 } = require("uuid");

const TransactionModel = {
  create({ user_id, amount, type, category, date, notes }) {
    const id = uuidv4();
    db.prepare(`
      INSERT INTO transactions (id, user_id, amount, type, category, date, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, user_id, amount, type, category, date, notes || null);
    return this.findById(id);
  },

  findById(id) {
    return db
      .prepare(
        "SELECT * FROM transactions WHERE id = ? AND deleted_at IS NULL"
      )
      .get(id);
  },

  /**
   * Filtered listing with pagination.
   * Filters: type, category, date_from, date_to, search (notes/category)
   */
  findAll({ page = 1, limit = 20, type, category, date_from, date_to, search } = {}) {
    const conditions = ["deleted_at IS NULL"];
    const params = [];

    if (type) { conditions.push("type = ?"); params.push(type); }
    if (category) { conditions.push("category = ?"); params.push(category); }
    if (date_from) { conditions.push("date >= ?"); params.push(date_from); }
    if (date_to) { conditions.push("date <= ?"); params.push(date_to); }
    if (search) {
      conditions.push("(LOWER(notes) LIKE ? OR LOWER(category) LIKE ?)");
      params.push(`%${search.toLowerCase()}%`, `%${search.toLowerCase()}%`);
    }

    const where = conditions.length ? "WHERE " + conditions.join(" AND ") : "";
    const offset = (page - 1) * limit;

    const rows = db
      .prepare(`SELECT * FROM transactions ${where} ORDER BY date DESC, created_at DESC LIMIT ? OFFSET ?`)
      .all(...params, limit, offset);

    const total = db
      .prepare(`SELECT COUNT(*) as count FROM transactions ${where}`)
      .get(...params).count;

    return { rows, total, page, limit };
  },

  update(id, fields) {
    const allowed = ["amount", "type", "category", "date", "notes"];
    const updates = Object.entries(fields).filter(([k]) => allowed.includes(k));
    if (!updates.length) return this.findById(id);

    const setClause = updates.map(([k]) => `${k} = ?`).join(", ");
    const values = updates.map(([, v]) => v);
    db.prepare(
      `UPDATE transactions SET ${setClause}, updated_at = datetime('now') WHERE id = ? AND deleted_at IS NULL`
    ).run(...values, id);
    return this.findById(id);
  },

  /** Soft delete */
  softDelete(id) {
    return db
      .prepare("UPDATE transactions SET deleted_at = datetime('now') WHERE id = ? AND deleted_at IS NULL")
      .run(id);
  },

  // ─── Dashboard aggregation queries ───────────────────────────────────────────

  getSummary({ date_from, date_to } = {}) {
    const conditions = ["deleted_at IS NULL"];
    const params = [];
    if (date_from) { conditions.push("date >= ?"); params.push(date_from); }
    if (date_to)   { conditions.push("date <= ?"); params.push(date_to); }
    const where = "WHERE " + conditions.join(" AND ");

    const totals = db.prepare(`
      SELECT
        SUM(CASE WHEN type='income'  THEN amount ELSE 0 END) AS total_income,
        SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS total_expenses,
        COUNT(*) AS total_records
      FROM transactions ${where}
    `).get(...params);

    return {
      total_income:   totals.total_income   || 0,
      total_expenses: totals.total_expenses || 0,
      net_balance:    (totals.total_income || 0) - (totals.total_expenses || 0),
      total_records:  totals.total_records  || 0,
    };
  },

  getCategoryTotals({ type, date_from, date_to } = {}) {
    const conditions = ["deleted_at IS NULL"];
    const params = [];
    if (type)      { conditions.push("type = ?");  params.push(type); }
    if (date_from) { conditions.push("date >= ?"); params.push(date_from); }
    if (date_to)   { conditions.push("date <= ?"); params.push(date_to); }
    const where = "WHERE " + conditions.join(" AND ");

    return db.prepare(`
      SELECT category, type, SUM(amount) AS total, COUNT(*) AS count
      FROM transactions ${where}
      GROUP BY category, type
      ORDER BY total DESC
    `).all(...params);
  },

  getMonthlyTrends({ year } = {}) {
    const currentYear = year || new Date().getFullYear();
    return db.prepare(`
      SELECT
        strftime('%Y-%m', date) AS month,
        SUM(CASE WHEN type='income'  THEN amount ELSE 0 END) AS income,
        SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS expenses,
        COUNT(*) AS count
      FROM transactions
      WHERE deleted_at IS NULL AND strftime('%Y', date) = ?
      GROUP BY month
      ORDER BY month ASC
    `).all(String(currentYear));
  },

  getRecentActivity(limit = 10) {
    return db.prepare(`
      SELECT t.*, u.name as user_name
      FROM transactions t
      LEFT JOIN users u ON t.user_id = u.id
      WHERE t.deleted_at IS NULL
      ORDER BY t.created_at DESC
      LIMIT ?
    `).all(limit);
  },
};

module.exports = TransactionModel;
