import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, LoaderCircle } from "lucide-react";

import Brand from "../components/ui/Brand";
import { requestPasswordReset } from "../features/auth/auth.api";

const GENERIC_NOTICE =
  "If an account exists for that email and delivery is available, a reset link may arrive shortly. If nothing arrives, please try again later.";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");
    setNotice("");

    try {
      const response = await requestPasswordReset(email.trim());
      setNotice(response?.message ?? GENERIC_NOTICE);
    } catch (requestError) {
      setError(
        requestError.message || "Unable to submit the request. Please try again.",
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
            Forgot your password?
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted">
            Enter your account email. If an account exists, we’ll provide the
            next steps without confirming account membership.
          </p>

          {error && (
            <p
              role="alert"
              className="mt-6 rounded-control border border-danger/30 bg-danger-subtle px-4 py-3 text-sm text-danger"
            >
              {error}
            </p>
          )}

          {notice && (
            <p
              role="status"
              className="mt-6 rounded-control border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary"
            >
              {notice}
            </p>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="email" className="field-label">
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                disabled={loading}
                className="field"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn btn-primary w-full"
            >
              {loading ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  Send reset instructions
                  <ArrowRight size={18} />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Remembered your password?{" "}
            <Link
              to="/login"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Back to sign in
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
