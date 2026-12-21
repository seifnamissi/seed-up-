'use client';

import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle,
  Loader2,
  Zap,
  X,
  TrendingUp,
} from 'lucide-react';
import { useMutation } from '@tanstack/react-query';
import { investmentsAPI } from '@/lib/api';
import { Project } from '@/types';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';

interface InvestmentModalProps {
  project: Project;
  walletBalance?: number;
  isOpen: boolean;
  onClose: () => void;
  onInvest?: (amount: number) => void;
}

type Step = 'amount' | 'confirmation' | 'success';

const MAX_INVESTOR_AMOUNT = 10000;
const QUICK_AMOUNTS = [1000, 5000, 10000];
const COMMISSION_RATE = 0.05; // 5%

const formatTnd = (value: number) =>
  new Intl.NumberFormat('fr-TN', {
    style: 'currency',
    currency: 'TND',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);

export function InvestmentModal({
  project,
  walletBalance = 0,
  isOpen,
  onClose,
  onInvest,
}: InvestmentModalProps) {
  const [step, setStep] = useState<Step>('amount');
  const [amount, setAmount] = useState('');

  const investmentAmount = amount ? parseFloat(amount) : 0;
  const commission = investmentAmount * COMMISSION_RATE;
  const totalRequired = investmentAmount + commission;
  const hasInsufficientFunds = totalRequired > walletBalance;

  const mutation = useMutation({
    mutationFn: async (investAmount: number) => {
      const response = await investmentsAPI.createInvestment({
        projectId: project.id,
        amount: investAmount,
      });
      return response;
    },
    onSuccess: () => {
      setStep('success');
      onInvest?.(investmentAmount);
      toast.success('Investissement confirmé!');
      setTimeout(() => {
        onClose();
        setStep('amount');
        setAmount('');
      }, 3000);
    },
    onError: (error: any) => {
      const message =
        error.response?.data?.message || 'Erreur lors de l\'investissement';
      toast.error(message);
    },
  });

  const handleContinue = () => {
    if (!amount || investmentAmount < project.minimumInvestment) {
      toast.error(`L'investissement minimum est ${formatTnd(project.minimumInvestment)}`);
      return;
    }

    if (investmentAmount > MAX_INVESTOR_AMOUNT) {
      toast.error(`Le montant maximum par investisseur est ${formatTnd(MAX_INVESTOR_AMOUNT)}`);
      return;
    }

    if (hasInsufficientFunds) {
      toast.error('Solde insuffisant. Veuillez recharger votre portefeuille.');
      return;
    }

    setStep('confirmation');
  };

  const handleConfirm = () => {
    mutation.mutate(investmentAmount);
  };

  const handleQuickAmount = (quickAmount: number) => {
    setAmount(quickAmount.toString());
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="bg-white rounded-xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b sticky top-0 bg-white">
          <div>
            <h2 className="text-2xl font-bold">Investir</h2>
            <p className="text-sm text-gray-600 mt-1">{project.title}</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <AnimatePresence mode="wait">
            {step === 'amount' && (
              <motion.div
                key="amount"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                {/* Amount Input */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Montant à investir
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      placeholder="Entrez un montant"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      min={project.minimumInvestment}
                      max={MAX_INVESTOR_AMOUNT}
                      className="w-full px-4 py-3 pr-14 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <span className="absolute right-3 top-3 text-xs font-semibold text-gray-500">TND</span>
                  </div>
                  <p className="text-xs text-gray-600 mt-1">Minimum: {formatTnd(project.minimumInvestment)}</p>
                  <p className="text-xs text-gray-600">Maximum par investisseur: {formatTnd(MAX_INVESTOR_AMOUNT)}</p>
                </div>

                {/* Quick Amount Buttons */}
                <div>
                  <label className="block text-sm font-medium mb-2">
                    Montants rapides
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {QUICK_AMOUNTS.map((quickAmount) => (
                      <button
                        key={quickAmount}
                        onClick={() => handleQuickAmount(quickAmount)}
                        className={`py-2 rounded-lg text-xs font-semibold transition ${
                          amount === quickAmount.toString()
                            ? 'bg-primary text-white'
                            : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                        }`}
                      >
                        {quickAmount / 1000}k
                      </button>
                    ))}
                  </div>
                </div>

                {/* Summary */}
                {investmentAmount > 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className={`p-4 rounded-lg border-2 ${
                      hasInsufficientFunds
                        ? 'bg-red-50 border-red-200'
                        : 'bg-blue-50 border-blue-200'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-700">Investissement</span>
                        <span className="font-semibold">
                          {formatTnd(investmentAmount)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-700">Commission (5%)</span>
                        <span className="font-semibold">
                          {formatTnd(commission)}
                        </span>
                      </div>
                      <div className="border-t pt-2 flex justify-between">
                        <span className="font-semibold">Total requis</span>
                        <span className="font-bold text-lg">
                          {formatTnd(totalRequired)}
                        </span>
                      </div>

                      {/* Balance Check */}
                      <div className="mt-3 pt-3 border-t">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-gray-700">
                            Solde disponible
                          </span>
                          <span
                            className={`font-semibold ${
                              hasInsufficientFunds
                                ? 'text-red-600'
                                : 'text-green-600'
                            }`}
                          >
                            {formatTnd(walletBalance)}
                          </span>
                        </div>
                      </div>

                      {hasInsufficientFunds && (
                        <div className="mt-3 p-3 bg-red-100 rounded border border-red-300 flex gap-2">
                          <AlertCircle
                            className="text-red-600 flex-shrink-0"
                            size={18}
                          />
                          <p className="text-xs text-red-800">
                            Solde insuffisant. Il manque{' '}
                            <strong>
                              {formatTnd(totalRequired - walletBalance)}
                            </strong>
                            .
                          </p>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}

                {/* Retour Estimé */}
                {investmentAmount > 0 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="bg-green-50 border border-green-200 rounded-lg p-4"
                  >
                    <div className="flex items-center gap-2 text-green-700 mb-2">
                      <TrendingUp size={18} />
                      <span className="font-semibold">Retour estimé</span>
                    </div>
                    <div className="text-2xl font-bold text-green-700">
                      {formatTnd(
                        investmentAmount *
                          (1 +
                            ((project.interestRate || 0) / 100) *
                              ((project.durationMonths || 0) / 12))
                      )}
                    </div>
                    <p className="text-xs text-green-600 mt-1">
                      Après {project.durationMonths} mois à {(project.interestRate || 0).toFixed(2)}%
                    </p>
                  </motion.div>
                )}

                {/* CTA Buttons */}
                <div className="flex gap-2 pt-4">
                  <button
                    onClick={onClose}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleContinue}
                    disabled={!amount || investmentAmount < project.minimumInvestment || investmentAmount > MAX_INVESTOR_AMOUNT}
                    className="flex-1 px-4 py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Continuer
                  </button>
                </div>
              </motion.div>
            )}

            {step === 'confirmation' && (
              <motion.div
                key="confirmation"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-4"
              >
                <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
                  <h3 className="font-semibold text-blue-900 mb-3">
                    Résumé de l'investissement
                  </h3>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-700">Taux d'intérêt</span>
                      <span className="font-semibold">
                        {(project.interestRate || 0).toFixed(2)}%
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-700">Durée</span>
                      <span className="font-semibold">
                        {project.durationMonths} mois
                      </span>
                    </div>
                    <div className="border-t pt-2 flex justify-between">
                      <span className="font-semibold">Montant</span>
                      <span className="font-bold text-lg text-primary">
                        {formatTnd(investmentAmount)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Warning */}
                <div className="bg-amber-50 border-2 border-amber-200 rounded-lg p-3 flex gap-3">
                  <AlertCircle
                    className="text-amber-600 flex-shrink-0"
                    size={20}
                  />
                  <p className="text-sm text-amber-800">
                    Vous investissez dans un projet avec un certain niveau de risque.
                    Consultez les conditions avant de confirmer.
                  </p>
                </div>

                {/* Legal */}
                <div className="text-xs text-gray-600 p-3 bg-gray-50 rounded border">
                  <p>
                    En confirmant, vous acceptez les conditions d'investissement
                    et confirmez que vous avez lu et compris les risques associés.
                  </p>
                </div>

                <div className="flex gap-2 pt-4">
                  <button
                    onClick={() => setStep('amount')}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition"
                  >
                    Retour
                  </button>
                  <button
                    onClick={handleConfirm}
                    disabled={mutation.isPending}
                    className="flex-1 px-4 py-2 bg-primary text-white rounded-lg font-semibold hover:bg-primary/90 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {mutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Traitement...
                      </>
                    ) : (
                      <>
                        <Zap className="w-4 h-4" />
                        Confirmer
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            )}

            {step === 'success' && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-4"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', delay: 0.1 }}
                  className="flex justify-center mb-4"
                >
                  <CheckCircle className="w-16 h-16 text-green-500" />
                </motion.div>
                <h3 className="font-bold text-xl mb-2 text-gray-900">
                  Investissement confirmé!
                </h3>
                <p className="text-gray-600 mb-4">
                  Votre investissement de{' '}
                  <strong>{formatTnd(investmentAmount)}</strong>{' '}
                  a été confirmé avec succès.
                </p>
                <p className="text-sm text-gray-500">
                  Fermeture automatique...
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
