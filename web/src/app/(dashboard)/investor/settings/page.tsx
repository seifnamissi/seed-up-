'use client';

import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { usersAPI } from '@/lib/api';
import { useAuthStore } from '@/lib/stores/authStore';
import { User } from '@/types';
import { useRouter } from 'next/navigation';
import { Settings, LogOut, Shield, Mail, Phone, User as UserIcon } from 'lucide-react';
import { toast } from 'sonner';
import KycModal from '@/components/KycModal';

export default function SettingsPage() {
  const router = useRouter();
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

  const { data: profile, isLoading, refetch } = useQuery<User>({
    queryKey: ['user-profile'],
    queryFn: () => usersAPI.getProfile(),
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
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Paramètres</h1>
        <p className="text-gray-600">Gérez votre profil et vos préférences</p>
      </div>

      {/* Profile Section */}
      <div className="bg-white rounded-xl shadow-sm p-8 mb-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            <UserIcon size={24} />
            Mon profil
          </h2>
          <button
            onClick={() => setEditing(!editing)}
            className="text-primary hover:text-primary/80"
          >
            {editing ? 'Annuler' : 'Modifier'}
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Prénom</label>
            <input
              type="text"
              value={formData.firstName || ''}
              onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
              disabled={!editing}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg disabled:bg-gray-50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom</label>
            <input
              type="text"
              value={formData.lastName || ''}
              onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
              disabled={!editing}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg disabled:bg-gray-50"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
              <Mail size={16} /> Email
            </label>
            <input
              type="email"
              value={formData.email || ''}
              disabled
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50"
            />
            <p className="text-sm text-gray-600 mt-1">L'email ne peut pas être modifié</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-2">
              <Phone size={16} /> Téléphone
            </label>
            <input
              type="tel"
              value={formData.phone || ''}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              disabled={!editing}
              placeholder="+216 20 000 000"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg disabled:bg-gray-50"
            />
          </div>

          {editing && (
            <button
              onClick={handleSaveProfile}
              className="w-full bg-primary text-white py-2 rounded-lg hover:bg-primary/90 transition-colors"
            >
              Enregistrer les modifications
            </button>
          )}
        </div>
      </div>

      {/* Security Section */}
      <div className="bg-white rounded-xl shadow-sm p-8 mb-6">
        <h2 className="text-xl font-semibold flex items-center gap-2 mb-6">
          <Shield size={24} />
          Sécurité
        </h2>

        <div className="space-y-4">
          <button
            onClick={() => setIsPasswordModalOpen(true)}
            className="w-full text-left p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="font-medium">Changer le mot de passe</div>
            <p className="text-sm text-gray-600 mt-1">Mettez à jour votre mot de passe</p>
          </button>

          <button
            onClick={handleOpenTwoFactorModal}
            className="w-full text-left p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="font-medium">Authentification à deux facteurs</div>
            <p className="text-sm text-gray-600 mt-1">
              Renforcez la sécurité de votre compte
              <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${profile?.twoFactorEnabled ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-700'}`}>
                {profile?.twoFactorEnabled ? 'Activée' : 'Désactivée'}
              </span>
            </p>
          </button>

          <button
            onClick={() => toast.info('La gestion avancée des sessions sera disponible bientôt')}
            className="w-full text-left p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="font-medium">Gérer les sessions</div>
            <p className="text-sm text-gray-600 mt-1">Voir et contrôler vos connexions actives</p>
          </button>
        </div>
      </div>

      {isPasswordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="w-full max-w-md bg-white rounded-xl shadow-xl p-6">
            <h3 className="text-lg font-semibold mb-4">Changer le mot de passe</h3>

            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe actuel</label>
                <input
                  type="password"
                  value={passwordData.currentPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nouveau mot de passe</label>
                <input
                  type="password"
                  value={passwordData.newPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Confirmer le nouveau mot de passe</label>
                <input
                  type="password"
                  value={passwordData.confirmPassword}
                  onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                />
              </div>
            </div>

            <div className="mt-5 flex gap-3">
              <button
                onClick={() => {
                  setIsPasswordModalOpen(false);
                  setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                }}
                className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
              <button
                onClick={handleChangePassword}
                disabled={isChangingPassword}
                className="flex-1 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
              >
                {isChangingPassword ? 'Mise à jour...' : 'Mettre à jour'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isTwoFactorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="w-full max-w-lg bg-white rounded-xl shadow-xl p-6">
            <h3 className="text-lg font-semibold mb-2">Authentification à deux facteurs</h3>

            {!profile?.twoFactorEnabled ? (
              <>
                <p className="text-sm text-gray-600 mb-4">
                  1) Ajoutez ce compte dans Google Authenticator (ou similaire) avec la clé ci-dessous, puis 2) entrez le code à 6 chiffres pour activer.
                </p>

                {isProcessing2FA && !twoFactorSetupData ? (
                  <div className="py-6 text-center text-gray-500">Préparation de la configuration...</div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Clé secrète</label>
                      <input
                        readOnly
                        value={twoFactorSetupData?.secret || ''}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Lien OTPAuth</label>
                      <input
                        readOnly
                        value={twoFactorSetupData?.otpauthUrl || ''}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Code de vérification (6 chiffres)</label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={twoFactorCode}
                        onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                        placeholder="123456"
                      />
                    </div>
                  </div>
                )}

                <div className="mt-5 flex gap-3">
                  <button
                    onClick={() => {
                      setIsTwoFactorModalOpen(false);
                      setTwoFactorSetupData(null);
                      setTwoFactorCode('');
                    }}
                    className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleEnableTwoFactor}
                    disabled={isProcessing2FA || twoFactorCode.length !== 6}
                    className="flex-1 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 disabled:opacity-50"
                  >
                    {isProcessing2FA ? 'Activation...' : 'Activer 2FA'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-gray-600 mb-4">
                  Pour désactiver la 2FA, confirmez avec votre mot de passe actuel et un code valide de votre application d'authentification.
                </p>

                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe actuel</label>
                    <input
                      type="password"
                      value={disable2FAData.currentPassword}
                      onChange={(e) => setDisable2FAData({ ...disable2FAData, currentPassword: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Code 2FA (6 chiffres)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={disable2FAData.code}
                      onChange={(e) => setDisable2FAData({ ...disable2FAData, code: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="mt-5 flex gap-3">
                  <button
                    onClick={() => {
                      setIsTwoFactorModalOpen(false);
                      setDisable2FAData({ currentPassword: '', code: '' });
                    }}
                    className="flex-1 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={handleDisableTwoFactor}
                    disabled={isProcessing2FA}
                    className="flex-1 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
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
      <div className="bg-white rounded-xl shadow-sm p-8 mb-6">
        <h2 className="text-xl font-semibold flex items-center gap-2 mb-6">
          <Shield size={24} />
          Vérification d'identité KYC
        </h2>

        <div className="p-4 bg-gray-50 rounded-lg mb-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Statut de vérification</p>
              <p className="text-lg font-semibold mt-1">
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
        </div>

        {profile?.kycStatus !== 'APPROVED' && (
          <button
            onClick={() => setShowKycModal(true)}
            className="w-full bg-primary text-white py-2 rounded-lg hover:bg-primary/90 transition-colors"
          >
            Vérifier mon identité
          </button>
        )}

        {showKycModal && <KycModal onClose={() => setShowKycModal(false)} />}
      </div>

      {/* Account Actions */}
      <div className="bg-white rounded-xl shadow-sm p-8">
        <h2 className="text-xl font-semibold flex items-center gap-2 mb-6">
          <Settings size={24} />
          Actions du compte
        </h2>

        <div className="space-y-3">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-between p-4 border border-red-200 rounded-lg text-red-600 hover:bg-red-50 transition-colors"
          >
            <span className="font-medium flex items-center gap-2">
              <LogOut size={20} />
              Déconnexion
            </span>
            <span>→</span>
          </button>

          <button className="w-full flex items-center justify-between p-4 border border-red-200 rounded-lg text-red-600 hover:bg-red-50 transition-colors">
            <span className="font-medium">Supprimer le compte</span>
            <span>→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
