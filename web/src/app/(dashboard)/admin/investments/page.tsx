'use client';

import { useQuery } from '@tanstack/react-query';
import { investmentsAPI } from '@/lib/api';
import { Investment } from '@/types';
import { formatDate, formatCurrency } from '@/lib/utils/helpers';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function InvestmentsManagement() {
  const { data: investments = [], isLoading } = useQuery<Investment[]>({
    queryKey: ['admin-investments'],
    queryFn: () => investmentsAPI.getAllInvestments(),
  });

  const getStatusBadge = (status: string) => {
    const statusMap: { [key: string]: string } = {
      PENDING: 'bg-yellow-100 text-yellow-800',
      ACTIVE: 'bg-green-100 text-green-800',
      REPAID: 'bg-blue-100 text-blue-800',
      LATE: 'bg-red-100 text-red-800',
      DEFAULTED: 'bg-red-200 text-red-900',
    };

    return (
      <span
        className={`px-3 py-1 rounded-full text-sm font-medium ${statusMap[status] || 'bg-gray-100 text-gray-800'}`}
      >
        {status}
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const totalInvested = investments.reduce((acc, inv) => acc + inv.amount, 0);
  const totalExpectedReturn = investments.reduce((acc, inv) => acc + (inv.expectedReturn || 0), 0);

  return (
    <div>
      <div className="mb-8 flex items-center">
        <Link href="/admin" className="mr-4 p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={24} />
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Gestion des investissements</h1>
          <p className="text-gray-600 mt-1">{investments.length} investissements au total</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-xl shadow-sm">
          <div className="text-gray-600 text-sm mb-2">Montant total investi</div>
          <div className="text-3xl font-bold">{formatCurrency(totalInvested)}</div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm">
          <div className="text-gray-600 text-sm mb-2">Rendement attendu</div>
          <div className="text-3xl font-bold">{formatCurrency(totalExpectedReturn)}</div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm">
          <div className="text-gray-600 text-sm mb-2">Taux de rendement moyen</div>
          <div className="text-3xl font-bold">
            {investments.length > 0
              ? ((totalExpectedReturn / totalInvested) * 100).toFixed(2) + '%'
              : '-'}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">ID</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Investisseur</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Projet</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Montant</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Rendement attendu</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Statut</th>
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-900">Date</th>
              </tr>
            </thead>
            <tbody>
              {investments.map((investment) => (
                <tr key={investment.id} className="border-b border-gray-200 hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm text-gray-900 font-mono">{investment.id.slice(0, 8)}</td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {investment.investor?.email || 'N/A'}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {investment.project?.title || 'N/A'}
                  </td>
                  <td className="px-6 py-4 text-sm font-semibold text-gray-900">
                    {formatCurrency(investment.amount)}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {formatCurrency(investment.expectedReturn || 0)}
                  </td>
                  <td className="px-6 py-4 text-sm">{getStatusBadge(investment.status)}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{formatDate(investment.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
