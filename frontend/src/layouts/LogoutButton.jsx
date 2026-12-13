import { useState } from "react";
import { LoaderCircle, LogOut } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../app/useAuth";
import {
  clearLogoutPending,
  markLogoutPending,
} from "../features/auth/authSession";

export default function LogoutButton({
  className = "",
  label = "Log out",
  showIcon = true,
}) {
  const navigate = useNavigate();
  const { logout, clearAuth } = useAuth();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    if (loading) return;
    setLoading(true);
    let notice;
    let logoutWarning = false;

    try {
      await logout();
      clearLogoutPending();
      notice = "You have been securely signed out.";
    } catch (logoutError) {
      markLogoutPending();
      notice =
        `Server-side session revocation could not be confirmed. ${
          logoutError.message || "Check your connection and try again."
        }`;
      logoutWarning = true;
    } finally {
      const exitNotice = { notice, logoutWarning };
      clearAuth(exitNotice);
      navigate("/login", {
        replace: true,
        state: exitNotice,
      });
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className={className}
      aria-label={loading ? "Logging out" : label}
    >
      {loading ? (
        <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
      ) : (
        showIcon && <LogOut size={17} aria-hidden="true" />
      )}
      {loading ? "Logging out..." : label}
    </button>
  );
}
