"use strict";
const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
function validEmail(email) { return typeof email === "string" && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
exports.register = async (req,res) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = req.body?.password;
    if (!name || name.length > 100 || !validEmail(email) || typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72)
      return res.status(400).json({ msg: "Valid name, email and 8+ character password required (maximum 72 bytes)" });
    if (await User.findOne({ email })) return res.status(400).json({ msg: "Account already exists" });
    await new User({ name, email, password: await bcrypt.hash(password, 12) }).save();
    res.status(201).json({ msg: "User registered successfully!" });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ msg: "Account already exists" });
    console.error("Registration failed"); res.status(500).json({ msg: "Server error" });
  }
};
exports.login = async (req,res) => {
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = req.body?.password;
    if (!validEmail(email) || typeof password !== "string" || Buffer.byteLength(password) > 72)
      return res.status(401).json({ msg: "Invalid credentials" });
    const user = await User.findOne({ email });
    if (!user || !await bcrypt.compare(password,user.password)) return res.status(401).json({ msg: "Invalid credentials" });
    const token = jwt.sign({ id: String(user._id) }, process.env.WARRANTY_JWT_SECRET, { algorithm: "HS256", expiresIn: "1d" });
    res.json({ token, user: { id: user._id, name: user.name, role: user.role } });
  } catch { console.error("Login failed"); res.status(500).json({ msg: "Server error" }); }
};
