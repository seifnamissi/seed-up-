'use client';

import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usersAPI, kycAPI } from '@/lib/api';
import { useAuthStore } from '@/lib/stores/authStore';
import { AccountDeletionRequest, User, KycProfile } from '@/types';
import { useRouter } from 'next/navigation';
import { Settings, LogOut, Shield, Mail, Phone, User as UserIcon, AlertTriangle, FileText, Image as ImageIcon } from 'lucide-react';
import { toast } from 'sonner';
import KycModal from '@/components/KycModal';

export default function SettingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { logout } = useAuthStore();
  const [editing, setEditing] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isTwoFactorModalOpen, setIsTwoFactorModalOpen] = useState(false);
  const [twoFactorSetupData, setTwoFactorSetupData] = useState<{ secret: string; otpauthUrl: string } | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [disable2FAData, setDisable2FAData] = useState({ currentPassword: '', code: '' });
  const [isProcessing2FA, setIsProcessing2FA] = useState(false);
  const [formData, setFormData] = useState<Partial<User>>({});
  const [showKycModal, setShowKycModal] = useState(false);
  const [isDeleteAccountModalOpen, setIsDeleteAccountModalOpen] = useState(false);
  const [deleteReason, setDeleteReason] = useState('');

  const { data: profile, isLoading, refetch } = useQuery<User>({
    queryKey: ['user-profile'],
    queryFn: () => usersAPI.getProfile(),
  });

  const { data: latestDeletionRequest } = useQuery<AccountDeletionRequest | null>({
    queryKey: ['my-account-deletion-request'],
    queryFn: () => usersAPI.getMyAccountDeletionRequest(),
  });

  const { data: myKycProfile } = useQuery<KycProfile | null>({
    queryKey: ['my-kyc-profile'],
    queryFn: () => kycAPI.getMyKyc(),
  });

  const requestDeletionMutation = useMutation({
    mutationFn: () => usersAPI.requestAccountDeletion(deleteReason.trim() || undefined),
    onSuccess: () => {
      toast.success('Demande de suppression envoyee. Elle sera traitee par un administrateur.');
      setIsDeleteAccountModalOpen(false);
      setDeleteReason('');
      queryClient.invalidateQueries({ queryKey: ['my-account-deletion-request'] });
      queryClient.invalidateQueries({ queryKey: ['user-profile'] });
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Impossible d\'envoyer la demande de suppression');
    },
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        firstName: profile.firstName,
        lastName: profile.lastName,
        email: profile.email,
        phone: profile.phone,
      });
    }
  }, [profile]);

  const handleSaveProfile = async () => {
    try {
      await usersAPI.updateProfile(formData);
      toast.success('Profil mis à jour avec succès');
      setEditing(false);
    } catch (error) {
      toast.error('Erreur lors de la mise à jour');
    }
  };

  const handleLogout = () => {
    logout();
    toast.success('Déconnecté');
    router.push('/login');
  };

  const handleChangePassword = async () => {
    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      toast.error('Veuillez remplir tous les champs');
      return;
    }

    if (passwordData.newPassword.length < 6) {
      toast.error('Le nouveau mot de passe doit contenir au moins 6 caractères');
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error('La confirmation ne correspond pas au nouveau mot de passe');
      return;
    }

    setIsChangingPassword(true);
    try {
      await usersAPI.changePassword({
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });

      toast.success('Mot de passe mis à jour avec succès');
      setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setIsPasswordModalOpen(false);
    } catch (error: any) {
      toast.error(error?.message || 'Erreur lors du changement du mot de passe');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleOpenTwoFactorModal = async () => {
    setIsTwoFactorModalOpen(true);
    setTwoFactorCode('');
    setDisable2FAData({ currentPassword: '', code: '' });

    if (!profile?.twoFactorEnabled) {
      setIsProcessing2FA(true);
      try {
        const setup = await usersAPI.setupTwoFactor();
        setTwoFactorSetupData({ secret: setup.secret, otpauthUrl: setup.otpauthUrl });
      } catch (error: any) {
        toast.error(error?.message || 'Impossible de démarrer la configuration 2FA');
        setIsTwoFactorModalOpen(false);
      } finally {
        setIsProcessing2FA(false);
      }
    }
  };

  const handleEnableTwoFactor = async () => {
    if (twoFactorCode.length !== 6) {
      toast.error('Entrez un code valide à 6 chiffres');
      return;
    }
    setIsProcessing2FA(true);
    try {
      await usersAPI.enableTwoFactor(twoFactorCode);
      toast.success('Authentification à deux facteurs activée');
      setIsTwoFactorModalOpen(false);
      setTwoFactorSetupData(null);
      setTwoFactorCode('');
      await refetch();
    } catch (error: any) {
      toast.error(error?.message || 'Code invalide');
    } finally {
      setIsProcessing2FA(false);
    }
  };

  const handleDisableTwoFactor = async () => {
    if (!disable2FAData.currentPassword || disable2FAData.code.length !== 6) {
      toast.error('Mot de passe actuel et code 2FA requis');
      return;
    }

    setIsProcessing2FA(true);
    try {
      await usersAPI.disableTwoFactor(disable2FAData);
      toast.success('Authentification à deux facteurs désactivée');
      setIsTwoFactorModalOpen(false);
      setDisable2FAData({ currentPassword: '', code: '' });
      await refetch();
    } catch (error: any) {
      toast.error(error?.message || 'Impossible de désactiver la 2FA');
    } finally {
      setIsProcessing2FA(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50 to-slate-100 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full border-4 border-emerald-200 border-t-emerald-500 animate-spin"></div>
          <p className="text-gray-600 font-light">Chargement de vos paramètres...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-emerald-50 to-slate-100 px-4 py-8">
      {/* Header Hero */}
      <div className="mb-12 relative">
        <div className="absolute -top-20 -left-40 w-72 h-72 bg-emerald-300/20 rounded-full blur-3xl opacity-40"></div>
        <div className="absolute -bottom-20 -right-40 w-72 h-72 bg-emerald-400/20 rounded-full blur-3xl opacity-30"></div>
        
        <div className="relative z-10">
          <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-emerald-700 via-emerald-600 to-teal-600 bg-clip-text text-transparent mb-3">
            Paramètres
          </h1>
          <p className="text-lg text-gray-600 font-light">Gérez votre profil, sécurité et préférences</p>
        </div>
      </div>

      {/* Profile Section */}
      <div className="backdrop-blur-xl bg-white/40 border border-white/60 rounded-2xl shadow-lg p-8 md:p-10 mb-6 hover:shadow-xl transition-shadow duration-500 group relative overflow-hidden">
        {/* Gradient overlay accent */}
        <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-300/10 rounded-full blur-2xl group-hover:bg-emerald-300/20 transition-all duration-500"></div>
        
        <div className="relative z-10">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900 flex items-center gap-3">
              <div className="p-3 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white">
                <UserIcon size={24} />
              </div>
              <span>Mon profil</span>
            </h2>
            <button
              onClick={() => setEditing(!editing)}
              className="px-4 py-2 rounded-lg bg-gradient-to-r from-emerald-500/80 to-teal-500/80 hover:from-emerald-600 hover:to-teal-600 text-white font-medium transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-emerald-400/30"
            >
              {editing ? 'Annuler' : 'Modifier'}
            </button>
          </div>

          <div className="space-y-5">
            <div className="group/input">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Prénom</label>
              <input
                type="text"
                value={formData.firstName || ''}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                disabled={!editing}
                className="w-full px-4 py-3 rounded-xl backdrop-blur-sm bg-white/60 border border-white/80 hover:border-emerald-300/50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-400/30 disabled:bg-gray-100/50 disabled:cursor-not-allowed transition-all duration-300 placeholder-gray-400 disabled:text-gray-600"
              />
            </div>

            <div className="group/input">
              <label className="block text-sm font-semibold text-gray-700 mb-2">Nom</label>
              <input
                type="text"
                value={formData.lastName || ''}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                disabled={!editing}
                className="w-full px-4 py-3 rounded-xl backdrop-blur-sm bg-white/60 border border-white/80 hover:border-emerald-300/50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-400/30 disabled:bg-gray-100/50 disabled:cursor-not-allowed transition-all duration-300 placeholder-gray-400 disabled:text-gray-600"
              />
            </div>

            <div className="group/input">
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <Mail size={16} className="text-emerald-600" /> Email
              </label>
              <input
                type="email"
                value={formData.email || ''}
                disabled
                className="w-full px-4 py-3 rounded-xl backdrop-blur-sm bg-gray-100/50 border border-gray-200/50 cursor-not-allowed text-gray-600 placeholder-gray-400"
              />
              <p className="text-xs text-gray-500 mt-2 font-light">L'email ne peut pas être modifié par sécurité</p>
            </div>

            <div className="group/input">
              <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                <Phone size={16} className="text-emerald-600" /> Téléphone
              </label>
              <input
                type="tel"
                value={formData.phone || ''}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                disabled={!editing}
                placeholder="+216 20 000 000"
                className="w-full px-4 py-3 rounded-xl backdrop-blur-sm bg-white/60 border border-white/80 hover:border-emerald-300/50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-400/30 disabled:bg-gray-100/50 disabled:cursor-not-allowed transition-all duration-300 placeholder-gray-400 disabled:text-gray-600"
              />
            </div>

            {editing && (
              <button
                onClick={handleSaveProfile}
                className="w-full mt-6 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white py-3 rounded-xl font-semibold transition-all duration-300 transform hover:scale-[1.02] shadow-lg hover:shadow-emerald-400/40 active:scale-95"
              >
                Enregistrer les modifications
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Security Section */}
      <div className="backdrop-blur-xl bg-white/40 border border-white/60 rounded-2xl shadow-lg p-8 md:p-10 mb-6 hover:shadow-xl transition-shadow duration-500 group relative overflow-hidden">
        <div className="absolute top-0 left-0 w-40 h-40 bg-teal-300/10 rounded-full blur-2xl group-hover:bg-teal-300/20 transition-all duration-500"></div>
        
        <div className="relative z-10">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 flex items-center gap-3 mb-8">
            <div className="p-3 rounded-xl bg-gradient-to-br from-teal-500 to-cyan-500 text-white">
              <Shield size={24} />
            </div>
            <span>Sécurité</span>
          </h2>

          <div className="space-y-4">
            <button
              onClick={() => setIsPasswordModalOpen(true)}
              className="w-full text-left p-5 backdrop-blur-sm bg-white/50 border border-white/60 hover:border-emerald-300/50 rounded-xl transition-all duration-300 group/btn hover:shadow-lg hover:bg-white/70 transform hover:translate-y-[-2px]"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-gray-900">Changer le mot de passe</div>
                  <p className="text-sm text-gray-600 mt-1 font-light">Mettez à jour votre mot de passe de sécurité</p>
                </div>
                <div className="text-emerald-500 group-hover/btn:translate-x-1 transition-transform">→</div>
              </div>
            </button>

            <button
              onClick={handleOpenTwoFactorModal}
              className="w-full text-left p-5 backdrop-blur-sm bg-white/50 border border-white/60 hover:border-emerald-300/50 rounded-xl transition-all duration-300 group/btn hover:shadow-lg hover:bg-white/70 transform hover:translate-y-[-2px]"
            >
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="font-bold text-gray-900 flex items-center gap-2">
                    Authentification à deux facteurs
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${profile?.twoFactorEnabled ? 'bg-emerald-100/80 text-emerald-700 backdrop-blur-sm' : 'bg-amber-100/80 text-amber-700 backdrop-blur-sm'}`}>
                      {profile?.twoFactorEnabled ? '✓ Activée' : '○ Désactivée'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1 font-light">Renforcez la sécurité de votre compte avec 2FA</p>
                </div>
                <div className="text-emerald-500 group-hover/btn:translate-x-1 transition-transform">→</div>
              </div>
            </button>

            <button
              onClick={() => toast.info('La gestion avancée des sessions sera disponible bientôt')}
              className="w-full text-left p-5 backdrop-blur-sm bg-white/50 border border-white/60 hover:border-emerald-300/50 rounded-xl transition-all duration-300 group/btn hover:shadow-lg hover:bg-white/70 transform hover:translate-y-[-2px]"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-gray-900">Gérer les sessions</div>
                  <p className="text-sm text-gray-600 mt-1 font-light">Voir et contrôler vos connexions actives</p>
                </div>
                <div className="text-emerald-500 group-hover/btn:translate-x-1 transition-transform">→</div>
              </div>
            </button>
          </div>
        </div>
      </div>

      {isPasswordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-md">
          <div className="w-full max-w-md backdrop-blur-2xl bg-white/80 border border-white/90 rounded-2xl shadow-2xl p-8 transform transition-all duration-300 animate-in fade-in slide-in-from-bottom-4">
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Changer le mot de passe</h3>
            <p className="text-sm text-gray-600 mb-6 font-light">Entrez votre ancien mot de passe et le nouveau</p>

            <div className="space-y-4">
              <div className="group/input">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Mot de passe actuel</label>
                <input
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl backdrop-blur-sm bg-white/60 border border-white/80 hover:border-emerald-300/50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-400/30 transition-all duration-300 placeholder-gray-400"
                />
              </div>

              <div className="group/input">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Nouveau mot de passe</label>
                <input
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl backdrop-blur-sm bg-white/60 border border-white/80 hover:border-emerald-300/50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-400/30 transition-all duration-300 placeholder-gray-400"
                />
              </div>

              <div className="group/input">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Confirmer le nouveau mot de passe</label>
                <input
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl backdrop-blur-sm bg-white/60 border border-white/80 hover:border-emerald-300/50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-400/30 transition-all duration-300 placeholder-gray-400"
                />
              </div>
            </div>

            <div className="mt-8 flex gap-3">
              <button
                onClick={() => {
                  setIsPasswordModalOpen(false);
                  setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                }}
                className="flex-1 py-3 border border-gray-300 rounded-xl hover:bg-gray-100/50 text-gray-700 font-semibold transition-all duration-300 transform hover:scale-[1.02]"
              >
                Annuler
              </button>
              <button
                onClick={handleChangePassword}
                disabled={isChangingPassword}
                className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white rounded-xl font-semibold transition-all duration-300 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-emerald-400/40 active:scale-95"
              >
                {isChangingPassword ? 'Mise à jour...' : 'Mettre à jour'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isTwoFactorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-md">
          <div className="w-full max-w-lg backdrop-blur-2xl bg-white/80 border border-white/90 rounded-2xl shadow-2xl p-8 transform transition-all duration-300 animate-in fade-in slide-in-from-bottom-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Authentification à deux facteurs</h3>
            <p className="text-sm text-gray-600 mb-6 font-light">Renforcez la sécurité de votre compte</p>

            {!profile?.twoFactorEnabled ? (
              <>
                <p className="text-sm text-gray-700 mb-6 bg-emerald-50/50 border border-emerald-200/50 rounded-xl p-4 backdrop-blur-sm">
                  ✓ <strong>Étape 1 :</strong> Ajoutez ce compte dans Google Authenticator (ou similaire)
                  <br />
                  ✓ <strong>Étape 2 :</strong> Entrez le code à 6 chiffres pour activer
                </p>

                {isProcessing2FA && !twoFactorSetupData ? (
                  <div className="py-8 text-center">
                    <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-500 rounded-full animate-spin mx-auto mb-3"></div>
                    <p className="text-gray-600 font-light">Préparation de la configuration...</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="group/input">
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Clé secrète</label>
                      <input
                        readOnly
                        value={twoFactorSetupData?.secret || ''}
                        className="w-full px-4 py-3 rounded-xl backdrop-blur-sm bg-gray-100/50 border border-gray-200/50 text-sm font-mono text-gray-700 cursor-pointer hover:bg-gray-100 transition-colors"
                      />
                      <p className="text-xs text-gray-500 mt-2 font-light">Sauvegardez cette clé en sécurité</p>
                    </div>

                    <div className="group/input">
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Lien OTPAuth (optionnel)</label>
                      <textarea
                        readOnly
                        value={twoFactorSetupData?.otpauthUrl || ''}
                        className="w-full px-4 py-3 rounded-xl backdrop-blur-sm bg-gray-100/50 border border-gray-200/50 text-xs font-mono text-gray-700 cursor-pointer hover:bg-gray-100 transition-colors resize-none h-20"
                      />
                    </div>

                    <div className="group/input">
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Code de vérification (6 chiffres)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={twoFactorCode}
                        onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        className="w-full px-4 py-3 rounded-xl backdrop-blur-sm bg-white/60 border border-white/80 hover:border-emerald-300/50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-400/30 transition-all duration-300 text-center text-2xl font-bold tracking-widest placeholder-gray-400"
                        placeholder="000000"
                      />
                    </div>
                  </div>
                )}

                <div className="mt-8 flex gap-3">
                  <button
                    onClick={() => {
                      setIsTwoFactorModalOpen(false);
                      setTwoFactorSetupData(null);
                      setTwoFactorCode('');
                    }}
                    className="flex-1 py-3 border border-gray-300 rounded-xl hover:bg-gray-100/50 text-gray-700 font-semibold transition-all duration-300 transform hover:scale-[1.02]"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleEnableTwoFactor}
                    disabled={isProcessing2FA || twoFactorCode.length !== 6}
                    className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white rounded-xl font-semibold transition-all duration-300 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-emerald-400/40 active:scale-95"
                  >
                    {isProcessing2FA ? 'Activation...' : 'Activer 2FA'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-gray-700 mb-6 bg-amber-50/50 border border-amber-200/50 rounded-xl p-4 backdrop-blur-sm">
                  ⚠ Pour désactiver la 2FA, confirmez avec votre mot de passe actuel et un code valide de votre application d'authentification.
                </p>

                <div className="space-y-4">
                  <div className="group/input">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Mot de passe actuel</label>
                    <input
                      type="password"
                      value={disable2FAData.currentPassword}
                      onChange={(e) => setDisable2FAData({ ...disable2FAData, currentPassword: e.target.value })}
                      className="w-full px-4 py-3 rounded-xl backdrop-blur-sm bg-white/60 border border-white/80 hover:border-emerald-300/50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-400/30 transition-all duration-300 placeholder-gray-400"
                    />
                  </div>

                  <div className="group/input">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Code 2FA (6 chiffres)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={disable2FAData.code}
                      onChange={(e) => setDisable2FAData({ ...disable2FAData, code: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                      className="w-full px-4 py-3 rounded-xl backdrop-blur-sm bg-white/60 border border-white/80 hover:border-emerald-300/50 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-400/30 transition-all duration-300 text-center text-2xl font-bold tracking-widest placeholder-gray-400"
                      placeholder="000000"
                    />
                  </div>
                </div>

                <div className="mt-8 flex gap-3">
                  <button
                    onClick={() => {
                      setIsTwoFactorModalOpen(false);
                      setDisable2FAData({ currentPassword: '', code: '' });
                    }}
                    className="flex-1 py-3 border border-gray-300 rounded-xl hover:bg-gray-100/50 text-gray-700 font-semibold transition-all duration-300 transform hover:scale-[1.02]"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleDisableTwoFactor}
                    disabled={isProcessing2FA}
                    className="flex-1 py-3 bg-gradient-to-r from-red-500 to-rose-500 hover:from-red-600 hover:to-rose-600 text-white rounded-xl font-semibold transition-all duration-300 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-red-400/40 active:scale-95"
                  >
                    {isProcessing2FA ? 'Désactivation...' : 'Désactiver 2FA'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* KYC Status */}
      <div className="backdrop-blur-xl bg-white/40 border border-white/60 rounded-2xl shadow-lg p-6 md:p-8 mb-6 hover:shadow-xl transition-shadow duration-500 group relative overflow-hidden">
        <div className="absolute bottom-0 right-0 w-40 h-40 bg-cyan-300/10 rounded-full blur-2xl group-hover:bg-cyan-300/20 transition-all duration-500"></div>
        
        <div className="relative z-10 space-y-4">
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-3">
            <div className="p-2 md:p-3 rounded-xl bg-gradient-to-br from-cyan-500 to-teal-500 text-white">
              <Shield size={20} />
            </div>
            <span>Vérification d'identité KYC</span>
          </h2>

          <div className="p-4 md:p-5 backdrop-blur-sm bg-white/50 border border-white/60 rounded-xl">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div className="flex-1">
                <p className="text-xs md:text-sm font-semibold text-gray-600 uppercase tracking-wider">Statut de vérification</p>
                <p className="text-base md:text-lg font-bold mt-2">
                  <span
                    className={`px-3 py-1.5 rounded-full text-xs md:text-sm font-semibold backdrop-blur-sm inline-block ${
                      profile?.kycStatus === 'APPROVED'
                        ? 'bg-emerald-100/80 text-emerald-700 border border-emerald-200/50'
                        : profile?.kycStatus === 'REJECTED'
                        ? 'bg-red-100/80 text-red-700 border border-red-200/50'
                        : 'bg-amber-100/80 text-amber-700 border border-amber-200/50'
                    }`}
                  >
                    {profile?.kycStatus === 'APPROVED' ? '✓ Approuvé' : profile?.kycStatus === 'REJECTED' ? '✗ Rejeté' : '⏳ Vérification en cours'}
                  </span>
                </p>
              </div>
              <div className="text-3xl opacity-20">{profile?.kycStatus === 'APPROVED' ? '✓' : profile?.kycStatus === 'REJECTED' ? '✗' : '⏳'}</div>
            </div>

            {myKycProfile?.createdAt && (
              <p className="text-xs text-gray-500 font-light">
                Soumis le {new Date(myKycProfile.createdAt).toLocaleDateString('fr-FR')}
              </p>
            )}
            {myKycProfile?.validatedAt && (
              <p className="text-xs text-emerald-600 font-light">
                Validé le {new Date(myKycProfile.validatedAt).toLocaleDateString('fr-FR')}
              </p>
            )}
            {myKycProfile?.rejectionReason && (
              <p className="text-xs text-red-600 font-light bg-red-50/50 border border-red-200/50 rounded-lg px-2 py-1 mt-2">
                <strong>Motif de rejet :</strong> {myKycProfile.rejectionReason}
              </p>
            )}
          </div>

          {/* Documents Display */}
          {myKycProfile?.documents && myKycProfile.documents.length > 0 && (
            <div className="p-4 md:p-5 backdrop-blur-sm bg-white/50 border border-white/60 rounded-xl">
              <p className="text-xs md:text-sm font-semibold text-gray-700 mb-3">Documents soumis ({myKycProfile.documents.length}/3)</p>
              <div className="grid grid-cols-3 gap-2">
                {myKycProfile.documents.map((doc) => {
                  const docLabels: Record<string, string> = {
                    IDENTITY: "Pièce d'identité",
                    ADDRESS: 'Justificatif de domicile',
                    SELFIE: 'Selfie',
                    OTHER: 'Autre',
                  };

                  return (
                    <a
                      key={doc.id}
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group/doc relative rounded-lg overflow-hidden bg-white border border-gray-200 hover:border-cyan-400 transition-all duration-300 hover:shadow-md"
                    >
                      {doc.mimeType.startsWith('image/') ? (
                        <div className="w-full h-24 overflow-hidden bg-gray-100 flex items-center justify-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={doc.url}
                            alt={docLabels[doc.type] || doc.type}
                            className="w-full h-full object-cover group-hover/doc:scale-110 transition-transform duration-300"
                          />
                        </div>
                      ) : (
                        <div className="w-full h-24 bg-gradient-to-br from-cyan-50 to-teal-50 flex items-center justify-center">
                          <FileText size={28} className="text-cyan-400" />
                        </div>
                      )}
                      <div className="p-2 border-t border-gray-100">
                        <p className="text-xs font-semibold text-gray-700 truncate">{docLabels[doc.type] || doc.type}</p>
                        <p className="text-xs text-gray-400 truncate line-clamp-1">{doc.fileName}</p>
                      </div>
                    </a>
                  );
                })}
              </div>
            </div>
          )}

          {profile?.kycStatus !== 'APPROVED' && (
            <button
              onClick={() => setShowKycModal(true)}
              className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 text-white py-3 rounded-xl font-semibold text-sm md:text-base transition-all duration-300 transform hover:scale-[1.02] shadow-lg hover:shadow-emerald-400/40 active:scale-95"
            >
              {myKycProfile?.documents && myKycProfile.documents.length > 0
                ? 'Mettre à jour mes documents'
                : 'Vérifier mon identité'}
            </button>
          )}

        </div>
      </div>

        {/* KYC Modal - rendered outside KYC container to avoid overflow-hidden clipping */}
        {showKycModal && <KycModal onClose={() => setShowKycModal(false)} />}

      {/* Account Actions */}
      <div className="backdrop-blur-xl bg-white/40 border border-white/60 rounded-2xl shadow-lg p-8 md:p-10 group relative overflow-hidden">
        <div className="absolute top-0 right-0 w-40 h-40 bg-red-300/10 rounded-full blur-2xl group-hover:bg-red-300/20 transition-all duration-500"></div>
        
        <div className="relative z-10">
          <h2 className="text-2xl md:text-3xl font-bold text-gray-900 flex items-center gap-3 mb-8">
            <div className="p-3 rounded-xl bg-gradient-to-br from-red-500 to-rose-500 text-white">
              <Settings size={24} />
            </div>
            <span>Actions du compte</span>
          </h2>

          <div className="space-y-3">
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-between p-6 backdrop-blur-sm bg-red-50/50 border border-red-200/50 hover:border-red-300/50 rounded-xl text-red-600 hover:bg-red-100/60 transition-all duration-300 group/btn transform hover:translate-y-[-2px] hover:shadow-lg"
            >
              <span className="font-bold flex items-center gap-3">
                <LogOut size={20} className="group-hover/btn:animate-pulse" />
                Déconnexion
              </span>
              <span className="text-2xl group-hover/btn:translate-x-1 transition-transform">→</span>
            </button>

            <button
              onClick={() => setIsDeleteAccountModalOpen(true)}
              disabled={latestDeletionRequest?.status === 'PENDING'}
              className="w-full flex items-center justify-between p-6 backdrop-blur-sm bg-red-50/50 border border-red-200/50 hover:border-red-300/50 rounded-xl text-red-600 hover:bg-red-100/60 transition-all duration-300 group/btn transform hover:translate-y-[-2px] hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <span className="font-bold">Supprimer le compte</span>
              <span className="text-2xl group-hover/btn:translate-x-1 transition-transform">→</span>
            </button>

            {latestDeletionRequest?.status === 'PENDING' && (
              <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
                Une demande de suppression est deja en attente depuis le{' '}
                {new Date(latestDeletionRequest.requestedAt).toLocaleDateString('fr-FR')}.
              </p>
            )}
          </div>
        </div>
      </div>

      {isDeleteAccountModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-md">
          <div className="w-full max-w-lg rounded-2xl border border-white/90 bg-white/85 backdrop-blur-2xl p-8 shadow-2xl">
            <div className="flex items-start gap-3 mb-4">
              <div className="p-2 rounded-lg bg-red-100 text-red-700">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className="text-xl font-semibold text-gray-900">Confirmation de suppression</h3>
                <p className="text-sm text-gray-600 mt-1">
                  Votre compte ne sera pas supprime immediatement. Un administrateur doit d'abord valider votre demande.
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-red-200 bg-red-50 p-4 mb-4 text-sm text-red-700">
              En cas d'approbation, votre statut passera a <strong>DELETED</strong>. Vos donnees resteront conservees en base pour audit et conformite.
            </div>

            <label className="block text-sm font-medium text-gray-700 mb-2">Motif (optionnel)</label>
            <textarea
              value={deleteReason}
              onChange={(event) => setDeleteReason(event.target.value)}
              rows={4}
              placeholder="Expliquez pourquoi vous souhaitez supprimer votre compte..."
              className="w-full px-4 py-3 rounded-xl border border-gray-300 bg-white/90 focus:outline-none focus:ring-2 focus:ring-red-300"
            />

            <div className="mt-6 flex gap-3">
              <button
                onClick={() => {
                  setIsDeleteAccountModalOpen(false);
                  setDeleteReason('');
                }}
                className="flex-1 py-3 rounded-xl border border-gray-300 hover:bg-gray-100/70 text-gray-700 font-medium"
              >
                Annuler
              </button>
              <button
                onClick={() => requestDeletionMutation.mutate()}
                disabled={requestDeletionMutation.isPending}
                className="flex-1 py-3 rounded-xl bg-red-600 text-white hover:bg-red-700 font-medium disabled:opacity-60"
              >
                {requestDeletionMutation.isPending ? 'Envoi...' : 'Confirmer la demande'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
