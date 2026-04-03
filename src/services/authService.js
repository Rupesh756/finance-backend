const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const UserModel = require("../models/userModel");
const { JWT_SECRET } = require("../middleware/auth");

const SALT_ROUNDS = 10;
const TOKEN_EXPIRES = "7d";

const AuthService = {
  async register({ name, email, password, role }) {
    const existing = UserModel.findByEmail(email);
    if (existing) {
      const err = new Error("Email already registered");
      err.status = 409;
      throw err;
    }

    const hashed = await bcrypt.hash(password, SALT_ROUNDS);
    const user = UserModel.create({ name, email, password: hashed, role });
    const { password: _, ...safeUser } = user;
    return { user: safeUser, token: this._sign(user) };
  },

  async login({ email, password }) {
    const user = UserModel.findByEmail(email);
    if (!user) {
      const err = new Error("Invalid email or password");
      err.status = 401;
      throw err;
    }

    if (user.status === "inactive") {
      const err = new Error("Account is inactive");
      err.status = 403;
      throw err;
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      const err = new Error("Invalid email or password");
      err.status = 401;
      throw err;
    }

    const { password: _, ...safeUser } = user;
    return { user: safeUser, token: this._sign(user) };
  },

  _sign(user) {
    return jwt.sign(
      { sub: user.id, role: user.role },
      JWT_SECRET,
      { expiresIn: TOKEN_EXPIRES }
    );
  },
};

module.exports = AuthService;
