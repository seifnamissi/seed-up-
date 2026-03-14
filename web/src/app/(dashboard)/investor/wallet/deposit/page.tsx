'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CreditCard } from 'lucide-react';
import { toast } from 'sonner';

export default function DepositPage() {
  const router = useRouter();
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'mobile'>('card');
  const [loading, setLoading] = useState(false);
  const [cardData, setCardData] = useState({
    cardNumber: '',
    cardExpiry: '',
    cardCVV: '',
  });
  const [mobileNumber, setMobileNumber] = useState('');

  const quickAmounts = [100, 500, 1000, 5000, 10000];

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();

    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum < 100) {
      toast.error('Le montant minimum est de 100 TND');
      return;
    }

    if (paymentMethod === 'card') {
      if (!cardData.cardNumber || !cardData.cardExpiry || !cardData.cardCVV) {
        toast.error('Veuillez remplir tous les champs de la carte');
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
      // TODO: Call wallet API endpoint for deposit
      // const response = await walletAPI.deposit({ amount: amountNum, method: paymentMethod, ... });
      
      // For now, show success
      toast.success(`Dépôt de ${amountNum} TND effectué avec succès!`);
      router.push('/investor/wallet');
    } catch (error) {
      toast.error('Erreur lors du dépôt');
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
          <h1 className="text-3xl font-bold">Recharger mon solde</h1>
          <p className="text-gray-600 mt-1">Ajoutez des fonds à votre portefeuille</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-8">
        <form onSubmit={handleDeposit} className="space-y-8">
          {/* Amount Section */}
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-4">Montant à recharger</label>
            <div className="mb-4">
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Entrer un montant"
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                min="100"
                step="10"
              />
              <p className="text-sm text-gray-600 mt-2">Minimum: 100 TND</p>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {quickAmounts.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setAmount(amt.toString())}
                  className={`py-2 px-3 rounded-lg font-medium transition-colors ${
                    amount === amt.toString()
                      ? 'bg-primary text-white'
                      : 'bg-gray-100 text-gray-900 hover:bg-gray-200'
                  }`}
                >
                  {amt}
                </button>
              ))}
            </div>
          </div>

          {/* Payment Method */}
          <div className="border-t pt-8">
            <label className="block text-sm font-medium text-gray-900 mb-4">Méthode de paiement</label>
            <div className="space-y-4">
              <label className="flex items-center p-4 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50"
                onClick={() => setPaymentMethod('card')}>
                <input
                  type="radio"
                  name="method"
                  value="card"
                  checked={paymentMethod === 'card'}
                  onChange={() => setPaymentMethod('card')}
                  className="w-4 h-4"
                />
                <div className="ml-4 flex-1">
                  <CreditCard size={20} className="inline mr-2" />
                  <span className="font-medium">Carte bancaire (Visa/Mastercard)</span>
                </div>
              </label>

              <label className="flex items-center p-4 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50"
                onClick={() => setPaymentMethod('mobile')}>
                <input
                  type="radio"
                  name="method"
                  value="mobile"
                  checked={paymentMethod === 'mobile'}
                  onChange={() => setPaymentMethod('mobile')}
                  className="w-4 h-4"
                />
                <div className="ml-4 flex-1">
                  <span className="font-medium">Portefeuille mobile (Orange Money, Tunisie Telecom)</span>
                </div>
              </label>
            </div>
          </div>

          {/* Card Details */}
          {paymentMethod === 'card' && (
            <div className="border-t pt-8 space-y-4">
              <h3 className="font-semibold text-gray-900">Détails de la carte</h3>
              <input
                type="text"
                placeholder="Numéro de carte"
                value={cardData.cardNumber}
                onChange={(e) => setCardData({ ...cardData, cardNumber: e.target.value.replace(/\D/g, '').slice(0, 16) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              />
              <div className="grid grid-cols-2 gap-4">
                <input
                  type="text"
                  placeholder="MM/YY"
                  value={cardData.cardExpiry}
                  onChange={(e) => setCardData({ ...cardData, cardExpiry: e.target.value })}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                />
                <input
                  type="text"
                  placeholder="CVV"
                  value={cardData.cardCVV}
                  onChange={(e) => setCardData({ ...cardData, cardCVV: e.target.value.replace(/\D/g, '').slice(0, 3) })}
                  maxLength={3}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>
            </div>
          )}

          {/* Mobile Number */}
          {paymentMethod === 'mobile' && (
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

          {/* Submit Button */}
          <div className="border-t pt-8">
            <button
              type="submit"
              disabled={loading || !amount}
              className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Traitement...' : `Recharger ${amount ? formatDisplayAmount(amount) : ''}`}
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
