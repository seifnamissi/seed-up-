'use client';

import { useQuery } from '@tanstack/react-query';
import { adminAPI } from '@/lib/api';
import { DashboardStats } from '@/types';
import { formatCurrency, formatNumber } from '@/lib/utils/helpers';
import { Users, Briefcase, TrendingUp, AlertCircle, CheckCircle, Wallet as WalletIcon } from 'lucide-react';
import Link from 'next/link';

export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery<{ data: DashboardStats }>({
    queryKey: ['admin-stats'],
    queryFn: () => adminAPI.getDashboardStats(),
  });

  const summary: DashboardStats = stats?.data || {
    totalUsers: 0,
    activeProjects: 0,
    pendingApprovals: 0,
    pendingKyc: 0,
    suspendedUsers: 0,
    activeInvestments: 0,
    totalFundsCollected: 0,
    usersByStatus: [],
    projectsByStatus: [],
  };

  const dashboardStats = [
    {
      label: 'Utilisateurs totaux',
      value: summary.totalUsers || 0,
      icon: <Users size={24} />,
      color: 'text-primary bg-primary/10',
      href: '/admin/users',
    },
    {
      label: 'Projets actifs',
      value: summary.activeProjects || 0,
      icon: <Briefcase size={24} />,
      color: 'text-blue-600 bg-blue-50',
      href: '/admin/projects',
    },
    {
      label: 'En attente d\'approbation',
      value: summary.pendingApprovals || 0,
      icon: <AlertCircle size={24} />,
      color: 'text-yellow-600 bg-yellow-50',
      href: '/admin/projects?status=PENDING_APPROVAL',
    },
    {
      label: 'KYC en attente',
      value: summary.pendingKyc || 0,
      icon: <CheckCircle size={24} />,
      color: 'text-orange-600 bg-orange-50',
      href: '/admin/kyc',
    },
    {
      label: 'Investissements actifs',
      value: summary.activeInvestments || 0,
      icon: <TrendingUp size={24} />,
      color: 'text-eco bg-eco/10',
      href: '/admin/investments',
    },
    {
      label: 'Fonds collectés',
      value: formatCurrency(summary.totalFundsCollected || 0),
      icon: <WalletIcon size={24} />,
      color: 'text-purple-600 bg-purple-50',
      href: '/admin/reports',
    },
  ];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div>
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Tableau de bord administrateur</h1>
        <p className="text-gray-600">
          Vue d'ensemble de la plateforme SeedUp
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {dashboardStats.map((stat, index) => (
          <Link key={index} href={stat.href}>
            <div className="bg-white p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow cursor-pointer">
              <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${stat.color}`}>
                {stat.icon}
              </div>
              <div className="text-3xl font-bold mb-1">{typeof stat.value === 'number' ? formatNumber(stat.value) : stat.value}</div>
              <div className="text-sm text-gray-600">{stat.label}</div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-xl font-semibold mb-4">Actions rapides</h2>
          <div className="space-y-3">
            <Link href="/admin/projects?status=PENDING_APPROVAL" className="block p-3 hover:bg-gray-50 rounded-lg transition-colors">
              <div className="font-medium">Approuver des projets</div>
              <div className="text-sm text-gray-600">{summary.pendingApprovals || 0} projets en attente</div>
            </Link>
            <Link href="/admin/kyc" className="block p-3 hover:bg-gray-50 rounded-lg transition-colors">
              <div className="font-medium">Vérifier des KYC</div>
              <div className="text-sm text-gray-600">{summary.pendingKyc || 0} vérifications en attente</div>
            </Link>
            <Link href="/admin/notifications" className="block p-3 hover:bg-gray-50 rounded-lg transition-colors">
              <div className="font-medium">Envoyer une notification</div>
              <div className="text-sm text-gray-600">Communiquer avec les utilisateurs</div>
            </Link>
            <Link href="/admin/progress-updates" className="block p-3 hover:bg-gray-50 rounded-lg transition-colors">
              <div className="font-medium">Valider avancements porteur</div>
              <div className="text-sm text-gray-600">Contrôler les mises à jour après financement</div>
            </Link>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm">
          <h2 className="text-xl font-semibold mb-4">Statut de la plateforme</h2>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Taux de financement</span>
                <span className="font-medium">75%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-eco h-2 rounded-full" style={{ width: '75%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Utilisateurs actifs</span>
                <span className="font-medium">85%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-primary h-2 rounded-full" style={{ width: '85%' }}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Projets éco-responsables</span>
                <span className="font-medium">60%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-eco h-2 rounded-full" style={{ width: '60%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
