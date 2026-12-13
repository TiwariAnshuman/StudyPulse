import { ChevronLeft, LoaderCircle } from "lucide-react";
import { Link } from "react-router-dom";

import { PageContainer, PageHeader } from "../../components/ui/Page";

export function SettingsPageShell({ title, description, children }) {
  return (
    <PageContainer narrow>
      <Link
        to="/settings"
        className="mb-4 inline-flex min-h-11 items-center gap-1 rounded-control pr-2 text-sm font-medium text-primary hover:underline"
      >
        <ChevronLeft size={18} aria-hidden="true" />
        Back to settings
      </Link>
      <PageHeader title={title} description={description} />
      {children}
    </PageContainer>
  );
}

export function SettingsField({ id, label, hint, ...inputProps }) {
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <input
        {...inputProps}
        id={id}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className={`field ${inputProps.className || ""}`}
      />
      {hint && (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      )}
    </div>
  );
}

export function SettingsLoading({ label = "Loading settings..." }) {
  return (
    <div className="card flex min-h-32 items-center justify-center gap-3 p-6 text-sm text-muted">
      <LoaderCircle size={19} className="animate-spin" aria-hidden="true" />
      {label}
    </div>
  );
}

export function SettingsMessage({ error, notice }) {
  return (
    <>
      {error && (
        <p role="alert" className="rounded-control bg-danger-subtle px-4 py-3 text-sm font-medium text-danger">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="rounded-control bg-primary-subtle px-4 py-3 text-sm font-medium text-primary">
          {notice}
        </p>
      )}
    </>
  );
}
