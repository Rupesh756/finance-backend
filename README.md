# Finance Dashboard Backend

A RESTful backend API for a finance dashboard system with role-based access control, financial records management, and aggregated analytics.

---

## Tech Stack

| Layer        | Choice                            | Rationale                                              |
|--------------|-----------------------------------|--------------------------------------------------------|
| Runtime      | Node.js                           | Required per assignment                                |
| Framework    | Express.js                        | Required per assignment                                |
| Database     | SQLite (via `better-sqlite3`)     | Zero-config, file-based, suitable for assessment scope |
| Auth         | JWT (jsonwebtoken) + bcryptjs     | Stateless, easy to test, industry-standard             |
| Validation   | Custom middleware (no extra deps) | Keeps dependency surface small and logic transparent   |
| Rate limiting| express-rate-limit                | Protects auth endpoints from brute force               |

---

## Project Structure

```
finance-backend/
├── data/                        # SQLite DB file (auto-created on first run)
│   └── finance.db
├── src/
│   ├── app.js                   # Express app setup + server start
│   ├── controllers/             # Thin HTTP layer – parse request, call service, send response
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── transactionController.js
│   │   └── dashboardController.js
│   ├── services/                # Business logic – pure functions, no HTTP concerns
│   │   ├── authService.js
│   │   ├── userService.js
│   │   ├── transactionService.js
│   │   └── dashboardService.js
│   ├── models/                  # Data access layer – SQL queries
│   │   ├── database.js          # DB connection + schema init
│   │   ├── userModel.js
│   │   └── transactionModel.js
│   ├── routes/                  # Route definitions + middleware wiring
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── transactions.js
│   │   └── dashboard.js
│   ├── middleware/
│   │   ├── auth.js              # JWT authenticate + authorize(roles)
│   │   ├── validate.js          # Input validation middleware + rules
│   │   ├── rateLimiter.js       # express-rate-limit config
│   │   └── errorHandler.js      # 404 + global error handler
│   └── utils/
│       ├── response.js          # Standardized JSON response helpers
│       └── seed.js              # Demo data seeder
└── tests/
    └── run-tests.js             # Integration tests (no test runner dependency)
```

---

## Setup

### Prerequisites
- Node.js ≥ 18
- npm

### Install & Run

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Seed with demo data
npm run seed

# 3. Start the server
npm start          # production
npm run dev        # development with nodemon
```

The server starts on `http://localhost:3000` by default.  
Override with: `PORT=8080 npm start`

### Environment Variables

| Variable     | Default                              | Description               |
|--------------|--------------------------------------|---------------------------|
| `PORT`       | `3000`                               | HTTP port                 |
| `JWT_SECRET` | `finance-dev-secret-change-in-prod`  | JWT signing key           |
| `NODE_ENV`   | _(unset)_                            | Set to `test` for in-memory DB |

---

## Running Tests

```bash
npm test
```

Tests spin up an in-process Express server with an **in-memory SQLite database**, fire real HTTP requests, and verify status codes + response shapes. No external services required.

---

## Roles & Permissions

| Action                        | viewer | analyst | admin |
|-------------------------------|:------:|:-------:|:-----:|
| View transactions             | ✅     | ✅      | ✅    |
| Create transactions           | ❌     | ✅      | ✅    |
| Update transactions           | ❌     | ✅      | ✅    |
| Delete transactions (soft)    | ❌     | ❌      | ✅    |
| Dashboard summary             | ✅     | ✅      | ✅    |
| Dashboard categories/trends   | ❌     | ✅      | ✅    |
| Recent activity feed          | ❌     | ✅      | ✅    |
| List / manage users           | ❌     | ❌      | ✅    |

---

## API Reference

All endpoints (except health check and auth) require:
```
Authorization: Bearer <token>
```

All responses follow this envelope:
```json
{ "success": true|false, "message": "...", "data": ... }
```

### Health

```
GET /health
```

---

### Auth

