const AuthService = require("../services/authService");
const { created, ok, unauthorized, forbidden, conflict, serverError } = require("../utils/response");

const AuthController = {
  async register(req, res) {
    try {
      const result = await AuthService.register(req.body);
      return created(res, result, "Registration successful");
    } catch (err) {
      if (err.status === 409) return conflict(res, err.message);
      return serverError(res, err.message);
    }
  },

  async login(req, res) {
    try {
      const result = await AuthService.login(req.body);
      return ok(res, result, "Login successful");
    } catch (err) {
      if (err.status === 401) return unauthorized(res, err.message);
      if (err.status === 403) return forbidden(res, err.message);
      return serverError(res, err.message);
    }
  },

  me(req, res) {
    return ok(res, req.user);
  },
};

module.exports = AuthController;
