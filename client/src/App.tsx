import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import type { UserRole } from '@/types';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { LandingPage } from '@/pages/LandingPage';
import { ForgotPasswordPage, LoginPage, ResetPasswordPage, SignUpPage } from '@/pages/AuthPages';
import { StudentDashboard } from '@/pages/student/StudentDashboard';
import { StudentProfilePage } from '@/pages/student/StudentProfilePage';
import { ResumeAnalyzerPage } from '@/pages/student/ResumeAnalyzerPage';
import { ResumeBuilderPage } from '@/pages/student/ResumeBuilderPage';
import { SkillGapPage } from '@/pages/student/SkillGapPage';
import { RoadmapPage } from '@/pages/student/RoadmapPage';
import { CodingProfilesPage } from '@/pages/student/CodingProfilesPage';
import { PlacementPredictionPage } from '@/pages/student/PlacementPredictionPage';
import { MockInterviewPage } from '@/pages/student/MockInterviewPage';
import { CompanyTrackerPage } from '@/pages/student/CompanyTrackerPage';
import { JobBoardPage } from '@/pages/student/JobBoardPage';
import { RecruiterDashboard } from '@/pages/recruiter/RecruiterDashboard';
import { CandidateSearchPage } from '@/pages/recruiter/CandidateSearchPage';
import { JDMatcherPage } from '@/pages/recruiter/JDMatcherPage';
import { ShortlistedPage } from '@/pages/recruiter/ShortlistedPage';
import { PostJobPage } from '@/pages/recruiter/PostJobPage';
import { AdminDashboard } from '@/pages/admin/AdminDashboard';
import { NotificationsPage, SettingsPage } from '@/pages/shared/NotificationsAndSettings';

function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-primary text-text-secondary text-sm">
        Restoring RozgaarHub session...
      </div>
    );
  }

  if (!user || !profile) {
    return <Navigate to="/login" replace />;
  }

  const role: UserRole = profile.role;
  if (!allowedRoles.includes(role)) {
    const home =
      role === 'recruiter'
        ? '/recruiter/dashboard'
        : role === 'admin'
        ? '/admin/dashboard'
        : '/student/dashboard';
    return <Navigate to={home} replace />;
  }

  return <>{children}</>;
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              {/* Public */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignUpPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              {/* Student Suite */}
              <Route
                path="/student"
                element={
                  <ProtectedRoute allowedRoles={['student', 'admin']}>
                    <DashboardShell />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<StudentDashboard />} />
                <Route path="profile" element={<StudentProfilePage />} />
                <Route path="resume-analyzer" element={<ResumeAnalyzerPage />} />
                <Route path="resume-builder" element={<ResumeBuilderPage />} />
                <Route path="skill-gap" element={<SkillGapPage />} />
                <Route path="roadmap" element={<RoadmapPage />} />
                <Route path="coding-profiles" element={<CodingProfilesPage />} />
                <Route path="placement-prediction" element={<PlacementPredictionPage />} />
                <Route path="mock-interviews" element={<MockInterviewPage />} />
                <Route path="company-tracker" element={<CompanyTrackerPage />} />
                <Route path="jobs" element={<JobBoardPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              {/* Recruiter Suite */}
              <Route
                path="/recruiter"
                element={
                  <ProtectedRoute allowedRoles={['recruiter', 'admin']}>
                    <DashboardShell />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<RecruiterDashboard />} />
                <Route path="candidates" element={<CandidateSearchPage />} />
                <Route path="jd-matcher" element={<JDMatcherPage />} />
                <Route path="shortlisted" element={<ShortlistedPage />} />
                <Route path="post-job" element={<PostJobPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              {/* Admin Suite */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <DashboardShell />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Navigate to="dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
