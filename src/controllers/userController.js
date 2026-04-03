const UserService = require("../services/userService");
const { ok, created, noContent, notFound, serverError } = require("../utils/response");

const UserController = {
  list(req, res) {
    try {
      const result = UserService.list(req.query);
      return ok(res, result);
    } catch (err) {
      return serverError(res, err.message);
    }
  },

  getOne(req, res) {
    try {
      const user = UserService.getById(req.params.id);
      return ok(res, user);
    } catch (err) {
      if (err.status === 404) return notFound(res, err.message);
      return serverError(res, err.message);
    }
  },

  update(req, res) {
    try {
      const user = UserService.update(req.params.id, req.body);
      return ok(res, user, "User updated");
    } catch (err) {
      if (err.status === 404) return notFound(res, err.message);
      return serverError(res, err.message);
    }
  },

  remove(req, res) {
    try {
      UserService.remove(req.params.id);
      return noContent(res);
    } catch (err) {
      if (err.status === 404) return notFound(res, err.message);
      return serverError(res, err.message);
    }
  },
};

module.exports = UserController;
