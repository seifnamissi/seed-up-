import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  TrendingUp,
  AlertCircle,
  BarChart3,
  Users,
  FileText,
  Wallet,
  Bell,
  MessageSquare,
  ShieldAlert,
  CalendarRange,
} from 'lucide-react';

import api from '@services/api';
import { Card } from '@components/Card';
import { StatCard } from '@components/StatCard';
import { formatCurrency, getErrorMessage } from '@utils/helpers';

type GroupByCount = {
  _count?: { _all?: number };
} & Record<string, any>;

type InsightLevel = 'critical' | 'warning' | 'good';

type ReportInsight = {
  level: InsightLevel;
  title: string;
  detail: string;
};

const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6'];

type PeriodValue = 0 | 7 | 30 | 90;

const PERIOD_OPTIONS: Array<{ value: PeriodValue; label: string }> = [
  { value: 7, label: '7 jours' },
  { value: 30, label: '30 jours' },
  { value: 90, label: '90 jours' },
  { value: 0, label: 'Tout' },
];

const toNumber = (value: any) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const percent = (value: number, total: number) => {
  if (!total || total <= 0) return 0;
  return Math.round((value / total) * 100);
};

const deltaPercent = (current: number, previous: number) => {
  if (!Number.isFinite(current) || !Number.isFinite(previous)) return 0;
  if (previous <= 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
};

const groupToMap = (items: GroupByCount[], keyName: string) => {
  const map: Record<string, number> = {};
  items.forEach((item) => {
    const key = String(item?.[keyName] || 'UNKNOWN');
    map[key] = (map[key] || 0) + toNumber(item?._count?._all);
  });
  return map;
};

const toChartData = (record: Record<string, number>) =>
  Object.entries(record).map(([name, value]) => ({ name, value }));

const getDateWindow = (periodDays: PeriodValue) => {
  if (periodDays <= 0) {
    return {
      currentStartMs: Number.NEGATIVE_INFINITY,
      previousStartMs: Number.NEGATIVE_INFINITY,
      previousEndMs: Number.NEGATIVE_INFINITY,
    };
  }

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const currentStartMs = now - periodDays * dayMs;
  const previousStartMs = now - periodDays * 2 * dayMs;
  const previousEndMs = currentStartMs;

  return { currentStartMs, previousStartMs, previousEndMs };
};

const filterCurrentPeriod = <T extends Record<string, any>>(items: T[], dateKey: string, periodDays: PeriodValue) => {
  const { currentStartMs } = getDateWindow(periodDays);
  return items.filter((item) => {
    const time = new Date(item?.[dateKey] || 0).getTime();
    if (!Number.isFinite(time) || time <= 0) return false;
    return time >= currentStartMs;
  });
};

const filterPreviousPeriod = <T extends Record<string, any>>(items: T[], dateKey: string, periodDays: PeriodValue) => {
  const { previousStartMs, previousEndMs } = getDateWindow(periodDays);
  if (periodDays <= 0) return [];

  return items.filter((item) => {
    const time = new Date(item?.[dateKey] || 0).getTime();
    if (!Number.isFinite(time) || time <= 0) return false;
    return time >= previousStartMs && time < previousEndMs;
  });
};

export const ReportsPage = () => {
  const [periodDays, setPeriodDays] = useState<PeriodValue>(30);

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['admin-summary'],
    queryFn: () => api.getDashboardStats(),
  });

  const { data: projectsData, isError: isProjectsError, error: projectsError } = useQuery({
    queryKey: ['reports-projects-source'],
    queryFn: () => api.getProjects(undefined, 1, 250),
  });

  const { data: investmentsData, isError: isInvestmentsError, error: investmentsError } = useQuery({
    queryKey: ['reports-investments-source'],
    queryFn: () => api.getInvestments(undefined, 1, 300),
  });

  const { data: walletsData, isError: isWalletsError, error: walletsError } = useQuery({
    queryKey: ['reports-wallets-source'],
    queryFn: () => api.getWallets(1, 300),
  });

  const { data: usersData, isError: isUsersError, error: usersError } = useQuery({
    queryKey: ['reports-users-source'],
    queryFn: () => api.getUsers(1, 300),
  });

  const { data: pendingKycData, isError: isKycError, error: kycError } = useQuery({
    queryKey: ['reports-pending-kyc-source'],
    queryFn: () => api.getPendingKyc(1, 300),
  });

  const { data: notificationsData, isError: isNotificationsError, error: notificationsError } = useQuery({
    queryKey: ['reports-notifications-source'],
    queryFn: () => api.getNotifications(1, 250),
  });

  const { data: commentsData, isError: isCommentsError, error: commentsError } = useQuery({
    queryKey: ['reports-comments-source'],
    queryFn: () => api.getAdminComments(),
  });

  const { data: logsData, isError: isLogsError, error: logsError } = useQuery({
    queryKey: ['reports-logs-source'],
    queryFn: () => api.getAdminLogs(1, 250),
  });

  if (isLoading) return <div>Chargement des rapports...</div>;

  const summary = data?.data || {};

  const projects = Array.isArray(projectsData?.data) ? projectsData.data : [];
  const investments = Array.isArray(investmentsData?.data) ? investmentsData.data : [];
  const wallets = Array.isArray(walletsData?.data) ? walletsData.data : [];
  const users = Array.isArray(usersData?.data) ? usersData.data : [];
  const pendingKycItems = Array.isArray(pendingKycData?.data) ? pendingKycData.data : [];
  const notifications = Array.isArray(notificationsData?.data) ? notificationsData.data : [];
  const comments = Array.isArray(commentsData?.data) ? commentsData.data : [];
  const logs = Array.isArray(logsData?.data) ? logsData.data : [];

  const periodProjects = filterCurrentPeriod(projects, 'createdAt', periodDays);
  const previousProjects = filterPreviousPeriod(projects, 'createdAt', periodDays);

  const periodInvestments = filterCurrentPeriod(investments, 'createdAt', periodDays);
  const previousInvestments = filterPreviousPeriod(investments, 'createdAt', periodDays);

  const periodNotifications = filterCurrentPeriod(notifications, 'createdAt', periodDays);
  const previousNotifications = filterPreviousPeriod(notifications, 'createdAt', periodDays);

  const periodComments = filterCurrentPeriod(comments, 'createdAt', periodDays);
  const previousComments = filterPreviousPeriod(comments, 'createdAt', periodDays);

  const periodLogs = filterCurrentPeriod(logs, 'createdAt', periodDays);

  const summaryProjectsByStatus = Array.isArray(summary.projectsByStatus) ? summary.projectsByStatus : [];
  const summaryUsersByStatus = Array.isArray(summary.usersByStatus) ? summary.usersByStatus : [];

  const projectStatusCount: Record<string, number> =
    projects.length > 0
      ? projects.reduce((acc: Record<string, number>, item: any) => {
          const key = String(item?.status || 'UNKNOWN');
          acc[key] = (acc[key] || 0) + 1;
          return acc;
        }, {})
      : groupToMap(summaryProjectsByStatus as GroupByCount[], 'status');

  const userStatusCount: Record<string, number> =
    users.length > 0
      ? users.reduce((acc: Record<string, number>, item: any) => {
          const key = String(item?.accountStatus || 'UNKNOWN');
          acc[key] = (acc[key] || 0) + 1;
          return acc;
        }, {})
      : groupToMap(summaryUsersByStatus as GroupByCount[], 'accountStatus');

  const investmentStatusCount = investments.reduce((acc: Record<string, number>, item: any) => {
    const key = String(item?.status || 'UNKNOWN');
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const projectStatusData = toChartData(projectStatusCount);
  const investmentStatusData = toChartData(investmentStatusCount);

  const totalUsers = users.length > 0 ? users.length : toChartData(userStatusCount).reduce((sum, item) => sum + item.value, 0);
  const suspendedUsers = toNumber(userStatusCount.SUSPENDED || 0);
  const activeUsers = Math.max(totalUsers - suspendedUsers, 0);

  const totalProjects = projects.length > 0 ? projects.length : projectStatusData.reduce((sum, item) => sum + item.value, 0);
  const pendingApprovals = toNumber(projectStatusCount.PENDING_APPROVAL || 0);
  const fundedProjects = toNumber(projectStatusCount.FUNDED || 0) + toNumber(projectStatusCount.CLOSED || 0);
  const rejectedProjects = toNumber(projectStatusCount.REJECTED || 0);

  const pendingKyc = toNumber(summary.pendingKyc || pendingKycItems.length);

  const totalFundsCollected =
    projects.length > 0
      ? projects.reduce((sum: number, item: any) => sum + toNumber(item?.amountCollected), 0)
      : toNumber(summary.totalFundsCollected);

  const totalFundingTarget = projects.reduce(
    (sum: number, item: any) => sum + toNumber(item?.targetAmount ?? item?.fundingTarget),
    0,
  );

  const collectionRate = percent(totalFundsCollected, totalFundingTarget);

  const totalInvestments = investments.length;
  const activeInvestments = totalInvestments > 0 ? toNumber(investmentStatusCount.ACTIVE || 0) : toNumber(summary.activeInvestments);
  const lateDefaultInvestments = toNumber(investmentStatusCount.LATE || 0) + toNumber(investmentStatusCount.DEFAULTED || 0);
  const lateDefaultRate = percent(lateDefaultInvestments, Math.max(totalInvestments, 1));

  const totalInvestmentVolume = investments.reduce((sum: number, item: any) => sum + toNumber(item?.amount), 0);
  const averageTicket = totalInvestments > 0 ? totalInvestmentVolume / totalInvestments : 0;

  const totalWalletBalance = wallets.reduce((sum: number, item: any) => sum + toNumber(item?.balance), 0);
  const totalWalletPending = wallets.reduce((sum: number, item: any) => sum + toNumber(item?.pendingBalance), 0);
  const frozenWallets = wallets.filter((item: any) => Boolean(item?.isFrozen)).length;
  const frozenWalletRate = percent(frozenWallets, Math.max(wallets.length, 1));

  const hiddenComments = comments.filter((item: any) => item?.isVisible === false).length;
  const visibleComments = comments.filter((item: any) => item?.isVisible !== false).length;
  const blockedAuthors = new Set(
    comments
      .filter((item: any) => Boolean(item?.author?.isCommentBlocked))
      .map((item: any) => String(item?.author?.id || ''))
      .filter(Boolean),
  ).size;
  const hiddenCommentsRate = percent(hiddenComments, Math.max(comments.length, 1));

  const logsByAction = periodLogs.reduce((acc: Record<string, number>, item: any) => {
    const key = String(item?.action || 'UNKNOWN');
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const topLogActions = Object.entries(logsByAction)
    .sort((a, b) => toNumber(b[1]) - toNumber(a[1]))
    .slice(0, 5);

  const currentPeriodInvestmentVolume = periodInvestments.reduce((sum: number, item: any) => sum + toNumber(item?.amount), 0);
  const previousPeriodInvestmentVolume = previousInvestments.reduce((sum: number, item: any) => sum + toNumber(item?.amount), 0);

  const currentPeriodProjectsCount = periodProjects.length;
  const previousPeriodProjectsCount = previousProjects.length;

  const currentPeriodNotificationsCount = periodNotifications.length;
  const previousPeriodNotificationsCount = previousNotifications.length;

  const currentPeriodCommentsCount = periodComments.length;
  const previousPeriodCommentsCount = previousComments.length;

  const investmentVolumeDelta = deltaPercent(currentPeriodInvestmentVolume, previousPeriodInvestmentVolume);
  const projectsDelta = deltaPercent(currentPeriodProjectsCount, previousPeriodProjectsCount);
  const notificationsDelta = deltaPercent(currentPeriodNotificationsCount, previousPeriodNotificationsCount);
  const commentsDelta = deltaPercent(currentPeriodCommentsCount, previousPeriodCommentsCount);

  const workloadData = [
    { name: 'KYC en attente', value: pendingKyc },
    { name: 'Validation en attente', value: pendingApprovals },
    { name: 'Portefeuilles geles', value: frozenWallets },
    { name: 'Commentaires masques', value: hiddenComments },
    { name: 'Utilisateurs suspendus', value: suspendedUsers },
  ];

  const insights: ReportInsight[] = [];

  if (pendingKyc >= 25) {
    insights.push({
      level: 'critical',
      title: 'Le backlog KYC est eleve',
      detail: `${pendingKyc} dossiers sont en attente de revue. Pensez a augmenter temporairement la capacite conformite.`,
    });
  } else if (pendingKyc >= 10) {
    insights.push({
      level: 'warning',
      title: 'La file KYC doit etre surveillee',
      detail: `${pendingKyc} dossiers sont en attente. Maintenez les SLA sous controle pour eviter des frictions d'onboarding.`,
    });
  }

  if (lateDefaultRate >= 12) {
    insights.push({
      level: 'critical',
      title: 'Le risque portefeuille augmente',
      detail: `${lateDefaultRate}% des investissements sont en retard/en defaut. Priorisez le recouvrement et le suivi par projet.`,
    });
  } else if (lateDefaultRate >= 6) {
    insights.push({
      level: 'warning',
      title: 'Tendance de delinquance a surveiller',
      detail: `${lateDefaultRate}% d'investissements en retard/en defaut. Revoyez l'analyse de risque et la cadence de suivi.`,
    });
  }

  if (frozenWalletRate >= 10) {
    insights.push({
      level: 'warning',
      title: 'Friction detectee sur les portefeuilles',
      detail: `${frozenWallets} portefeuilles sont geles (${frozenWalletRate}%). Verifiez les regles anti-fraude et debloquez vite les utilisateurs legitimes.`,
    });
  }

  if (hiddenCommentsRate >= 15) {
    insights.push({
      level: 'warning',
      title: 'Pression de moderation communaute',
      detail: `${hiddenCommentsRate}% des commentaires sont masques. Envisagez une communication proactive sur les regles de publication.`,
    });
  }

  if (insights.length === 0) {
    insights.push({
      level: 'good',
      title: 'La base operationnelle est saine',
      detail: 'Aucun signal majeur de pression detecte sur le KYC, le risque, les operations portefeuille ou la moderation.',
    });
  }

  let healthScore = 100;
  healthScore -= Math.min(30, pendingKyc * 0.8);
  healthScore -= Math.min(25, lateDefaultRate * 1.5);
  healthScore -= Math.min(20, frozenWalletRate);
  healthScore -= Math.min(10, hiddenCommentsRate * 0.5);
  healthScore += Math.min(12, percent(fundedProjects, Math.max(totalProjects, 1)) * 0.2);
  healthScore = Math.max(0, Math.min(100, Math.round(healthScore)));

  const healthClass =
    healthScore >= 75 ? 'reports-health--good' : healthScore >= 50 ? 'reports-health--warning' : 'reports-health--critical';

  const errors = [
    isError ? getErrorMessage(error as any, 'Echec du chargement du resume des rapports') : null,
    isProjectsError ? getErrorMessage(projectsError as any, 'Echec du chargement du jeu de donnees projets') : null,
    isInvestmentsError ? getErrorMessage(investmentsError as any, 'Echec du chargement du jeu de donnees investissements') : null,
    isWalletsError ? getErrorMessage(walletsError as any, 'Echec du chargement du jeu de donnees portefeuilles') : null,
    isUsersError ? getErrorMessage(usersError as any, 'Echec du chargement du jeu de donnees utilisateurs') : null,
    isKycError ? getErrorMessage(kycError as any, 'Echec du chargement du jeu de donnees KYC') : null,
    isNotificationsError ? getErrorMessage(notificationsError as any, 'Echec du chargement du jeu de donnees notifications') : null,
    isCommentsError ? getErrorMessage(commentsError as any, 'Echec du chargement du jeu de donnees commentaires') : null,
    isLogsError ? getErrorMessage(logsError as any, 'Echec du chargement du jeu de donnees logs') : null,
  ].filter(Boolean) as string[];

  const periodLabel = PERIOD_OPTIONS.find((option) => option.value === periodDays)?.label || 'Période';

  return (
    <div className="page">
      <h1 className="page-title">Rapports et analyses</h1>
      <p className="page-subtitle">Analyse unifiee des utilisateurs, projets, risques, operations, moderation et communication.</p>

      <div className="reports-toolbar">
        <div className="reports-toolbar__label">
          <CalendarRange size={16} />
          <span>Période d'analyse</span>
        </div>
        <select
          className="select-input"
          value={String(periodDays)}
          onChange={(event) => setPeriodDays(Number(event.target.value) as PeriodValue)}
        >
          {PERIOD_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className={`reports-health ${healthClass}`}>
        <div className="reports-health__left">
          <ShieldAlert size={20} />
          <div>
            <p className="reports-health__label">Score de sante de la plateforme</p>
            <h2>{healthScore}/100</h2>
          </div>
        </div>
        <p>
          Utilisateurs actifs: <strong>{activeUsers}</strong> | Projets finances: <strong>{fundedProjects}</strong> | Portefeuille en retard/defaut:{' '}
          <strong>{lateDefaultRate}%</strong>
        </p>
      </div>

      {errors.length > 0 && (
        <div className="alert-banner alert-banner--warning">
          <strong>Certaines donnees n'ont pas pu etre chargees:</strong> {errors.join(' | ')}
        </div>
      )}

      <div className="reports-stat-grid">
        <StatCard icon={<Users size={24} />} label="Utilisateurs" value={totalUsers} color="blue" />
        <StatCard icon={<FileText size={24} />} label="Projets" value={totalProjects} color="green" />
        <StatCard icon={<TrendingUp size={24} />} label="Investissements actifs" value={activeInvestments} color="info" />
        <StatCard icon={<AlertCircle size={24} />} label="KYC en attente" value={pendingKyc} color="warning" />
        <StatCard icon={<Wallet size={24} />} label="Portefeuilles geles" value={frozenWallets} color="danger" />
        <StatCard icon={<BarChart3 size={24} />} label="Fonds collectes" value={formatCurrency(totalFundsCollected)} color="blue" />
      </div>

      <div className="reports-layout-grid">
        <Card>
          <h2 className="card-title">Repartition des statuts projet</h2>
          {projectStatusData.length === 0 ? (
            <div>Aucune donnee projet disponible.</div>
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
                  dataKey="value"
                >
                  {projectStatusData.map((_entry, index) => (
                    <Cell key={`project-cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>

        <Card>
          <h2 className="card-title">Repartition des statuts investissement</h2>
          {investmentStatusData.length === 0 ? (
            <div>Aucune donnee d'investissement disponible.</div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={investmentStatusData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={90}
                  dataKey="value"
                >
                  {investmentStatusData.map((_entry, index) => (
                    <Cell key={`investment-cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      <Card className="reports-wide-card">
        <h2 className="card-title">Charge operationnelle</h2>
        <ResponsiveContainer width="100%" height={320}>
          <BarChart data={workloadData} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Legend />
            <Bar dataKey="value" name="Volume" fill="#2563eb" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <div className="reports-layout-grid">
        <Card>
          <h2 className="card-title">KPI financiers et pipeline</h2>
          <div className="reports-kpi-list">
            <div>
              <span>Taux de collecte</span>
              <strong>{collectionRate}%</strong>
            </div>
            <div>
              <span>Objectif total de financement</span>
              <strong>{formatCurrency(totalFundingTarget)}</strong>
            </div>
            <div>
              <span>Volume total d'investissement</span>
              <strong>{formatCurrency(totalInvestmentVolume)}</strong>
            </div>
            <div>
              <span>Ticket moyen d'investissement</span>
              <strong>{formatCurrency(averageTicket)}</strong>
            </div>
            <div>
              <span>Investissements en retard/en defaut</span>
              <strong>{lateDefaultInvestments} ({lateDefaultRate}%)</strong>
            </div>
            <div>
              <span>Projets rejetes</span>
              <strong>{rejectedProjects}</strong>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="card-title">Comparatif: {periodLabel} vs période précédente</h2>
          <div className="reports-kpi-list">
            <div>
              <span>Nouveaux projets</span>
              <strong>{currentPeriodProjectsCount} ({projectsDelta >= 0 ? '+' : ''}{projectsDelta}%)</strong>
            </div>
            <div>
              <span>Volume investissement période</span>
              <strong>{formatCurrency(currentPeriodInvestmentVolume)} ({investmentVolumeDelta >= 0 ? '+' : ''}{investmentVolumeDelta}%)</strong>
            </div>
            <div>
              <span>Notifications envoyées</span>
              <strong>{currentPeriodNotificationsCount} ({notificationsDelta >= 0 ? '+' : ''}{notificationsDelta}%)</strong>
            </div>
            <div>
              <span>Commentaires créés</span>
              <strong>{currentPeriodCommentsCount} ({commentsDelta >= 0 ? '+' : ''}{commentsDelta}%)</strong>
            </div>
          </div>
        </Card>
      </div>

      <div className="reports-layout-grid">
        <Card>
          <h2 className="card-title">Operations, moderation et communication</h2>
          <div className="reports-kpi-list">
            <div>
              <span>Soldes portefeuille</span>
              <strong>{formatCurrency(totalWalletBalance)} disponibles | {formatCurrency(totalWalletPending)} en attente</strong>
            </div>
            <div>
              <span>Moderation des commentaires</span>
              <strong>{visibleComments} visibles | {hiddenComments} masques | {blockedAuthors} auteur(s) bloques</strong>
            </div>
            <div>
              <span>Notifications ({periodLabel})</span>
              <strong>{currentPeriodNotificationsCount} sur la periode | {notifications.length} au total</strong>
            </div>
            <div>
              <span>Journal d'audit ({periodLabel})</span>
              <strong>{periodLogs.length} actions admin sur la periode</strong>
            </div>
          </div>
        </Card>

        <Card>
          <h2 className="card-title">Insights automatiques</h2>
          <div className="reports-insights">
            {insights.map((insight, index) => (
              <div key={`insight-${index}`} className={`reports-insight reports-insight--${insight.level}`}>
                <p className="reports-insight__title">{insight.title}</p>
                <p>{insight.detail}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <h2 className="card-title">Top actions administratives ({periodLabel})</h2>
        {topLogActions.length === 0 ? (
          <div>Aucune action d'audit disponible.</div>
        ) : (
          <div className="reports-top-actions">
            {topLogActions.map(([action, count], index) => (
              <div key={`action-${index}`} className="reports-top-actions__row">
                <span>{index + 1}. {action}</span>
                <strong>{count}</strong>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="reports-footnote">
        <MessageSquare size={16} />
        <Bell size={16} />
        <span>
          Ce rapport combine des donnees admin en temps reel et peut differer des totaux bruts quand certaines sources sont indisponibles.
        </span>
      </div>
    </div>
  );
};
