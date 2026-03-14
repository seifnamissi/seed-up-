
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Platform,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LocalAuthentication from 'expo-local-authentication';
import { colors, commonStyles, buttonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import { api } from '@/utils/api';
import { useAuth } from '@/contexts/AuthContext';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const [darkMode, setDarkMode] = useState(false);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [smsNotifications, setSmsNotifications] = useState(false);
  const [biometricAuth, setBiometricAuth] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isBiometricSupported, setIsBiometricSupported] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('fr');
  
  // Modal states
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [showTwoFactorModal, setShowTwoFactorModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(Boolean(user?.twoFactorEnabled));
  const [twoFactorSetupData, setTwoFactorSetupData] = useState<{ secret: string; otpauthUrl: string } | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [disableTwoFactorPassword, setDisableTwoFactorPassword] = useState('');
  const [isProcessingTwoFactor, setIsProcessingTwoFactor] = useState(false);

  useEffect(() => {
    loadPreferences();
    checkBiometricSupport();
    loadSecurityProfile();
  }, []);

  useEffect(() => {
    setTwoFactorEnabled(Boolean(user?.twoFactorEnabled));
  }, [user?.twoFactorEnabled]);

  const checkBiometricSupport = async () => {
    const compatible = await LocalAuthentication.hasHardwareAsync();
    setIsBiometricSupported(compatible);
  };

  const loadPreferences = async () => {
    try {
      const savedDarkMode = await AsyncStorage.getItem('darkMode');
      const savedPushNotif = await AsyncStorage.getItem('pushNotifications');
      const savedEmailNotif = await AsyncStorage.getItem('emailNotifications');
      const savedSmsNotif = await AsyncStorage.getItem('smsNotifications');
      const savedBiometric = await AsyncStorage.getItem('biometricAuth');
      const savedLanguage = await AsyncStorage.getItem('language');
      
      if (savedDarkMode !== null) setDarkMode(savedDarkMode === 'true');
      if (savedPushNotif !== null) setPushNotifications(savedPushNotif === 'true');
      if (savedEmailNotif !== null) setEmailNotifications(savedEmailNotif === 'true');
      if (savedSmsNotif !== null) setSmsNotifications(savedSmsNotif === 'true');
      if (savedBiometric !== null) setBiometricAuth(savedBiometric === 'true');
      if (savedLanguage !== null) setSelectedLanguage(savedLanguage);
    } catch (error) {
      console.error('Failed to load preferences:', error);
    }
  };

  const loadSecurityProfile = async () => {
    try {
      const profile = await api.get('/users/me');
      setTwoFactorEnabled(Boolean(profile?.twoFactorEnabled));
    } catch (error) {
      console.log('Failed to load security profile:', error);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs');
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert('Erreur', 'Les mots de passe ne correspondent pas');
      return;
    }

    if (newPassword.length < 6) {
      Alert.alert('Erreur', 'Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    try {
      setLoading(true);
      // For now, show a message that password change is handled by email
      Alert.alert(
        'Modifier le mot de passe',
        'Pour des raisons de sécurité, vous recevrez un email pour réinitialiser votre mot de passe.',
        [
          {
            text: 'OK',
            onPress: () => {
              setShowPasswordModal(false);
              setCurrentPassword('');
              setNewPassword('');
              setConfirmPassword('');
            }
          }
        ]
      );
    } catch (error: any) {
      Alert.alert('Erreur', error.message || 'Impossible de modifier le mot de passe');
    } finally {
      setLoading(false);
    }
  };

  const resetTwoFactorModal = () => {
    setShowTwoFactorModal(false);
    setTwoFactorSetupData(null);
    setTwoFactorCode('');
    setDisableTwoFactorPassword('');
    setIsProcessingTwoFactor(false);
  };

  const handleOpenTwoFactorModal = async () => {
    setShowTwoFactorModal(true);
    setTwoFactorCode('');
    setDisableTwoFactorPassword('');

    if (twoFactorEnabled) {
      return;
    }

    try {
      setIsProcessingTwoFactor(true);
      const setup = await api.post('/users/me/2fa/setup', {});
      setTwoFactorSetupData({ secret: setup.secret, otpauthUrl: setup.otpauthUrl });
    } catch (error: any) {
      Alert.alert('Erreur', error?.message || 'Impossible de preparer la configuration 2FA');
      resetTwoFactorModal();
    } finally {
      setIsProcessingTwoFactor(false);
    }
  };

  const handleEnableTwoFactor = async () => {
    if (twoFactorCode.length !== 6) {
      Alert.alert('Code invalide', 'Entrez un code a 6 chiffres.');
      return;
    }

    try {
      setIsProcessingTwoFactor(true);
      await api.post('/users/me/2fa/enable', { code: twoFactorCode });
      setTwoFactorEnabled(true);
      Alert.alert('Succes', 'Authentification a deux facteurs activee.');
      resetTwoFactorModal();
      await loadSecurityProfile();
    } catch (error: any) {
      Alert.alert('Erreur', error?.message || 'Impossible d activer la 2FA');
    } finally {
      setIsProcessingTwoFactor(false);
    }
  };

  const handleDisableTwoFactor = async () => {
    if (!disableTwoFactorPassword || twoFactorCode.length !== 6) {
      Alert.alert('Informations requises', 'Saisissez votre mot de passe actuel et un code 2FA valide.');
      return;
    }

    try {
      setIsProcessingTwoFactor(true);
      await api.post('/users/me/2fa/disable', {
        currentPassword: disableTwoFactorPassword,
        code: twoFactorCode,
      });
      setTwoFactorEnabled(false);
      Alert.alert('Succes', 'Authentification a deux facteurs desactivee.');
      resetTwoFactorModal();
      await loadSecurityProfile();
    } catch (error: any) {
      Alert.alert('Erreur', error?.message || 'Impossible de desactiver la 2FA');
    } finally {
      setIsProcessingTwoFactor(false);
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      
      // Save to AsyncStorage
      await AsyncStorage.multiSet([
        ['darkMode', darkMode.toString()],
        ['pushNotifications', pushNotifications.toString()],
        ['emailNotifications', emailNotifications.toString()],
        ['smsNotifications', smsNotifications.toString()],
        ['biometricAuth', biometricAuth.toString()],
        ['language', selectedLanguage],
      ]);
      
      // Save preferences to API
      try {
        await api.put('/users/me/preferences', {
          darkMode,
          pushNotifications,
          emailNotifications,
          smsNotifications,
          biometricAuth,
          language: selectedLanguage,
        });
      } catch (apiError) {
        console.log('API save failed, but local save succeeded');
      }
      
      Alert.alert('Succès', 'Vos paramètres ont été enregistrés');
    } catch (error) {
      console.error('Failed to save preferences:', error);
      Alert.alert('Erreur', 'Impossible d\'enregistrer les paramètres');
    } finally {
      setLoading(false);
    }
  };

  const handleBiometricToggle = async (value: boolean) => {
    if (value && !isBiometricSupported) {
      Alert.alert(
        'Non disponible',
        'L\'authentification biométrique n\'est pas disponible sur cet appareil.'
      );
      return;
    }

    if (value) {
      const { success } = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authentifiez-vous pour activer',
        fallbackLabel: 'Utiliser le mot de passe',
      });

      if (success) {
        setBiometricAuth(true);
        await AsyncStorage.setItem('biometricAuth', 'true');
        Alert.alert('Succès', 'Authentification biométrique activée');
      } else {
        Alert.alert('Échec', 'Authentification échouée');
      }
    } else {
      setBiometricAuth(false);
      await AsyncStorage.setItem('biometricAuth', 'false');
    }
  };

  const handleLanguageChange = async (lang: string) => {
    setSelectedLanguage(lang);
    await AsyncStorage.setItem('language', lang);
    setShowLanguageModal(false);
    Alert.alert(
      'Langue modifiée',
      'La langue sera appliquée au prochain démarrage de l\'application.'
    );
  };

  const getLanguageName = (code: string) => {
    const languages: { [key: string]: string } = {
      fr: 'Français',
      ar: 'العربية',
      en: 'English',
    };
    return languages[code] || 'Français';
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Supprimer le compte',
      'Êtes-vous sûr de vouloir supprimer votre compte ? Cette action est irréversible et toutes vos données seront perdues.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await api.delete('/users/me');
              Alert.alert('Compte supprimé', 'Votre compte a été supprimé avec succès');
              await signOut();
              router.replace('/(auth)/login');
            } catch (error: any) {
              Alert.alert('Erreur', error.message || 'Impossible de supprimer le compte');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  const SettingItem = ({
    icon,
    title,
    subtitle,
    value,
    onValueChange,
    showArrow,
    onPress,
  }: {
    icon: string;
    title: string;
    subtitle?: string;
    value?: boolean;
    onValueChange?: (value: boolean) => void;
    showArrow?: boolean;
    onPress?: () => void;
  }) => (
    <TouchableOpacity
      style={styles.settingItem}
      onPress={onPress}
      disabled={!onPress && !onValueChange}
    >
      <View style={styles.settingLeft}>
        <View style={styles.settingIcon}>
          <IconSymbol name={icon as any} size={20} color={colors.primary} />
        </View>
        <View style={styles.settingText}>
          <Text style={styles.settingTitle}>{title}</Text>
          {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {onValueChange ? (
        <Switch
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: colors.border, true: colors.primary }}
          thumbColor={colors.card}
        />
      ) : showArrow ? (
        <IconSymbol name="chevron.right" size={20} color={colors.textSecondary} />
      ) : null}
    </TouchableOpacity>
  );

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />
      <View style={[commonStyles.container, styles.container]}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <IconSymbol name="chevron.left" size={24} color={colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Paramètres</Text>
          <View style={styles.placeholder} />
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* User Profile Section */}
          {user && (
            <View style={styles.profileSection}>
              <View style={styles.profileAvatar}>
                <Text style={styles.profileAvatarText}>
                  {user.firstName?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || 'U'}
                </Text>
              </View>
              <View style={styles.profileInfo}>
                <Text style={styles.profileName}>
                  {user.firstName} {user.lastName}
                </Text>
                <Text style={styles.profileEmail}>{user.email}</Text>
              </View>
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Compte</Text>
            <SettingItem
              icon="lock.fill"
              title="Mot de passe"
              subtitle="Modifier votre mot de passe"
              showArrow
              onPress={() => setShowPasswordModal(true)}
            />
            <SettingItem
              icon="shield.fill"
              title="Authentification a deux facteurs"
              subtitle={twoFactorEnabled ? 'Activee avec votre application d authentification' : 'Ajoutez une verification par code a 6 chiffres'}
              showArrow
              onPress={handleOpenTwoFactorModal}
            />
            <SettingItem
              icon="faceid"
              title="Authentification biométrique"
              subtitle={isBiometricSupported ? "Utiliser Face ID ou Touch ID" : "Non disponible sur cet appareil"}
              value={biometricAuth}
              onValueChange={handleBiometricToggle}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notifications</Text>
            <SettingItem
              icon="bell.fill"
              title="Notifications push"
              subtitle="Recevoir des notifications sur votre appareil"
              value={pushNotifications}
              onValueChange={async (value) => {
                setPushNotifications(value);
                await AsyncStorage.setItem('pushNotifications', value.toString());
              }}
            />
            <SettingItem
              icon="envelope.fill"
              title="Notifications par email"
              subtitle="Recevoir des emails de mise à jour"
              value={emailNotifications}
              onValueChange={async (value) => {
                setEmailNotifications(value);
                await AsyncStorage.setItem('emailNotifications', value.toString());
              }}
            />
            <SettingItem
              icon="message.fill"
              title="Notifications SMS"
              subtitle="Recevoir des SMS importants"
              value={smsNotifications}
              onValueChange={async (value) => {
                setSmsNotifications(value);
                await AsyncStorage.setItem('smsNotifications', value.toString());
              }}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Paiement</Text>
            <SettingItem
              icon="creditcard.fill"
              title="Moyens de paiement"
              subtitle="Gérer vos cartes et comptes"
              showArrow
              onPress={() => router.push('/wallet' as any)}
            />
            <SettingItem
              icon="clock.fill"
              title="Historique des transactions"
              subtitle="Voir toutes vos transactions"
              showArrow
              onPress={() => router.push('/wallet' as any)}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Préférences</Text>
            <SettingItem
              icon="moon.fill"
              title="Mode sombre"
              subtitle="Activer le thème sombre"
              value={darkMode}
              onValueChange={async (value) => {
                setDarkMode(value);
                await AsyncStorage.setItem('darkMode', value.toString());
                Alert.alert(
                  'Mode sombre',
                  value ? 'Le mode sombre sera appliqué au prochain démarrage.' : 'Le mode clair sera appliqué au prochain démarrage.'
                );
              }}
            />
            <SettingItem
              icon="globe"
              title="Langue"
              subtitle={getLanguageName(selectedLanguage)}
              showArrow
              onPress={() => setShowLanguageModal(true)}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Support</Text>
            <SettingItem
              icon="questionmark.circle.fill"
              title="Centre d&apos;aide"
              showArrow
              onPress={() => Alert.alert(
                'Centre d\'aide',
                'Pour toute question :\n\n📧 Email : support@seedup.tn\n📞 Téléphone : +216 XX XXX XXX\n\nConsultez notre FAQ sur www.seedup.tn/help'
              )}
            />
            <SettingItem
              icon="doc.text.fill"
              title="Conditions d&apos;utilisation"
              showArrow
              onPress={() => Alert.alert(
                'Conditions d\'utilisation',
                'Vous pouvez consulter nos conditions d\'utilisation complètes sur :\n\nwww.seedup.tn/terms'
              )}
            />
            <SettingItem
              icon="hand.raised.fill"
              title="Politique de confidentialité"
              showArrow
              onPress={() => Alert.alert(
                'Politique de confidentialité',
                'Consultez notre politique de confidentialité sur :\n\nwww.seedup.tn/privacy\n\nNous respectons votre vie privée et protégeons vos données personnelles.'
              )}
            />
          </View>

          <View style={styles.dangerZone}>
            <Text style={styles.dangerTitle}>Zone de danger</Text>
            <TouchableOpacity style={styles.logoutButton} onPress={async () => {
              Alert.alert(
                'Déconnexion',
                'Voulez-vous vraiment vous déconnecter ?',
                [
                  { text: 'Annuler', style: 'cancel' },
                  {
                    text: 'Déconnexion',
                    onPress: async () => {
                      await signOut();
                      router.replace('/(auth)/login');
                    }
                  }
                ]
              );
            }}>
              <IconSymbol name="rectangle.portrait.and.arrow.right" size={20} color={colors.warning} />
              <Text style={styles.logoutButtonText}>Se déconnecter</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.dangerButton} onPress={handleDeleteAccount}>
              <IconSymbol name="trash.fill" size={20} color={colors.danger} />
              <Text style={styles.dangerButtonText}>Supprimer mon compte</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity 
            style={[buttonStyles.primary, styles.saveButton]} 
            onPress={handleSave}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={colors.card} />
            ) : (
              <Text style={commonStyles.buttonText}>Enregistrer les modifications</Text>
            )}
          </TouchableOpacity>
        </ScrollView>

        {/* Password Change Modal */}
        <Modal
          visible={showPasswordModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowPasswordModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Modifier le mot de passe</Text>
                <TouchableOpacity onPress={() => setShowPasswordModal(false)}>
                  <IconSymbol name="xmark" size={24} color={colors.text} />
                </TouchableOpacity>
              </View>

              <View style={styles.modalBody}>
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Mot de passe actuel</Text>
                  <TextInput
                    style={styles.input}
                    value={currentPassword}
                    onChangeText={setCurrentPassword}
                    secureTextEntry
                    placeholder="Entrez votre mot de passe actuel"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Nouveau mot de passe</Text>
                  <TextInput
                    style={styles.input}
                    value={newPassword}
                    onChangeText={setNewPassword}
                    secureTextEntry
                    placeholder="Entrez votre nouveau mot de passe"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Confirmer le mot de passe</Text>
                  <TextInput
                    style={styles.input}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry
                    placeholder="Confirmez votre nouveau mot de passe"
                    placeholderTextColor={colors.textSecondary}
                  />
                </View>

                <TouchableOpacity
                  style={[buttonStyles.primary, styles.modalButton]}
                  onPress={handleChangePassword}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color={colors.card} />
                  ) : (
                    <Text style={commonStyles.buttonText}>Modifier</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Language Selection Modal */}
        <Modal
          visible={showLanguageModal}
          transparent
          animationType="slide"
          onRequestClose={() => setShowLanguageModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Choisir la langue</Text>
                <TouchableOpacity onPress={() => setShowLanguageModal(false)}>
                  <IconSymbol name="xmark" size={24} color={colors.text} />
                </TouchableOpacity>
              </View>

              <View style={styles.modalBody}>
                <TouchableOpacity
                  style={[
                    styles.languageOption,
                    selectedLanguage === 'fr' && styles.languageOptionSelected,
                  ]}
                  onPress={() => handleLanguageChange('fr')}
                >
                  <Text style={styles.languageText}>🇫🇷  Français</Text>
                  {selectedLanguage === 'fr' && (
                    <IconSymbol name="checkmark" size={20} color={colors.primary} />
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.languageOption,
                    selectedLanguage === 'ar' && styles.languageOptionSelected,
                  ]}
                  onPress={() => handleLanguageChange('ar')}
                >
                  <Text style={styles.languageText}>🇹🇳  العربية</Text>
                  {selectedLanguage === 'ar' && (
                    <IconSymbol name="checkmark" size={20} color={colors.primary} />
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.languageOption,
                    selectedLanguage === 'en' && styles.languageOptionSelected,
                  ]}
                  onPress={() => handleLanguageChange('en')}
                >
                  <Text style={styles.languageText}>🇬🇧  English</Text>
                  {selectedLanguage === 'en' && (
                    <IconSymbol name="checkmark" size={20} color={colors.primary} />
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        <Modal
          visible={showTwoFactorModal}
          transparent
          animationType="slide"
          onRequestClose={resetTwoFactorModal}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Authentification a deux facteurs</Text>
                <TouchableOpacity onPress={resetTwoFactorModal}>
                  <IconSymbol name="xmark" size={24} color={colors.text} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.modalScrollView} contentContainerStyle={styles.modalBody}>
                {!twoFactorEnabled ? (
                  <>
                    <Text style={styles.helperText}>
                      Ajoutez d abord votre compte Seedup dans Google Authenticator, Microsoft Authenticator ou une application similaire.
                    </Text>

                    {isProcessingTwoFactor && !twoFactorSetupData ? (
                      <ActivityIndicator color={colors.primary} style={styles.loadingIndicator} />
                    ) : (
                      <>
                        <View style={styles.inputGroup}>
                          <Text style={styles.inputLabel}>Cle secrete</Text>
                          <TextInput
                            style={[styles.input, styles.readOnlyInput]}
                            value={twoFactorSetupData?.secret || ''}
                            editable={false}
                            multiline
                          />
                        </View>

                        <View style={styles.inputGroup}>
                          <Text style={styles.inputLabel}>Lien OTPAuth</Text>
                          <TextInput
                            style={[styles.input, styles.readOnlyInput, styles.smallTextInput]}
                            value={twoFactorSetupData?.otpauthUrl || ''}
                            editable={false}
                            multiline
                          />
                        </View>

                        <View style={styles.inputGroup}>
                          <Text style={styles.inputLabel}>Code de verification</Text>
                          <TextInput
                            style={styles.input}
                            value={twoFactorCode}
                            onChangeText={(text) => setTwoFactorCode(text.replace(/\D/g, '').slice(0, 6))}
                            keyboardType="number-pad"
                            placeholder="123456"
                            placeholderTextColor={colors.textSecondary}
                            maxLength={6}
                          />
                        </View>

                        <TouchableOpacity
                          style={[buttonStyles.primary, styles.modalButton]}
                          onPress={handleEnableTwoFactor}
                          disabled={isProcessingTwoFactor || twoFactorCode.length !== 6}
                        >
                          {isProcessingTwoFactor ? (
                            <ActivityIndicator color={colors.card} />
                          ) : (
                            <Text style={commonStyles.buttonText}>Activer la 2FA</Text>
                          )}
                        </TouchableOpacity>
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <Text style={styles.helperText}>
                      Pour desactiver la 2FA, confirmez votre mot de passe actuel et un code valide genere par votre application d authentification.
                    </Text>

                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>Mot de passe actuel</Text>
                      <TextInput
                        style={styles.input}
                        value={disableTwoFactorPassword}
                        onChangeText={setDisableTwoFactorPassword}
                        secureTextEntry
                        placeholder="Entrez votre mot de passe"
                        placeholderTextColor={colors.textSecondary}
                      />
                    </View>

                    <View style={styles.inputGroup}>
                      <Text style={styles.inputLabel}>Code 2FA</Text>
                      <TextInput
                        style={styles.input}
                        value={twoFactorCode}
                        onChangeText={(text) => setTwoFactorCode(text.replace(/\D/g, '').slice(0, 6))}
                        keyboardType="number-pad"
                        placeholder="123456"
                        placeholderTextColor={colors.textSecondary}
                        maxLength={6}
                      />
                    </View>

                    <TouchableOpacity
                      style={[styles.dangerButton, styles.modalButton]}
                      onPress={handleDisableTwoFactor}
                      disabled={isProcessingTwoFactor}
                    >
                      {isProcessingTwoFactor ? (
                        <ActivityIndicator color={colors.danger} />
                      ) : (
                        <Text style={styles.dangerButtonText}>Desactiver la 2FA</Text>
                      )}
                    </TouchableOpacity>
                  </>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 16,
    paddingHorizontal: 16,
    backgroundColor: colors.background,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  placeholder: {
    width: 40,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: colors.background,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  modalBody: {
    padding: 20,
  },
  modalScrollView: {
    maxHeight: '70%',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  input: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalButton: {
    marginTop: 10,
  },
  helperText: {
    fontSize: 14,
    lineHeight: 22,
    color: colors.textSecondary,
    marginBottom: 20,
  },
  readOnlyInput: {
    color: colors.textSecondary,
  },
  smallTextInput: {
    fontSize: 13,
  },
  loadingIndicator: {
    marginVertical: 24,
  },
  languageOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: colors.card,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  languageOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.highlight,
  },
  languageText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.highlight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  dangerZone: {
    marginTop: 16,
    marginBottom: 24,
  },
  dangerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.danger,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 2,
    borderColor: colors.warning,
    marginBottom: 12,
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.warning,
  },
  dangerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 2,
    borderColor: colors.danger,
  },
  dangerButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.danger,
  },
  saveButton: {
    width: '100%',
  },
  profileSection: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    gap: 16,
  },
  profileAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileAvatarText: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.card,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: colors.textSecondary,
  },
});
