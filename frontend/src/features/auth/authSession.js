
let accessToken = null;
const PENDING_LOGOUT_KEY = "studypulse:pending-logout";

export function setAccessToken(token) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

export function clearAccessToken() {
  accessToken = null;
}

export function markLogoutPending() {
  window.sessionStorage.setItem(PENDING_LOGOUT_KEY, "true");
}

export function clearLogoutPending() {
  window.sessionStorage.removeItem(PENDING_LOGOUT_KEY);
}

export function hasLogoutPending() {
  return window.sessionStorage.getItem(PENDING_LOGOUT_KEY) === "true";
}

export function getPendingLogoutNotice() {
  if (!hasLogoutPending()) return null;

  return {
    logoutWarning: true,
    notice:
      "A previous logout could not confirm server-side session revocation. Check your connection before signing in again.",
  };
}