#### Register
```
POST /api/auth/register
```
```json
{ "name": "Alice", "email": "alice@example.com", "password": "secret123", "role": "analyst" }
```
Returns `201` with `{ user, token }`.

#### Login
```
POST /api/auth/login
```
```json
{ "email": "alice@example.com", "password": "secret123" }
```
Returns `200` with `{ user, token }`.

#### Get current user
```
GET /api/auth/me          (requires auth)
```

---

### Transactions

#### List (with filters + pagination)
```
GET /api/transactions
  ?type=income|expense
  &category=Salary
  &date_from=2024-01-01
  &date_to=2024-12-31
  &search=keyword
  &page=1
  &limit=20
```
Roles: viewer, analyst, admin

#### Get one
```
GET /api/transactions/:id
```
Roles: viewer, analyst, admin

#### Create
```
POST /api/transactions
```
```json
{
  "amount": 1500.00,
  "type": "income",
  "category": "Salary",
  "date": "2024-06-01",
  "notes": "June salary"
}
```
Roles: analyst, admin

#### Update
```
PATCH /api/transactions/:id
```
Any subset of: `amount`, `type`, `category`, `date`, `notes`  
Roles: analyst, admin

#### Delete (soft)
```
DELETE /api/transactions/:id
```
Roles: admin  
Records are soft-deleted (`deleted_at` timestamp set), not physically removed.

---

### Dashboard

#### Summary
```
GET /api/dashboard/summary?date_from=2024-01-01&date_to=2024-12-31
```
Returns: `total_income`, `total_expenses`, `net_balance`, `total_records`  
Roles: viewer, analyst, admin

#### Category breakdown
```
GET /api/dashboard/categories?type=expense&date_from=...&date_to=...
```
Returns: `{ income: [...], expense: [...] }` with per-category totals  
Roles: analyst, admin

#### Monthly trends
```
GET /api/dashboard/trends?year=2024
```
Returns: array of `{ month, income, expenses, count }` for each month  
Roles: analyst, admin

#### Recent activity
```
GET /api/dashboard/recent?limit=10
```
Returns: latest N transactions with user names  
Roles: analyst, admin

---

### Users (admin only)

#### List
```
GET /api/users?page=1&limit=20
```

#### Get one
```
GET /api/users/:id
```

#### Update
```
PATCH /api/users/:id
```
Fields: `name`, `email`, `role`, `status`

#### Delete
```
DELETE /api/users/:id
```

---

## Design Decisions & Tradeoffs

### SQLite over Postgres/MySQL
For an assessment with no deployment requirement, SQLite removes all setup friction. The data access layer is cleanly separated in `models/`, so swapping to Postgres would require only changing `database.js` and installing `pg` — the rest of the codebase is unchanged.

### Soft Deletes on Transactions
Financial records shouldn't vanish; soft deletes allow auditing. The `deleted_at` column is indexed and every query filters `WHERE deleted_at IS NULL`.

### Custom Validation over a Library (like Joi/Zod)
The validator is a small, composable set of functions that is straightforward to read and extend. This avoids pulling in a schema validation library while still being explicit and testable.

### JWT Stateless Auth
Tokens are signed and self-contained. No session store is needed. Token expiry is 7 days. In a production system, a token refresh flow and revocation list (Redis) would be added.

### No Separate DTO/Serialization Layer
For this scope, password fields are stripped at the service layer before returning. A production system would use a dedicated serializer or DTO class per resource.

### Rate Limiting
Two tiers: 200 req/15 min general, 20 req/15 min on auth endpoints. This is applied per IP at the Express layer. In production this would move to an API gateway or Redis-backed store.

---

## Demo Credentials (after `npm run seed`)

| Email                  | Password    | Role    |
|------------------------|-------------|---------|
| admin@finance.dev      | admin123    | admin   |
| analyst@finance.dev    | analyst123  | analyst |
| viewer@finance.dev     | viewer123   | viewer  |
