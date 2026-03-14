import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import api from '@services/api';
import { DashboardStatsGrid } from '@components/StatCard';
import { Card } from '@components/Card';
import { getErrorMessage } from '@utils/helpers';
import '../styles/pages.css';

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { data: stats, isLoading, isError, error } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => api.getDashboardStats(),
  });

  if (isLoading) return <div>Loading dashboard...</div>;

  const summary = stats?.data || {};
  const usersByStatus = summary.usersByStatus || [];
  const projectsByStatus = summary.projectsByStatus || [];

  const countBy = (items: any[], field: string, value: string) => {
    const item = items.find((entry) => entry[field] === value);
    return item?._count?._all || 0;
  };

  const totalUsers = usersByStatus.reduce((sum: number, item: any) => sum + (item?._count?._all || 0), 0);
  const suspendedUsers = countBy(usersByStatus, 'accountStatus', 'SUSPENDED');
  const activeProjects = countBy(projectsByStatus, 'status', 'ACTIVE');
  const pendingApprovals = countBy(projectsByStatus, 'status', 'PENDING_APPROVAL');
  const pendingKyc = summary.pendingKyc || 0;
  const activeInvestments = summary.activeInvestments || 0;
  const totalFundsCollected = Number(summary.totalFundsCollected || 0);

  return (
    <div className="page">
      <h1 className="page-title">Dashboard</h1>
      <p className="page-subtitle">Welcome back! Here's your platform overview.</p>

      {isError && (
        <div className="alert-banner alert-banner--error">
          {getErrorMessage(error as any, 'Failed to load dashboard summary')}
        </div>
      )}

      <DashboardStatsGrid
        totalUsers={totalUsers}
        activeProjects={activeProjects}
        pendingApprovals={pendingApprovals}
        pendingKyc={pendingKyc}
        suspendedUsers={suspendedUsers}
        activeInvestments={activeInvestments}
        onUsersClick={() => navigate('/users')}
        onProjectsClick={() => navigate('/projects')}
        onPendingApprovalsClick={() => navigate('/pending-projects')}
        onPendingKycClick={() => navigate('/kyc')}
        onSuspendedUsersClick={() => navigate('/users')}
        onInvestmentsClick={() => navigate('/investments')}
        totalFundsCollected={totalFundsCollected}
      />

      <Card>
        <h2 className="card-title">Trend Analytics</h2>
        <p>Backend Missing: time-series analytics endpoint.</p>
      </Card>
    </div>
  );
};
