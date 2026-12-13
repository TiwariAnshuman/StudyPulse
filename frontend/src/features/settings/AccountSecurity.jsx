import { useState } from "react";
import { Eye, EyeOff, KeyRound, LoaderCircle } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import { useAuth } from "../../app/useAuth";
import { changePassword } from "./settings.api";
import {
  SettingsMessage,
  SettingsPageShell,
} from "./SettingsPageShell";

export default function AccountSecurity() {
  const navigate = useNavigate();
  const { clearAuth } = useAuth();
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [visible, setVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function updatePassword(field, value) {
    setPasswords((current) => ({ ...current, [field]: value }));
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    setError("");

    if (passwords.newPassword !== passwords.confirmPassword) {
      setError("New passwords do not match.");
      return;
    }
    if (passwords.newPassword === passwords.currentPassword) {
      setError("New password must be different from the current password.");
      return;
    }

    setSaving(true);
    try {
      await changePassword(passwords);
      clearAuth({
        notice: "Password changed. Sign in again with your new password.",
      });
      navigate("/login", {
        replace: true,
        state: { notice: "Password changed. Sign in again with your new password." },
      });
    } catch (saveError) {
      setError(saveError.message || "Unable to change your password.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SettingsPageShell
      title="Password & security"
      description="Change your password to keep your StudyPulse account secure."
    >
      <form onSubmit={handleSubmit} className="card space-y-5 p-4 sm:p-6">
        {[
          ["currentPassword", "Current password", "current-password"],
          ["newPassword", "New password", "new-password"],
          ["confirmPassword", "Confirm new password", "new-password"],
        ].map(([field, label, autoComplete]) => (
          <div key={field}>
            <label htmlFor={`settings-${field}`} className="field-label">
              {label}
            </label>
            <div className="relative">
              <input
                id={`settings-${field}`}
                type={visible ? "text" : "password"}
                autoComplete={autoComplete}
                minLength={field === "currentPassword" ? undefined : 10}
                maxLength={128}
                value={passwords[field]}
                onChange={(event) => updatePassword(field, event.target.value)}
                required
                disabled={saving}
                className="field pr-12"
              />
              <button
                type="button"
                onClick={() => setVisible((current) => !current)}
                aria-label={visible ? "Hide password" : "Show password"}
                aria-pressed={visible}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-control text-muted hover:text-ink"
              >
                {visible ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>
        ))}
        <p className="text-sm leading-6 text-muted">
          Passwords must be between 10 and 128 characters. You will need to sign
          in again after changing your password.
        </p>
        <SettingsMessage error={error} />
        <button type="submit" disabled={saving} className="btn btn-primary w-full sm:w-auto">
          {saving ? <LoaderCircle size={17} className="animate-spin" /> : <KeyRound size={17} />}
          {saving ? "Changing password..." : "Change password"}
        </button>
        <p className="text-sm text-muted">
          Need to reset a forgotten password?{" "}
          <Link to="/forgot-password" className="font-medium text-primary underline-offset-4 hover:underline">
            Recover your password
          </Link>
        </p>
      </form>
    </SettingsPageShell>
  );
}
