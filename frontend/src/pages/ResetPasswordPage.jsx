import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";

import Brand from "../components/ui/Brand";
import { resetPassword } from "../features/auth/auth.api";

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const [token] = useState(() =>
    new URLSearchParams(window.location.hash.slice(1)).get("token") ?? "",
  );
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(
    token ? "" : "This reset link is incomplete. Request a new one.",
  );

  useEffect(() => {
    if (token) {
      window.history.replaceState(
        window.history.state,
        "",
        `${window.location.pathname}${window.location.search}`,
      );
    }
  }, [token]);

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    setError("");

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await resetPassword({
        token,
        newPassword,
        confirmPassword,
      });

      navigate("/login", {
        replace: true,
        state: { notice: "Password reset successfully. Sign in with your new password." },
      });
    } catch (requestError) {
      setError(
        requestError.message || "Unable to reset your password. Request a new link.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-[100dvh] bg-canvas px-4 py-8 text-ink sm:px-6">
      <div className="mx-auto flex min-h-[80dvh] w-full max-w-md flex-col justify-center">
        <Link
          to="/"
          className="mb-6 inline-flex min-h-11 w-fit items-center rounded-control"
        >
          <Brand />
        </Link>

        <section className="card p-6 sm:p-8">
          <h1 className="text-[25px] font-semibold leading-tight tracking-tight sm:text-[32px]">
            Choose a new password
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            Use at least 10 characters. Reset links expire after 20 minutes and
            can only be used once.
          </p>

          {error && (
            <p
              role="alert"
              className="mt-6 rounded-control border border-danger/30 bg-danger-subtle px-4 py-3 text-sm text-danger"
            >
              {error}
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="new-password" className="field-label">
                New password
              </label>
              <div className="relative">
                <input
                  id="new-password"
                  type={showPasswords ? "text" : "password"}
                  autoComplete="new-password"
                  minLength={10}
                  maxLength={128}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  required
                  disabled={loading || !token}
                  className="field pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords((visible) => !visible)}
                  aria-label={showPasswords ? "Hide passwords" : "Show passwords"}
                  aria-pressed={showPasswords}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-control text-muted hover:text-ink"
                >
                  {showPasswords ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="confirm-password" className="field-label">
                Confirm new password
              </label>
              <input
                id="confirm-password"
                type={showPasswords ? "text" : "password"}
                autoComplete="new-password"
                minLength={10}
                maxLength={128}
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                disabled={loading || !token}
                className="field"
              />
            </div>

            <button
              type="submit"
              disabled={loading || !token}
              className="btn btn-primary w-full"
            >
              {loading ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Resetting password...
                </>
              ) : (
                <>
                  Reset password
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Need another link?{" "}
            <Link
              to="/forgot-password"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Request a reset
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
