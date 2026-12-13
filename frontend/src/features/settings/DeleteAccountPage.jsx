import { useState } from "react";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  LoaderCircle,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../app/useAuth";
import { deleteAccount } from "./settings.api";
import {
  SettingsMessage,
  SettingsPageShell,
} from "./SettingsPageShell";

export default function DeleteAccountPage() {
  const navigate = useNavigate();
  const { clearAuth } = useAuth();
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (deleting || !confirmed) return;
    setError("");
    setDeleting(true);

    try {
      await deleteAccount(password);
      clearAuth({
        notice: "Your account and StudyPulse data have been permanently deleted.",
      });
      navigate("/login", {
        replace: true,
        state: {
          notice: "Your account and StudyPulse data have been permanently deleted.",
        },
      });
    } catch (deleteError) {
      setError(deleteError.message || "Unable to delete your account.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <SettingsPageShell
      title="Delete account"
      description="Permanently remove your account and the StudyPulse data owned by it."
    >
      <section className="rounded-panel border border-danger/30 bg-surface p-4 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-danger-subtle text-danger">
            <AlertTriangle size={20} aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-danger">
              This action cannot be undone
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted">
              Your account, subjects, tasks, study sessions, timer, test
              results, and active sessions will be permanently deleted.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="delete-account-password" className="field-label">
              Verify with your current password
            </label>
            <div className="relative">
              <input
                id="delete-account-password"
                type={visible ? "text" : "password"}
                autoComplete="current-password"
                maxLength={128}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                disabled={deleting}
                className="field pr-12"
              />
              <button
                type="button"
                onClick={() => setVisible((current) => !current)}
                aria-label={visible ? "Hide current password" : "Show current password"}
                aria-pressed={visible}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-control text-muted hover:text-ink"
              >
                {visible ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>
          <label className="flex min-h-11 items-start gap-3 text-sm leading-6 text-ink">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(event) => setConfirmed(event.target.checked)}
              disabled={deleting}
              className="mt-1 accent-danger"
            />
            <span>I understand this will permanently delete my account and data.</span>
          </label>
          <SettingsMessage error={error} />
          <button
            type="submit"
            disabled={deleting || !confirmed || !password}
            className="btn w-full bg-danger text-white hover:opacity-90 sm:w-auto"
          >
            {deleting ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <Trash2 size={17} />
            )}
            {deleting ? "Deleting account..." : "Permanently delete account"}
          </button>
        </form>
      </section>
    </SettingsPageShell>
  );
}
