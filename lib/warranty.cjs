"use strict";

function parseDateOnly(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("Purchase date must be YYYY-MM-DD");
  }
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (year < 1900 || year > 9999 || date.getUTCFullYear() !== year ||
      date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new Error("Purchase date is invalid");
  }
  return date;
}

function expiryFor(purchaseDate, months) {
  const from = parseDateOnly(purchaseDate);
  const count = Number(months);
  if (String(months).trim() === "" || !Number.isSafeInteger(count) || count < 1 || count > 1200) {
    throw new Error("Warranty period must be 1–1200 whole months");
  }
  const end = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() + count, 1));
  const maxDay = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
  end.setUTCDate(Math.min(from.getUTCDate(), maxDay));
  return end;
}

function normalizeAsset(body = {}) {
  const productName = typeof body.productName === "string" ? body.productName.trim() : "";
  if (!productName || productName.length > 200) throw new Error("Product name must be 1–200 characters");
  const expiryDate = expiryFor(body.purchaseDate, body.warrantyPeriod);
  return {
    productName,
    purchaseDate: parseDateOnly(body.purchaseDate),
    warrantyPeriod: Number(body.warrantyPeriod),
    expiryDate,
  };
}

function sameOwner(product, userId) {
  return !!product && userId != null && String(product.userId) === String(userId);
}
function validObjectId(value) {
  return typeof value === "string" && /^[a-f\d]{24}$/i.test(value);
}
function validInvoiceName(name) {
  return typeof name === "string" && /^[a-f0-9]{32}\.(pdf|png|jpg)$/.test(name);
}
module.exports = { parseDateOnly, expiryFor, normalizeAsset, sameOwner, validObjectId, validInvoiceName };
