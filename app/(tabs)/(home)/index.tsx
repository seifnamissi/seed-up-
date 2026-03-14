
import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Platform,
  Animated,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { useFocusEffect } from '@react-navigation/native';
import { colors, commonStyles } from '@/styles/commonStyles';
import { IconSymbol } from '@/components/IconSymbol';
import ProjectCard from '@/components/ProjectCard';
import { api } from '@/utils/api';
import { LinearGradient } from 'expo-linear-gradient';

const categories = [
  { id: 'tous', label: 'Tous', icon: '🌍' },
  { id: 'immobilier', label: 'Immobilier', icon: '🏢' },
  { id: 'innovation', label: 'Innovation', icon: '💡' },
  { id: 'agriculture', label: 'Agriculture', icon: '🌱' },
  { id: 'energie', label: 'Énergie', icon: '⚡' },
  { id: 'commerce', label: 'Commerce', icon: '🛍️' },
  { id: 'sante', label: 'Santé', icon: '❤️' },
];

export default function HomeScreen() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('tous');
  const [projects, setProjects] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const scrollY = new Animated.Value(0);
  const refreshInProgressRef = useRef(false);
  const lastRefreshAtRef = useRef(0);

  const refreshHomeData = React.useCallback(async () => {
    const now = Date.now();
    if (refreshInProgressRef.current) return;
    if (now - lastRefreshAtRef.current < 1000) return;

    refreshInProgressRef.current = true;
    try {
      await Promise.all([loadProjects(), loadUnreadNotifications()]);
      lastRefreshAtRef.current = Date.now();
    } finally {
      refreshInProgressRef.current = false;
    }
  }, []);

  // Reload projects when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      refreshHomeData();

      const intervalId = setInterval(() => {
        refreshHomeData();
      }, 5000);

      return () => {
        clearInterval(intervalId);
      };
    }, [refreshHomeData])
  );

  const loadUnreadNotifications = async () => {
    try {
      const notifications = await api.get('/notifications');
      if (Array.isArray(notifications)) {
        const unread = notifications.filter((n: any) => !n.isRead).length;
        setUnreadCount(unread);
      }
    } catch (error) {
      console.error('Failed to load notifications:', error);
    }
  };

  const loadProjects = async () => {
    try {
      setIsLoading(true);
      const [projectsResult, likesResult] = await Promise.allSettled([
        api.get('/projects', { skipAuth: true }),
        api.get('/projects/likes/user'),
      ]);

      const response = projectsResult.status === 'fulfilled' ? projectsResult.value : null;
      const likedProjects = likesResult.status === 'fulfilled' ? likesResult.value : [];
      const likedProjectIds = Array.isArray(likedProjects)
        ? likedProjects.map((p: any) => p.id)
        : [];

      setLikedIds(likedProjectIds);

      if (response && Array.isArray(response)) {
        const likedSet = new Set(likedProjectIds);
        // Map backend projects to Project type
        const backendProjects = response.map((p: any) => {
          // Ensure imageUrl is a full URL
          let imageUrl = p.imageUrl || 'https://images.unsplash.com/photo-1560472355-536de3962603?w=800';
          if (imageUrl && !imageUrl.startsWith('http')) {
            // Use the exported BASE_URL from api
            imageUrl = `${api.defaults.baseURL}${imageUrl}`;
          }
          
          return {
            id: p.id,
            title: p.title,
            description: p.description,
            category: p.category || 'commerce',
            location: p.location || 'Tunisie',
            imageUrl: imageUrl,
            goalAmount: p.goalAmount || p.fundingTarget,
            currentAmount: p.currentAmount || p.amountCollected || 0,
            investorCount: p.investorCount || 0,
            estimatedReturn: p.estimatedReturn || p.interestRate || 10,
            deadline: p.deadline || new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
            status: p.status === 'ACTIVE' ? 'active' : p.status === 'FUNDED' ? 'completed' : 'pending',
            owner: p.owner || { name: 'Porteur', avatar: '', bio: '', cin: '' },
            risks: p.risks || [],
            minimumInvestment: p.minimumInvestment || 500,
            isLiked: likedSet.has(p.id),
          };
        });
        setProjects(backendProjects);
      } else {
        setProjects([]);
      }
    } catch (error) {
      console.error('Failed to load projects:', error);
      setProjects([]);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredProjects = projects.filter((project) => {
    const matchesSearch = project.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'tous' || project.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <>
      <Stack.Screen
        options={{
          headerShown: false,
        }}
      />
      <View style={[commonStyles.container, styles.container]}>
        <LinearGradient
          colors={[colors.primary, colors.secondary]}
          style={styles.header}
        >
          <View style={styles.headerContent}>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerTitle}>Seedup</Text>
              <Text style={styles.headerSubtitle}>
                Investissez dans l&apos;avenir de la Tunisie
              </Text>
            </View>
            <TouchableOpacity 
              style={styles.notificationButton}
              onPress={() => router.push('/notifications')}
            >
              <IconSymbol name="bell.fill" size={24} color={colors.card} />
              {unreadCount > 0 && (
                <View style={styles.notificationBadge}>
                  <Text style={styles.notificationBadgeText}>{unreadCount}</Text>
                </View>
              )}
            </TouchableOpacity>
            <View style={styles.performanceBadge}>
              <IconSymbol name="arrow.up.right" size={16} color={colors.card} />
              <Text style={styles.performanceText}>+24%</Text>
            </View>
          </View>

          <View style={styles.searchContainer}>
            <IconSymbol name="magnifyingglass" size={20} color={colors.textSecondary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Rechercher un projet..."
              placeholderTextColor={colors.textSecondary}
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
          </View>
        </LinearGradient>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoriesContainer}
          contentContainerStyle={styles.categoriesContent}
        >
          {categories.map((category) => (
            <TouchableOpacity
              key={category.id}
              style={[
                styles.categoryButton,
                selectedCategory === category.id && styles.categoryButtonActive,
              ]}
              onPress={() => setSelectedCategory(category.id)}
            >
              <Text style={styles.categoryIcon}>{category.icon}</Text>
              <Text
                style={[
                  styles.categoryLabel,
                  selectedCategory === category.id && styles.categoryLabelActive,
                ]}
              >
                {category.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <ScrollView
          style={styles.projectsList}
          contentContainerStyle={styles.projectsContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.sectionTitle}>
            {filteredProjects.length} projet{filteredProjects.length > 1 ? 's' : ''} disponible{filteredProjects.length > 1 ? 's' : ''}
          </Text>
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              isInitiallyLiked={likedIds.includes(project.id)}
              onLikeToggle={loadProjects}
            />
          ))}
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
    paddingBottom: 20,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
    gap: 12,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.card,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    color: colors.card,
    opacity: 0.9,
  },
  notificationButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: colors.danger,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.primary,
  },
  notificationBadgeText: {
    color: colors.card,
    fontSize: 11,
    fontWeight: '700',
  },
  performanceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 4,
  },
  performanceText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.card,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: colors.text,
  },
  categoriesContainer: {
    maxHeight: 60,
    marginTop: 16,
  },
  categoriesContent: {
    paddingHorizontal: 16,
    gap: 12,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 24,
    gap: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  categoryButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.accent,
  },
  categoryIcon: {
    fontSize: 20,
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  categoryLabelActive: {
    color: colors.card,
  },
  projectsList: {
    flex: 1,
  },
  projectsContent: {
    padding: 16,
    paddingBottom: 120,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 16,
  },
});
