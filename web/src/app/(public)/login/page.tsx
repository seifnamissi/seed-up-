'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/lib/stores/authStore';
import { authAPI } from '@/lib/api';
import Link from 'next/link';
import { toast } from 'sonner';

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect');
  const { login } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [twoFactorToken, setTwoFactorToken] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const handleLoginSuccess = (response: { user: any; token: string }) => {
    login(response.user, response.token);
    toast.success('Connexion réussie!');

    if (redirectUrl) {
      router.push(redirectUrl);
      return;
    }

    const userRoles = response.user.roles;
    if (userRoles.includes('ADMIN_SUPER') || userRoles.includes('ADMIN_COMPLIANCE') || userRoles.includes('ADMIN_FINANCIAL')) {
      router.push('/admin');
    } else if (userRoles.includes('PORTEUR')) {
      router.push('/owner');
    } else {
      router.push('/investor');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await authAPI.login(formData);
      if (response.requiresTwoFactor && response.twoFactorToken) {
        setTwoFactorToken(response.twoFactorToken);
        toast.info('Entrez le code de votre application d’authentification');
      } else if (response.user && response.token) {
        handleLoginSuccess({ user: response.user, token: response.token });
      }
    } catch (error: any) {
      toast.error(error.message || 'Echec de connexion');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyTwoFactor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!twoFactorToken) return;
    setLoading(true);
    try {
      const response = await authAPI.verifyTwoFactorLogin({ twoFactorToken, code: twoFactorCode });
      handleLoginSuccess(response);
    } catch (error: any) {
      toast.error(error.message || 'Code 2FA invalide');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary/5 to-accent/5 px-4">
      <div className="max-w-md w-full space-y-8 bg-white p-8 rounded-2xl shadow-xl">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900">
            Connexion
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Accédez à votre compte SeedUp
          </p>
        </div>

        {!twoFactorToken ? (
        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="input-field"
                placeholder="votre@email.com"
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Mot de passe
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="input-field"
                placeholder="••••••••"
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <input
                id="remember-me"
                name="remember-me"
                type="checkbox"
                className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded"
              />
              <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-900">
                Se souvenir de moi
              </label>
            </div>

            <div className="text-sm">
              <Link href="/forgot-password" className="font-medium text-primary hover:text-primary/80">
                Mot de passe oublié?
              </Link>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-3 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Connexion...' : 'Se connecter'}
          </button>

          <div className="text-center text-sm">
            <span className="text-gray-600">Pas encore de compte? </span>
            <Link href="/register" className="font-medium text-primary hover:text-primary/80">
              S'inscrire
            </Link>
          </div>
        </form>
        ) : (
        <form onSubmit={handleVerifyTwoFactor} className="mt-8 space-y-6">
          <div>
            <label htmlFor="twoFactorCode" className="block text-sm font-medium text-gray-700 mb-1">
              Code d'authentification (6 chiffres)
            </label>
            <input
              id="twoFactorCode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={twoFactorCode}
              onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="input-field"
              placeholder="123456"
            />
          </div>

          <button
            type="submit"
            disabled={loading || twoFactorCode.length !== 6}
            className="w-full btn-primary py-3 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Vérification...' : 'Valider le code'}
          </button>

          <button
            type="button"
            onClick={() => {
              setTwoFactorToken(null);
              setTwoFactorCode('');
            }}
            className="w-full py-3 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Retour
          </button>
        </form>
        )}
      </div>
    </div>
  );
}
