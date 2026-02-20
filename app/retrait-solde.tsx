
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Platform,
  Alert,
  KeyboardAvoidingView,
  ActivityIndicator,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { colors, commonStyles, buttonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import { api } from '@/utils/api';

export default function WithdrawBalanceScreen() {
  const router = useRouter();
  const [amount, setAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState<'bank' | 'mobile'>('bank');
  const [rib, setRib] = useState('');
  const [bankName, setBankName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [availableBalance, setAvailableBalance] = useState(0);
  const [loading, setLoading] = useState(true);

  const quickAmounts = [100, 500, 1000, 5000];

  useEffect(() => {
    fetchBalance();
  }, []);

  const fetchBalance = async () => {
    try {
      setLoading(true);
      console.log('Fetching wallet balance...');
      
      const walletData = await api.get('/wallets/me');
      console.log('Wallet data:', walletData);
      
      if (walletData && walletData.balance) {
        setAvailableBalance(parseFloat(walletData.balance));
      }
    } catch (error) {
      console.error('Failed to fetch balance:', error);
      setAvailableBalance(0);
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = () => {
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum < 100) {
      Alert.alert('Montant invalide', 'Le montant minimum est de 100 TND');
      return;
    }

    if (amountNum > availableBalance) {
      Alert.alert('Solde insuffisant', 'Le montant dépasse votre solde disponible');
      return;
    }

    if (withdrawMethod === 'bank') {
      if (!rib || !bankName) {
        Alert.alert('Informations manquantes', 'Veuillez remplir tous les champs bancaires');
        return;
      }
    } else {
      if (!mobileNumber) {
        Alert.alert('Numéro manquant', 'Veuillez entrer votre numéro de téléphone');
        return;
      }
    }

    Alert.alert(
      'Retrait demandé',
      `Votre demande de retrait de ${amountNum} TND a été soumise. Le traitement prend généralement 2-3 jours ouvrables.`,
      [{ text: 'OK', onPress: () => router.back() }]
    );
  };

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
          <Text style={styles.headerTitle}>Retrait de solde</Text>
          <TouchableOpacity 
            style={styles.refreshButton} 
            onPress={fetchBalance}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <IconSymbol name="arrow.clockwise" size={20} color={colors.primary} />
            )}
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.content}
          keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
        >
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
          <View style={styles.balanceCard}>
            <Text style={styles.balanceLabel}>Solde disponible</Text>
            <Text style={styles.balanceValue}>{availableBalance.toLocaleString()} TND</Text>
          </View>

          <View style={styles.amountCard}>
            <Text style={styles.label}>Montant à retirer</Text>
            <TextInput
              style={styles.amountInput}
              placeholder="0"
              placeholderTextColor={colors.textSecondary}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              returnKeyType="done"
              onSubmitEditing={handleWithdraw}
            />
            <Text style={styles.currency}>TND</Text>
          </View>

          <View style={styles.quickAmountsContainer}>
            {quickAmounts.map((amt) => (
              <TouchableOpacity
                key={amt}
                style={styles.quickAmountButton}
                onPress={() => setAmount(amt.toString())}
                disabled={amt > availableBalance}
              >
                <Text style={[
                  styles.quickAmountText,
                  amt > availableBalance && styles.quickAmountTextDisabled
                ]}>
                  {amt} TND
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Méthode de retrait</Text>
          <View style={styles.withdrawMethods}>
            <TouchableOpacity
              style={[
                styles.withdrawMethod,
                withdrawMethod === 'bank' && styles.withdrawMethodActive,
              ]}
              onPress={() => setWithdrawMethod('bank')}
            >
              <IconSymbol
                name="building.columns.fill"
                size={24}
                color={withdrawMethod === 'bank' ? colors.card : colors.text}
              />
              <Text
                style={[
                  styles.withdrawMethodText,
                  withdrawMethod === 'bank' && styles.withdrawMethodTextActive,
                ]}
              >
                Virement bancaire
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.withdrawMethod,
                withdrawMethod === 'mobile' && styles.withdrawMethodActive,
              ]}
              onPress={() => setWithdrawMethod('mobile')}
            >
              <IconSymbol
                name="iphone"
                size={24}
                color={withdrawMethod === 'mobile' ? colors.card : colors.text}
              />
              <Text
                style={[
                  styles.withdrawMethodText,
                  withdrawMethod === 'mobile' && styles.withdrawMethodTextActive,
                ]}
              >
                Portefeuille mobile
              </Text>
            </TouchableOpacity>
          </View>

          {withdrawMethod === 'bank' ? (
            <View style={styles.withdrawForm}>
              <Text style={styles.formLabel}>RIB</Text>
              <TextInput
                style={commonStyles.input}
                placeholder="20 chiffres de votre RIB"
                placeholderTextColor={colors.textSecondary}
                value={rib}
                onChangeText={setRib}
                keyboardType="numeric"
                maxLength={20}
                returnKeyType="next"
              />
              <Text style={styles.formLabel}>Nom de la banque</Text>
              <TextInput
                style={commonStyles.input}
                placeholder="Ex: BIAT, STB, BNA..."
                placeholderTextColor={colors.textSecondary}
                value={bankName}
                onChangeText={setBankName}
                returnKeyType="done"
                onSubmitEditing={handleWithdraw}
              />
              <View style={styles.infoBox}>
                <IconSymbol name="info.circle.fill" size={20} color={colors.primary} />
                <Text style={styles.infoText}>
                  Le virement sera effectué sous 2-3 jours ouvrables
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.withdrawForm}>
              <Text style={styles.formLabel}>Numéro de téléphone</Text>
              <TextInput
                style={commonStyles.input}
                placeholder="+216 XX XXX XXX"
                placeholderTextColor={colors.textSecondary}
                value={mobileNumber}
                onChangeText={setMobileNumber}
                keyboardType="phone-pad"
                returnKeyType="done"
                onSubmitEditing={handleWithdraw}
              />
              <View style={styles.mobileOptions}>
                <View style={styles.mobileOption}>
                  <Text style={styles.mobileOptionText}>📱 D17</Text>
                </View>
                <View style={styles.mobileOption}>
                  <Text style={styles.mobileOptionText}>💰 eDinar</Text>
                </View>
              </View>
              <View style={styles.infoBox}>
                <IconSymbol name="info.circle.fill" size={20} color={colors.primary} />
                <Text style={styles.infoText}>
                  Le retrait sera instantané (max 30 minutes)
                </Text>
              </View>
            </View>
          )}
          </ScrollView>
        </KeyboardAvoidingView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[buttonStyles.primary, styles.button]}
            onPress={handleWithdraw}
          >
            <Text style={commonStyles.buttonText}>
              Retirer {amount ? `${amount} TND` : ''}
            </Text>
          </TouchableOpacity>
        </View>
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
  refreshButton: {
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
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  balanceCard: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.card,
    opacity: 0.9,
    marginBottom: 8,
  },
  balanceValue: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.card,
  },
  amountCard: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 16,
  },
  amountInput: {
    fontSize: 48,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
    minWidth: 200,
  },
  currency: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.danger,
    marginTop: 8,
  },
  quickAmountsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 32,
  },
  quickAmountButton: {
    flex: 1,
    minWidth: '30%',
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: colors.danger,
  },
  quickAmountText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.danger,
  },
  quickAmountTextDisabled: {
    opacity: 0.3,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 16,
  },
  withdrawMethods: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  withdrawMethod: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingVertical: 16,
    gap: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  withdrawMethodActive: {
    backgroundColor: colors.primary,
    borderColor: colors.accent,
  },
  withdrawMethodText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  withdrawMethodTextActive: {
    color: colors.card,
  },
  withdrawForm: {
    marginBottom: 24,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.highlight,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    marginTop: 16,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
    color: colors.text,
    lineHeight: 20,
  },
  mobileOptions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  mobileOption: {
    flex: 1,
    backgroundColor: colors.highlight,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  mobileOptionText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: colors.background,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  button: {
    width: '100%',
  },
});
