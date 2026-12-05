import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Trash2,
} from "lucide-react";

import { useAuth } from "../../app/useAuth";
import {
  changePassword,
  deleteAccount as deleteAccountRequest,
} from "./settings.api";

function SecuritySection({ title, description, children }) {
  return (
    <section className="card p-4 sm:p-6">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      <p className="mt-1 text-sm leading-6 text-muted">{description}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  visible,
  onToggle,
  autoComplete,
}) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          minLength={id === "current-password" ? undefined : 10}
          maxLength={128}
          value={value}
          onChange={onChange}
          required
          className="field pr-12"
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-control text-muted hover:text-ink"
        >
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
    </div>
  );
}

export default function AccountSecurity() {
  const navigate = useNavigate();
  const { clearAuth } = useAuth();
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  function updatePassword(field, value) {
    setPasswords((current) => ({ ...current, [field]: value }));
    setPasswordError("");
  }

  async function handlePasswordChange(event) {
    event.preventDefault();

    if (passwordSaving) return;

    setPasswordError("");

    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError("New passwords do not match.");
      return;
    }

    if (passwords.newPassword === passwords.currentPassword) {
      setPasswordError("New password must be different from the current password.");
      return;
    }

    setPasswordSaving(true);

    try {
      await changePassword(passwords);
      clearAuth();
      navigate("/login", {
        replace: true,
        state: { notice: "Password changed. Sign in again with your new password." },
      });
    } catch (error) {
      setPasswordError(error.message || "Unable to change your password.");
    } finally {
      setPasswordSaving(false);
    }
  }

  function closeDeleteDialog() {
    if (deleting) return;
    setDeleteOpen(false);
    setDeletePassword("");
    setDeleteConfirmed(false);
    setDeleteError("");
  }

  async function handleDeleteAccount(event) {
    event.preventDefault();

    if (deleting || !deleteConfirmed) return;

    setDeleteError("");
    setDeleting(true);

    try {
      await deleteAccountRequest(deletePassword);
      clearAuth();
      navigate("/login", {
        replace: true,
        state: {
          notice: "Your account and StudyPulse data have been permanently deleted.",
        },
      });
    } catch (error) {
      setDeleteError(error.message || "Unable to delete your account.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <SecuritySection
        title="Change password"
        description="Verify your current password before choosing a new one. You’ll need to sign in again after the change."
      >
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <PasswordField
            id="current-password"
            label="Current password"
            value={passwords.currentPassword}
            onChange={(event) => updatePassword("currentPassword", event.target.value)}
            visible={passwordVisible}
            onToggle={() => setPasswordVisible((visible) => !visible)}
            autoComplete="current-password"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <PasswordField
              id="new-password"
              label="New password"
              value={passwords.newPassword}
              onChange={(event) => updatePassword("newPassword", event.target.value)}
              visible={passwordVisible}
              onToggle={() => setPasswordVisible((visible) => !visible)}
              autoComplete="new-password"
            />
            <PasswordField
              id="confirm-new-password"
              label="Confirm new password"
              value={passwords.confirmPassword}
              onChange={(event) => updatePassword("confirmPassword", event.target.value)}
              visible={passwordVisible}
              onToggle={() => setPasswordVisible((visible) => !visible)}
              autoComplete="new-password"
            />
          </div>

          {passwordError && (
            <p role="alert" className="text-sm font-medium text-danger">
              {passwordError}
            </p>
          )}

          <button
            type="submit"
            disabled={passwordSaving}
            className="btn btn-primary w-full sm:w-auto"
          >
            {passwordSaving ? (
              <LoaderCircle size={17} className="animate-spin" />
            ) : (
              <LockKeyhole size={17} />
            )}
            {passwordSaving ? "Changing password..." : "Change password"}
          </button>
        </form>
      </SecuritySection>

      <SecuritySection
        title="Delete account"
        description="Permanently remove your account and all StudyPulse records owned by it."
      >
        <button
          type="button"
          onClick={() => {
            setDeleteError("");
            setDeleteOpen(true);
          }}
          className="btn w-full border border-danger/30 text-danger hover:bg-danger-subtle sm:w-auto"
        >
          <Trash2 size={17} />
          Delete account
        </button>
      </SecuritySection>

      {deleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeDeleteDialog();
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") closeDeleteDialog();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            aria-describedby="delete-account-warning"
            className="card w-full max-w-lg p-5 shadow-xl sm:p-7"
          >
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-danger-subtle p-2 text-danger">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h2
                  id="delete-account-title"
                  className="text-lg font-semibold text-ink"
                >
                  Permanently delete your account?
                </h2>
                <p
                  id="delete-account-warning"
                  className="mt-2 text-sm leading-6 text-muted"
                >
                  This cannot be undone. Your account, subjects, tasks, study
                  sessions, timer, test results, and active sessions will be
                  permanently removed.
                </p>
              </div>
            </div>

            <form onSubmit={handleDeleteAccount} className="mt-5 space-y-4">
              <div>
                <label htmlFor="delete-current-password" className="field-label">
                  Current password
                </label>
                <div className="relative">
                  <input
                    id="delete-current-password"
                    type={deleteVisible ? "text" : "password"}
                    autoComplete="current-password"
                    maxLength={128}
                    value={deletePassword}
                    onChange={(event) => setDeletePassword(event.target.value)}
                    required
                    disabled={deleting}
                    className="field pr-12"
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setDeleteVisible((visible) => !visible)}
                    aria-label={deleteVisible ? "Hide current password" : "Show current password"}
                    aria-pressed={deleteVisible}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-control text-muted hover:text-ink"
                  >
                    {deleteVisible ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              <label className="flex items-start gap-3 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={deleteConfirmed}
                  onChange={(event) => setDeleteConfirmed(event.target.checked)}
                  disabled={deleting}
                  className="mt-1 accent-danger"
                />
                <span>I understand this action is permanent and cannot be undone.</span>
              </label>

              {deleteError && (
                <p role="alert" className="text-sm font-medium text-danger">
                  {deleteError}
                </p>
              )}

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeDeleteDialog}
                  disabled={deleting}
                  className="btn w-full border border-line text-ink hover:bg-canvas sm:w-auto"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleting || !deleteConfirmed || !deletePassword}
                  className="btn w-full bg-danger text-white hover:opacity-90 disabled:opacity-50 sm:w-auto"
                >
                  {deleting ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : (
                    <Trash2 size={17} />
                  )}
                  {deleting ? "Deleting account..." : "Permanently delete account"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
