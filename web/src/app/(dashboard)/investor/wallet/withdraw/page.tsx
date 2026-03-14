'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { usersAPI } from '@/lib/api';
import { User } from '@/types';
import Link from 'next/link';
import { ArrowLeft, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { formatCurrency } from '@/lib/utils/helpers';

export default function WithdrawPage() {
  const router = useRouter();
  const [amount, setAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState<'bank' | 'mobile'>('bank');
  const [loading, setLoading] = useState(false);
  const [bankData, setBankData] = useState({
    rib: '',
    bankName: '',
  });
  const [mobileNumber, setMobileNumber] = useState('');

  const { data: profile } = useQuery<User>({
    queryKey: ['user-profile'],
    queryFn: () => usersAPI.getProfile(),
  });

  const balance = profile ? parseFloat(profile.balance || '0') : 0;
  const quickAmounts = [100, 500, 1000, 5000];

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum < 100) {
      toast.error('Le montant minimum est de 100 TND');
      return;
    }

    if (amountNum > balance) {
      toast.error('Solde insuffisant');
      return;
    }

    if (withdrawMethod === 'bank') {
      if (!bankData.rib || !bankData.bankName) {
        toast.error('Veuillez remplir tous les champs bancaires');
        return;
      }
    } else {
      if (!mobileNumber) {
        toast.error('Veuillez entrer votre numéro de téléphone');
        return;
      }
    }

    setLoading(true);

    try {
      // TODO: Call wallet API endpoint for withdrawal
      // const response = await walletAPI.withdraw({ amount: amountNum, method: withdrawMethod, ... });
      
      // For now, show success
      toast.success(`Demande de retrait de ${amountNum} TND effectuée. Elle sera traitée dans 1-3 jours.`);
      router.push('/investor/wallet');
    } catch (error) {
      toast.error('Erreur lors du retrait');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-8 flex items-center">
        <Link href="/investor/wallet" className="mr-4 p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={24} />
        </Link>
        <div>
          <h1 className="text-3xl font-bold">Retirer des fonds</h1>
          <p className="text-gray-600 mt-1">Transférez vos fonds vers votre compte bancaire</p>
        </div>
      </div>

      {/* Balance Info */}
      <div className="bg-eco/10 border border-eco rounded-xl p-6 mb-8">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-gray-600 mb-1">Solde disponible</p>
            <h3 className="text-3xl font-bold text-eco">{formatCurrency(balance)}</h3>
          </div>
          <Wallet className="text-eco" size={48} />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-8">
        <form onSubmit={handleWithdraw} className="space-y-8">
          {/* Amount Section */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-4">Montant à retirer</label>
            <div className="mb-4">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Entrer un montant"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                min="100"
                max={balance}
                step="10"
              />
              <p className="text-sm text-gray-600 mt-2">Minimum: 100 TND | Maximum: {formatCurrency(balance)}</p>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {quickAmounts.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setAmount(amt.toString())}
                  disabled={amt > balance}
                  className={`py-2 px-3 rounded-lg font-medium transition-colors ${
                    amount === amt.toString()
                      ? 'bg-primary text-white'
                      : amt > balance
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                  }`}
                >
                  {amt}
                </button>
              ))}
            </div>
          </div>

          {/* Withdrawal Method */}
          <div className="border-t pt-8">
            <label className="block text-sm font-medium text-gray-900 mb-4">Méthode de retrait</label>
            <div className="space-y-4">
              <label className="flex items-center p-4 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50"
                onClick={() => setWithdrawMethod('bank')}>
                <input
                  type="radio"
                  name="method"
                  value="bank"
                  checked={withdrawMethod === 'bank'}
                  onChange={() => setWithdrawMethod('bank')}
                  className="w-4 h-4"
                />
                <div className="ml-4 flex-1">
                  <span className="font-medium">Virement bancaire (RIB)</span>
                  <p className="text-sm text-gray-600">Délai: 1-3 jours ouvrables</p>
                </div>
              </label>

              <label className="flex items-center p-4 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50"
                onClick={() => setWithdrawMethod('mobile')}>
                <input
                  type="radio"
                  name="method"
                  value="mobile"
                  checked={withdrawMethod === 'mobile'}
                  onChange={() => setWithdrawMethod('mobile')}
                  className="w-4 h-4"
                />
                <div className="ml-4 flex-1">
                  <span className="font-medium">Portefeuille mobile</span>
                  <p className="text-sm text-gray-600">Délai: Immédiat</p>
                </div>
              </label>
            </div>
          </div>

          {/* Bank Details */}
          {withdrawMethod === 'bank' && (
            <div className="border-t pt-8 space-y-4">
              <h3 className="font-semibold text-gray-900">Détails bancaires</h3>
              <input
                type="text"
                placeholder="Code RIB (20 chiffres)"
                value={bankData.rib}
                onChange={(e) => setBankData({ ...bankData, rib: e.target.value.replace(/\D/g, '').slice(0, 20) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              />
              <input
                type="text"
                placeholder="Nom de la banque"
                value={bankData.bankName}
                onChange={(e) => setBankData({ ...bankData, bankName: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          )}

          {/* Mobile Number */}
          {withdrawMethod === 'mobile' && (
            <div className="border-t pt-8">
              <h3 className="font-semibold text-gray-900 mb-4">Numéro de téléphone</h3>
              <input
                type="tel"
                placeholder="+216 20 000 000"
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          )}

          {/* Info */}
          <div className="border-t pt-8">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-900">
                ℹ️ Les retraits sont vérifiés à titre de sécurité. Les débits sont traités dans les délais indiqués après approbation.
              </p>
            </div>
          </div>

          {/* Submit Button */}
          <div className="border-t pt-8">
            <button
              type="submit"
              disabled={loading || !amount}
              className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Traitement...' : `Demander le retrait de ${amount ? formatDisplayAmount(amount) : ''}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function formatDisplayAmount(amount: string): string {
  const num = parseFloat(amount);
  return isNaN(num) ? '' : `${num} TND`;
}
