
import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Platform,
  Alert,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { colors, commonStyles, buttonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';

export default function SettingsScreen() {
  const router = useRouter();
  const [darkMode, setDarkMode] = useState(false);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [smsNotifications, setSmsNotifications] = useState(false);
  const [biometricAuth, setBiometricAuth] = useState(false);

  const handleSave = () => {
    Alert.alert('Paramètres enregistrés', 'Vos modifications ont été enregistrées avec succès');
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Supprimer le compte',
      'Êtes-vous sûr de vouloir supprimer votre compte ? Cette action est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            console.log('Account deleted');
            Alert.alert('Compte supprimé', 'Votre compte a été supprimé');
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
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Compte</Text>
            <SettingItem
              icon="lock.fill"
              title="Mot de passe"
              subtitle="Modifier votre mot de passe"
              showArrow
              onPress={() => Alert.alert('Modifier le mot de passe', 'Fonctionnalité à venir')}
            />
            <SettingItem
              icon="faceid"
              title="Authentification biométrique"
              subtitle="Utiliser Face ID ou Touch ID"
              value={biometricAuth}
              onValueChange={setBiometricAuth}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notifications</Text>
            <SettingItem
              icon="bell.fill"
              title="Notifications push"
              subtitle="Recevoir des notifications sur votre appareil"
              value={pushNotifications}
              onValueChange={setPushNotifications}
            />
            <SettingItem
              icon="envelope.fill"
              title="Notifications par email"
              subtitle="Recevoir des emails de mise à jour"
              value={emailNotifications}
              onValueChange={setEmailNotifications}
            />
            <SettingItem
              icon="message.fill"
              title="Notifications SMS"
              subtitle="Recevoir des SMS importants"
              value={smsNotifications}
              onValueChange={setSmsNotifications}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Paiement</Text>
            <SettingItem
              icon="creditcard.fill"
              title="Moyens de paiement"
              subtitle="Gérer vos cartes et comptes"
              showArrow
              onPress={() => Alert.alert('Moyens de paiement', 'Fonctionnalité à venir')}
            />
            <SettingItem
              icon="clock.fill"
              title="Historique des transactions"
              subtitle="Voir toutes vos transactions"
              showArrow
              onPress={() => Alert.alert('Historique', 'Fonctionnalité à venir')}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Préférences</Text>
            <SettingItem
              icon="moon.fill"
              title="Mode sombre"
              subtitle="Activer le thème sombre"
              value={darkMode}
              onValueChange={setDarkMode}
            />
            <SettingItem
              icon="globe"
              title="Langue"
              subtitle="Français"
              showArrow
              onPress={() => Alert.alert('Langue', 'Fonctionnalité à venir')}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Support</Text>
            <SettingItem
              icon="questionmark.circle.fill"
              title="Centre d&apos;aide"
              subtitle="FAQ et guides"
              showArrow
              onPress={() => Alert.alert('Centre d\'aide', 'Fonctionnalité à venir')}
            />
            <SettingItem
              icon="doc.text.fill"
              title="Conditions d&apos;utilisation"
              showArrow
              onPress={() => Alert.alert('Conditions', 'Fonctionnalité à venir')}
            />
            <SettingItem
              icon="hand.raised.fill"
              title="Politique de confidentialité"
              showArrow
              onPress={() => Alert.alert('Confidentialité', 'Fonctionnalité à venir')}
            />
          </View>

          <View style={styles.dangerZone}>
            <Text style={styles.dangerTitle}>Zone de danger</Text>
            <TouchableOpacity style={styles.dangerButton} onPress={handleDeleteAccount}>
              <IconSymbol name="trash.fill" size={20} color={colors.danger} />
              <Text style={styles.dangerButtonText}>Supprimer mon compte</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={[buttonStyles.primary, styles.saveButton]} onPress={handleSave}>
            <Text style={commonStyles.buttonText}>Enregistrer les modifications</Text>
          </TouchableOpacity>
        </ScrollView>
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
});
