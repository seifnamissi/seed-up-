'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { investmentsAPI, walletAPI, notificationsAPI } from '@/lib/api';
import { formatCurrency, formatPercentage } from '@/lib/utils/helpers';
import { TrendingUp, Wallet, PieChart, Activity, AlertCircle, Loader } from 'lucide-react';
import { InvestmentDetailModal } from '@/components/InvestmentDetailModal';
import type { Investment, Notification } from '@/types';

export default function InvestorDashboard() {
  const [selectedInvestmentId, setSelectedInvestmentId] = useState<string | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);

  const { data: investments, isLoading: investmentsLoading, error: investmentsError, isError: investmentsIsError } = useQuery({
    queryKey: ['investments'],
    queryFn: async () => {
      try {
        return await investmentsAPI.getAllInvestments();
      } catch (error: any) {
        console.error('Error loading investments:', error);
        throw error;
      }
    },
    retry: 1,
    retryDelay: 1000,
  });

  const { data: selectedInvestment, isLoading: detailLoading } = useQuery({
    queryKey: ['investment', selectedInvestmentId],
    queryFn: () => investmentsAPI.getInvestmentById(selectedInvestmentId!),
    enabled: !!selectedInvestmentId,
  });

  const { data: wallet, isLoading: walletLoading, error: walletError, isError: walletIsError } = useQuery({
    queryKey: ['wallet'],
    queryFn: () => walletAPI.getWallet(),
    retry: 2,
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
  });

  const { data: notifications = [] } = useQuery<Notification[]>({
    queryKey: ['investor-notifications-dashboard'],
    queryFn: () => notificationsAPI.getNotifications(),
    refetchInterval: 5000,
    refetchOnWindowFocus: true,
  });

  const handleInvestmentClick = (investmentId: string) => {
    setSelectedInvestmentId(investmentId);
    setShowDetailModal(true);
  };

  const totalInvested = investments?.reduce((sum, inv) => sum + (inv.amount || 0), 0) || 0;
  const activeInvestments = investments?.filter((inv) => inv.status === 'ACTIVE').length || 0;
  const totalReturns = investments?.reduce((sum, inv) => sum + (inv.expectedReturn || 0), 0) || 0;
  const avgROI = totalInvested > 0 ? ((totalReturns - totalInvested) / totalInvested) * 100 : 0;

  const stats = [
    {
      label: 'Investissements actifs',
      value: activeInvestments.toString(),
      icon: <Activity size={24} />,
      color: 'text-primary bg-primary/10',
    },
    {
      label: 'Total investi',
      value: formatCurrency(totalInvested),
      icon: <TrendingUp size={24} />,
      color: 'text-blue-600 bg-blue-50',
    },
    {
      label: 'Retours attendus',
      value: formatCurrency(totalReturns),
      icon: <PieChart size={24} />,
      color: 'text-eco bg-eco/10',
    },
    {
      label: 'ROI moyen',
      value: formatPercentage(avgROI),
      icon: <Wallet size={24} />,
      color: 'text-yellow-600 bg-yellow-50',
    },
  ];

  return (
    <div>
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-4xl font-semibold mb-2 text-slate-900">Votre patrimoine souverain</h1>
        <p className="text-slate-500">
          Bienvenue sur votre espace d'investissement
        </p>
      </div>

      {/* Error Messages */}
      {investmentsIsError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6 mb-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="text-red-600 mt-0.5 flex-shrink-0" size={24} />
            <div className="flex-1">
              <h3 className="font-semibold text-red-900 mb-2">Impossible de charger les investissements</h3>
              <p className="text-red-700 text-sm mb-3">
                {investmentsError instanceof Error 
                  ? investmentsError.message 
                  : 'Une erreur est survenue lors du chargement de vos investissements'}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition"
                >
                  Réessayer
                </button>
                <a
                  href="/login"
                  className="px-4 py-2 bg-white text-red-600 border border-red-300 rounded-lg text-sm font-medium hover:bg-red-50 transition"
                >
                  Se reconnecter
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {walletIsError && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-6 mb-6">
          <div className="flex items-start gap-3">
            <AlertCircle className="text-amber-600 mt-0.5 flex-shrink-0" size={24} />
            <div className="flex-1">
              <h3 className="font-semibold text-amber-900 mb-2">Impossible de charger votre portefeuille</h3>
              <p className="text-amber-700 text-sm mb-3">
                {walletError instanceof Error ? walletError.message : 'Une erreur est survenue'}
              </p>
              <button
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-medium hover:bg-amber-700 transition"
              >
                Réessayer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, index) => (
          <div key={index} className="dashboard-kpi">
            <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-4 ${stat.color}`}>
              {stat.icon}
            </div>
            <div className="text-2xl font-bold mb-1">{stat.value}</div>
            <div className="text-sm text-slate-500">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Recent Investments */}
      <div className="dashboard-card-soft p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Investissements récents</h2>
          {investments && investments.length > 0 && (
            <a
              href="/investor/investments"
              className="text-primary font-medium text-sm hover:underline"
            >
              Voir tout →
            </a>
          )}
        </div>
        {investmentsLoading ? (
          <div className="flex justify-center items-center py-12">
            <Loader className="animate-spin text-gray-400" size={32} />
          </div>
        ) : investments && investments.length > 0 ? (
          <div className="space-y-4">
            {investments.slice(0, 5).map((investment) => (
              <button
                key={investment.id}
                onClick={() => handleInvestmentClick(investment.id)}
                className="w-full text-left flex items-center justify-between py-3 px-4 border-b border-slate-100 last:border-0 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
              >
                <div>
                  <div className="font-medium">{investment.project?.title || 'Projet'}</div>
                  <div className="text-sm text-gray-600">
                    {formatCurrency(investment.amount)}
                  </div>
                </div>
                <div className="text-right">
                  <div className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
                    investment.status === 'ACTIVE' ? 'bg-green-100 text-green-700' :
                    investment.status === 'PENDING' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-slate-100 text-slate-700'
                  }`}>
                    {investment.status}
                  </div>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <p className="text-gray-600 text-center py-8">
            Aucun investissement pour le moment. <br />
            <a href="/projects" className="text-primary font-medium hover:underline">
              Découvrez nos projets →
            </a>
          </p>
        )}
      </div>

      <div className="dashboard-card-soft p-6 mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold">Dernieres notifications</h2>
          <a href="/investor/notifications" className="text-primary font-medium text-sm hover:underline">
            Voir tout →
          </a>
        </div>
        {notifications.length > 0 ? (
          <div className="space-y-3">
            {notifications.slice(0, 5).map((notification) => (
              <div key={notification.id} className="p-3 rounded-xl border border-slate-100 bg-slate-50/70">
                <div className="flex items-center justify-between gap-3">
                  <p className="font-medium text-gray-900 truncate">{notification.title}</p>
                  {!notification.isRead && <span className="w-2 h-2 rounded-full bg-blue-500" />}
                </div>
                <p className="text-sm text-gray-600 mt-1 line-clamp-2">{notification.message}</p>
                <p className="text-xs text-gray-500 mt-2">{new Date(notification.createdAt).toLocaleString('fr-FR')}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-600">Aucune notification pour le moment.</p>
        )}
      </div>

      {/* Investment Detail Modal */}
      <InvestmentDetailModal
        investment={selectedInvestment || null}
        isOpen={showDetailModal && !detailLoading}
        onClose={() => {
          setShowDetailModal(false);
          setSelectedInvestmentId(null);
        }}
      />
    </div>
  );
}
