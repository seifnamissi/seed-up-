'use client';

import { X } from 'lucide-react';
import { formatCurrency, formatPercentage } from '@/lib/utils/helpers';
import type { Investment } from '@/types';

interface InvestmentDetailModalProps {
  investment: Investment | null;
  isOpen: boolean;
  onClose: () => void;
}

export function InvestmentDetailModal({ investment, isOpen, onClose }: InvestmentDetailModalProps) {
  if (!isOpen || !investment) return null;

  const expectedReturn = investment.expectedReturn || (investment.amount * (investment.project?.interestRate || 0) / 100);
  const profit = expectedReturn - investment.amount;
  const roi = investment.amount > 0 ? ((profit) / investment.amount) * 100 : 0;

  const statusColors = {
    PENDING: 'bg-yellow-100 text-yellow-700',
    ACTIVE: 'bg-green-100 text-green-700',
    COMPLETED: 'bg-blue-100 text-blue-700',
    CANCELLED: 'bg-red-100 text-red-700',
  };

  const statusLabels = {
    PENDING: 'En attente',
    ACTIVE: 'Actif',
    COMPLETED: 'Complété',
    CANCELLED: 'Annulé',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-2xl font-bold">Détails de l'investissement</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Project Info */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="font-semibold text-lg mb-2">{investment.project?.title || 'Projet'}</h3>
            <p className="text-sm text-gray-600">{investment.project?.description || 'N/A'}</p>
          </div>

          {/* Status */}
          <div>
            <label className="text-sm font-medium text-gray-600">Statut</label>
            <div className={`inline-block px-4 py-2 rounded-full text-sm font-medium mt-2 ${
              statusColors[investment.status as keyof typeof statusColors] || 'bg-gray-100 text-gray-700'
            }`}>
              {statusLabels[investment.status as keyof typeof statusLabels] || investment.status}
            </div>
          </div>

          {/* Investment Amount */}
          <div>
            <label className="text-sm font-medium text-gray-600">Montant investi</label>
            <div className="text-3xl font-bold text-primary mt-1">
              {formatCurrency(investment.amount)}
            </div>
          </div>

          {/* Expected Return */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-eco/10 border border-eco/20 rounded-lg p-3">
              <label className="text-xs font-medium text-gray-600">Retour attendu</label>
              <div className="text-xl font-bold text-eco mt-1">
                {formatCurrency(expectedReturn)}
              </div>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <label className="text-xs font-medium text-gray-600">Profit estimé</label>
              <div className="text-xl font-bold text-blue-600 mt-1">
                {formatCurrency(profit)}
              </div>
            </div>
          </div>

          {/* ROI */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <label className="text-sm font-medium text-amber-900">ROI estimé</label>
            <div className="text-2xl font-bold text-amber-600 mt-2">
              {formatPercentage(roi)}
            </div>
          </div>

          {/* Project Details */}
          {investment.project && (
            <div className="space-y-3 border-t pt-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-600">Catégorie:</span>
                  <div className="font-semibold">{investment.project.category || 'N/A'}</div>
                </div>
                <div>
                  <span className="text-gray-600">Risque:</span>
                  <div className="font-semibold">{investment.project.riskLevel || 'N/A'}</div>
                </div>
                <div>
                  <span className="text-gray-600">Taux:</span>
                  <div className="font-semibold text-eco">{investment.project.interestRate}%</div>
                </div>
                <div>
                  <span className="text-gray-600">Localisation:</span>
                  <div className="font-semibold">{investment.project.location || 'N/A'}</div>
                </div>
              </div>
            </div>
          )}

          {/* Investment Date */}
          <div className="text-xs text-gray-500 text-center pt-4 border-t">
            Investissement créé le{' '}
            {new Date(investment.createdAt).toLocaleDateString('fr-FR', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </div>
        </div>

        {/* Close Button */}
        <div className="p-6 border-t bg-gray-50">
          <button
            onClick={onClose}
            className="w-full bg-gray-200 hover:bg-gray-300 text-gray-900 py-2 rounded-lg font-medium transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
