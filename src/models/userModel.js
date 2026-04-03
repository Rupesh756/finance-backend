const db = require("./database");
const { v4: uuidv4 } = require("uuid");

const UserModel = {
  create({ name, email, password, role = "viewer" }) {
    const id = uuidv4();
    const stmt = db.prepare(`
      INSERT INTO users (id, name, email, password, role)
      VALUES (?, ?, ?, ?, ?)
    `);
    stmt.run(id, name, email, password, role);
    return this.findById(id);
  },

  findById(id) {
    return db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  },

  findByEmail(email) {
    return db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  },

  findAll({ page = 1, limit = 20 } = {}) {
    const offset = (page - 1) * limit;
    const rows = db
      .prepare(
        "SELECT id, name, email, role, status, created_at FROM users LIMIT ? OFFSET ?"
      )
      .all(limit, offset);
    const total = db.prepare("SELECT COUNT(*) as count FROM users").get().count;
    return { rows, total, page, limit };
  },

  update(id, fields) {
    const allowed = ["name", "email", "role", "status"];
    const updates = Object.entries(fields).filter(([k]) => allowed.includes(k));
    if (!updates.length) return this.findById(id);

    const setClause = updates.map(([k]) => `${k} = ?`).join(", ");
    const values = updates.map(([, v]) => v);
    db.prepare(
      `UPDATE users SET ${setClause}, updated_at = datetime('now') WHERE id = ?`
    ).run(...values, id);
    return this.findById(id);
  },

  delete(id) {
    return db.prepare("DELETE FROM users WHERE id = ?").run(id);
  },
};

module.exports = UserModel;
