
import React, { useState } from 'react';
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
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { colors, commonStyles, buttonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';

export default function RechargeBalanceScreen() {
  const router = useRouter();
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'mobile'>('card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCVV, setCardCVV] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');

  const quickAmounts = [100, 500, 1000, 5000, 10000];

  const handleRecharge = () => {
    const amountNum = parseFloat(amount);
    if (isNaN(amountNum) || amountNum < 100) {
      Alert.alert('Montant invalide', 'Le montant minimum est de 100 TND');
      return;
    }

    if (paymentMethod === 'card') {
      if (!cardNumber || !cardExpiry || !cardCVV) {
        Alert.alert('Informations manquantes', 'Veuillez remplir tous les champs de la carte');
        return;
      }
    } else {
      if (!mobileNumber) {
        Alert.alert('Numéro manquant', 'Veuillez entrer votre numéro de téléphone');
        return;
      }
    }

    Alert.alert(
      'Rechargement confirmé',
      `Votre solde a été rechargé de ${amountNum} TND`,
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
          <Text style={styles.headerTitle}>Recharger mon solde</Text>
          <View style={styles.placeholder} />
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
          <View style={styles.amountCard}>
            <Text style={styles.label}>Montant à recharger</Text>
            <TextInput
              style={styles.amountInput}
              placeholder="0"
              placeholderTextColor={colors.textSecondary}
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              returnKeyType="done"
              onSubmitEditing={handleRecharge}
            />
            <Text style={styles.currency}>TND</Text>
          </View>

          <View style={styles.quickAmountsContainer}>
            {quickAmounts.map((amt) => (
              <TouchableOpacity
                key={amt}
                style={styles.quickAmountButton}
                onPress={() => setAmount(amt.toString())}
              >
                <Text style={styles.quickAmountText}>{amt} TND</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.sectionTitle}>Méthode de paiement</Text>
          <View style={styles.paymentMethods}>
            <TouchableOpacity
              style={[
                styles.paymentMethod,
                paymentMethod === 'card' && styles.paymentMethodActive,
              ]}
              onPress={() => setPaymentMethod('card')}
            >
              <IconSymbol
                name="creditcard.fill"
                size={24}
                color={paymentMethod === 'card' ? colors.card : colors.text}
              />
              <Text
                style={[
                  styles.paymentMethodText,
                  paymentMethod === 'card' && styles.paymentMethodTextActive,
                ]}
              >
                Carte bancaire
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.paymentMethod,
                paymentMethod === 'mobile' && styles.paymentMethodActive,
              ]}
              onPress={() => setPaymentMethod('mobile')}
            >
              <IconSymbol
                name="iphone"
                size={24}
                color={paymentMethod === 'mobile' ? colors.card : colors.text}
              />
              <Text
                style={[
                  styles.paymentMethodText,
                  paymentMethod === 'mobile' && styles.paymentMethodTextActive,
                ]}
              >
                Portefeuille mobile
              </Text>
            </TouchableOpacity>
          </View>

          {paymentMethod === 'card' ? (
            <View style={styles.paymentForm}>
              <Text style={styles.formLabel}>Numéro de carte</Text>
              <TextInput
                style={commonStyles.input}
                placeholder="1234 5678 9012 3456"
                placeholderTextColor={colors.textSecondary}
                value={cardNumber}
                onChangeText={setCardNumber}
                keyboardType="numeric"
                maxLength={19}
                returnKeyType="next"
              />
              <View style={styles.cardRow}>
                <View style={styles.cardField}>
                  <Text style={styles.formLabel}>Date d&apos;expiration</Text>
                  <TextInput
                    style={commonStyles.input}
                    placeholder="MM/AA"
                    placeholderTextColor={colors.textSecondary}
                    value={cardExpiry}
                    onChangeText={setCardExpiry}
                    keyboardType="numeric"
                    maxLength={5}
                    returnKeyType="next"
                  />
                </View>
                <View style={styles.cardField}>
                  <Text style={styles.formLabel}>CVV</Text>
                  <TextInput
                    style={commonStyles.input}
                    placeholder="123"
                    placeholderTextColor={colors.textSecondary}
                    value={cardCVV}
                    onChangeText={setCardCVV}
                    keyboardType="numeric"
                    maxLength={3}
                    secureTextEntry
                    returnKeyType="done"
                    onSubmitEditing={handleRecharge}
                  />
                </View>
              </View>
              <View style={styles.cardLogos}>
                <Text style={styles.cardLogo}>💳 Visa</Text>
                <Text style={styles.cardLogo}>💳 Mastercard</Text>
              </View>
            </View>
          ) : (
            <View style={styles.paymentForm}>
              <Text style={styles.formLabel}>Numéro de téléphone</Text>
              <TextInput
                style={commonStyles.input}
                placeholder="+216 XX XXX XXX"
                placeholderTextColor={colors.textSecondary}
                value={mobileNumber}
                onChangeText={setMobileNumber}
                keyboardType="phone-pad"
                returnKeyType="done"
                onSubmitEditing={handleRecharge}
              />
              <View style={styles.mobileOptions}>
                <View style={styles.mobileOption}>
                  <Text style={styles.mobileOptionText}>📱 D17</Text>
                </View>
                <View style={styles.mobileOption}>
                  <Text style={styles.mobileOptionText}>💰 eDinar</Text>
                </View>
              </View>
            </View>
          )}
          </ScrollView>
        </KeyboardAvoidingView>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[buttonStyles.primary, styles.button]}
            onPress={handleRecharge}
          >
            <Text style={commonStyles.buttonText}>
              Recharger {amount ? `${amount} TND` : ''}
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
    paddingBottom: 100,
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
    color: colors.primary,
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
    borderColor: colors.primary,
  },
  quickAmountText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 16,
  },
  paymentMethods: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  paymentMethod: {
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
  paymentMethodActive: {
    backgroundColor: colors.primary,
    borderColor: colors.accent,
  },
  paymentMethodText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  paymentMethodTextActive: {
    color: colors.card,
  },
  paymentForm: {
    marginBottom: 24,
  },
  formLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  cardRow: {
    flexDirection: 'row',
    gap: 12,
  },
  cardField: {
    flex: 1,
  },
  cardLogos: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginTop: 16,
  },
  cardLogo: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.textSecondary,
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
