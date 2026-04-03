const TransactionModel = require("../models/transactionModel");

const TransactionService = {
  create(data, userId) {
    return TransactionModel.create({ ...data, user_id: userId });
  },

  list(query) {
    const page     = Math.max(1, parseInt(query.page) || 1);
    const limit    = Math.min(100, parseInt(query.limit) || 20);
    const { type, category, date_from, date_to, search } = query;
    return TransactionModel.findAll({ page, limit, type, category, date_from, date_to, search });
  },

  getById(id) {
    const tx = TransactionModel.findById(id);
    if (!tx) {
      const err = new Error("Transaction not found"); err.status = 404; throw err;
    }
    return tx;
  },

  update(id, fields) {
    const tx = TransactionModel.findById(id);
    if (!tx) {
      const err = new Error("Transaction not found"); err.status = 404; throw err;
    }
    return TransactionModel.update(id, fields);
  },

  remove(id) {
    const tx = TransactionModel.findById(id);
    if (!tx) {
      const err = new Error("Transaction not found"); err.status = 404; throw err;
    }
    TransactionModel.softDelete(id);
  },
};

module.exports = TransactionService;
