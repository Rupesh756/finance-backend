const UserModel = require("../models/userModel");

const UserService = {
  list(query) {
    const page  = Math.max(1, parseInt(query.page)  || 1);
    const limit = Math.min(100, parseInt(query.limit) || 20);
    return UserModel.findAll({ page, limit });
  },

  getById(id) {
    const user = UserModel.findById(id);
    if (!user) {
      const err = new Error("User not found"); err.status = 404; throw err;
    }
    const { password, ...safe } = user;
    return safe;
  },

  update(id, fields) {
    const user = UserModel.findById(id);
    if (!user) {
      const err = new Error("User not found"); err.status = 404; throw err;
    }
    const updated = UserModel.update(id, fields);
    const { password, ...safe } = updated;
    return safe;
  },

  remove(id) {
    const user = UserModel.findById(id);
    if (!user) {
      const err = new Error("User not found"); err.status = 404; throw err;
    }
    UserModel.delete(id);
  },
};

module.exports = UserService;
