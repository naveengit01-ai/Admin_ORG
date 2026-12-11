// Shared admin session helpers.
// Put this file next to your pages (e.g. src/utils/adminSession.js) and fix the import paths.

export const ADMIN_LOGIN_PATH = "/admin/login"; // change to your real login route

const SESSION_KEYS = ["adminToken", "admin", "adminVerifyEmail"];

/** Removes every admin credential from both storages. Call on logout / expiry / 401. */
export function clearAdminSession() {
  SESSION_KEYS.forEach((key) => {
    try {
      localStorage.removeItem(key);
    } catch {
      /* storage unavailable */
    }
    try {
      sessionStorage.removeItem(key);
    } catch {
      /* storage unavailable */
    }
  });
}

/** Reads the `exp` claim of a JWT (in ms). Returns null if it cannot be read. */
export function getTokenExpiry(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    return exp ? exp * 1000 : null;
  } catch {
    return null;
  }
}

/** True when there is no token, or the token's exp claim is in the past. */
export function isSessionExpired(token) {
  if (!token) return true;
  const expiry = getTokenExpiry(token);
  return expiry !== null && expiry <= Date.now();
}

/** Detects "not logged in / token rejected" responses from your API. */
export function isAuthError(result) {
  if (!result) return false;
  if (result.status === 401 || result.statusCode === 401) return true;
  if (result.code === 401) return true;

  const text = String(result.message || "").toLowerCase();
  return (
    result.ok === false &&
    /(jwt|token).*(expired|invalid|malformed)|unauthori[sz]ed|not authenticated|session expired/.test(
      text
    )
  );
}