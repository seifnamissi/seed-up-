import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MainLayout } from '@components/Layout';
import { ProtectedRoute } from '@components/ProtectedRoute';
import { LoginPage } from '@pages/Login';
import { DashboardPage } from '@pages/Dashboard';
import { KycManagementPage } from '@pages/KycManagement';
import { ProjectsManagementPage } from '@pages/ProjectsManagement';
import { SpecialProjectsPage } from '@pages/SpecialProjects';
import { ProjectHistoryPage } from '@pages/ProjectHistory';
import PendingProjects from '@pages/PendingProjects';
import { InvestmentsPage } from '@pages/Investments';
import { WalletsPage } from '@pages/Wallets';
import { ReportsPage } from '@pages/Reports';
import { UsersManagementPage } from '@pages/Users';
import { AuditLogsPage } from '@pages/AuditLogs';
import { NotificationsManagementPage } from '@pages/NotificationsManagement';
import { CommentsModerationPage } from '@pages/CommentsModeration';
import '@styles/globals.css';
import '@styles/components.css';

console.log('App loaded successfully');

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route
            element={
              <ProtectedRoute>
                <MainLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<DashboardPage />} />
            <Route path="/kyc" element={<KycManagementPage />} />
            <Route path="/projects" element={<ProjectsManagementPage />} />
            <Route path="/special-projects" element={<SpecialProjectsPage />} />
            <Route path="/pending-projects" element={<PendingProjects />} />
            <Route path="/project-history" element={<ProjectHistoryPage />} />
            <Route path="/investments" element={<InvestmentsPage />} />
            <Route path="/wallets" element={<WalletsPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/users" element={<UsersManagementPage />} />
            <Route path="/audit-logs" element={<AuditLogsPage />} />
            <Route path="/notifications" element={<NotificationsManagementPage />} />
            <Route path="/project-comments" element={<CommentsModerationPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
