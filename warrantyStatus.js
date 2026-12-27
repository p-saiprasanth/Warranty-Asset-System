export function warrantyStatus(expiry, now = new Date()) {
  if (!expiry) return 'UNKNOWN';
  const end = new Date(expiry);
  if (Number.isNaN(end.getTime())) return 'UNKNOWN';
  // Warranty dates are stored at UTC midnight; count complete calendar days.
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const remaining = Math.round((end.getTime() - today) / 86400000);
  if (remaining < 0) return 'EXPIRED';
  return remaining <= 30 ? 'EXPIRING' : 'ACTIVE';
}
