"use strict";
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const { validInvoiceName } = require("./warranty.cjs");
const directory = path.join(os.homedir(), ".warranty-demo", "invoices");
const extensions = { "application/pdf": ".pdf", "image/png": ".png", "image/jpeg": ".jpg" };
function ensureInvoiceDirectory() { fs.mkdirSync(directory, { recursive: true, mode: 0o700 }); }
function generateName(mime) {
  if (!extensions[mime]) throw new Error("Unsupported invoice type");
  return crypto.randomBytes(16).toString("hex") + extensions[mime];
}
function invoicePath(name) {
  if (!validInvoiceName(name)) return null;
  return path.join(directory, name);
}
function validInvoiceHeader(buffer, mime) {
  if (mime === "application/pdf") return buffer.subarray(0, 5).toString("ascii") === "%PDF-";
  if (mime === "image/png") return buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if (mime === "image/jpeg") return buffer.subarray(0,3).equals(Buffer.from([255,216,255]));
  return false;
}
async function checkInvoice(file) {
  if (!file) return true;
  const name = invoicePath(file.filename);
  if (!name) return false;
  const handle = await fs.promises.open(name, "r");
  try {
    const buffer = Buffer.alloc(8);
    const { bytesRead } = await handle.read(buffer,0,8,0);
    return validInvoiceHeader(buffer.subarray(0,bytesRead),file.mimetype);
  } finally { await handle.close(); }
}
function removeInvoice(name) {
  const file = invoicePath(name);
  return file ? fs.promises.unlink(file).catch(err => {
    if (err.code !== "ENOENT") console.error("Could not remove local invoice");
  }) : Promise.resolve();
}
module.exports = { directory, extensions, ensureInvoiceDirectory, generateName, invoicePath, removeInvoice, validInvoiceHeader, checkInvoice };
