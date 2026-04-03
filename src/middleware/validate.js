const { badRequest } = require("../utils/response");

/**
 * Generic validator factory.
 * Pass a rules object of { fieldName: validatorFn } pairs.
 * validatorFn receives the value and returns a string error or null.
 */
const validate = (rules) => (req, res, next) => {
  const errors = {};
  const body = req.body;

  for (const [field, fn] of Object.entries(rules)) {
    const error = fn(body[field], body);
    if (error) errors[field] = error;
  }

  if (Object.keys(errors).length) {
    return badRequest(res, "Validation failed", errors);
  }
  next();
};

// ─── Reusable validators ───────────────────────────────────────────────────────

const required = (label) => (value) =>
  value === undefined || value === null || String(value).trim() === ""
    ? `${label} is required`
    : null;

const isEmail = () => (value) => {
  if (!value) return null; // let required() handle absence
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
    ? null
    : "Must be a valid email address";
};

const minLength = (n) => (value) =>
  value && String(value).length < n ? `Must be at least ${n} characters` : null;

const isOneOf = (options) => (value) =>
  value && !options.includes(value)
    ? `Must be one of: ${options.join(", ")}`
    : null;

const isPositiveNumber = () => (value) => {
  if (value === undefined || value === null) return null;
  const n = Number(value);
  return isNaN(n) || n <= 0 ? "Must be a positive number" : null;
};

const isDateString = () => (value) => {
  if (!value) return null;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !isNaN(Date.parse(value))
    ? null
    : "Must be a valid date in YYYY-MM-DD format";
};

// ─── Pre-built rule sets ───────────────────────────────────────────────────────

const loginRules = {
  email:    (v) => required("Email")(v) || isEmail()(v),
  password: (v) => required("Password")(v),
};

const createUserRules = {
  name:     (v) => required("Name")(v),
  email:    (v) => required("Email")(v) || isEmail()(v),
  password: (v) => required("Password")(v) || minLength(6)(v),
  role:     (v) => isOneOf(["viewer", "analyst", "admin"])(v),
};

const updateUserRules = {
  email: (v) => (v ? isEmail()(v) : null),
  role:  (v) => (v ? isOneOf(["viewer", "analyst", "admin"])(v) : null),
  status:(v) => (v ? isOneOf(["active", "inactive"])(v) : null),
};

const createTransactionRules = {
  amount:   (v) => required("Amount")(v)   || isPositiveNumber()(v),
  type:     (v) => required("Type")(v)     || isOneOf(["income", "expense"])(v),
  category: (v) => required("Category")(v),
  date:     (v) => required("Date")(v)     || isDateString()(v),
};

const updateTransactionRules = {
  amount:   (v) => (v !== undefined ? isPositiveNumber()(v) : null),
  type:     (v) => (v ? isOneOf(["income", "expense"])(v) : null),
  date:     (v) => (v ? isDateString()(v) : null),
};

module.exports = {
  validate,
  loginRules,
  createUserRules,
  updateUserRules,
  createTransactionRules,
  updateTransactionRules,
};
