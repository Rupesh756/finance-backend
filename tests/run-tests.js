/**
 * Integration tests – no external test runner needed.
 * Run: npm test
 *
 * Uses Node's built-in http module to fire real HTTP requests
 * against an in-process server with an in-memory SQLite DB.
 */

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret";

const http = require("http");
const app  = require("../src/app");

let server;
let BASE_URL;

// ── HTTP helper 

function request(method, path, body, token) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const opts = {
      hostname: "127.0.0.1",
      port: server.address().port,
      path,
      method,
      headers: {
        "Content-Type": "application/json",
        ...(payload && { "Content-Length": Buffer.byteLength(payload) }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    };

    const req = http.request(opts, (res) => {
      let raw = "";
      res.on("data", (chunk) => (raw += chunk));
      res.on("end", () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(raw) }); }
        catch { resolve({ status: res.statusCode, body: raw }); }
      });
    });

    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

// ── Test runner 

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`  ✅  ${name}`);
    passed++;
  } catch (err) {
    console.error(`  ❌  ${name}`);
    console.error(`        → ${err.message}`);
    failed++;
  }
}

function assert(condition, message) {
  if (!condition) throw new Error(message || "Assertion failed");
}

function assertEqual(actual, expected, label = "") {
  if (actual !== expected)
    throw new Error(`${label}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}

// ── Test suites ────────────────────────────────────────────────────────────────

let adminToken, analystToken, viewerToken;
let txId;

async function suiteAuth() {
  console.log("\n📋  Auth");

  await test("POST /api/auth/register → 201 for new user", async () => {
    const r = await request("POST", "/api/auth/register", {
      name: "Test Admin", email: "admin@test.com", password: "admin123", role: "admin",
    });
    assertEqual(r.status, 201);
    assert(r.body.data.token, "token should be present");
    adminToken = r.body.data.token;
  });

  await test("POST /api/auth/register → 409 for duplicate email", async () => {
    const r = await request("POST", "/api/auth/register", {
      name: "Dup", email: "admin@test.com", password: "admin123",
    });
    assertEqual(r.status, 409);
  });

  await test("POST /api/auth/register → 400 for missing fields", async () => {
    const r = await request("POST", "/api/auth/register", { name: "No email" });
    assertEqual(r.status, 400);
    assert(r.body.errors, "should return validation errors");
  });

  await test("POST /api/auth/register → analyst user", async () => {
    const r = await request("POST", "/api/auth/register", {
      name: "Analyst", email: "analyst@test.com", password: "analyst123", role: "analyst",
    });
    assertEqual(r.status, 201);
    analystToken = r.body.data.token;
  });

  await test("POST /api/auth/register → viewer user", async () => {
    const r = await request("POST", "/api/auth/register", {
      name: "Viewer", email: "viewer@test.com", password: "viewer123", role: "viewer",
    });
    assertEqual(r.status, 201);
    viewerToken = r.body.data.token;
  });

  await test("POST /api/auth/login → 200 with valid credentials", async () => {
    const r = await request("POST", "/api/auth/login", {
      email: "admin@test.com", password: "admin123",
    });
    assertEqual(r.status, 200);
    assert(r.body.data.token, "should return token");
  });

  await test("POST /api/auth/login → 401 with wrong password", async () => {
    const r = await request("POST", "/api/auth/login", {
      email: "admin@test.com", password: "wrongpassword",
    });
    assertEqual(r.status, 401);
  });

  await test("GET /api/auth/me → 200 with valid token", async () => {
    const r = await request("GET", "/api/auth/me", null, adminToken);
    assertEqual(r.status, 200);
    assertEqual(r.body.data.email, "admin@test.com");
  });

  await test("GET /api/auth/me → 401 without token", async () => {
    const r = await request("GET", "/api/auth/me");
    assertEqual(r.status, 401);
  });
}

async function suiteTransactions() {
  console.log("\n📋  Transactions");

  await test("POST /api/transactions → 201 for analyst", async () => {
    const r = await request("POST", "/api/transactions", {
      amount: 1500, type: "income", category: "Salary",
      date: "2024-06-01", notes: "June salary",
    }, analystToken);
    assertEqual(r.status, 201);
    assert(r.body.data.id, "should return transaction with id");
    txId = r.body.data.id;
  });

  await test("POST /api/transactions → 403 for viewer", async () => {
    const r = await request("POST", "/api/transactions", {
      amount: 100, type: "expense", category: "Food", date: "2024-06-01",
    }, viewerToken);
    assertEqual(r.status, 403);
  });

  await test("POST /api/transactions → 400 for negative amount", async () => {
    const r = await request("POST", "/api/transactions", {
      amount: -50, type: "expense", category: "Food", date: "2024-06-01",
    }, analystToken);
    assertEqual(r.status, 400);
  });

  await test("POST /api/transactions → 400 for invalid date", async () => {
    const r = await request("POST", "/api/transactions", {
      amount: 50, type: "expense", category: "Food", date: "not-a-date",
    }, analystToken);
    assertEqual(r.status, 400);
  });

  await test("GET /api/transactions → 200 for viewer", async () => {
    const r = await request("GET", "/api/transactions", null, viewerToken);
    assertEqual(r.status, 200);
    assert(Array.isArray(r.body.data.rows), "should return rows array");
  });

  await test("GET /api/transactions → 200 with filters", async () => {
    const r = await request("GET", "/api/transactions?type=income&category=Salary", null, analystToken);
    assertEqual(r.status, 200);
    const allMatch = r.body.data.rows.every((t) => t.type === "income" && t.category === "Salary");
    assert(allMatch, "all returned rows should match filters");
  });

  await test("GET /api/transactions/:id → 200 for existing", async () => {
    const r = await request("GET", `/api/transactions/${txId}`, null, viewerToken);
    assertEqual(r.status, 200);
    assertEqual(r.body.data.id, txId);
  });

  await test("GET /api/transactions/:id → 404 for nonexistent", async () => {
    const r = await request("GET", "/api/transactions/nonexistent-id", null, viewerToken);
    assertEqual(r.status, 404);
  });

  await test("PATCH /api/transactions/:id → 200 for analyst", async () => {
    const r = await request("PATCH", `/api/transactions/${txId}`,
      { notes: "Updated note" }, analystToken);
    assertEqual(r.status, 200);
    assertEqual(r.body.data.notes, "Updated note");
  });

  await test("PATCH /api/transactions/:id → 403 for viewer", async () => {
    const r = await request("PATCH", `/api/transactions/${txId}`,
      { notes: "Viewer trying to edit" }, viewerToken);
    assertEqual(r.status, 403);
  });

  await test("DELETE /api/transactions/:id → 403 for analyst", async () => {
    const r = await request("DELETE", `/api/transactions/${txId}`, null, analystToken);
    assertEqual(r.status, 403);
  });

  await test("DELETE /api/transactions/:id → 204 for admin (soft delete)", async () => {
    const r = await request("DELETE", `/api/transactions/${txId}`, null, adminToken);
    assertEqual(r.status, 204);
  });

  await test("GET /api/transactions/:id → 404 after soft delete", async () => {
    const r = await request("GET", `/api/transactions/${txId}`, null, adminToken);
    assertEqual(r.status, 404);
  });
}

async function suiteDashboard() {
  console.log("\n📋  Dashboard");

  // Create some data first
  for (const [type, amount, cat] of [
    ["income", 3000, "Salary"], ["expense", 500, "Rent"], ["expense", 200, "Food"],
  ]) {
    await request("POST", "/api/transactions", {
      amount, type, category: cat, date: "2024-07-15",
    }, analystToken);
  }

  await test("GET /api/dashboard/summary → 200 for viewer", async () => {
    const r = await request("GET", "/api/dashboard/summary", null, viewerToken);
    assertEqual(r.status, 200);
    assert(typeof r.body.data.net_balance === "number", "net_balance should be a number");
    assert(typeof r.body.data.total_income === "number", "total_income should be present");
  });

  await test("GET /api/dashboard/categories → 200 for analyst", async () => {
    const r = await request("GET", "/api/dashboard/categories", null, analystToken);
    assertEqual(r.status, 200);
    assert(Array.isArray(r.body.data.income), "should have income array");
    assert(Array.isArray(r.body.data.expense), "should have expense array");
  });

  await test("GET /api/dashboard/categories → 403 for viewer", async () => {
    const r = await request("GET", "/api/dashboard/categories", null, viewerToken);
    assertEqual(r.status, 403);
  });

  await test("GET /api/dashboard/trends → 200 for admin", async () => {
    const r = await request("GET", "/api/dashboard/trends?year=2024", null, adminToken);
    assertEqual(r.status, 200);
    assert(Array.isArray(r.body.data), "should return array of monthly data");
  });

  await test("GET /api/dashboard/recent → 200 for analyst", async () => {
    const r = await request("GET", "/api/dashboard/recent?limit=5", null, analystToken);
    assertEqual(r.status, 200);
    assert(Array.isArray(r.body.data), "should return array");
    assert(r.body.data.length <= 5, "should respect limit");
  });
}

async function suiteUsers() {
  console.log("\n📋  User Management");

  await test("GET /api/users → 200 for admin", async () => {
    const r = await request("GET", "/api/users", null, adminToken);
    assertEqual(r.status, 200);
    assert(Array.isArray(r.body.data.rows), "should return users array");
  });

  await test("GET /api/users → 403 for analyst", async () => {
    const r = await request("GET", "/api/users", null, analystToken);
    assertEqual(r.status, 403);
  });

  await test("GET /api/users → 403 for viewer", async () => {
    const r = await request("GET", "/api/users", null, viewerToken);
    assertEqual(r.status, 403);
  });
}

// ── Run all ────────────────────────────────────────────────────────────────────

async function run() {
  server = app.listen(0); // random port to avoid conflicts
  console.log("🧪  Running integration tests...");

  try {
    await suiteAuth();
    await suiteTransactions();
    await suiteDashboard();
    await suiteUsers();
  } finally {
    server.close();
  }

  console.log(`\n${"─".repeat(40)}`);
  console.log(`Tests: ${passed + failed}  |  ✅ ${passed} passed  |  ❌ ${failed} failed`);
  console.log("─".repeat(40) + "\n");

  process.exit(failed > 0 ? 1 : 0);
}

run().catch((err) => {
  console.error("Test runner error:", err);
  process.exit(1);
});
