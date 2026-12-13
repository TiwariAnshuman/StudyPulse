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

function StudyPreferencesForm({ user }) {
  const { refreshUser } = useAuth();
  const [examPreset, setExamPreset] = useState(user.examPreset || "");
  const [timezone, setTimezone] = useState(user.timezone || "Asia/Kolkata");
  const [dailyTargetMinutes, setDailyTargetMinutes] = useState(
    user.dailyTargetMinutes == null ? "" : String(user.dailyTargetMinutes),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    setError("");
    setNotice("");

    const target =
      dailyTargetMinutes.trim() === "" ? null : Number(dailyTargetMinutes);
    if (!examPreset.trim() || !timezone.trim()) {
      setError("Exam preset and timezone are required.");
      return;
    }
    if (target !== null && (!Number.isInteger(target) || target <= 0)) {
      setError("Daily target must be a positive whole number.");
      return;
    }

    setSaving(true);
    try {
      await updateSettings({
        examPreset: examPreset.trim(),
        timezone: timezone.trim(),
        dailyTargetMinutes: target,
      });
      await refreshUser();
      setNotice("Your study preferences have been saved.");
    } catch (saveError) {
      setError(saveError.message || "Unable to save your study preferences.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-5 p-4 sm:p-6">
      <SettingsField
        id="settings-exam-preset"
        label="Exam preset"
        value={examPreset}
        onChange={(event) => setExamPreset(event.target.value)}
        placeholder="e.g. NEET"
        maxLength={80}
        required
        hint="Enter the exam name you are preparing for."
      />
      <SettingsField
        id="settings-timezone"
        label="Timezone"
        value={timezone}
        onChange={(event) => setTimezone(event.target.value)}
        placeholder="Asia/Kolkata"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        required
        hint="Use an IANA timezone name, for example Asia/Kolkata or Europe/London."
      />
      <SettingsField
        id="settings-daily-target"
        label="Daily study target (minutes)"
        type="number"
        inputMode="numeric"
        min="1"
        step="1"
        value={dailyTargetMinutes}
        onChange={(event) => setDailyTargetMinutes(event.target.value)}
        placeholder="180"
        hint="Optional. Leave empty to remove your daily target."
      />
      <SettingsMessage error={error} notice={notice} />
      <button type="submit" disabled={saving} className="btn btn-primary w-full sm:w-auto">
        {saving ? <LoaderCircle size={17} className="animate-spin" /> : <Check size={17} />}
        {saving ? "Saving..." : "Save preferences"}
      </button>
    </form>
  );
}

export default function StudyPreferencesPage() {
  const { user, loading, error } = useSettingsUser();

  return (
    <SettingsPageShell
      title="Study preferences"
      description="Set the study context used across your dashboard and activity history."
    >
      {loading ? (
        <SettingsLoading />
      ) : error ? (
        <SettingsMessage error={error} />
      ) : (
        <StudyPreferencesForm key={user.id} user={user} />
      )}
    </SettingsPageShell>
  );
}
