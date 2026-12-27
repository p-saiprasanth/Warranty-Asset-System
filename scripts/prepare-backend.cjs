"use strict";
// Keep root MERN sources canonical; generate an isolated backend module tree.
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const target = path.join(root, "backend", "src");
const files = [
  "server.js", "lib/warranty.cjs", "lib/invoices.cjs",
  "controllers/authController.js", "controllers/productController.js",
  "middleware/authMiddleware.js", "models/Maintenance.js", "models/Product.js", "models/User.js",
  "routes/authRoutes.js", "routes/productRoutes.js",
];
for (const name of files) {
  const dest = path.join(target, name);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(root, name), dest);
}
console.log("Prepared backend/src (no .env or existing uploaded documents copied).");
