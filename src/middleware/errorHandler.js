const { notFound: notFoundRes, serverError } = require("../utils/response");

/**
 * 404 handler – catches any request that didn't match a route.
 */
const notFound = (req, res) => {
  notFoundRes(res, `Route ${req.method} ${req.originalUrl} not found`);
};

/**
 * Global error handler – catches anything thrown and not caught locally.
 * Must have 4 parameters for Express to treat it as an error middleware.
 */
// eslint-disable-next-line no-unused-vars
const globalError = (err, req, res, next) => {
  console.error(`[ERROR] ${req.method} ${req.originalUrl} →`, err.message);
  const status = err.status || 500;
  if (status < 500) {
    return res.status(status).json({ success: false, message: err.message });
  }
  return serverError(res, "Something went wrong. Please try again.");
};

module.exports = { notFound, globalError };
