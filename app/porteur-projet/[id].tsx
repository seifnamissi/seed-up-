import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { colors, commonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import { api } from '@/utils/api';

type ExecutionStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';

function toStatusLabel(status: string) {
  switch (status) {
    case 'DRAFT':
      return 'Brouillon';
    case 'PENDING_APPROVAL':
      return 'En attente validation';
    case 'ACTIVE':
      return 'Actif';
    case 'FUNDED':
      return 'Finance';
    case 'CLOSED':
      return 'Cloture';
    case 'REJECTED':
      return 'Refuse';
    default:
      return status;
  }
}

function toWorkflowLabel(status: string) {
  switch (status) {
    case 'DRAFT':
      return 'Brouillon';
    case 'SUBMITTED':
      return 'Soumis';
    case 'APPROVED':
      return 'Approuve';
    case 'REJECTED':
      return 'Rejete';
    default:
      return status;
  }
}

function canTrackProgress(status: string) {
  return ['ACTIVE', 'FUNDED', 'CLOSED'].includes(status);
}

function toIsoDate(dateValue: string) {
  if (!dateValue) return null;
  const asDate = new Date(`${dateValue}T00:00:00.000Z`);
  if (Number.isNaN(asDate.getTime())) return null;
  return asDate.toISOString();
}

export default function OwnerProjectTrackingScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const projectId = Array.isArray(id) ? id[0] : id;

  const [project, setProject] = useState<any>(null);
  const [updates, setUpdates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingDraft, setSavingDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [executionStatus, setExecutionStatus] = useState<ExecutionStatus>('NOT_STARTED');
  const [progressPercent, setProgressPercent] = useState('0');
  const [actualStartDate, setActualStartDate] = useState('');
  const [estimatedEndDate, setEstimatedEndDate] = useState('');
  const [internalComment, setInternalComment] = useState('');

  const loadData = async () => {
    if (!projectId || typeof projectId !== 'string') {
      setLoading(false);
      Alert.alert('Erreur', 'ID projet invalide');
      return;
    }

    try {
      setLoading(true);
      const [projectData, updatesData] = await Promise.all([
        api.get(`/projects/mine/${projectId}`),
        api.get(`/projects/mine/${projectId}/progress-updates`),
      ]);

      setProject(projectData || null);
      setUpdates(Array.isArray(updatesData) ? updatesData : []);
    } catch (error: any) {
      console.error('Failed to load owner project tracking:', error);
      Alert.alert('Erreur', error?.message || 'Impossible de charger ce projet');
      setProject(null);
      setUpdates([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [projectId]);

  const latestSubmittableUpdate = useMemo(
    () => updates.find((u) => u.workflowStatus === 'DRAFT' || u.workflowStatus === 'REJECTED') || null,
    [updates]
  );

  const handleSaveDraft = async () => {
    if (!projectId || typeof projectId !== 'string') return;

    const percent = Number(progressPercent);
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
      Alert.alert('Validation', 'Le pourcentage doit etre entre 0 et 100');
      return;
    }

    try {
      setSavingDraft(true);
      await api.post(`/projects/mine/${projectId}/progress-updates`, {
        executionStatus,
        progressPercent: percent,
        actualStartDate: toIsoDate(actualStartDate),
        estimatedEndDate: toIsoDate(estimatedEndDate),
        internalComment,
      });
      Alert.alert('Succes', 'Brouillon d\'avancement sauvegarde');
      await loadData();
    } catch (error: any) {
      Alert.alert('Erreur', error?.message || 'Impossible de sauvegarder le brouillon');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleSubmitDraft = async () => {
    if (!projectId || typeof projectId !== 'string') {
      Alert.alert('Validation', 'ID projet invalide');
      return;
    }

    const percent = Number(progressPercent);
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
      Alert.alert('Validation', 'Le pourcentage doit etre entre 0 et 100');
      return;
    }

    try {
      setSubmitting(true);
      let updateId = latestSubmittableUpdate?.id as string | undefined;

      // If no draft exists yet, create one first so submit always works in one tap.
      if (!updateId) {
        const created = await api.post(`/projects/mine/${projectId}/progress-updates`, {
          executionStatus,
          progressPercent: percent,
          actualStartDate: toIsoDate(actualStartDate),
          estimatedEndDate: toIsoDate(estimatedEndDate),
          internalComment,
        });
        updateId = created?.id;
      }

      if (!updateId) {
        Alert.alert('Erreur', 'Impossible de preparer la soumission');
        return;
      }

      await api.post(`/projects/mine/${projectId}/progress-updates/${updateId}/submit`, {});
      Alert.alert('Succes', 'Mise a jour soumise pour validation admin');
      await loadData();
    } catch (error: any) {
      Alert.alert('Erreur', error?.message || 'Impossible de soumettre la mise a jour');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <View style={[commonStyles.container, commonStyles.center]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!project) {
    return (
      <View style={[commonStyles.container, commonStyles.center, { paddingHorizontal: 20 }]}> 
        <Text style={[commonStyles.text, { textAlign: 'center' }]}>Projet introuvable dans votre espace porteur.</Text>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backButtonText}>Retour</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const fundingRate = project.fundingTarget
    ? Math.min((Number(project.amountCollected || 0) / Number(project.fundingTarget || 1)) * 100, 100)
    : 0;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[commonStyles.container, styles.container]}
      >
        <View style={styles.header}>
          <TouchableOpacity style={styles.headerBack} onPress={() => router.back()}>
            <IconSymbol name="chevron.left" size={18} color={colors.text} />
            <Text style={styles.headerBackText}>Retour</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>Suivi projet</Text>
        </View>

        <ScrollView style={styles.content} contentContainerStyle={styles.scrollContent}>
          <View style={styles.projectCard}>
            <Text style={styles.projectTitle}>{project.title}</Text>
            <Text style={styles.projectMeta}>Statut: {toStatusLabel(project.status)}</Text>
            <Text style={styles.projectMeta}>
              Collecte: {Number(project.amountCollected || 0).toLocaleString()} / {Number(project.fundingTarget || 0).toLocaleString()} TND
            </Text>
            <View style={styles.progressBar}>
              <View style={[styles.progressFill, { width: `${fundingRate}%` }]} />
            </View>
            <Text style={styles.progressValue}>{fundingRate.toFixed(1)}%</Text>
          </View>

          {!canTrackProgress(project.status) ? (
            <View style={styles.noticeCard}>
              <Text style={styles.noticeTitle}>Suivi d'avancement indisponible</Text>
              <Text style={styles.noticeText}>
                Le suivi d'avancement est accessible apres acceptation/financement du projet.
              </Text>
            </View>
          ) : (
            <View style={styles.formCard}>
              <Text style={styles.sectionTitle}>Soumettre un avancement</Text>

              <Text style={styles.label}>Statut d'execution</Text>
              <View style={styles.statusRow}>
                {(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'BLOCKED'] as ExecutionStatus[]).map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[styles.statusOption, executionStatus === status && styles.statusOptionActive]}
                    onPress={() => setExecutionStatus(status)}
                  >
                    <Text style={[styles.statusOptionText, executionStatus === status && styles.statusOptionTextActive]}>
                      {status === 'NOT_STARTED'
                        ? 'Non demarre'
                        : status === 'IN_PROGRESS'
                        ? 'En cours'
                        : status === 'COMPLETED'
                        ? 'Termine'
                        : 'Bloque'}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Pourcentage d'avancement (0-100)</Text>
              <TextInput
                value={progressPercent}
                onChangeText={setProgressPercent}
                keyboardType="numeric"
                style={styles.input}
                placeholder="Ex: 45"
              />

              <Text style={styles.label}>Date debut reelle (YYYY-MM-DD)</Text>
              <TextInput
                value={actualStartDate}
                onChangeText={setActualStartDate}
                style={styles.input}
                placeholder="2026-03-21"
                autoCapitalize="none"
              />

              <Text style={styles.label}>Date fin estimee (YYYY-MM-DD)</Text>
              <TextInput
                value={estimatedEndDate}
                onChangeText={setEstimatedEndDate}
                style={styles.input}
                placeholder="2026-12-31"
                autoCapitalize="none"
              />

              <Text style={styles.label}>Commentaire</Text>
              <TextInput
                value={internalComment}
                onChangeText={setInternalComment}
                style={[styles.input, styles.textArea]}
                multiline
                numberOfLines={4}
                placeholder="Precisez l'avancement, les blocages et les prochaines etapes"
              />

              <View style={styles.buttonRow}>
                <TouchableOpacity
                  style={[styles.secondaryButton, savingDraft && styles.buttonDisabled]}
                  onPress={handleSaveDraft}
                  disabled={savingDraft}
                >
                  {savingDraft ? <ActivityIndicator color={colors.primary} /> : <Text style={styles.secondaryButtonText}>Sauvegarder brouillon</Text>}
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.primaryButton, submitting && styles.buttonDisabled]}
                  onPress={handleSubmitDraft}
                  disabled={submitting}
                >
                  {submitting ? <ActivityIndicator color={colors.card} /> : <Text style={styles.primaryButtonText}>Soumettre</Text>}
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={styles.historyCard}>
            <Text style={styles.sectionTitle}>Historique des avancements</Text>
            {updates.length === 0 ? (
              <Text style={styles.emptyText}>Aucun avancement enregistre pour le moment.</Text>
            ) : (
              updates.map((update) => (
                <View key={update.id} style={styles.updateItem}>
                  <View style={styles.updateHeader}>
                    <Text style={styles.updateDate}>{new Date(update.createdAt).toLocaleString('fr-FR')}</Text>
                    <Text style={styles.updateWorkflow}>{toWorkflowLabel(update.workflowStatus)}</Text>
                  </View>
                  <Text style={styles.updateLine}>Execution: {update.executionStatus}</Text>
                  <Text style={styles.updateLine}>Avancement: {Number(update.progressPercent || 0)}%</Text>
                  {update.internalComment ? <Text style={styles.updateLine}>Commentaire: {update.internalComment}</Text> : null}
                  {update.rejectionReason ? <Text style={[styles.updateLine, { color: colors.error }]}>Motif rejet: {update.rejectionReason}</Text> : null}
                </View>
              ))
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingTop: Platform.OS === 'ios' ? 58 : 38,
    paddingBottom: 14,
    paddingHorizontal: 16,
    backgroundColor: colors.background,
  },
  headerBack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerBackText: {
    color: colors.text,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
    gap: 12,
  },
  projectCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  projectTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 6,
  },
  projectMeta: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  progressBar: {
    height: 8,
    borderRadius: 999,
    backgroundColor: colors.highlight,
    marginTop: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  progressValue: {
    marginTop: 6,
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  noticeCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  noticeTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 6,
  },
  noticeText: {
    color: colors.textSecondary,
    fontSize: 13,
  },
  formCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 10,
  },
  label: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 6,
    marginTop: 8,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  statusOption: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingVertical: 8,
    paddingHorizontal: 10,
    backgroundColor: colors.card,
  },
  statusOptionActive: {
    borderColor: colors.primary,
    backgroundColor: `${colors.primary}14`,
  },
  statusOptionText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  statusOptionTextActive: {
    color: colors.primary,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    backgroundColor: colors.background,
  },
  textArea: {
    minHeight: 90,
    textAlignVertical: 'top',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  secondaryButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  secondaryButtonText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  primaryButton: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  primaryButtonText: {
    color: colors.card,
    fontWeight: '700',
    fontSize: 13,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  historyCard: {
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  updateItem: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    padding: 10,
    marginBottom: 8,
  },
  updateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  updateDate: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  updateWorkflow: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '700',
  },
  updateLine: {
    fontSize: 12,
    color: colors.text,
    marginBottom: 2,
  },
  emptyText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  backButton: {
    marginTop: 14,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  backButtonText: {
    color: colors.card,
    fontWeight: '700',
  },
});