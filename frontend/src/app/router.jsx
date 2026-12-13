
import { createBrowserRouter } from "react-router-dom";

// Route protection and application layout
import ProtectedRoute from "./ProtectedRoute";
import AppLayout from "../layouts/AppLayout";

// Public pages
import LandingPage from "../features/landing/LandingPage";
import LoginPage from "../pages/LoginPage";
import ForgotPasswordPage from "../pages/ForgotPasswordPage";
import ResetPasswordPage from "../pages/ResetPasswordPage";
import RegistrationPage from "../pages/RegestrationPage";
import NotFoundPage from "../pages/NotFoundPage";
import ConnectionCheckPage from "../pages/ConnectionCheckPage";

// Protected application pages
import DashboardPage from "../pages/DashboardPage";
import SubjectsPage from "../features/subjects/SubjectsPage";
import TasksPage from "../features/tasks/TaskPage";
import SessionsPage from "../features/sessions/SessionsPage";
import TimerPage from "../features/timer/TimerPage";
import TestsPage from "../features/tests/TestsPage";
import TestDetail from "../features/tests/components/TestDetails";
import AnalyticsPage from "../features/analytics/AnalyticsPage";
import SettingsPage from "../features/settings/SettingsPage";
import PersonalInformationPage from "../features/settings/PersonalInformationPage";
import StudyPreferencesPage from "../features/settings/StudyPreferencesPage";
import HeatmapSettingsPage from "../features/settings/HeatmapSettingsPage";
import AccountSecurity from "../features/settings/AccountSecurity";
import DataExportPage from "../features/settings/DataExportPage";
import DeleteAccountPage from "../features/settings/DeleteAccountPage";

export const router = createBrowserRouter([
  // ==========================================
  // PUBLIC ROUTES
  // Accessible without authentication
  // ==========================================

  {
    path: "/",
    element: <LandingPage />,
  },
  {
    path: "/register",
    element: <RegistrationPage />,
  },
  {
    path: "/login",
    element: <LoginPage />,
  },
  {
    path: "/forgot-password",
    element: <ForgotPasswordPage />,
  },
  {
    path: "/reset-password",
    element: <ResetPasswordPage />,
  },
  {
    path: "/connection-check",
    element: <ConnectionCheckPage />,
  },

  // ==========================================
  // PROTECTED APPLICATION ROUTES
  // Authentication required
  // ==========================================

  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppLayout />,
        children: [
          {
            path: "/dashboard",
            element: <DashboardPage />,
          },
          {
            path: "/subjects",
            element: <SubjectsPage />,
          },
          {
            path: "/tasks",
            element: <TasksPage />,
          },
          {
            path: "/sessions",
            element: <SessionsPage />,
          },
          {
            path: "/timer",
            element: <TimerPage />,
          },
          {
            path: "/tests",
            element: <TestsPage />,
          },
          {
            path: "/tests/:testId",
            element: <TestDetail />,
          },
          {
            path: "/analytics",
            element: <AnalyticsPage />,
          },
          {
            path: "/settings",
            element: <SettingsPage />,
          },
          {
            path: "/settings/personal-information",
            element: <PersonalInformationPage />,
          },
          {
            path: "/settings/study-preferences",
            element: <StudyPreferencesPage />,
          },
          {
            path: "/settings/heatmap",
            element: <HeatmapSettingsPage />,
          },
          {
            path: "/settings/password-security",
            element: <AccountSecurity />,
          },
          {
            path: "/settings/data-export",
            element: <DataExportPage />,
          },
          {
            path: "/settings/delete-account",
            element: <DeleteAccountPage />,
          },
        ],
      },
    ],
  },

  // ==========================================
  // NOT FOUND
  // ==========================================

  {
    path: "*",
    element: <NotFoundPage />,
  },
]);
