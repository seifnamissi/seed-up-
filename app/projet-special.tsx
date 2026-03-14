import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { colors, commonStyles } from '@/styles/commonStyles';
import ProjectCard from '@/components/ProjectCard';
import { api } from '@/utils/api';
import { Project } from '@/types/project';

export default function SpecialProjectsScreen() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Reload projects when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      loadSpecialProjects();
    }, [])
  );

  const loadSpecialProjects = async () => {
    try {
      setIsLoading(true);
      const [projectsResult, likesResult] = await Promise.allSettled([
        api.get('/projects/special', { skipAuth: true }),
        api.get('/projects/likes/user'),
      ]);

      const response = projectsResult.status === 'fulfilled' ? projectsResult.value : [];
      const likedProjects = likesResult.status === 'fulfilled' ? likesResult.value : [];
      const likedProjectIds = Array.isArray(likedProjects)
        ? likedProjects.map((p: any) => p.id)
        : [];

      setLikedIds(likedProjectIds);

      if (Array.isArray(response)) {
        const likedSet = new Set(likedProjectIds);
        const mapped = response.map((p: any) => {
          let imageUrl = p.imageUrl || 'https://images.unsplash.com/photo-1560472355-536de3962603?w=800';
          if (imageUrl && !imageUrl.startsWith('http')) {
            imageUrl = `${api.defaults.baseURL}${imageUrl}`;
          }

          return {
            id: p.id,
            title: p.title,
            description: p.description,
            category: p.category || 'commerce',
            location: p.location || 'Tunisie',
            imageUrl: imageUrl,
            goalAmount: p.fundingTarget || p.goalAmount,
            currentAmount: p.amountCollected || 0,
            investorCount: p.investorCount || 0,
            estimatedReturn: 0,
            deadline: p.deadline || p.endDate || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
            status: p.status === 'ACTIVE' ? 'active' : p.status === 'FUNDED' ? 'completed' : 'pending',
            owner: p.owner || { name: 'Porteur', avatar: '', bio: '', cin: '' },
            risks: p.risks || [],
            minimumInvestment: p.minimumInvestment || 500,
            isLiked: likedSet.has(p.id),
            isSpecial: true,
            minRate: p.minRate ?? 0,
            maxRate: p.maxRate ?? 0,
            riskLevel: p.riskLevel,
          } as Project;
        });
        setProjects(mapped);
      } else {
        setProjects([]);
      }
    } catch (error) {
      console.error('Failed to load special projects:', error);
      setProjects([]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[commonStyles.container, styles.container]}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Projets Special</Text>
          <Text style={styles.headerSubtitle}>Proposez votre taux dans la fourchette</Text>
        </View>

        {isLoading ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <ScrollView
            style={styles.projectsList}
            contentContainerStyle={styles.projectsContent}
            showsVerticalScrollIndicator={false}
          >
            {projects.length === 0 ? (
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>Aucun projet special</Text>
                <Text style={styles.emptySubtitle}>Revenez plus tard pour de nouvelles opportunites.</Text>
              </View>
            ) : (
              projects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  isInitiallyLiked={likedIds.includes(project.id)}
                  onLikeToggle={loadSpecialProjects}
                />
              ))
            )}
          </ScrollView>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
  },
  headerSubtitle: {
    marginTop: 4,
    fontSize: 14,
    color: colors.textSecondary,
  },
  projectsList: {
    flex: 1,
  },
  projectsContent: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    paddingTop: 48,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  emptySubtitle: {
    marginTop: 6,
    fontSize: 13,
    color: colors.textSecondary,
  },
});
