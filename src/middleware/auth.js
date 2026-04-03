const jwt = require("jsonwebtoken");
const UserModel = require("../models/userModel");
const { unauthorized, forbidden } = require("../utils/response");

const JWT_SECRET = process.env.JWT_SECRET || "finance-dev-secret-change-in-prod";

/**
 * authenticate
 * Verifies the Bearer JWT token and attaches req.user.
 */
const authenticate = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return unauthorized(res, "Missing or malformed Authorization header");
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const user = UserModel.findById(payload.sub);

    if (!user) return unauthorized(res, "User not found");
    if (user.status === "inactive") return forbidden(res, "Account is inactive");

    // Attach to request (omit password hash)
    const { password, ...safeUser } = user;
    req.user = safeUser;
    next();
  } catch (err) {
    return unauthorized(res, "Invalid or expired token");
  }
};

/**
 * authorize(...roles)
 * Returns middleware that checks req.user.role is in the allowed list.
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return unauthorized(res);
  if (!roles.includes(req.user.role)) {
    return forbidden(res, `Role '${req.user.role}' is not permitted to perform this action`);
  }
  next();
};

module.exports = { authenticate, authorize, JWT_SECRET };
