
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { colors, commonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import { LinearGradient } from 'expo-linear-gradient';
import { api } from '@/utils/api';
import { useAuth } from '@/contexts/AuthContext';

export default function ProfileScreen() {
  const router = useRouter();
  const { signOut } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    React.useCallback(() => {
      fetchUserProfile();
      return undefined;
    }, [])
  );

  const fetchUserProfile = async () => {
    try {
      setLoading(true);
      
      const profileData = await api.get('/users/me');

      if (profileData) {
        const safeAvatar =
          typeof profileData.avatar === 'string' && profileData.avatar.trim().length > 0
            ? profileData.avatar
            : null;

        setProfile({
          id: profileData.id,
          name: profileData.name || 'User',
          email: profileData.email,
          phone: profileData.phone,
          avatar: safeAvatar,
          accountStatus: profileData.accountStatus,
          kycStatus: profileData.kycStatus,
          balance: parseFloat(profileData.balance) || 0,
          totalGains: parseFloat(profileData.totalGains) || 0,
          totalInvested: parseFloat(profileData.totalInvested) || 0,
          activeProjects: profileData.activeProjects || 0,
          roles: Array.isArray(profileData.roles) ? profileData.roles : [],
        });
      }
    } catch (error) {
      console.error('Failed to fetch profile:', error);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  const menuItems = [
    {
      icon: 'star.fill',
      label: 'Projet special',
      route: '/projet-special',
      color: colors.accent,
    },
    {
      icon: 'plus.circle.fill',
      label: 'Soumettre un projet',
      route: '/soumettre-projet',
      color: colors.primary,
    },
    {
      icon: 'heart.fill',
      label: 'Mes Projets Favoris',
      route: '/projets-favoris',
      color: colors.error,
    },
    {
      icon: 'gearshape.fill',
      label: 'Paramètres',
      route: '/parametres',
      color: colors.textSecondary,
    },
  ];

  const totalInvested = profile?.totalInvested || 0;
  const totalGains = profile?.totalGains || 0;
  const performancePercent = totalInvested > 0 ? (totalGains / totalInvested) * 100 : 0;
  const isOwnerAccount = Array.isArray(profile?.roles) && profile.roles.includes('PORTEUR');

  const handleLogout = () => {
    Alert.alert(
      'Déconnexion',
      'Êtes-vous sûr de vouloir vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Déconnexion',
          style: 'destructive',
          onPress: async () => {
            try {
              await signOut();
              router.replace('/(auth)/login');
            } catch (error) {
              console.error('Logout failed:', error);
              Alert.alert('Erreur', 'Impossible de vous déconnecter pour le moment');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <>
        <Stack.Screen
          options={{
            headerShown: false,
          }}
        />
        <View style={[commonStyles.container, styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      </>
    );
  }

  if (!profile) {
    return (
      <>
        <Stack.Screen
          options={{
            headerShown: false,
          }}
        />
        <View style={[commonStyles.container, styles.container]}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Mon Profil</Text>
            <TouchableOpacity 
              style={styles.refreshButton} 
              onPress={fetchUserProfile}
              disabled={loading}
            >
              <IconSymbol name="arrow.clockwise" size={20} color={colors.primary} />
            </TouchableOpacity>
          </View>
          <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20 }}>
            <Text style={styles.errorText}>Impossible de charger le profil</Text>
            <TouchableOpacity 
              style={[styles.actionButton, { marginTop: 16 }]}
              onPress={fetchUserProfile}
            >
              <Text style={styles.actionButtonText}>Réessayer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />
      <View style={[commonStyles.container, styles.container]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Mon Profil</Text>
          <TouchableOpacity 
            style={styles.refreshButton} 
            onPress={fetchUserProfile}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <IconSymbol name="arrow.clockwise" size={20} color={colors.primary} />
            )}
          </TouchableOpacity>
        </View>
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <LinearGradient
            colors={[colors.primary, colors.secondary]}
            style={styles.profileHeader}
          >
            {profile.avatar ? (
              <Image source={{ uri: profile.avatar }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <IconSymbol name="person.fill" size={40} color={colors.card} />
              </View>
            )}
            <Text style={styles.name}>{profile.name}</Text>
            <Text style={styles.email}>{profile.email}</Text>
            <View style={styles.cinBadge}>
              <IconSymbol name="checkmark.seal.fill" size={16} color={colors.card} />
              <Text style={styles.cinText}>CIN vérifié</Text>
            </View>
          </LinearGradient>

          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <IconSymbol name="banknote" size={24} color={colors.primary} />
              <Text style={styles.statValue}>{profile.balance.toLocaleString()} TND</Text>
              <Text style={styles.statLabel}>Solde disponible</Text>
            </View>
            <View style={styles.statCard}>
              <IconSymbol name="chart.line.uptrend.xyaxis" size={24} color={colors.success} />
              <Text style={styles.statValue}>{profile.totalInvested.toLocaleString()} TND</Text>
              <Text style={styles.statLabel}>Total investi</Text>
            </View>
          </View>

          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <IconSymbol name="arrow.up.right.circle" size={24} color={colors.accent} />
              <Text style={styles.statValue}>+{profile.totalGains.toLocaleString()} TND</Text>
              <Text style={styles.statLabel}>Gains totaux</Text>
            </View>
            <View style={styles.statCard}>
              <IconSymbol name="folder.fill" size={24} color={colors.textSecondary} />
              <Text style={styles.statValue}>{profile.activeProjects}</Text>
              <Text style={styles.statLabel}>Projets actifs</Text>
            </View>
          </View>

          {!isOwnerAccount && (
            <View style={styles.performanceCard}>
              <View style={styles.performanceHeader}>
                <Text style={styles.performanceTitle}>Performance globale</Text>
                <View style={styles.performanceBadge}>
                  <IconSymbol name="arrow.up.right" size={16} color={colors.success} />
                  <Text style={[styles.performancePercent, { color: colors.success }]}>
                    +{performancePercent.toFixed(1)}%
                  </Text>
                </View>
              </View>
              <View style={styles.performanceBar}>
                <View
                  style={[
                    styles.performanceFill,
                    {
                      width: `${Math.min(
                        performancePercent * 2,
                        100
                      )}%`,
                    },
                  ]}
                />
              </View>
            </View>
          )}

          <View style={styles.menuSection}>
            <Text style={styles.sectionTitle}>Actions</Text>
            {menuItems.map((item, index) => (
              <TouchableOpacity
                key={index}
                style={styles.menuItem}
                onPress={() => router.push(item.route as any)}
              >
                <View style={styles.menuItemLeft}>
                  <View style={[styles.menuIcon, { backgroundColor: `${item.color}20` }]}>
                    <IconSymbol name={item.icon as any} size={24} color={item.color} />
                  </View>
                  <Text style={styles.menuLabel}>{item.label}</Text>
                </View>
                <IconSymbol name="chevron.right" size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <IconSymbol name="rectangle.portrait.and.arrow.right" size={20} color={colors.danger} />
            <Text style={styles.logoutText}>Déconnexion</Text>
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
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  profileHeader: {
    paddingTop: 24,
    paddingBottom: 32,
    paddingHorizontal: 16,
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: colors.card,
    marginBottom: 16,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 4,
    borderColor: colors.card,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  name: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.card,
    marginBottom: 4,
  },
  email: {
    fontSize: 14,
    color: colors.card,
    opacity: 0.9,
    marginBottom: 12,
  },
  cinBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
  },
  cinText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.card,
  },
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginTop: 16,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  performanceCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 16,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  performanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  performanceTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  performanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  performancePercent: {
    fontSize: 16,
    fontWeight: '700',
  },
  performanceBar: {
    height: 12,
    backgroundColor: colors.highlight,
    borderRadius: 6,
    overflow: 'hidden',
  },
  performanceFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 6,
  },
  menuSection: {
    marginTop: 24,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 16,
  },
  menuItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  menuIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 24,
    gap: 12,
    borderWidth: 2,
    borderColor: colors.danger,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.danger,
  },
  errorText: {
    fontSize: 16,
    fontWeight: '500',
    color: colors.textSecondary,
    textAlign: 'center',
  },
  actionButton: {
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
