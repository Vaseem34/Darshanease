const crypto = require('crypto');

/**
 * Generates a unique, human-readable booking reference ID.
 * Format: DE-YYYYMMDD-XXXXXX
 */
const generateBookingId = () => {
  const now = new Date();
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const randomCode = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `DE-${yyyy}${mm}${dd}-${randomCode}`;
};

module.exports = generateBookingId;
