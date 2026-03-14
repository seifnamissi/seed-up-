'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { investmentsAPI } from '@/lib/api';
import { formatCurrency, formatPercentage } from '@/lib/utils/helpers';
import {
  TrendingUp,
  Activity,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Calendar,
  DollarSign,
  PieChart,
  CheckCircle,
  Clock,
  XCircle,
} from 'lucide-react';
import { InvestmentDetailModal } from '@/components/InvestmentDetailModal';
import type { Investment } from '@/types';
import { motion } from 'framer-motion';

export default function InvestmentsPage() {
  const [selectedInvestmentId, setSelectedInvestmentId] = useState<string | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('all');

  const {
    data: investments,
    isLoading,
    error,
    isError,
  } = useQuery({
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

  const handleInvestmentClick = (investmentId: string) => {
    setSelectedInvestmentId(investmentId);
    setShowDetailModal(true);
  };

  const filteredInvestments = investments?.filter((inv) => {
    if (filterStatus === 'all') return true;
    return inv.status === filterStatus.toUpperCase();
  });

  const totalInvested =
    investments?.reduce((sum, inv) => sum + (inv.amount || 0), 0) || 0;
  const totalReturns =
    investments?.reduce((sum, inv) => sum + (inv.expectedReturn || 0), 0) || 0;
  const totalProfit = totalReturns - totalInvested;

  const statusIcons = {
    PENDING: <Clock className="w-5 h-5" />,
    ACTIVE: <Activity className="w-5 h-5" />,
    COMPLETED: <CheckCircle className="w-5 h-5" />,
    CANCELLED: <XCircle className="w-5 h-5" />,
    REPAID: <CheckCircle className="w-5 h-5" />,
  };

  const statusColors = {
    PENDING: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    ACTIVE: 'bg-green-100 text-green-700 border-green-200',
    COMPLETED: 'bg-blue-100 text-blue-700 border-blue-200',
    CANCELLED: 'bg-red-100 text-red-700 border-red-200',
    REPAID: 'bg-purple-100 text-purple-700 border-purple-200',
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <Link
          href="/investor"
          className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4 transition"
        >
          <ArrowLeft size={20} className="mr-2" />
          Retour au tableau de bord
        </Link>
        <h1 className="text-3xl font-bold mb-2">Mes investissements</h1>
        <p className="text-gray-600">
          Suivez l'évolution de tous vos investissements
        </p>
      </div>

      {/* Error Message */}
      {isError && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-red-50 border border-red-200 rounded-lg p-6 mb-6"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="text-red-600 mt-0.5 flex-shrink-0" size={24} />
            <div className="flex-1">
              <h3 className="font-semibold text-red-900 mb-2">
                Impossible de charger les investissements
              </h3>
              <p className="text-red-700 text-sm mb-3">
                {error instanceof Error
                  ? error.message
                  : 'Une erreur est survenue lors du chargement'}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => window.location.reload()}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 transition"
                >
                  Réessayer
                </button>
                <Link
                  href="/login"
                  className="px-4 py-2 bg-white text-red-600 border border-red-300 rounded-lg text-sm font-medium hover:bg-red-50 transition"
                >
                  Se reconnecter
                </Link>
              </div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Stats Cards */}
      {!isError && investments && investments.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"
        >
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-blue-50 flex items-center justify-center">
                <DollarSign className="text-blue-600" size={24} />
              </div>
            </div>
            <div className="text-2xl font-bold mb-1">
              {formatCurrency(totalInvested)}
            </div>
            <div className="text-sm text-gray-600">Total investi</div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-green-50 flex items-center justify-center">
                <TrendingUp className="text-green-600" size={24} />
              </div>
            </div>
            <div className="text-2xl font-bold mb-1">
              {formatCurrency(totalReturns)}
            </div>
            <div className="text-sm text-gray-600">Retours attendus</div>
          </div>

          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-lg bg-purple-50 flex items-center justify-center">
                <PieChart className="text-purple-600" size={24} />
              </div>
            </div>
            <div className="text-2xl font-bold mb-1">
              {formatCurrency(totalProfit)}
            </div>
            <div className="text-sm text-gray-600">Profit estimé</div>
          </div>
        </motion.div>
      )}

      {/* Filters */}
      {!isError && investments && investments.length > 0 && (
        <div className="flex gap-2 mb-6 flex-wrap">
          {['all', 'active', 'pending', 'completed', 'cancelled'].map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-4 py-2 rounded-lg font-medium text-sm transition ${
                filterStatus === status
                  ? 'bg-primary text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-200'
              }`}
            >
              {status === 'all'
                ? 'Tous'
                : status.charAt(0).toUpperCase() + status.slice(1)}
              {status !== 'all' &&
                ` (${investments.filter((inv) => inv.status === status.toUpperCase()).length})`}
            </button>
          ))}
        </div>
      )}

      {/* Investments List */}
      <div className="bg-white rounded-xl shadow-sm">
        {isLoading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="animate-spin text-gray-400" size={40} />
          </div>
        ) : !isError && investments && investments.length > 0 ? (
          <div className="divide-y">
            {filteredInvestments && filteredInvestments.length > 0 ? (
              filteredInvestments.map((investment, index) => (
                <motion.button
                  key={investment.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => handleInvestmentClick(investment.id)}
                  className="w-full text-left p-6 hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-start gap-4">
                        <div
                          className={`p-2 rounded-lg border ${
                            statusColors[
                              investment.status as keyof typeof statusColors
                            ] || 'bg-gray-100 text-gray-700 border-gray-200'
                          }`}
                        >
                          {statusIcons[
                            investment.status as keyof typeof statusIcons
                          ] || <Activity size={20} />}
                        </div>

                        <div className="flex-1">
                          <h3 className="font-semibold text-lg mb-1">
                            {investment.project?.title || 'Projet'}
                          </h3>
                          <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                            {investment.project?.description || 'N/A'}
                          </p>

                          <div className="flex flex-wrap gap-3 text-sm text-gray-600">
                            <div className="flex items-center gap-1">
                              <DollarSign size={16} />
                              <span className="font-medium">
                                {formatCurrency(investment.amount)}
                              </span>
                            </div>
                            {investment.expectedReturn && (
                              <div className="flex items-center gap-1">
                                <TrendingUp size={16} className="text-green-600" />
                                <span className="font-medium text-green-600">
                                  {formatCurrency(investment.expectedReturn)}
                                </span>
                              </div>
                            )}
                            <div className="flex items-center gap-1">
                              <Calendar size={16} />
                              <span>
                                {new Date(investment.createdAt).toLocaleDateString(
                                  'fr-FR'
                                )}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="ml-4">
                      <span
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border ${
                          statusColors[
                            investment.status as keyof typeof statusColors
                          ] || 'bg-gray-100 text-gray-700 border-gray-200'
                        }`}
                      >
                        {investment.status}
                      </span>
                    </div>
                  </div>
                </motion.button>
              ))
            ) : (
              <div className="text-center py-12 text-gray-500">
                Aucun investissement avec ce statut
              </div>
            )}
          </div>
        ) : (
          !isError && (
            <div className="text-center py-16">
              <Activity className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                Aucun investissement
              </h3>
              <p className="text-gray-600 mb-6">
                Vous n'avez pas encore d'investissement actif.
              </p>
              <Link
                href="/projects"
                className="inline-block bg-primary text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary/90 transition"
              >
                Découvrir les projets
              </Link>
            </div>
          )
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
