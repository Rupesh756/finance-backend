/**
 * Seed script – populates the DB with demo users and transactions.
 * Run: npm run seed
 *
 * Credentials after seeding:
 *   admin@finance.dev   / admin123
 *   analyst@finance.dev / analyst123
 *   viewer@finance.dev  / viewer123
 */

const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");
const db = require("../models/database");

const SALT_ROUNDS = 10;

async function seed() {
  console.log("🌱  Seeding database...\n");

  // ── Users ──────────────────────────────────────────────────────────────────
  const users = [
    { name: "Alice Admin",   email: "admin@finance.dev",   password: "admin123",   role: "admin"   },
    { name: "Alan Analyst",  email: "analyst@finance.dev", password: "analyst123", role: "analyst" },
    { name: "Vera Viewer",   email: "viewer@finance.dev",  password: "viewer123",  role: "viewer"  },
  ];

  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (id, name, email, password, role)
    VALUES (?, ?, ?, ?, ?)
  `);

  const userIds = {};
  for (const u of users) {
    const id   = uuidv4();
    const hash = await bcrypt.hash(u.password, SALT_ROUNDS);
    insertUser.run(id, u.name, u.email, hash, u.role);

    // Re-read to get actual ID (could already exist if re-seeding)
    const row = db.prepare("SELECT id FROM users WHERE email = ?").get(u.email);
    userIds[u.role] = row.id;
    console.log(`  ✓ User: ${u.email} (${u.role})`);
  }

  // ── Transactions ───────────────────────────────────────────────────────────
  const categories = {
    income:  ["Salary", "Freelance", "Investment", "Bonus", "Rental"],
    expense: ["Rent", "Groceries", "Utilities", "Transport", "Healthcare", "Entertainment", "Education"],
  };

  const insertTx = db.prepare(`
    INSERT OR IGNORE INTO transactions (id, user_id, amount, type, category, date, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const rand = (min, max) => +(Math.random() * (max - min) + min).toFixed(2);
  const pick  = (arr) => arr[Math.floor(Math.random() * arr.length)];

  let txCount = 0;
  const baseDate = new Date("2024-01-01");

  for (let i = 0; i < 90; i++) {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + Math.floor(i * 4));
    const date = d.toISOString().split("T")[0];

    // income entry
    insertTx.run(
      uuidv4(),
      userIds["admin"],
      rand(500, 5000),
      "income",
      pick(categories.income),
      date,
      null
    );

    // expense entry
    insertTx.run(
      uuidv4(),
      userIds["analyst"],
      rand(50, 1500),
      "expense",
      pick(categories.expense),
      date,
      `Recorded by analyst`
    );

    txCount += 2;
  }

  console.log(`\n  ✓ ${txCount} transactions inserted`);
  console.log("\n✅  Seed complete!\n");
  console.log("Demo credentials:");
  console.log("  admin@finance.dev   / admin123");
  console.log("  analyst@finance.dev / analyst123");
  console.log("  viewer@finance.dev  / viewer123\n");

  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
