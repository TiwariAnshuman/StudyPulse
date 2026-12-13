import { Database } from "lucide-react";

import {
  SettingsMessage,
  SettingsPageShell,
} from "./SettingsPageShell";

export default function DataExportPage() {
  return (
    <SettingsPageShell
      title="Data export"
      description="Learn how to get a portable copy of your StudyPulse information."
    >
      <section className="card p-5 sm:p-6">
        <span className="flex h-11 w-11 items-center justify-center rounded-control bg-canvas text-muted">
          <Database size={20} aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-base font-semibold text-ink">
          Export is not available yet
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          StudyPulse does not currently provide a JSON or CSV export API. No
          download has been started, and this screen will be updated when a
          supported export service is available.
        </p>
        <SettingsMessage
          error=""
          notice="Your account data remains stored in StudyPulse and is not changed by visiting this page."
        />
      </section>
    </SettingsPageShell>
  );
}
