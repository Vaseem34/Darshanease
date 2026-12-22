/**
 * Parses a comma-separated CLIENT_URL string into normalized origin entries.
 */
const parseAllowedOrigins = (rawClientUrl) =>
  (rawClientUrl || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

/**
 * Checks whether an incoming Origin header matches an exact origin or wildcard
 * subdomain pattern such as `https://*.vercel.app`.
 */
const isOriginAllowed = (origin, allowedOrigins) => {
  if (!origin) return true;
  const normalized = origin.replace(/\/$/, '');

  return allowedOrigins.some((pattern) => {
    if (pattern === normalized) return true;
    if (!pattern.includes('*')) return false;

    const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[a-zA-Z0-9-]+');
    return new RegExp(`^${escaped}$`).test(normalized);
  });
};

module.exports = {
  parseAllowedOrigins,
  isOriginAllowed,
};
