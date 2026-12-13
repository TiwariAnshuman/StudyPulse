import { useState } from "react";
import { Check, LoaderCircle } from "lucide-react";

import { useAuth } from "../../app/useAuth";
import { updateSettings } from "./settings.api";
import {
  SettingsField,
  SettingsLoading,
  SettingsMessage,
  SettingsPageShell,
} from "./SettingsPageShell";
import { useSettingsUser } from "./useSettingsUser";

function PersonalInformationForm({ user }) {
  const { refreshUser } = useAuth();
  const [displayName, setDisplayName] = useState(user.displayName || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    setError("");
    setNotice("");

    const name = displayName.trim();
    if (name.length < 2 || name.length > 50) {
      setError("Name must be between 2 and 50 characters.");
      return;
    }

    setSaving(true);
    try {
      await updateSettings({ displayName: name });
      await refreshUser();
      setNotice("Your display name has been saved.");
    } catch (saveError) {
      setError(saveError.message || "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-5 p-4 sm:p-6">
      <SettingsField
        id="settings-display-name"
        label="Display name"
        value={displayName}
        onChange={(event) => setDisplayName(event.target.value)}
        placeholder="Your name"
        maxLength={50}
        autoComplete="name"
        required
      />
      <SettingsField
        id="settings-email"
        label="Email address"
        value={user.email || ""}
        readOnly
        disabled
        hint="Email address changes are not currently supported."
      />
      <SettingsMessage error={error} notice={notice} />
      <button type="submit" disabled={saving} className="btn btn-primary w-full sm:w-auto">
        {saving ? <LoaderCircle size={17} className="animate-spin" /> : <Check size={17} />}
        {saving ? "Saving..." : "Save changes"}
      </button>
    </form>
  );
}

export default function PersonalInformationPage() {
  const { user, loading, error } = useSettingsUser();

  return (
    <SettingsPageShell
      title="Personal information"
      description="Choose the name shown across your StudyPulse account."
    >
      {loading ? (
        <SettingsLoading label="Loading your profile..." />
      ) : error ? (
        <SettingsMessage error={error} />
      ) : (
        <PersonalInformationForm key={user.id} user={user} />
      )}
    </SettingsPageShell>
  );
}
