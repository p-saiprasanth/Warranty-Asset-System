"use strict";
const Product = require("../models/Product");
const Maintenance = require("../models/Maintenance");
const { normalizeAsset, sameOwner, validObjectId } = require("../lib/warranty.cjs");
const { directory, invoicePath, removeInvoice, checkInvoice } = require("../lib/invoices.cjs");
const fs = require("node:fs");
exports.addProduct = async (req,res) => {
  let fields;
  try { fields = normalizeAsset(req.body); }
  catch (err) { await removeInvoice(req.file?.filename); return res.status(400).json({ msg: err.message }); }
  try {
    if (!await checkInvoice(req.file)) {
      await removeInvoice(req.file?.filename);
      return res.status(400).json({ msg: "Invoice file content does not match its declared type" });
    }
    const product = new Product({ ...fields, userId: req.user.id, invoicePath: req.file?.filename || null });
    res.status(201).json(await product.save());
  } catch { await removeInvoice(req.file?.filename); console.error("Add product failed"); res.status(500).json({ msg: "Server error" }); }
};
exports.getProducts = async (req,res) => {
  try { res.json(await Product.find({ userId: req.user.id }).sort({ createdAt: -1 })); }
  catch { res.status(500).json({ msg: "Server error" }); }
};
async function findOwned(id,userId) {
  if (!validObjectId(id)) return null;
  const product = await Product.findOne({ _id: id, userId });
  return sameOwner(product,userId) ? product : null;
}
exports.deleteProduct = async (req,res) => {
  try {
    const product = await findOwned(req.params.id,req.user.id);
    if (!product) return res.status(404).json({ msg: "Product not found" });
    await Maintenance.deleteMany({ productId: product._id });
    await Product.deleteOne({ _id: product._id, userId: req.user.id });
    await removeInvoice(product.invoicePath);
    res.json({ msg: "Product removed" });
  } catch { res.status(500).json({ msg: "Server error" }); }
};
exports.addMaintenance = async (req,res) => {
  try {
    const product = await findOwned(req.body?.productId,req.user.id);
    if (!product) return res.status(404).json({ msg: "Product not found" });
    const description = typeof req.body?.description === "string" ? req.body.description.trim() : "";
    if (!description || description.length > 1000) return res.status(400).json({ msg: "Description must be 1–1000 characters" });
    const record = new Maintenance({ productId: product._id, description });
    res.status(201).json(await record.save());
  } catch { res.status(500).json({ msg: "Server error" }); }
};
exports.downloadInvoice = async (req,res) => {
  try {
    const product = await findOwned(req.params.id,req.user.id);
    const file = product ? invoicePath(product.invoicePath) : null;
    if (!file || !fs.existsSync(file)) return res.status(404).json({ msg: "Invoice not found" });
    res.set("Cache-Control","no-store");
    // Resolve only the validated randomized filename relative to the invoice root.
    // Express otherwise rejects the hidden parent directory (.warranty-demo).
    res.download(product.invoicePath, { root: directory, dotfiles: "deny" });
  } catch { res.status(500).json({ msg: "Server error" }); }
};
