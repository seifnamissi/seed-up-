import { useQuery } from '@tanstack/react-query';
import api from '@services/api';
import { Card } from '@components/Card';
import { StatCard } from '@components/StatCard';
import { formatCurrency, getErrorMessage } from '@utils/helpers';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, AlertCircle, BarChart3 } from 'lucide-react';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4'];

export const ReportsPage = () => {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-summary'],
    queryFn: () => api.getDashboardStats(),
  });

  if (isLoading) return <div>Loading reports...</div>;

  const summary = data?.data || {};
  const projectsByStatus = summary.projectsByStatus || [];
  const usersByStatus = summary.usersByStatus || [];

  const projectStatusData = projectsByStatus.map((item: any) => ({
    name: item.status,
    value: item._count?._all || 0,
  }));

  const userStatusData = usersByStatus.map((item: any) => ({
    name: item.accountStatus,
    value: item._count?._all || 0,
  }));

  const activeInvestments = summary.activeInvestments || 0;
  const pendingKyc = summary.pendingKyc || 0;
  const totalFundsCollected = Number(summary.totalFundsCollected || 0);

  return (
    <div className="page">
      <h1 className="page-title">Reports & Analytics</h1>
      <p className="page-subtitle">Comprehensive platform analytics and insights.</p>

      {isError && (
        <div className="alert-banner alert-banner--error">
          {getErrorMessage(error as any, 'Failed to load reports summary')}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '30px' }}>
        <StatCard
          icon={<TrendingUp size={24} />}
          label="Active Investments"
          value={activeInvestments}
          color="green"
        />
        <StatCard
          icon={<AlertCircle size={24} />}
          label="Pending KYC"
          value={pendingKyc}
          color="warning"
        />
        <StatCard
          icon={<BarChart3 size={24} />}
          label="Funds Collected"
          value={formatCurrency(totalFundsCollected)}
          color="blue"
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '30px', marginBottom: '30px' }}>
        <Card>
          <h2 className="card-title">Project Status Distribution</h2>
          {projectStatusData.length === 0 ? (
            <div>No project data available.</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={projectStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={90}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {projectStatusData.map((_entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card>
          <h2 className="card-title">User Account Status</h2>
          {userStatusData.length === 0 ? (
            <div>No user data available.</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={userStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={90}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {userStatusData.map((_entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>
    </div>
  );
};
