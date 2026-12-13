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

const DEFAULT_THRESHOLDS = {
  level1MaxMinutes: 29,
  level2MaxMinutes: 89,
  level3MaxMinutes: 179,
};

function HeatmapSettingsForm({ user }) {
  const { refreshUser } = useAuth();
  const [thresholds, setThresholds] = useState({
    ...DEFAULT_THRESHOLDS,
    ...user.heatmapThresholds,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function updateThreshold(field, value) {
    setThresholds((current) => ({
      ...current,
      [field]: value === "" ? "" : Number(value),
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    setError("");
    setNotice("");
    const values = {
      level1MaxMinutes: Number(thresholds.level1MaxMinutes),
      level2MaxMinutes: Number(thresholds.level2MaxMinutes),
      level3MaxMinutes: Number(thresholds.level3MaxMinutes),
    };
    if (
      Object.values(values).some((value) => !Number.isInteger(value) || value <= 0) ||
      values.level1MaxMinutes >= values.level2MaxMinutes ||
      values.level2MaxMinutes >= values.level3MaxMinutes
    ) {
      setError("Thresholds must be positive whole numbers in strictly increasing order.");
      return;
    }

    setSaving(true);
    try {
      await updateSettings({ heatmapThresholds: values });
      await refreshUser();
      setNotice("Your heatmap thresholds have been saved.");
    } catch (saveError) {
      setError(saveError.message || "Unable to save heatmap settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card space-y-5 p-4 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["level1MaxMinutes", "Level 1 upper limit (minutes)", "1"],
          ["level2MaxMinutes", "Level 2 upper limit (minutes)", "2"],
          ["level3MaxMinutes", "Level 3 upper limit (minutes)", "3"],
        ].map(([field, label, min]) => (
          <SettingsField
            key={field}
            id={`settings-${field}`}
            label={label}
            type="number"
            inputMode="numeric"
            min={min}
            step="1"
            value={thresholds[field]}
            onChange={(event) => updateThreshold(field, event.target.value)}
            required
          />
        ))}
      </div>
      <div className="rounded-control bg-canvas p-4 text-sm leading-6 text-muted">
        <p className="font-medium text-ink">Activity level preview</p>
        <ul className="mt-2 space-y-1">
          <li>Level 1: 1–{thresholds.level1MaxMinutes || "—"} minutes</li>
          <li>Level 2: above Level 1 to {thresholds.level2MaxMinutes || "—"} minutes</li>
          <li>Level 3: above Level 2 to {thresholds.level3MaxMinutes || "—"} minutes</li>
          <li>Level 4: above Level 3</li>
        </ul>
      </div>
      <SettingsMessage error={error} notice={notice} />
      <button type="submit" disabled={saving} className="btn btn-primary w-full sm:w-auto">
        {saving ? <LoaderCircle size={17} className="animate-spin" /> : <Check size={17} />}
        {saving ? "Saving..." : "Save thresholds"}
      </button>
    </form>
  );
}

export default function HeatmapSettingsPage() {
  const { user, loading, error } = useSettingsUser();

  return (
    <SettingsPageShell
      title="Heatmap settings"
      description="Control how study minutes map to the activity levels on your consistency calendar."
    >
      {loading ? (
        <SettingsLoading />
      ) : error ? (
        <SettingsMessage error={error} />
      ) : (
        <HeatmapSettingsForm key={user.id} user={user} />
      )}
    </SettingsPageShell>
  );
}
