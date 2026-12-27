"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const warranty = require("../lib/warranty.cjs");
const invoices = require("../lib/invoices.cjs");

test("expiry clamps end of month and leap year", () => {
  assert.equal(warranty.expiryFor("2024-01-31",1).toISOString(), "2024-02-29T00:00:00.000Z");
  assert.equal(warranty.expiryFor("2025-01-31",1).toISOString(), "2025-02-28T00:00:00.000Z");
  assert.throws(() => warranty.expiryFor("2024-02-30",1));
  assert.throws(() => warranty.expiryFor("2024-02-01","1.5"));
});
test("validation rejects missing name and out-of-range duration", () => {
  assert.throws(() => warranty.normalizeAsset({productName:" ",purchaseDate:"2024-01-01",warrantyPeriod:1}));
  assert.throws(() => warranty.normalizeAsset({productName:"Synthetic laptop",purchaseDate:"2024-01-01",warrantyPeriod:0}));
  const asset = warranty.normalizeAsset({productName:"  Synthetic laptop ",purchaseDate:"2024-01-01",warrantyPeriod:"12"});
  assert.equal(asset.productName,"Synthetic laptop"); assert.equal(asset.warrantyPeriod,12);
});
test("owner and invoice path checks", () => {
  assert.equal(warranty.sameOwner({userId:"one"},"two"),false);
  assert.equal(warranty.sameOwner({userId:"one"},"one"),true);
  assert.equal(warranty.validObjectId("no-id"),false);
  assert.equal(invoices.invoicePath("../existing.pdf"),null);
  assert.equal(invoices.invoicePath("legacy/uploads/existing.pdf"),null);
  assert.match(invoices.generateName("application/pdf"),/^[0-9a-f]{32}\.pdf$/);
  assert.throws(() => invoices.generateName("text/html"));
  assert.equal(invoices.validInvoiceHeader(Buffer.from("%PDF-1.7"),"application/pdf"),true);
  assert.equal(invoices.validInvoiceHeader(Buffer.from("<script>"),"application/pdf"),false);
});
test("frontend distinguishes expired, soon-expiry, active and unknown", async () => {
  const source = fs.readFileSync(path.join(__dirname,"../warrantyStatus.js"),"utf8");
  const { warrantyStatus } = await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
  const now = new Date("2026-01-10T18:00:00Z");
  assert.equal(warrantyStatus("2026-01-09",now),"EXPIRED");
  assert.equal(warrantyStatus("2026-01-10",now),"EXPIRING");
  assert.equal(warrantyStatus("2026-02-20",now),"ACTIVE");
  assert.equal(warrantyStatus(null,now),"UNKNOWN");
});

// Exercise the actual controller with in-memory synthetic model doubles.
// No MongoDB, real credentials, or invoice files are accessed.
function controllerWith(product) {
  let savedMaintenance = 0;
  function Maintenance(data) { this.save = async () => { savedMaintenance++; return data; }; }
  const Product = { findOne: async query => String(query.userId) === String(product.userId) ? product : null };
  const localRequire = name => ({ "../models/Product":Product, "../models/Maintenance":Maintenance,
     "../lib/warranty.cjs":warranty, "../lib/invoices.cjs":invoices, "node:fs":fs }[name]);
  const exports = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../controllers/productController.js"),"utf8"),{require:localRequire,exports,console});
  return { api:exports, count:()=>savedMaintenance };
}
function response() {
  return { code:200,value:null,status(code){this.code=code;return this;},json(value){this.value=value;return this;} };
}
test("maintenance cannot be attached to another synthetic user's asset", async () => {
  const product = { _id:"1234567890abcdef12345678", userId:"owner" };
  const {api,count}=controllerWith(product);
  const body={productId:product._id,description:"Synthetic service"};
  let res=response();
  await api.addMaintenance({body,user:{id:"other"}},res);
  assert.equal(res.code,404); assert.equal(count(),0);
  res=response();
  await api.addMaintenance({body,user:{id:"owner"}},res);
  assert.equal(res.code,201); assert.equal(count(),1);
});
