import { env } from "../../config/env.js";

const REFRESH_COOKIE = "sp_refresh";

function cookieOptions() {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: env.NODE_ENV === "production" ? "none" : "lax",
    path: "/api/v1/auth",
  };
}

export function setRefreshCookie(res, token, expiresAt) {
  const maxAge = Math.max(0, expiresAt.getTime() - Date.now());

  res.cookie(REFRESH_COOKIE, token, {
    ...cookieOptions(),
    maxAge,
  });
}

export function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE, cookieOptions());
}

export { REFRESH_COOKIE };
