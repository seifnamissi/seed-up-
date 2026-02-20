
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Platform,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  TouchableWithoutFeedback,
  Keyboard,
  ActivityIndicator,
} from 'react-native';
import { useStripe } from '@/utils/StripeProvider';
import { useAuth } from '@/contexts/AuthContext';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { colors, commonStyles, buttonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import { LinearGradient } from 'expo-linear-gradient';
import { api } from '@/utils/api';
import { RiskIndicator } from '@/components/RiskIndicator';

export default function ProjectDetailScreen() {
  const { id } = useLocalSearchParams();
  
  // Debug: Log the raw route parameter immediately
  console.log('=== PROJECT DETAIL SCREEN ===');
  console.log('Raw id param:', id);
  console.log('Raw id type:', typeof id);
  console.log('Raw id isArray:', Array.isArray(id));
  if (Array.isArray(id)) {
    console.log('Array id[0]:', id[0]);
    console.log('Array id length:', id.length);
  } else if (id) {
    console.log('String id length:', id.length);
  }
  
  const idStr = Array.isArray(id) ? id[0] : id;
  console.log('Extracted idStr:', idStr);
  console.log('idStr length:', idStr ? idStr.length : 'undefined');
  console.log('=== END DEBUG ===');
  
  const router = useRouter();
  const [isFavorite, setIsFavorite] = useState(false);
  const [showInvestModal, setShowInvestModal] = useState(false);
  const [investAmount, setInvestAmount] = useState('');
  const [project, setProject] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const { user } = useAuth();

  // Log the ID extraction for debugging
  useEffect(() => {
    console.log('Route param id:', id);
    console.log('Extracted idStr:', idStr);
    if (!idStr || typeof idStr !== 'string' || idStr.length < 10) {
      console.error('Invalid project ID:', idStr);
      setError('ID projet invalide');
      setLoading(false);
      return;
    }
    fetchProjectDetails();
  }, [idStr]);

  const fetchProjectDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Validate ID before making request
      if (!idStr || typeof idStr !== 'string') {
        console.error('Invalid ID type:', typeof idStr, 'value:', idStr);
        setError('ID projet invalide (type incorrect)');
        setLoading(false);
        return;
      }
      
      if (idStr.length < 10) {
        console.error('ID too short:', idStr, 'length:', idStr.length);
        setError(`ID projet invalide (trop court: ${idStr.length} caractères)`);
        setLoading(false);
        return;
      }
      
      console.log('Fetching project details for id:', idStr, 'length:', idStr.length);
      
      const data = await api.get(`/projects/${idStr}`);
      console.log('Project data received:', data);
      
      if (data) {
        // Convert relative image URL to absolute URL
        if (data.imageUrl && !data.imageUrl.startsWith('http')) {
          data.imageUrl = `${api.defaults.baseURL}${data.imageUrl}`;
        }
        setProject(data);
      } else {
        setError('Projet non trouvé');
      }
    } catch (err: any) {
      console.error('Failed to fetch project:', err);
      const errorMsg = err.message || err.toString();
      
      // Check if it's a UUID validation error
      if (errorMsg.includes('UUID') || errorMsg.includes('invalid length')) {
        setError(`Erreur: ID projet invalide. Reçu: ${idStr}`);
      } else {
        setError('Impossible de charger le projet. Vérifiez votre connexion.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[commonStyles.container, commonStyles.center]}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[commonStyles.text, { marginTop: 12 }]}>Chargement du projet...</Text>
      </View>
    );
  }

  if (error || !project) {
    return (
      <View style={[commonStyles.container, commonStyles.center]}>
        <Text style={[commonStyles.text, { color: colors.error }]}>
          {error || 'Projet non trouvé'}
        </Text>
        <TouchableOpacity 
          onPress={() => router.back()}
          style={[buttonStyles.primary, { marginTop: 20 }]}
        >
          <Text style={buttonStyles.primaryText}>Retourner</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const progress = (project.amountCollected / project.fundingTarget) * 100;
  
  // Calculate daysLeft based on available date fields
  let daysLeft = 0;
  if (project.endDate) {
    daysLeft = Math.ceil(
      (new Date(project.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    );
  } else if (project.startDate && project.durationMonths) {
    const endDate = new Date(project.startDate);
    endDate.setMonth(endDate.getMonth() + project.durationMonths);
    daysLeft = Math.ceil(
      (endDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
    );
  }


  const handleInvest = async () => {
    if (!project) return;
    const amount = parseFloat(investAmount);
    const minInvest = Math.round(project.minimumInvestment);
    if (isNaN(amount) || amount < minInvest) {
      Alert.alert(
        'Montant invalide',
        `Le montant minimum d'investissement est de ${minInvest} TND`
      );
      return;
    }

    if (!user) {
      Alert.alert('Non connecté', 'Vous devez être connecté pour investir');
      return;
    }

    try {
      const { clientSecret } = await api.post('/payments/create-payment-intent', {
        amount,
        projectId: project.id
      });

      const { error: initError } = await initPaymentSheet({
        merchantDisplayName: 'Seedup',
        paymentIntentClientSecret: clientSecret,
        defaultBillingDetails: {
          name: user?.user_metadata?.full_name || 'Investor',
        }
      });

      if (initError) {
        Alert.alert('Error', initError.message);
        return;
      }

      const { error: presentError } = await presentPaymentSheet();

      if (presentError) {
        Alert.alert('Error', presentError.message);
      } else {
        Alert.alert(
          'Investissement confirmé',
          `Vous avez investi ${amount} TND dans ${project.title}`,
          [{ text: 'OK', onPress: () => router.back() }]
        );
      }
    } catch (e: any) {
      Alert.alert('Error', e.message || 'Payment failed');
    }
  };

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />
      <View style={[commonStyles.container, styles.container]}>
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.imageContainer}>
            <Image source={{ uri: project.imageUrl }} style={styles.image} />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.7)']}
              style={styles.imageGradient}
            />
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
              <View style={styles.iconButton}>
                <IconSymbol name="chevron.left" size={24} color={colors.text} />
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.favoriteButton}
              onPress={() => setIsFavorite(!isFavorite)}
            >
              <View style={styles.iconButton}>
                <IconSymbol
                  name={isFavorite ? 'heart.fill' : 'heart'}
                  size={24}
                  color={isFavorite ? colors.danger : colors.text}
                />
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.contentContainer}>
            <View style={styles.badges}>
              <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                <Text style={styles.badgeText}>{project.category || 'Autre'}</Text>
              </View>
              {daysLeft > 0 && (
                <View style={[styles.badge, { backgroundColor: colors.accent }]}>
                  <Text style={styles.badgeText}>⏱️ {daysLeft} jours</Text>
                </View>
              )}
            </View>

            {project.riskLevel && (
              <View style={styles.riskContainer}>
                <RiskIndicator riskLevel={project.riskLevel} size="medium" showLabel={true} />
              </View>
            )}

            <Text style={styles.title}>{project.title}</Text>
            {project.endDate && (
              <Text style={styles.deadline}>
                Date limite: {new Date(project.endDate).toLocaleDateString('fr-FR')} ({daysLeft}{' '}
                jours restants)
              </Text>
            )}

            <View style={styles.fundingCard}>
              <View style={styles.fundingHeader}>
                <View style={styles.fundingItem}>
                  <Text style={styles.fundingLabel}>Collecté</Text>
                  <Text style={styles.fundingValue}>
                    {Math.round(project.amountCollected).toLocaleString()} TND
                  </Text>
                </View>
                <View style={styles.fundingItem}>
                  <Text style={styles.fundingLabel}>Objectif</Text>
                  <Text style={styles.fundingValue}>
                    {Math.round(project.fundingTarget).toLocaleString()} TND
                  </Text>
                </View>
              </View>

              <View style={styles.progressContainer}>
                <View style={styles.progressBar}>
                  <View style={[styles.progressFill, { width: `${Math.min(progress, 100)}%` }]} />
                </View>
                <Text style={styles.progressText}>{progress.toFixed(1)}%</Text>
              </View>

              <View style={styles.statsRow}>
                <View style={styles.statItem}>
                  <IconSymbol name="person.2.fill" size={20} color={colors.primary} />
                  <Text style={styles.statText}>{project.investments?.length || 0} investisseurs</Text>
                </View>
                {project.interestRate && (
                  <View style={styles.statItem}>
                    <IconSymbol name="chart.line.uptrend.xyaxis" size={20} color={colors.success} />
                    <Text style={styles.statText}>+{project.interestRate}% retour estimé</Text>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={styles.description}>{project.description}</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Porteur de projet</Text>
              {project.porteur && (
                <View style={styles.ownerCard}>
                  {project.porteur.avatar && (
                    <Image source={{ uri: project.porteur.avatar }} style={styles.ownerAvatar} />
                  )}
                  <View style={styles.ownerInfo}>
                    <Text style={styles.ownerName}>
                      {project.porteur.firstName} {project.porteur.lastName}
                    </Text>
                    {project.porteur.email && (
                      <Text style={styles.ownerBio}>{project.porteur.email}</Text>
                    )}
                  </View>
                </View>
              )}
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>À propos du projet</Text>
              <Text style={styles.description}>{project.description}</Text>
            </View>

            {project.riskLevel && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Profil de risque</Text>
                <View style={styles.riskItem}>
                  <IconSymbol name="exclamationmark.triangle" size={16} color={colors.warning} />
                  <Text style={styles.riskText}>Niveau de risque: {project.riskLevel}</Text>
                </View>
              </View>
            )}

            <View style={styles.minimumCard}>
              <IconSymbol name="info.circle" size={24} color={colors.primary} />
              <View style={styles.minimumInfo}>
                <Text style={styles.minimumLabel}>Investissement minimum</Text>
                <Text style={styles.minimumValue}>
                  {Math.round(parseFloat(project.minimumInvestment)).toLocaleString()} TND
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>

        {showInvestModal ? (
          <KeyboardAvoidingView 
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.investModal}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
          >
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
              <View style={styles.investModalOverlay}>
                <TouchableWithoutFeedback>
                  <View style={styles.investModalContent}>
                    <Text style={styles.investModalTitle}>Montant d&apos;investissement</Text>
                    <TextInput
                      style={styles.investInput}
                      placeholder={`Min. ${Math.round(parseFloat(project.minimumInvestment))} TND`}
                      placeholderTextColor={colors.textSecondary}
                      keyboardType="numeric"
                      value={investAmount}
                      onChangeText={setInvestAmount}
                      autoFocus
                      returnKeyType="done"
                      onSubmitEditing={handleInvest}
                    />
                    <View style={styles.investModalButtons}>
                      <TouchableOpacity
                        style={[buttonStyles.outline, styles.investModalButton]}
                        onPress={() => {
                          Keyboard.dismiss();
                          setShowInvestModal(false);
                        }}
                      >
                        <Text style={[commonStyles.buttonText, { color: colors.primary }]}>Annuler</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[buttonStyles.primary, styles.investModalButton]}
                        onPress={handleInvest}
                      >
                        <Text style={commonStyles.buttonText}>Confirmer</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </TouchableWithoutFeedback>
              </View>
            </TouchableWithoutFeedback>
          </KeyboardAvoidingView>
        ) : (
          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.investButton}
              onPress={() => setShowInvestModal(true)}
            >
              <LinearGradient
                colors={[colors.primary, colors.secondary]}
                style={styles.investButtonGradient}
              >
                <Text style={styles.investButtonText}>Investir maintenant</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  imageContainer: {
    height: 300,
    position: 'relative',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  imageGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  backButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    left: 16,
  },
  favoriteButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 60 : 40,
    right: 16,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  contentContainer: {
    padding: 16,
  },
  badges: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.card,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 8,
  },
  deadline: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 24,
  },
  fundingCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  fundingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  fundingItem: {
    flex: 1,
  },
  fundingLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  fundingValue: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  progressBar: {
    flex: 1,
    height: 10,
    backgroundColor: colors.highlight,
    borderRadius: 5,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 5,
  },
  progressText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
    minWidth: 60,
    textAlign: 'right',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 16,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statText: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    color: colors.textSecondary,
    lineHeight: 24,
  },
  ownerCard: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },
  ownerAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  ownerInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  ownerName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  ownerBio: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  riskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  riskText: {
    flex: 1,
    fontSize: 14,
    color: colors.text,
  },
  minimumCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.highlight,
    borderRadius: 16,
    padding: 16,
    gap: 16,
  },
  minimumInfo: {
    flex: 1,
  },
  minimumLabel: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  minimumValue: {
    fontSize: 20,
    fontWeight: '800',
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
  investButton: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  investButtonGradient: {
    paddingVertical: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  investButtonText: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.card,
  },
  investModal: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: 'flex-end',
  },
  investModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
    padding: 16,
    paddingBottom: Platform.OS === 'ios' ? 40 : 32,
  },
  investModalContent: {
    backgroundColor: colors.card,
    borderRadius: 20,
    padding: 24,
    maxHeight: '50%',
  },
  investModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 16,
    textAlign: 'center',
  },
  investInput: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 18,
    color: colors.text,
    marginBottom: 20,
    textAlign: 'center',
    fontWeight: '700',
  },
  investModalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  investModalButton: {
    flex: 1,
  },
  riskContainer: {
    marginBottom: 24,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
  },
});
