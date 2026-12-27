"use strict";
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const { ensureInvoiceDirectory } = require("./lib/invoices.cjs");
const app = express();
app.disable("x-powered-by");
app.use((req,res,next) => { res.set("X-Content-Type-Options", "nosniff"); next(); });
app.use(cors({ origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
  methods: ["GET","POST","DELETE"], allowedHeaders: ["Content-Type","x-auth-token"] }));
app.use(express.json({ limit: "64kb" }));
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/products", require("./routes/productRoutes"));
app.get("/", (req,res) => res.json({ status: "ok", service: "Warranty Asset System local demo" }));
app.use((err,req,res,next) => {
  if (err?.name === "MulterError" || err?.message === "Unsupported invoice type") {
    return res.status(400).json({ msg: "Upload must be a PDF, PNG or JPEG within 10 MB" });
  }
  console.error("Request failed");
  res.status(500).json({ msg: "Server error" });
});
async function start() {
  // Never load the repository's tracked .env. Local synthetic MongoDB only.
  const uri = process.env.WARRANTY_MONGO_URI || "mongodb://127.0.0.1:27017/warranty_demo";
  if (!/^mongodb:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/[A-Za-z0-9_-]+$/.test(uri)) {
    throw new Error("Set WARRANTY_MONGO_URI to a local MongoDB database only");
  }
  const secret = process.env.WARRANTY_JWT_SECRET;
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new Error("Set WARRANTY_JWT_SECRET to a random value at least 32 bytes long");
  }
  const port = Number(process.env.WARRANTY_PORT || 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid WARRANTY_PORT");
  ensureInvoiceDirectory();
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  app.listen(port, "127.0.0.1", () => console.log("Local API listening on 127.0.0.1:" + port));
}
if (require.main === module) start().catch(err => { console.error(err.message); process.exitCode = 1; });
module.exports = { app, start };
