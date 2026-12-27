"use strict";
const jwt = require("jsonwebtoken");
const { validObjectId } = require("../lib/warranty.cjs");
module.exports = function(req,res,next) {
  const token = req.header("x-auth-token");
  try {
    const value = jwt.verify(token || "", process.env.WARRANTY_JWT_SECRET, { algorithms: ["HS256"] });
    if (!validObjectId(value.id)) return res.status(401).json({ msg: "Invalid token" });
    req.user = value;
    next();
  } catch { res.status(401).json({ msg: "Authorization denied" }); }
};
