
import React, { useState } from 'react';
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
import { useFocusEffect } from '@react-navigation/native';
import { colors, commonStyles, buttonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import { LinearGradient } from 'expo-linear-gradient';
import { api } from '@/utils/api';
import { RiskIndicator } from '@/components/RiskIndicator';

export default function ProjectDetailScreen() {
  const { id } = useLocalSearchParams();
  const idStr = Array.isArray(id) ? id[0] : id;
  
  const router = useRouter();
  const [isFavorite, setIsFavorite] = useState(false);
  const [isLikeLoading, setIsLikeLoading] = useState(false);
  const [showInvestModal, setShowInvestModal] = useState(false);
  const [investAmount, setInvestAmount] = useState('');
  const [showRateModal, setShowRateModal] = useState(false);
  const [rateValue, setRateValue] = useState('');
  const [project, setProject] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const { user } = useAuth();

  // Reload project when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      if (idStr && typeof idStr === 'string' && idStr.length >= 10) {
        fetchProjectDetails();
      } else {
        setError('ID projet invalide');
        setLoading(false);
      }
      return undefined;
    }, [idStr])
  );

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
      
      // Fetch both project details and user's likes
      const [projectData, likesData] = await Promise.allSettled([
        api.get(`/projects/${idStr}`, { skipAuth: true }),
        api.get('/projects/likes/user'),
      ]);
      
      const data = projectData.status === 'fulfilled' ? projectData.value : null;
      const likedProjects = likesData.status === 'fulfilled' ? likesData.value : [];
      const likedProjectIds = Array.isArray(likedProjects) 
        ? likedProjects.map((p: any) => p.id) 
        : [];
      
      if (data) {
        // Convert relative image URL to absolute URL
        if (data.imageUrl && !data.imageUrl.startsWith('http')) {
          data.imageUrl = `${api.defaults.baseURL}${data.imageUrl}`;
        }
        setProject(data);
        // Set initial favorite state from user's liked projects
        const isProjectLiked = likedProjectIds.includes(data.id) || data.isLiked || false;
        setIsFavorite(isProjectLiked);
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
  const publishedProgressUpdates = Array.isArray(project?.progressUpdates)
    ? project.progressUpdates.filter((update: any) => update.workflowStatus === 'APPROVED')
    : [];
  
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
    if (project.isSpecial) return;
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

  const handleToggleLike = async () => {
    if (!project || isLikeLoading) return;
    
    const newLikedState = !isFavorite;
    setIsFavorite(newLikedState);
    setIsLikeLoading(true);

    try {
      if (newLikedState) {
        await api.post(`/projects/${project.id}/like`, {});
      } else {
        await api.delete(`/projects/${project.id}/like`);
      }
      // Update project state with isLiked
      if (project) {
        setProject({ ...project, isLiked: newLikedState });
      }
    } catch (error) {
      console.error('Failed to toggle like:', error);
      // Revert on error
      setIsFavorite(!newLikedState);
      Alert.alert('Erreur', 'Impossible de modifier le favoris');
    } finally {
      setIsLikeLoading(false);
    }
  };

  const handleSubmitRate = async () => {
    if (!project) return;
    const rate = parseFloat(rateValue);
    const minRate = Number(project.minRate ?? 0);
    const maxRate = Number(project.maxRate ?? 0);

    if (Number.isNaN(rate)) {
      Alert.alert('Taux invalide', 'Veuillez saisir un taux valide');
      return;
    }

    if (minRate && rate < minRate) {
      Alert.alert('Taux invalide', `Le taux minimum est ${minRate}%`);
      return;
    }

    if (maxRate && rate > maxRate) {
      Alert.alert('Taux invalide', `Le taux maximum est ${maxRate}%`);
      return;
    }

    try {
      await api.post(`/projects/${project.id}/rates`, { rate });
      Alert.alert('Merci', 'Votre taux a ete soumis');
      setShowRateModal(false);
      setRateValue('');
    } catch (e: any) {
      Alert.alert('Erreur', e.message || 'Soumission echouee');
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
              onPress={handleToggleLike}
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
            </View>

            <Text style={styles.title}>{project.title}</Text>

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
                {project.isSpecial ? (
                  <View style={styles.statItem}>
                    <IconSymbol name="chart.bar.fill" size={20} color={colors.accent} />
                    <Text style={styles.statText}>
                      {project.minRate ?? 0}% - {project.maxRate ?? 0}% taux
                    </Text>
                  </View>
                ) : (
                  project.interestRate && (
                    <View style={styles.statItem}>
                      <IconSymbol name="chart.line.uptrend.xyaxis" size={20} color={colors.success} />
                      <Text style={styles.statText}>+{project.interestRate}% retour estimé</Text>
                    </View>
                  )
                )}
              </View>
            </View>

            {project.isSpecial && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Fourchette de taux</Text>
                <View style={styles.rateBar}>
                  <View style={styles.rateFill} />
                </View>
                <View style={styles.rateLabels}>
                  <Text style={styles.rateLabel}>{project.minRate ?? 0}% min</Text>
                  <Text style={styles.rateLabel}>{project.maxRate ?? 0}% max</Text>
                </View>
              </View>
            )}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={styles.description}>{project.description}</Text>
            </View>

            {publishedProgressUpdates.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Avancement du projet</Text>
                {publishedProgressUpdates.map((update: any) => (
                  <View key={update.id} style={styles.progressUpdateCard}>
                    <View style={styles.progressUpdateHeader}>
                      <Text style={styles.progressUpdateDate}>
                        Publié le {new Date(update.createdAt).toLocaleDateString('fr-FR')}
                      </Text>
                      <Text style={styles.progressUpdatePercent}>{update.progressPercent}%</Text>
                    </View>

                    <View style={styles.progressUpdateBar}>
                      <View
                        style={[
                          styles.progressUpdateBarFill,
                          { width: `${Math.max(0, Math.min(100, Number(update.progressPercent) || 0))}%` },
                        ]}
                      />
                    </View>

                    <Text style={styles.progressUpdateStatus}>
                      Statut: {String(update.executionStatus || 'NOT_STARTED')}
                    </Text>

                    {update.internalComment ? (
                      <Text style={styles.progressUpdateComment}>{update.internalComment}</Text>
                    ) : null}
                  </View>
                ))}
              </View>
            )}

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

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Profil de risque</Text>
              <RiskIndicator riskLevel={project.riskLevel || 'MODERATE'} size="medium" showLabel={true} />
            </View>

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

        {project.isSpecial ? (
          showRateModal ? (
            <KeyboardAvoidingView 
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={styles.investModal}
              keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
            >
              <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <View style={styles.investModalOverlay}>
                  <TouchableWithoutFeedback>
                    <View style={styles.investModalContent}>
                      <Text style={styles.investModalTitle}>Soumettre votre taux</Text>
                      <TextInput
                        style={styles.investInput}
                        placeholder={`${project.minRate ?? 0}% - ${project.maxRate ?? 0}%`}
                        placeholderTextColor={colors.textSecondary}
                        keyboardType="numeric"
                        value={rateValue}
                        onChangeText={setRateValue}
                        autoFocus
                        returnKeyType="done"
                        onSubmitEditing={handleSubmitRate}
                      />
                      <View style={styles.investModalButtons}>
                        <TouchableOpacity
                          style={[buttonStyles.outline, styles.investModalButton]}
                          onPress={() => {
                            Keyboard.dismiss();
                            setShowRateModal(false);
                          }}
                        >
                          <Text style={[commonStyles.buttonText, { color: colors.primary }]}>Annuler</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[buttonStyles.primary, styles.investModalButton]}
                          onPress={handleSubmitRate}
                        >
                          <Text style={commonStyles.buttonText}>Soumettre</Text>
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
                onPress={() => setShowRateModal(true)}
              >
                <LinearGradient
                  colors={[colors.primary, colors.secondary]}
                  style={styles.investButtonGradient}
                >
                  <Text style={styles.investButtonText}>Soumettre maintenant</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          )
        ) : (
          showInvestModal ? (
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
          )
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
  rateBar: {
    height: 10,
    backgroundColor: colors.highlight,
    borderRadius: 6,
    overflow: 'hidden',
  },
  rateFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 6,
  },
  rateLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  rateLabel: {
    fontSize: 13,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  progressUpdateCard: {
    backgroundColor: '#ECFDF3',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  progressUpdateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  progressUpdateDate: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
  },
  progressUpdatePercent: {
    fontSize: 14,
    color: '#166534',
    fontWeight: '700',
  },
  progressUpdateBar: {
    width: '100%',
    height: 8,
    borderRadius: 999,
    backgroundColor: '#DCFCE7',
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressUpdateBarFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#16A34A',
  },
  progressUpdateStatus: {
    fontSize: 13,
    color: colors.text,
    fontWeight: '600',
    marginBottom: 6,
  },
  progressUpdateComment: {
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 20,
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
