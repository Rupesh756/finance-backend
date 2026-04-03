/**
 * Standardized JSON response helpers.
 * All responses follow the envelope: { success, data?, error?, message? }
 */

const ok = (res, data, message = "OK", status = 200) =>
  res.status(status).json({ success: true, message, data });

const created = (res, data, message = "Created") =>
  ok(res, data, message, 201);

const noContent = (res) => res.status(204).end();

const badRequest = (res, message = "Bad request", errors = null) =>
  res.status(400).json({ success: false, message, ...(errors && { errors }) });

const unauthorized = (res, message = "Unauthorized") =>
  res.status(401).json({ success: false, message });

const forbidden = (res, message = "Forbidden") =>
  res.status(403).json({ success: false, message });

const notFound = (res, message = "Resource not found") =>
  res.status(404).json({ success: false, message });

const conflict = (res, message = "Conflict") =>
  res.status(409).json({ success: false, message });

const serverError = (res, message = "Internal server error") =>
  res.status(500).json({ success: false, message });

module.exports = { ok, created, noContent, badRequest, unauthorized, forbidden, notFound, conflict, serverError };
