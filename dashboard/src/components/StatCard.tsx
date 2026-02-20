import { Card } from './Card';
import { BarChart3, Users, FileText, TrendingUp, AlertCircle, Wallet, ShieldCheck } from 'lucide-react';
import { formatCurrency } from '@utils/helpers';
import '../styles/statcard.css';

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  change?: number;
  trend?: 'up' | 'down';
  color?: string;
}

export const StatCard = ({ icon, label, value, change, trend, color = 'primary' }: StatCardProps) => {
  return (
    <Card className={`stat-card stat-card--${color}`}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-content">
        <p className="stat-label">{label}</p>
        <p className="stat-value">{value}</p>
        {change !== undefined && (
          <p className={`stat-change ${trend === 'up' ? 'trend-up' : 'trend-down'}`}>
            {trend === 'up' ? '↑' : '↓'} {Math.abs(change)}% from last month
          </p>
        )}
      </div>
    </Card>
  );
};

export const DashboardStatsGrid = (props: any) => {
  return (
    <div className="stats-grid">
      <StatCard
        icon={<Users size={24} />}
        label="Total Users"
        value={props.totalUsers}
        color="blue"
      />
      <StatCard
        icon={<FileText size={24} />}
        label="Active Projects"
        value={props.activeProjects}
        color="green"
      />
      <StatCard
        icon={<ShieldCheck size={24} />}
        label="Pending Approvals"
        value={props.pendingApprovals}
        color="warning"
      />
      <StatCard
        icon={<AlertCircle size={24} />}
        label="Pending KYC"
        value={props.pendingKyc}
        color="warning"
      />
      <StatCard
        icon={<Wallet size={24} />}
        label="Suspended Users"
        value={props.suspendedUsers}
        color="danger"
      />
      <StatCard
        icon={<TrendingUp size={24} />}
        label="Active Investments"
        value={props.activeInvestments}
        color="info"
      />
      <StatCard
        icon={<BarChart3 size={24} />}
        label="Funds Collected"
        value={formatCurrency(props.totalFundsCollected)}
        color="blue"
      />
    </div>
  );
};
