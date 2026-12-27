"use strict";
const express = require("express");
const router = express.Router();
const multer = require("multer");
const auth = require("../middleware/authMiddleware");
const { addProduct,getProducts,deleteProduct,addMaintenance,downloadInvoice } = require("../controllers/productController");
const { directory,extensions,ensureInvoiceDirectory,generateName } = require("../lib/invoices.cjs");
const storage = multer.diskStorage({
  destination(req,file,cb) { try { ensureInvoiceDirectory(); cb(null,directory); } catch(err) { cb(err); } },
  filename(req,file,cb) { try { cb(null,generateName(file.mimetype)); } catch(err) { cb(err); } },
});
const upload = multer({
  storage, limits: { fileSize: 10 * 1024 * 1024, files: 1, fields: 3 },
  fileFilter(req,file,cb) { if (!extensions[file.mimetype]) return cb(new Error("Unsupported invoice type")); cb(null,true); },
});
router.post("/add",auth,upload.single("invoice"),addProduct);
router.get("/",auth,getProducts);
router.get("/:id/invoice",auth,downloadInvoice);
router.delete("/:id",auth,deleteProduct);
router.post("/maintenance",auth,addMaintenance);
module.exports = router;
