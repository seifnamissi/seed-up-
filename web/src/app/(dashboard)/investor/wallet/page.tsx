'use client';

import { useQuery } from '@tanstack/react-query';
import { usersAPI, investmentsAPI } from '@/lib/api';
import { User, Investment } from '@/types';
import Link from 'next/link';
import { CreditCard, TrendingUp, Wallet as WalletIcon, Plus, Minus } from 'lucide-react';
import { formatCurrency, formatDate } from '@/lib/utils/helpers';

export default function InvestorWalletPage() {
  const { data: profile } = useQuery<User>({
    queryKey: ['user-profile'],
    queryFn: () => usersAPI.getProfile(),
  });

  const { data: investments } = useQuery<Investment[]>({
    queryKey: ['user-investments'],
    queryFn: () => investmentsAPI.getAllInvestments(),
  });

  const balance = profile ? parseFloat(profile.balance || '0') : 0;
  const totalInvested = investments?.reduce((sum, inv) => sum + inv.amount, 0) || 0;

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      PENDING: 'bg-yellow-100 text-yellow-800',
      ACTIVE: 'bg-green-100 text-green-800',
      REPAID: 'bg-blue-100 text-blue-800',
      LATE: 'bg-red-100 text-red-800',
      DEFAULTED: 'bg-red-200 text-red-900',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Mon portefeuille</h1>
        <p className="text-gray-600">Gérez votre solde et vos investissements</p>
      </div>

      {/* Balance Card */}
      <div className="bg-gradient-to-r from-primary to-blue-600 text-white rounded-2xl p-8 mb-8 shadow-lg">
        <div className="flex items-start justify-between mb-6">
          <div>
            <p className="text-blue-100 mb-2">Solde disponible</p>
            <h2 className="text-4xl font-bold">{formatCurrency(balance)}</h2>
          </div>
          <WalletIcon size={48} className="opacity-20" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Link href="/investor/wallet/deposit">
            <div className="bg-white/20 hover:bg-white/30 transition-colors p-4 rounded-lg cursor-pointer">
              <Plus size={24} className="mb-2" />
              <p className="text-sm font-medium">Recharger</p>
            </div>
          </Link>
          <Link href="/investor/wallet/withdraw">
            <div className="bg-white/20 hover:bg-white/30 transition-colors p-4 rounded-lg cursor-pointer">
              <Minus size={24} className="mb-2" />
              <p className="text-sm font-medium">Retirer</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-sm">
          <div className="flex items-center mb-4">
            <TrendingUp className="text-eco mr-3" size={24} />
            <p className="text-gray-600">Montant investi</p>
          </div>
          <p className="text-2xl font-bold">{formatCurrency(totalInvested)}</p>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm">
          <div className="flex items-center mb-4">
            <CreditCard className="text-primary mr-3" size={24} />
            <p className="text-gray-600">Statut KYC</p>
          </div>
          <p className="text-lg font-semibold">
            <span
              className={`px-3 py-1 rounded-full text-sm font-medium ${
                profile?.kycStatus === 'APPROVED'
                  ? 'bg-green-100 text-green-800'
                  : profile?.kycStatus === 'REJECTED'
                  ? 'bg-red-100 text-red-800'
                  : 'bg-yellow-100 text-yellow-800'
              }`}
            >
              {profile?.kycStatus || 'PENDING'}
            </span>
          </p>
        </div>
      </div>

      {/* Investments List */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-semibold">Mes investissements</h3>
        </div>

        {investments && investments.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Projet</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Montant</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Rendement</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Statut</th>
                  <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Date</th>
                </tr>
              </thead>
              <tbody>
                {investments.map((investment) => (
                  <tr key={investment.id} className="border-b border-gray-200 hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm text-gray-900">
                      <Link href={`/projects/${investment.projectId}`} className="font-medium text-primary hover:underline">
                        {investment.project?.title || 'Projet'} 
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                      {formatCurrency(investment.amount)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {investment.expectedReturn ? `+${formatCurrency(investment.expectedReturn)}` : '-'}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(investment.status)}`}>
                        {investment.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">{formatDate(investment.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-12 text-center">
            <TrendingUp className="mx-auto text-gray-400 mb-4" size={48} />
            <h4 className="text-lg font-medium text-gray-900 mb-2">Aucun investissement</h4>
            <p className="text-gray-600 mb-4">Commencez à investir dans des projets</p>
            <Link href="/projects" className="btn-primary inline-block px-6 py-2">
              Explorer les projets
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
