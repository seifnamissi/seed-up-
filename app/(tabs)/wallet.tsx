
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { colors, commonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import { LinearGradient } from 'expo-linear-gradient';
import { api } from '@/utils/api';

interface Investment {
  id: string;
  projectId: string;
  projectTitle: string;
  amount: number;
  returnRate: number;
  status: string;
}

interface Transaction {
  id: string;
  type: string;
  amount: number;
  description: string;
  date: string;
}

export default function WalletScreen() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const handleInvestmentPress = (projectId: string) => {
    router.push(`/project/${projectId}`);
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchWalletData();
      return undefined;
    }, [])
  );

  const fetchWalletData = async () => {
    try {
      setLoading(true);
      console.log('Fetching wallet and profile data...');

      // Fetch user profile and wallet together
      const [profileData, investmentsData] = await Promise.all([
        api.get('/users/me'),
        api.get('/investments'),
      ]);

      console.log('Profile data:', profileData);
      console.log('Investments data:', investmentsData);

      // Update profile
      if (profileData) {
        setProfile({
          name: profileData.name || 'User',
          email: profileData.email || '',
          balance: parseFloat(profileData.balance) || 0,
          totalGains: parseFloat(profileData.totalGains) || 0,
          avatar: profileData.avatar || '',
          phone: profileData.phone,
          kycStatus: profileData.kycStatus,
        });
      } else {
        setProfile(null);
      }

      // Update investments
      if (Array.isArray(investmentsData) && investmentsData.length > 0) {
        const transformedInvestments = investmentsData.map((inv: any) => ({
          id: inv.id,
          projectId: inv.projectId,
          projectTitle: inv.project?.title || 'Project',
          amount: parseFloat(inv.amount) || 0,
          returnRate: Number(inv.expectedReturn ?? 0) || 0,
          status: inv.status || 'ACTIVE',
        }));
        setInvestments(transformedInvestments);
      } else {
        setInvestments([]);
      }

      // Transactions would come from a separate endpoint if available
      setTransactions([]);
    } catch (error) {
      console.error('Failed to fetch wallet data:', error);
      setProfile(null);
      setInvestments([]);
      setTransactions([]);
    } finally {
      setLoading(false);
    }
  };

  const currentBalance = profile?.balance || 0;
  const totalProfit = profile?.totalGains || 0;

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

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />
      <View style={[commonStyles.container, styles.container]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Mon Portefeuille</Text>
        </View>

        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Main Wallet Card */}
          <LinearGradient
            colors={[colors.primary, colors.navySoft]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.walletCard}
          >
            <View style={styles.walletHeader}>
              <Text style={styles.walletLabel}>Solde Disponible</Text>
              <IconSymbol name="creditcard.fill" size={24} color="rgba(255,255,255,0.8)" />
            </View>
            <Text style={styles.balanceValue}>{currentBalance.toLocaleString()} TND</Text>

            <View style={styles.divider} />

            <View style={styles.profitContainer}>
              <Text style={styles.profitLabel}>Bénéfice Total</Text>
              <View style={styles.profitValueContainer}>
                <IconSymbol name="arrow.up.right.circle.fill" size={16} color={colors.accent} />
                <Text style={styles.profitValue}>+{totalProfit.toLocaleString()} TND</Text>
              </View>
            </View>

            <View style={styles.actionButtons}>
              <TouchableOpacity 
                style={styles.actionButton} 
                activeOpacity={0.8}
                onPress={() => router.push('/recharger-solde')}
              >
                <View style={styles.iconContainer}>
                  <IconSymbol name="arrow.down.to.line" size={20} color={colors.primary} />
                </View>
                <Text style={styles.actionButtonText}>Dépôt</Text>
              </TouchableOpacity>

              <TouchableOpacity 
                style={styles.actionButton} 
                activeOpacity={0.8}
                onPress={() => router.push('/retrait-solde')}
              >
                <View style={styles.iconContainer}>
                  <IconSymbol name="arrow.up.to.line" size={20} color={colors.primary} />
                </View>
                <Text style={styles.actionButtonText}>Retrait</Text>
              </TouchableOpacity>
            </View>
          </LinearGradient>

          {/* Active Investments Section */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Mes Investissements</Text>
            <TouchableOpacity onPress={() => { }}>
              <Text style={styles.seeAllText}>Voir tout</Text>
            </TouchableOpacity>
          </View>

          {investments.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.investmentsScroll}
            >
              {investments.map((inv) => (
              <TouchableOpacity
                key={inv.id}
                style={styles.investmentCard}
                onPress={() => handleInvestmentPress(inv.projectId)}
                activeOpacity={0.7}
              >
                <View style={styles.investmentIcon}>
                  <IconSymbol name="chart.pie.fill" size={24} color={colors.primary} />
                </View>
                <View>
                  <Text style={styles.investmentTitle} numberOfLines={1}>{inv.projectTitle}</Text>
                  <Text style={styles.investmentAmount}>{inv.amount.toLocaleString()} TND</Text>
                </View>
                <View style={[styles.badge, { backgroundColor: colors.success + '20' }]}>
                  <Text style={[styles.badgeText, { color: colors.success }]}>+{inv.returnRate}%</Text>
                </View>
              </TouchableOpacity>
            ))}
          </ScrollView>
          ) : (
            <Text style={styles.emptyText}>Aucun investissement</Text>
          )}

          {/* Transaction History Section */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Historique</Text>
          </View>

          <View style={styles.transactionsList}>
            {transactions.length > 0 ? transactions.map((tx) => (
              <View key={tx.id} style={styles.transactionItem}>
                <View style={[styles.transactionIcon, { backgroundColor: tx.type === 'deposit' ? colors.success + '20' : colors.textSecondary + '20' }]}>
                  <IconSymbol
                    name={tx.type === 'deposit' ? 'arrow.down.left' : 'arrow.up.right'}
                    size={20}
                    color={tx.type === 'deposit' ? colors.success : colors.textSecondary}
                  />
                </View>
                <View style={styles.transactionDetails}>
                  <Text style={styles.transactionType}>{tx.type === 'deposit' ? 'Dépôt' : 'Retrait'}</Text>
                  <Text style={styles.transactionDate}>{new Date(tx.date).toLocaleDateString('fr-FR')}</Text>
                </View>
                <Text style={[styles.transactionAmount, { color: tx.type === 'deposit' ? colors.success : colors.text }]}>
                  {tx.type === 'deposit' ? '+' : '-'}{tx.amount.toLocaleString()} TND
                </Text>
              </View>
            )) : (
              <Text style={styles.emptyText}>Aucune transaction</Text>
            )}
          </View>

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
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.background,
  },
  headerTitle: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.text,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 120,
  },
  walletCard: {
    borderRadius: 28,
    padding: 24,
    marginBottom: 24,
    shadowColor: '#0C1248',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 10,
  },
  walletHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  walletLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '600',
  },
  balanceValue: {
    color: '#fff',
    fontSize: 44,
    fontWeight: '800',
    marginBottom: 18,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginBottom: 16,
  },
  profitContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  profitLabel: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '600',
  },
  profitValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  profitValue: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 16,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 18,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 15,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.text,
  },
  seeAllText: {
    color: colors.primary,
    fontWeight: '600',
  },
  investmentsScroll: {
    gap: 12,
    paddingRight: 16,
    marginBottom: 32,
  },
  investmentCard: {
    backgroundColor: colors.card,
    borderRadius: 22,
    padding: 16,
    width: 200,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  investmentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  investmentTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 4,
  },
  investmentAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  transactionsList: {
    backgroundColor: colors.card,
    borderRadius: 24,
    padding: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.03)',
  },
  transactionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transactionDetails: {
    flex: 1,
    gap: 4,
  },
  transactionType: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  transactionDate: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptyText: {
    textAlign: 'center',
    color: colors.textSecondary,
    fontSize: 14,
    fontWeight: '500',
    paddingVertical: 20,
  },
});
