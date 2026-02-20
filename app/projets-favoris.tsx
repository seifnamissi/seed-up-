import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { colors, commonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';

import ProjectCard from '@/components/ProjectCard';
import { api } from '@/utils/api';

interface Project {
  id: string;
  title: string;
  description: string;
  [key: string]: any;
}

export default function ProjetsFavorisScreen() {
  const router = useRouter();
  const [likedProjects, setLikedProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  // Fetch liked projects whenever screen is focused
  useFocusEffect(
    React.useCallback(() => {
      fetchLikedProjects();
    }, [])
  );

  const fetchLikedProjects = async () => {
    try {
      setLoading(true);
      console.log('Fetching liked projects...');
      
      const projects = await api.get('/projects/likes/user');
      console.log('Liked projects:', projects);
      
      if (Array.isArray(projects)) {
        // Map API response to Project type
        const mappedProjects = projects.map((project: any) => {
          // Ensure imageUrl is a full URL
          let imageUrl = project.imageUrl || '';
          if (imageUrl && !imageUrl.startsWith('http')) {
            // Use the exported BASE_URL from api
            imageUrl = `${api.defaults.baseURL}${imageUrl}`;
          }
          
          return {
            id: project.id,
            title: project.title,
            description: project.description,
            category: project.category,
            location: project.location || '',
            imageUrl: imageUrl,
            goalAmount: project.fundingTarget || 0,
            currentAmount: project.amountCollected || 0,
            investorCount: project.investorCount || 0,
            estimatedReturn: project.interestRate || 0,
            deadline: project.endDate || project.startDate,
            status: project.status?.toLowerCase() === 'active' ? 'active' : 'pending',
            owner: project.owner || { name: 'Unknown', avatar: '', bio: '', cin: '' },
            risks: project.risks || [],
            minimumInvestment: project.minimumInvestment || 0,
            isLiked: true,
          };
        });
        setLikedProjects(mappedProjects);
      } else {
        console.log('No liked projects or invalid response');
        setLikedProjects([]);
      }
    } catch (error) {
      console.error('Failed to fetch liked projects:', error);
      setLikedProjects([]);
    } finally {
      setLoading(false);
    }
  };

  const handleLikeToggle = () => {
    // Refetch liked projects when like state changes
    console.log('Like toggled, refreshing projects...');
    setRefreshKey(prev => prev + 1);
    fetchLikedProjects();
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Mes Projets Favoris',
          headerStyle: {
            backgroundColor: colors.background,
          },
          headerTintColor: colors.text,
          headerTitleStyle: {
            fontWeight: '600',
          },
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => router.back()}
              style={{ paddingLeft: 16 }}
            >
              <IconSymbol name="chevron.left" size={24} color={colors.text} />
            </TouchableOpacity>
          ),
        }}
      />
      <View style={[commonStyles.container, styles.container]}>
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {likedProjects.length > 0 ? (
            <>
              <View style={styles.header}>
                <IconSymbol name="heart.fill" size={28} color={colors.error} />
                <Text style={styles.headerTitle}>
                  {likedProjects.length} projet{likedProjects.length > 1 ? 's' : ''} favori{likedProjects.length > 1 ? 's' : ''}
                </Text>
              </View>

              <Text style={styles.description}>
                Retrouvez ici tous les projets que vous avez ajoutés à vos favoris
              </Text>

              <View style={styles.projectsContainer} key={refreshKey}>
                {likedProjects.map((project) => (
                  <ProjectCard 
                    key={project.id} 
                    project={project}
                    onLikeToggle={handleLikeToggle}
                  />
                ))}
              </View>
            </>
          ) : (
            <View style={styles.emptyState}>
              <IconSymbol name="heart" size={80} color={colors.highlight} />
              <Text style={styles.emptyTitle}>Aucun projet favori</Text>
              <Text style={styles.emptyDescription}>
                Explorez les projets et ajoutez-les à vos favoris en appuyant sur le cœur
              </Text>
              <TouchableOpacity
                style={styles.exploreButton}
                onPress={() => router.push('/(tabs)/(home)')}
              >
                <IconSymbol name="safari" size={20} color={colors.card} />
                <Text style={styles.exploreButtonText}>Explorer les projets</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 8,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },
  description: {
    fontSize: 15,
    color: colors.textSecondary,
    marginBottom: 24,
    lineHeight: 22,
  },
  projectsContainer: {
    gap: 16,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 80,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
    marginTop: 24,
    marginBottom: 12,
  },
  emptyDescription: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  exploreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
  },
  exploreButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.card,
  },
});
