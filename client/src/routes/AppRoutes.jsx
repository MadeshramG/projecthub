import { Route, Routes } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import DashboardLayout from '../layouts/DashboardLayout';
import { GuestOnlyRoute, ProtectedRoute } from './ProtectedRoute';

// Public Pages
import LandingPage from '../pages/public/LandingPage';
import ProjectsMarketplacePage from '../pages/public/ProjectsMarketplacePage';
import ProjectDetailPage from '../pages/public/ProjectDetailPage';
import FindTeammatesPage from '../pages/public/FindTeammatesPage';
import StudentPortfolioPage from '../pages/public/StudentPortfolioPage';
import OrganizationPublicPage from '../pages/public/OrganizationPublicPage';
import VerifyCertificatePage from '../pages/public/VerifyCertificatePage';
import LeaderboardPage from '../pages/public/LeaderboardPage';
import {
  ContactPage,
  FaqPage,
  NotFoundPage,
  PrivacyPage,
  TermsPage,
} from '../pages/public/StaticPages';

// Auth Pages
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';
import VerifyEmailPage from '../pages/auth/VerifyEmailPage';

// Student Pages
import StudentDashboardPage from '../pages/student/StudentDashboardPage';
import StudentApplicationsPage from '../pages/student/StudentApplicationsPage';
import StudentProjectsPage from '../pages/student/StudentProjectsPage';
import StudentTeamsPage from '../pages/student/StudentTeamsPage';
import StudentProfileSettingsPage from '../pages/student/StudentProfileSettingsPage';
import StudentPortfolioShortcutPage from '../pages/student/StudentPortfolioShortcutPage';

// Organization & Shared Project Management Pages
import OrganizationDashboardPage from '../pages/organization/OrganizationDashboardPage';
import OrganizationProjectsPage from '../pages/organization/OrganizationProjectsPage';
import OrganizationApplicationsPage from '../pages/organization/OrganizationApplicationsPage';
import OrganizationProfilePage from '../pages/organization/OrganizationProfilePage';
import OrganizationTeamsPage from '../pages/organization/OrganizationTeamsPage';
import ProjectFormPage from '../pages/organization/ProjectFormPage';
import ProjectApplicantsPage from '../pages/organization/ProjectApplicantsPage';

// Workspace & Notifications
import ProjectWorkspacePage from '../pages/workspace/ProjectWorkspacePage';
import NotificationCenterPage from '../pages/shared/NotificationCenterPage';

// Admin Pages
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import AdminUsersPage from '../pages/admin/AdminUsersPage';
import AdminOrganizationsPage from '../pages/admin/AdminOrganizationsPage';
import AdminVerificationsPage from '../pages/admin/AdminVerificationsPage';
import AdminProjectsPage from '../pages/admin/AdminProjectsPage';
import AdminReportsPage from '../pages/admin/AdminReportsPage';
import AdminAnalyticsPage from '../pages/admin/AdminAnalyticsPage';
import AdminSettingsPage from '../pages/admin/AdminSettingsPage';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<LandingPage />} />
        <Route path="/projects" element={<ProjectsMarketplacePage />} />
        <Route path="/projects/:id" element={<ProjectDetailPage />} />
        <Route path="/find-teammates" element={<FindTeammatesPage />} />
        <Route path="/portfolio/:slug" element={<StudentPortfolioPage />} />
        <Route path="/organizations/:id" element={<OrganizationPublicPage />} />
        <Route path="/verify-certificate" element={<VerifyCertificatePage />} />
        <Route path="/verify-certificate/:code" element={<VerifyCertificatePage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />

        <Route
          path="/login"
          element={
            <GuestOnlyRoute>
              <LoginPage />
            </GuestOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <GuestOnlyRoute>
              <RegisterPage />
            </GuestOnlyRoute>
          }
        />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
      </Route>

      {/* Protected Student Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['STUDENT']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/student/dashboard" element={<StudentDashboardPage />} />
        <Route path="/student/applications" element={<StudentApplicationsPage />} />
        <Route path="/student/projects" element={<StudentProjectsPage />} />
        <Route path="/student/teams" element={<StudentTeamsPage />} />
        <Route path="/student/portfolio" element={<StudentPortfolioShortcutPage />} />
        <Route path="/student/settings" element={<StudentProfileSettingsPage />} />
      </Route>

      {/* Protected Organization Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['ORGANIZATION']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/organization/dashboard" element={<OrganizationDashboardPage />} />
        <Route path="/organization/projects" element={<OrganizationProjectsPage />} />
        <Route path="/organization/applications" element={<OrganizationApplicationsPage />} />
        <Route path="/organization/teams" element={<OrganizationTeamsPage />} />
        <Route path="/organization/profile" element={<OrganizationProfilePage />} />
        <Route path="/organization/settings" element={<OrganizationProfilePage />} />
      </Route>

      {/* Shared Project Creation, Applicants, Workspace & Notifications */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['STUDENT', 'ORGANIZATION', 'ADMIN']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/projects/new" element={<ProjectFormPage />} />
        <Route path="/projects/:id/edit" element={<ProjectFormPage />} />
        <Route path="/projects/:id/applicants" element={<ProjectApplicantsPage />} />
        <Route path="/workspace/:projectId" element={<ProjectWorkspacePage />} />
        <Route path="/notifications" element={<NotificationCenterPage />} />
      </Route>

      {/* Protected Admin Routes */}
      <Route
        element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
        <Route path="/admin/users" element={<AdminUsersPage />} />
        <Route path="/admin/organizations" element={<AdminOrganizationsPage />} />
        <Route path="/admin/verifications" element={<AdminVerificationsPage />} />
        <Route path="/admin/projects" element={<AdminProjectsPage />} />
        <Route path="/admin/reports" element={<AdminReportsPage />} />
        <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
        <Route path="/admin/settings" element={<AdminSettingsPage />} />
      </Route>

      {/* 404 Fallback */}
      <Route element={<PublicLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
