import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { colors, commonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import { api } from '@/utils/api';

interface OwnerProject {
  id: string;
  title: string;
  status: string;
  amountCollected: number;
  fundingTarget: number;
}

export default function OwnerSpaceScreen() {
  const router = useRouter();
  const [projects, setProjects] = useState<OwnerProject[]>([]);
  const [loading, setLoading] = useState(true);

  const loadOwnerProjects = React.useCallback(async () => {
    try {
      setLoading(true);
      const data = await api.get('/projects/mine');
      if (Array.isArray(data)) {
        setProjects(
          data.map((p: any) => ({
            id: p.id,
            title: p.title || 'Projet',
            status: p.status || 'DRAFT',
            amountCollected: Number(p.amountCollected ?? 0),
            fundingTarget: Number(p.fundingTarget ?? p.goalAmount ?? 0),
          }))
        );
      } else {
        setProjects([]);
      }
    } catch (error) {
      console.error('Failed to load owner projects:', error);
      setProjects([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadOwnerProjects();
      return undefined;
    }, [loadOwnerProjects])
  );

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[commonStyles.container, styles.container]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Espace porteur</Text>
        </View>

        <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.primaryAction} onPress={() => router.push('/soumettre-projet')}>
              <IconSymbol name="plus" size={18} color={colors.card} />
              <Text style={styles.primaryActionText}>Nouveau projet</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryAction} onPress={() => router.push('/soumettre-projet?special=1')}>
              <IconSymbol name="star.fill" size={18} color={colors.primary} />
              <Text style={styles.secondaryActionText}>Créer projet spécial</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionTitle}>Mes projets</Text>

          {loading ? (
            <View style={styles.loadingWrap}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : projects.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>Aucun projet trouve</Text>
            </View>
          ) : (
            projects.map((project) => {
              const progress = project.fundingTarget > 0 ? Math.min((project.amountCollected / project.fundingTarget) * 100, 100) : 0;
              return (
                <TouchableOpacity
                  key={project.id}
                  style={styles.projectCard}
                  onPress={() => router.push(`/porteur-projet/${project.id}`)}
                >
                  <View style={styles.projectHeader}>
                    <Text style={styles.projectTitle} numberOfLines={1}>{project.title}</Text>
                    <Text style={styles.projectStatus}>{project.status}</Text>
                  </View>
                  <Text style={styles.projectAmount}>
                    {project.amountCollected.toLocaleString()} / {project.fundingTarget.toLocaleString()} TND
                  </Text>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: `${progress}%` }]} />
                  </View>
                </TouchableOpacity>
              );
            })
          )}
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
    paddingTop: 56,
    paddingBottom: 12,
    paddingHorizontal: 16,
  },
  headerTitle: {
    fontSize: 30,
    fontWeight: '800',
    color: colors.text,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 120,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  primaryAction: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryActionText: {
    color: colors.card,
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryAction: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryActionText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  loadingWrap: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: colors.border,
  },
  emptyText: {
    color: colors.textSecondary,
    textAlign: 'center',
  },
  projectCard: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 12,
  },
  projectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  projectTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: colors.text,
  },
  projectStatus: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  projectAmount: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  progressTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: colors.muted,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
});
