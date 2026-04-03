/**
 * Finance Dashboard Backend
 * Entry point: src/app.js
 */

const express = require("express");
const { apiLimiter, authLimiter } = require("./middleware/rateLimiter");
const { notFound, globalError } = require("./middleware/errorHandler");

const authRoutes        = require("./routes/auth");
const userRoutes        = require("./routes/users");
const transactionRoutes = require("./routes/transactions");
const dashboardRoutes   = require("./routes/dashboard");

const app = express();

// ─── Core middleware ───────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ─── Rate limiting ─────────────────────────────────────────────────────────────
app.use("/api/", apiLimiter);
app.use("/api/auth/login",    authLimiter);
app.use("/api/auth/register", authLimiter);

// ─── Health check ──────────────────────────────────────────────────────────────
app.get("/health", (_, res) =>
  res.json({ success: true, message: "Finance API is running", timestamp: new Date().toISOString() })
);

// ─── Routes ────────────────────────────────────────────────────────────────────
app.use("/api/auth",         authRoutes);
app.use("/api/users",        userRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/dashboard",    dashboardRoutes);

// ─── Error handling ────────────────────────────────────────────────────────────
app.use(notFound);
app.use(globalError);

// ─── Start server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000;

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`\n🚀  Finance API running on http://localhost:${PORT}`);
    console.log(`📋  Health check: http://localhost:${PORT}/health`);
    console.log(`📦  Database:     ${process.env.NODE_ENV === "test" ? "in-memory" : "./data/finance.db"}`);
    console.log(`\nRun 'npm run seed' to populate with demo data.\n`);
  });
}

module.exports = app;
