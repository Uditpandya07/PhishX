/**
 * Where the PhishX backend is. NEXT_PUBLIC_API_URL must be set in the deployment environment (e.g. Vercel).
 * Example: https://your-render-service.onrender.com
 */
const rawApiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function isValidUrl(val) {
  if (!val || val === "undefined" || val === "null" || val === "") return false;
  return val.startsWith("http://") || val.startsWith("https://");
}

export const API_URL = isValidUrl(rawApiUrl) ? rawApiUrl.replace(/\/$/, "") : null;
