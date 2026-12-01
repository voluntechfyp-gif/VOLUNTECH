import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicOnlyRoute } from './PublicOnlyRoute';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';

// Layouts
import { AuthLayout } from '../components/layout/AuthLayout';
import { DashboardLayout } from '../components/layout/DashboardLayout';

// Auth Pages (Lazy loaded)
const LoginPage = lazy(() =>
  import('../pages/auth/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('../pages/auth/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('../pages/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('../pages/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);

// Common Pages
const NotFoundPage = lazy(() =>
  import('../pages/common/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const UnauthorizedPage = lazy(() =>
  import('../pages/common/UnauthorizedPage').then((m) => ({ default: m.UnauthorizedPage }))
);
const AccountSuspendedPage = lazy(() =>
  import('../pages/common/AccountSuspendedPage').then((m) => ({ default: m.AccountSuspendedPage }))
);
const NgoPendingVerificationPage = lazy(() =>
  import('../pages/common/NgoPendingVerificationPage').then((m) => ({
    default: m.NgoPendingVerificationPage,
  }))
);
const PublicVerifyTranscriptPage = lazy(() =>
  import('../pages/common/PublicVerifyTranscriptPage').then((m) => ({
    default: m.PublicVerifyTranscriptPage,
  }))
);
const NotificationsPage = lazy(() =>
  import('../pages/common/NotificationsPage').then((m) => ({
    default: m.NotificationsPage,
  }))
);

// Student Pages
const StudentDashboardPage = lazy(() =>
  import('../pages/student/StudentDashboardPage').then((m) => ({ default: m.StudentDashboardPage }))
);
const StudentOpportunitiesPage = lazy(() =>
  import('../pages/student/StudentOpportunitiesPage').then((m) => ({
    default: m.StudentOpportunitiesPage,
  }))
);
const StudentEventsPage = lazy(() =>
  import('../pages/student/StudentEventsPage').then((m) => ({ default: m.StudentEventsPage }))
);
const StudentEventDetailsPage = lazy(() =>
  import('../pages/student/StudentEventDetailsPage').then((m) => ({
    default: m.StudentEventDetailsPage,
  }))
);
const StudentProfilePage = lazy(() =>
  import('../pages/student/StudentProfilePage').then((m) => ({ default: m.StudentProfilePage }))
);
const StudentAchievementsPage = lazy(() =>
  import('../pages/student/StudentAchievementsPage').then((m) => ({
    default: m.StudentAchievementsPage,
  }))
);
const StudentQrScannerPage = lazy(() =>
  import('../pages/student/StudentQrScannerPage').then((m) => ({
    default: m.StudentQrScannerPage,
  }))
);

// NGO Pages
const NgoDashboardPage = lazy(() =>
  import('../pages/ngo/NgoDashboardPage').then((m) => ({ default: m.NgoDashboardPage }))
);
const NgoEventsPage = lazy(() =>
  import('../pages/ngo/NgoEventsPage').then((m) => ({ default: m.NgoEventsPage }))
);
const NgoCreateEventPage = lazy(() =>
  import('../pages/ngo/NgoCreateEventPage').then((m) => ({ default: m.NgoCreateEventPage }))
);
const NgoApplicantsPage = lazy(() =>
  import('../pages/ngo/NgoApplicantsPage').then((m) => ({ default: m.NgoApplicantsPage }))
);
const NgoQrAttendancePage = lazy(() =>
  import('../pages/ngo/NgoQrAttendancePage').then((m) => ({ default: m.NgoQrAttendancePage }))
);
const NgoRosterPage = lazy(() =>
  import('../pages/ngo/NgoRosterPage').then((m) => ({ default: m.NgoRosterPage }))
);
const NgoBroadcastPage = lazy(() =>
  import('../pages/ngo/NgoBroadcastPage').then((m) => ({ default: m.NgoBroadcastPage }))
);
const NgoAnalyticsPage = lazy(() =>
  import('../pages/ngo/NgoAnalyticsPage').then((m) => ({ default: m.NgoAnalyticsPage }))
);
const NgoSettingsPage = lazy(() =>
  import('../pages/ngo/NgoSettingsPage').then((m) => ({ default: m.NgoSettingsPage }))
);

// Admin Pages
const AdminDashboardPage = lazy(() =>
  import('../pages/admin/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminNgoVerificationPage = lazy(() =>
  import('../pages/admin/AdminNgoVerificationPage').then((m) => ({
    default: m.AdminNgoVerificationPage,
  }))
);
const AdminBatchApprovalPage = lazy(() =>
  import('../pages/admin/AdminBatchApprovalPage').then((m) => ({
    default: m.AdminBatchApprovalPage,
  }))
);
const AdminUserManagementPage = lazy(() =>
  import('../pages/admin/AdminUserManagementPage').then((m) => ({
    default: m.AdminUserManagementPage,
  }))
);
const AdminDisputesPage = lazy(() =>
  import('../pages/admin/AdminDisputesPage').then((m) => ({ default: m.AdminDisputesPage }))
);
const AdminTaxonomyPage = lazy(() =>
  import('../pages/admin/AdminTaxonomyPage').then((m) => ({ default: m.AdminTaxonomyPage }))
);
const AdminAnalyticsPage = lazy(() =>
  import('../pages/admin/AdminAnalyticsPage').then((m) => ({ default: m.AdminAnalyticsPage }))
);

// Root index redirector component
const RootRedirector = () => {
  const { isAuthenticated, getHomeRoute, isSuspended } = useAuth();
  if (isAuthenticated) {
    if (isSuspended) return <Navigate to="/suspended" replace />;
    return <Navigate to={getHomeRoute()} replace />;
  }
  return <Navigate to="/login" replace />;
};

export const AppRoutes = () => {
  return (
    <Suspense fallback={<LoadingSpinner fullPage message="Loading portal view..." />}>
      <Routes>
        {/* Root redirector */}
        <Route path="/" element={<RootRedirector />} />

        {/* Public Auth Routes */}
        <Route
          element={
            <PublicOnlyRoute>
              <AuthLayout />
            </PublicOnlyRoute>
          }
        >
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
        </Route>

        {/* Protected Student Portal Routes */}
        <Route
          path="/student"
          element={
            <ProtectedRoute allowedRoles={['volunteer', 'Student']}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/student/dashboard" replace />} />
          <Route path="dashboard" element={<StudentDashboardPage />} />
          <Route path="opportunities" element={<StudentOpportunitiesPage />} />
          <Route path="events" element={<StudentEventsPage />} />
          <Route path="events/details" element={<StudentEventDetailsPage />} />
          <Route path="events/details/:id" element={<StudentEventDetailsPage />} />
          <Route path="scan" element={<StudentQrScannerPage />} />
          <Route path="scan/:eventId" element={<StudentQrScannerPage />} />
          <Route path="profile" element={<StudentProfilePage />} />
          <Route path="settings" element={<Navigate to="/student/profile" replace />} />
          <Route path="achievements" element={<StudentAchievementsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>

        {/* Protected NGO Portal Routes */}
        <Route
          path="/ngo"
          element={
            <ProtectedRoute allowedRoles={['ngo', 'NGO']}>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/ngo/dashboard" replace />} />
          <Route path="dashboard" element={<NgoDashboardPage />} />
          <Route path="events" element={<NgoEventsPage />} />
          <Route
            path="create-event"
            element={
              <ProtectedRoute allowedRoles={['ngo', 'NGO']} requireVerifiedNgo>
                <NgoCreateEventPage />
              </ProtectedRoute>
            }
          />
          <Route path="applicants" element={<NgoApplicantsPage />} />
          <Route
            path="attendance"
            element={
              <ProtectedRoute allowedRoles={['ngo', 'NGO']} requireVerifiedNgo>
                <NgoQrAttendancePage />
              </ProtectedRoute>
            }
          />
          <Route path="roster" element={<NgoRosterPage />} />
          <Route path="broadcasts" element={<NgoBroadcastPage />} />
          <Route path="analytics" element={<NgoAnalyticsPage />} />
          <Route path="settings" element={<NgoSettingsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>

        {/* Protected University / System Admin Portal Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute
              allowedRoles={[
                'university_admin',
                'system_admin',
                'UniversityAdmin',
                'SystemAdmin',
              ]}
            >
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/admin/dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="ngo-verification" element={<AdminNgoVerificationPage />} />
          <Route
            path="batch-approval"
            element={
              <ProtectedRoute
                allowedRoles={['university_admin', 'system_admin', 'UniversityAdmin', 'SystemAdmin']}
                requiredPermission="canBatchApprove"
              >
                <AdminBatchApprovalPage />
              </ProtectedRoute>
            }
          />
          <Route path="users" element={<AdminUserManagementPage />} />
          <Route path="disputes" element={<AdminDisputesPage />} />
          <Route path="taxonomy" element={<AdminTaxonomyPage />} />
          <Route path="analytics" element={<AdminAnalyticsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>

        {/* Public Transcript Verification Portal Routes (VT-FE-20) */}
        <Route path="/verify" element={<PublicVerifyTranscriptPage />} />
        <Route path="/verify/:trackingId" element={<PublicVerifyTranscriptPage />} />
        <Route path="/portfolio/verify" element={<PublicVerifyTranscriptPage />} />
        <Route path="/portfolio/verify/:trackingId" element={<PublicVerifyTranscriptPage />} />

        {/* Status Views */}
        <Route path="/suspended" element={<AccountSuspendedPage />} />
        <Route path="/ngo/pending-verification" element={<NgoPendingVerificationPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
};
