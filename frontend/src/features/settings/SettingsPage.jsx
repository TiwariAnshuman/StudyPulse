import {
  Activity,
  BookOpenCheck,
  ChevronRight,
  CircleUserRound,
  Database,
  LockKeyhole,
  LogOut,
  Shield,
  UserRound,
} from "lucide-react";
import { Link } from "react-router-dom";

import { useAuth } from "../../app/useAuth";
import { PageContainer, PageHeader } from "../../components/ui/Page";
import LogoutButton from "../../layouts/LogoutButton";

const groups = [
  {
    title: "Account",
    description: "Your profile and how your study activity is organized.",
    items: [
      {
        title: "Personal information",
        description: "Update the name shown across StudyPulse.",
        path: "/settings/personal-information",
        icon: UserRound,
      },
      {
        title: "Study preferences",
        description: "Set your exam, timezone, and daily study target.",
        path: "/settings/study-preferences",
        icon: BookOpenCheck,
      },
      {
        title: "Heatmap settings",
        description: "Tune the activity thresholds on your study calendar.",
        path: "/settings/heatmap",
        icon: Activity,
      },
    ],
  },
  {
    title: "Security & privacy",
    description: "Protect your account and manage your information.",
    items: [
      {
        title: "Password & security",
        description: "Change your password or review recovery options.",
        path: "/settings/password-security",
        icon: LockKeyhole,
      },
      {
        title: "Data export",
        description: "Learn about downloading a copy of your study data.",
        path: "/settings/data-export",
        icon: Database,
      },
    ],
  },
];

function SettingLink({ item, danger = false }) {
  const Icon = item.icon;
  return (
    <Link
      to={item.path}
      className={`group flex min-h-[76px] items-center gap-4 rounded-panel border p-4 transition-colors focus-visible:outline-offset-2 sm:px-5 ${
        danger
          ? "border-danger/25 bg-danger-subtle/40 hover:bg-danger-subtle"
          : "border-line bg-surface hover:bg-tint"
      }`}
    >
      <span
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-control ${
          danger ? "bg-danger-subtle text-danger" : "bg-canvas text-primary"
        }`}
      >
        <Icon size={19} strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block text-sm font-semibold ${danger ? "text-danger" : "text-ink"}`}>
          {item.title}
        </span>
        <span className="mt-1 block text-sm leading-5 text-muted">
          {item.description}
        </span>
      </span>
      <ChevronRight
        size={19}
        aria-hidden="true"
        className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  const initials = (user?.displayName || user?.email || "S")
    .trim()
    .slice(0, 1)
    .toUpperCase();

  return (
    <PageContainer narrow>
      <PageHeader
        title="Settings"
        description="Make StudyPulse feel right for the way you study."
      />

      <section
        aria-label="Account identity"
        className="mb-8 flex items-center gap-4 rounded-panel border border-line bg-surface p-4 sm:p-5"
      >
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-lg font-semibold text-primary">
          {initials}
        </span>
        <span className="min-w-0">
          <span className="block truncate text-base font-semibold text-ink">
            {user?.displayName || "StudyPulse account"}
          </span>
          <span className="mt-0.5 block truncate text-sm text-muted">
            {user?.email}
          </span>
        </span>
        <CircleUserRound
          size={20}
          aria-hidden="true"
          className="ml-auto hidden shrink-0 text-muted sm:block"
        />
      </section>

      <div className="space-y-8">
        {groups.map((group) => (
          <section key={group.title} aria-labelledby={`settings-${group.title}`}>
            <div className="mb-3">
              <h2
                id={`settings-${group.title}`}
                className="text-base font-semibold text-ink"
              >
                {group.title}
              </h2>
              <p className="mt-1 text-sm leading-6 text-muted">
                {group.description}
              </p>
            </div>
            <div className="space-y-2">
              {group.items.map((item) => (
                <SettingLink key={item.path} item={item} />
              ))}
            </div>
          </section>
        ))}

        <section aria-labelledby="settings-danger">
          <div className="mb-3">
            <h2 id="settings-danger" className="text-base font-semibold text-ink">
              Danger zone
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted">
              Permanently remove your account and its StudyPulse data.
            </p>
          </div>
          <SettingLink
            danger
            item={{
              title: "Delete account",
              description: "This action is permanent and requires your password.",
              path: "/settings/delete-account",
              icon: Shield,
            }}
          />
        </section>

        <section aria-labelledby="settings-session">
          <div className="mb-3">
            <h2 id="settings-session" className="text-base font-semibold text-ink">
              Session
            </h2>
            <p className="mt-1 text-sm leading-6 text-muted">
              End your current StudyPulse session on this device.
            </p>
          </div>
          <div className="flex min-h-[76px] items-center gap-4 rounded-panel border border-line bg-surface p-4 sm:px-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-control bg-canvas text-muted">
              <LogOut size={19} strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-ink">Log out</span>
              <span className="mt-1 block text-sm leading-5 text-muted">
                Securely sign out and revoke this session.
              </span>
            </span>
            <LogoutButton
              className="btn btn-secondary min-h-10 shrink-0 px-3 sm:px-4"
              label="Log out"
              showIcon={false}
            />
          </div>
        </section>
      </div>
    </PageContainer>
  );
}
