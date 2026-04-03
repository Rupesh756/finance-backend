const TransactionService = require("../services/transactionService");
const { ok, created, noContent, notFound, serverError } = require("../utils/response");

const TransactionController = {
  create(req, res) {
    try {
      const tx = TransactionService.create(req.body, req.user.id);
      return created(res, tx, "Transaction created");
    } catch (err) {
      return serverError(res, err.message);
    }
  },

  list(req, res) {
    try {
      const result = TransactionService.list(req.query);
      return ok(res, result);
    } catch (err) {
      return serverError(res, err.message);
    }
  },

  getOne(req, res) {
    try {
      const tx = TransactionService.getById(req.params.id);
      return ok(res, tx);
    } catch (err) {
      if (err.status === 404) return notFound(res, err.message);
      return serverError(res, err.message);
    }
  },

  update(req, res) {
    try {
      const tx = TransactionService.update(req.params.id, req.body);
      return ok(res, tx, "Transaction updated");
    } catch (err) {
      if (err.status === 404) return notFound(res, err.message);
      return serverError(res, err.message);
    }
  },

  remove(req, res) {
    try {
      TransactionService.remove(req.params.id);
      return noContent(res);
    } catch (err) {
      if (err.status === 404) return notFound(res, err.message);
      return serverError(res, err.message);
    }
  },
};

module.exports = TransactionController;
