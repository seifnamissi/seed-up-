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
  onClick?: () => void;
}

export const StatCard = ({ icon, label, value, change, trend, color = 'primary', onClick }: StatCardProps) => {
  return (
    <Card 
      className={`stat-card stat-card--${color} ${onClick ? 'stat-card--clickable' : ''}`}
      onClick={onClick}
      style={onClick ? { cursor: 'pointer' } : {}}
    >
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

interface DashboardStatsGridProps {
  totalUsers: number;
  activeProjects: number;
  pendingApprovals: number;
  pendingKyc: number;
  suspendedUsers: number;
  activeInvestments: number;
  totalFundsCollected: number;
  onUsersClick?: () => void;
  onProjectsClick?: () => void;
  onPendingApprovalsClick?: () => void;
  onPendingKycClick?: () => void;
  onSuspendedUsersClick?: () => void;
  onInvestmentsClick?: () => void;
}

export const DashboardStatsGrid = (props: DashboardStatsGridProps) => {
  return (
    <div className="stats-grid">
      <StatCard
        icon={<Users size={24} />}
        label="Total Users"
        value={props.totalUsers}
        color="blue"
        onClick={props.onUsersClick}
      />
      <StatCard
        icon={<FileText size={24} />}
        label="Active Projects"
        value={props.activeProjects}
        color="green"
        onClick={props.onProjectsClick}
      />
      <StatCard
        icon={<ShieldCheck size={24} />}
        label="Pending Approvals"
        value={props.pendingApprovals}
        color="warning"
        onClick={props.onPendingApprovalsClick}
      />
      <StatCard
        icon={<AlertCircle size={24} />}
        label="Pending KYC"
        value={props.pendingKyc}
        color="warning"
        onClick={props.onPendingKycClick}
      />
      <StatCard
        icon={<Wallet size={24} />}
        label="Suspended Users"
        value={props.suspendedUsers}
        color="danger"
        onClick={props.onSuspendedUsersClick}
      />
      <StatCard
        icon={<TrendingUp size={24} />}
        label="Active Investments"
        value={props.activeInvestments}
        color="info"
        onClick={props.onInvestmentsClick}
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
